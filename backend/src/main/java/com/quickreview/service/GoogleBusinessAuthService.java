package com.quickreview.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.quickreview.dto.AuthDtos.*;
import com.quickreview.entity.*;
import com.quickreview.exception.ApiException;
import com.quickreview.repository.*;
import com.quickreview.security.JwtService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.text.Normalizer;
import java.time.Duration;
import java.util.*;

@Service
public class GoogleBusinessAuthService {

    private static final Logger log = LoggerFactory.getLogger(GoogleBusinessAuthService.class);
    private static final String SCOPES = "openid email profile https://www.googleapis.com/auth/business.manage";
    private static final String QR_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final SecureRandom RNG = new SecureRandom();

    private final String clientId;
    private final String clientSecret;
    private final String redirectUri;
    private final String frontendUrl;

    private final UserRepository userRepository;
    private final TenantRepository tenantRepository;
    private final TenantMemberRepository tenantMemberRepository;
    private final BusinessRepository businessRepository;
    private final LanguageRepository languageRepository;
    private final BusinessLanguageRepository businessLanguageRepository;
    private final QrCodeRepository qrCodeRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;

    public GoogleBusinessAuthService(
            @Value("${app.google.client-id:}") String clientId,
            @Value("${app.google.client-secret:}") String clientSecret,
            @Value("${app.google.redirect-uri:http://localhost:8080/api/auth/google/callback}") String redirectUri,
            @Value("${app.frontend-url:http://localhost:5173}") String frontendUrl,
            UserRepository userRepository,
            TenantRepository tenantRepository,
            TenantMemberRepository tenantMemberRepository,
            BusinessRepository businessRepository,
            LanguageRepository languageRepository,
            BusinessLanguageRepository businessLanguageRepository,
            QrCodeRepository qrCodeRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            ObjectMapper objectMapper
    ) {
        this.clientId = clientId != null ? clientId.trim() : "";
        this.clientSecret = clientSecret != null ? clientSecret.trim() : "";
        this.redirectUri = redirectUri != null ? redirectUri.trim() : "";
        this.frontendUrl = frontendUrl != null ? frontendUrl.replaceAll("/+$", "") : "http://localhost:5173";
        this.userRepository = userRepository;
        this.tenantRepository = tenantRepository;
        this.tenantMemberRepository = tenantMemberRepository;
        this.businessRepository = businessRepository;
        this.languageRepository = languageRepository;
        this.businessLanguageRepository = businessLanguageRepository;
        this.qrCodeRepository = qrCodeRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.objectMapper = objectMapper;
        this.httpClient = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(12)).build();
    }

    public boolean isOauthConfigured() {
        return !clientId.isBlank() && !clientSecret.isBlank();
    }

    public GoogleAuthStatusResponse getStatus() {
        if (!isOauthConfigured()) {
            return new GoogleAuthStatusResponse(false, null, SCOPES);
        }
        String state = UUID.randomUUID().toString();
        String url = "https://accounts.google.com/o/oauth2/v2/auth"
                + "?client_id=" + enc(clientId)
                + "&redirect_uri=" + enc(redirectUri)
                + "&response_type=code"
                + "&scope=" + enc(SCOPES)
                + "&access_type=offline"
                + "&prompt=select_account+consent"
                + "&state=" + enc(state);
        return new GoogleAuthStatusResponse(true, url, SCOPES);
    }

    /**
     * Strict Google Business Profile OAuth 2.0 callback:
     * 1. Exchanges code for tokens
     * 2. Fetches Google Account profile (email, name)
     * 3. Fetches Google Business Profile accounts via My Business Account Management API
     * 4. REJECTS personal/non-business Google accounts with NO Business Profile or locations
     * 5. Fetches real Business Profile details (title, category, address, phone, website, Place ID, review URL)
     * 6. Syncs all discovered locations into the tenant workspace and returns JWT
     */
    @Transactional
    public String handleOAuthCallback(String code, String oauthError) {
        if (oauthError != null && !oauthError.isBlank()) {
            return frontendUrl + "/login?error=" + enc("Google sign-in was cancelled or denied (" + oauthError + ").");
        }
        if (!isOauthConfigured()) {
            return frontendUrl + "/login?error=" + enc("Google OAuth credentials are not configured on the server.");
        }
        if (code == null || code.isBlank()) {
            return frontendUrl + "/login?error=" + enc("Missing Google authorization code. Please try signing in again.");
        }

        try {
            // 1. Exchange authorization code for access token
            String form = "code=" + enc(code)
                    + "&client_id=" + enc(clientId)
                    + "&client_secret=" + enc(clientSecret)
                    + "&redirect_uri=" + enc(redirectUri)
                    + "&grant_type=authorization_code";

            HttpRequest tokenReq = HttpRequest.newBuilder()
                    .uri(URI.create("https://oauth2.googleapis.com/token"))
                    .timeout(Duration.ofSeconds(15))
                    .header("Content-Type", "application/x-www-form-urlencoded")
                    .POST(HttpRequest.BodyPublishers.ofString(form))
                    .build();

            HttpResponse<String> tokenRes = httpClient.send(tokenReq, HttpResponse.BodyHandlers.ofString());
            if (tokenRes.statusCode() < 200 || tokenRes.statusCode() >= 300) {
                log.warn("Google token exchange failed: HTTP {} - {}", tokenRes.statusCode(), tokenRes.body());
                return frontendUrl + "/login?error=" + enc("Failed to verify your Google sign-in token. Please try again.");
            }
            String accessToken = objectMapper.readTree(tokenRes.body()).path("access_token").asText("");
            if (accessToken.isBlank()) {
                return frontendUrl + "/login?error=" + enc("Google did not return an access token.");
            }

            // 2. Fetch Google Account user profile
            HttpRequest userReq = HttpRequest.newBuilder()
                    .uri(URI.create("https://www.googleapis.com/oauth2/v3/userinfo"))
                    .timeout(Duration.ofSeconds(12))
                    .header("Authorization", "Bearer " + accessToken)
                    .GET()
                    .build();
            HttpResponse<String> userRes = httpClient.send(userReq, HttpResponse.BodyHandlers.ofString());
            if (userRes.statusCode() < 200 || userRes.statusCode() >= 300) {
                return frontendUrl + "/login?error=" + enc("Could not fetch your Google account profile.");
            }
            JsonNode profile = objectMapper.readTree(userRes.body());
            String email = profile.path("email").asText("").trim().toLowerCase(Locale.ROOT);
            String fullName = profile.path("name").asText("Business Owner").trim();
            if (email.isBlank()) {
                return frontendUrl + "/login?error=" + enc("Your Google account did not share an email address.");
            }

            // 3. STRICT CHECK: Fetch Google Business Profile accounts
            GbpFetchResult gbpResult = fetchGoogleBusinessLocations(accessToken);
            if (!gbpResult.hasBusinessAccount()) {
                return frontendUrl + "/login?error=" + enc(gbpResult.errorMessage());
            }

            // 4. Sync ALL real Google Business Profile locations into the user's isolated tenant
            AuthResponse auth = upsertGoogleWorkspaceWithLocations(email, fullName, gbpResult.locations());
            String firstBizName = gbpResult.locations().get(0).name();

            return frontendUrl + "/auth/google/callback?token=" + enc(auth.token())
                    + "&onboarded=" + auth.hasCompletedOnboarding()
                    + "&businessCount=" + gbpResult.locations().size()
                    + "&businessName=" + enc(firstBizName);
        } catch (Exception ex) {
            log.error("Google Business Profile OAuth callback failed", ex);
            return frontendUrl + "/login?error=" + enc("Google Business Profile verification failed. Please ensure the account manages an active Business Profile and try again.");
        }
    }

    /**
     * Queries Google My Business Account Management API & Business Information API.
     * Strictly rejects personal Google accounts with zero Business Profile accounts or locations.
     */
    private GbpFetchResult fetchGoogleBusinessLocations(String accessToken) throws Exception {
        HttpRequest accReq = HttpRequest.newBuilder()
                .uri(URI.create("https://mybusinessaccountmanagement.googleapis.com/v1/accounts"))
                .timeout(Duration.ofSeconds(15))
                .header("Authorization", "Bearer " + accessToken)
                .GET()
                .build();

        HttpResponse<String> accRes = httpClient.send(accReq, HttpResponse.BodyHandlers.ofString());
        if (accRes.statusCode() == 403 || accRes.statusCode() == 401) {
            log.warn("GBP Account API denied: HTTP {} - {}", accRes.statusCode(), accRes.body());
            return GbpFetchResult.rejected(
                    "Access to Google Business Profile was denied. Please grant Business Profile permission and sign in with a Business account."
            );
        }
        if (accRes.statusCode() < 200 || accRes.statusCode() >= 300) {
            log.warn("GBP Account API error: HTTP {} - {}", accRes.statusCode(), accRes.body());
            return GbpFetchResult.rejected(
                    "Could not verify a Google Business Profile for this account. Make sure My Business Account Management API is enabled and this is a Business account."
            );
        }

        JsonNode accounts = objectMapper.readTree(accRes.body()).path("accounts");
        if (!accounts.isArray() || accounts.isEmpty()) {
            return GbpFetchResult.rejected(
                    "This Google account is not a Google Business Profile account. Please sign in with a Google account that manages a verified Business Profile."
            );
        }

        String readMask = "name,title,storefrontAddress,categories,metadata,phoneNumbers,websiteUri,profile";
        List<GbpLocation> discovered = new ArrayList<>();

        for (JsonNode acc : accounts) {
            String accountResource = acc.path("name").asText(""); // e.g. accounts/123456789
            if (accountResource.isBlank()) continue;

            String locUrl = "https://mybusinessbusinessinformation.googleapis.com/v1/"
                    + accountResource + "/locations?pageSize=20&readMask=" + enc(readMask);

            HttpRequest locReq = HttpRequest.newBuilder()
                    .uri(URI.create(locUrl))
                    .timeout(Duration.ofSeconds(15))
                    .header("Authorization", "Bearer " + accessToken)
                    .GET()
                    .build();

            HttpResponse<String> locRes = httpClient.send(locReq, HttpResponse.BodyHandlers.ofString());
            if (locRes.statusCode() < 200 || locRes.statusCode() >= 300) {
                log.warn("GBP Locations API failed for {}: HTTP {} - {}", accountResource, locRes.statusCode(), locRes.body());
                continue;
            }

            JsonNode locs = objectMapper.readTree(locRes.body()).path("locations");
            if (!locs.isArray()) continue;

            for (JsonNode loc : locs) {
                String title = loc.path("title").asText("").trim();
                if (title.isBlank()) continue;

                String category = loc.path("categories").path("primaryCategory").path("displayName").asText("Local Business").trim();
                String description = loc.path("profile").path("description").asText("").trim();
                String phone = loc.path("phoneNumbers").path("primaryPhone").asText("").trim();
                String website = loc.path("websiteUri").asText("").trim();

                JsonNode addr = loc.path("storefrontAddress");
                List<String> lines = new ArrayList<>();
                if (addr.path("addressLines").isArray()) {
                    for (JsonNode line : addr.path("addressLines")) {
                        if (!line.asText("").isBlank()) lines.add(line.asText().trim());
                    }
                }
                String streetAddress = !lines.isEmpty() ? String.join(", ", lines) : "Google Business Profile Location";
                String city = addr.path("locality").asText("").trim();
                String regionCode = addr.path("regionCode").asText("").trim();
                String country = !regionCode.isBlank() ? regionCode : "India";

                JsonNode meta = loc.path("metadata");
                String placeId = meta.path("placeId").asText("").trim();
                String newReviewUri = meta.path("newReviewUri").asText("").trim();
                String reviewUrl = !newReviewUri.isBlank()
                        ? newReviewUri
                        : (!placeId.isBlank()
                            ? "https://search.google.com/local/writereview?placeid=" + placeId
                            : "https://search.google.com/local/writereview");

                discovered.add(new GbpLocation(
                        title,
                        category.isBlank() ? "Local Business" : category,
                        description.isBlank() ? null : description,
                        streetAddress,
                        city.isBlank() ? null : city,
                        country,
                        phone.isBlank() ? null : phone,
                        website.isBlank() ? null : website,
                        placeId.isBlank() ? null : placeId,
                        reviewUrl
                ));
            }
        }

        if (discovered.isEmpty()) {
            return GbpFetchResult.rejected(
                    "No business locations were found on this Google account. Please sign in with a Google account that owns or manages a Google Business Profile location."
            );
        }

        return new GbpFetchResult(true, null, discovered);
    }

    /**
     * MVP local connect (when GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET are not configured yet).
     * Strictly validates that a genuine Google Review URL or Google Place ID is provided.
     */
    @Transactional
    public AuthResponse connectGoogleBusinessProfile(GoogleBusinessConnectRequest req) {
        String placeId = trimOrNull(req.googlePlaceId());
        String reviewUrl = trimOrNull(req.googleReviewUrl());

        if (reviewUrl == null && placeId != null) {
            reviewUrl = "https://search.google.com/local/writereview?placeid=" + placeId;
        }
        if (reviewUrl == null) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "A Google Business Profile Review URL or Google Place ID is mandatory."
            );
        }
        if (!reviewUrl.startsWith("http://") && !reviewUrl.startsWith("https://")) {
            reviewUrl = "https://" + reviewUrl;
        }
        if (!isValidGoogleReviewUrl(reviewUrl)) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "Please enter a valid Google Business Profile review link (e.g., g.page, search.google.com/local/writereview, or google.com/maps)."
            );
        }

        GbpLocation loc = new GbpLocation(
                req.businessName().trim(),
                trimOrNull(req.category()) != null ? req.category().trim() : "Local Business",
                null,
                trimOrNull(req.address()) != null ? req.address().trim() : "Google Business Profile Location",
                trimOrNull(req.city()),
                trimOrNull(req.country()) != null ? req.country().trim() : "India",
                null,
                null,
                placeId,
                reviewUrl
        );

        return upsertGoogleWorkspaceWithLocations(
                req.email().trim().toLowerCase(Locale.ROOT),
                req.fullName().trim(),
                List.of(loc)
        );
    }

    private AuthResponse upsertGoogleWorkspaceWithLocations(String email, String fullName, List<GbpLocation> locations) {
        GbpLocation primary = locations.get(0);
        User user = userRepository.findByEmailIgnoreCase(email).orElse(null);
        Tenant tenant;
        TenantMember member;

        if (user == null) {
            tenant = new Tenant();
            tenant.setName(primary.name());
            tenant.setSlug(generateSlug(primary.name()));
            tenant.setPlan("MVP");
            tenant.setDemo(false);
            tenant = tenantRepository.save(tenant);

            user = new User();
            user.setEmail(email);
            user.setFullName(fullName);
            user.setPasswordHash(passwordEncoder.encode("GBP_" + UUID.randomUUID()));
            user.setRole("OWNER");
            user.setActive(true);
            user = userRepository.save(user);

            member = new TenantMember();
            member.setTenantId(tenant.getId());
            member.setUserId(user.getId());
            member.setRole("OWNER");
            member = tenantMemberRepository.save(member);
        } else {
            member = tenantMemberRepository.findFirstByUserIdOrderByCreatedAtAsc(user.getId())
                    .orElseThrow(() -> new ApiException(HttpStatus.FORBIDDEN, "No workspace linked to this account."));
            tenant = tenantRepository.findById(member.getTenantId())
                    .orElseThrow(() -> new ApiException(HttpStatus.FORBIDDEN, "Workspace not found."));
            if (!fullName.isBlank()) {
                user.setFullName(fullName);
                userRepository.save(user);
            }
        }

        List<Business> existingBusinesses = businessRepository.findAllByTenantIdOrderByCreatedAtAsc(tenant.getId());
        Business primaryBiz = null;

        for (GbpLocation loc : locations) {
            Business matched = existingBusinesses.stream()
                    .filter(b -> (loc.placeId() != null && loc.placeId().equals(b.getGooglePlaceId()))
                            || b.getName().equalsIgnoreCase(loc.name()))
                    .findFirst()
                    .orElse(null);

            if (matched == null) {
                matched = new Business();
                matched.setTenantId(tenant.getId());
                matched.setDefaultLanguageCode("en");
                matched.setDemo(false);
            }

            matched.setName(loc.name());
            matched.setCategory(loc.category());
            if (loc.description() != null) matched.setDescription(loc.description());
            matched.setAddress(loc.address());
            if (loc.city() != null) matched.setCity(loc.city());
            matched.setCountry(loc.country());
            if (loc.phone() != null) matched.setPhone(loc.phone());
            if (loc.website() != null) matched.setWebsite(loc.website());
            if (loc.placeId() != null) matched.setGooglePlaceId(loc.placeId());
            matched.setGoogleReviewUrl(loc.reviewUrl());
            matched.setOnboardingCompleted(true);
            matched = businessRepository.save(matched);

            ensureDefaultLanguages(tenant.getId(), matched.getId());
            ensureAtLeastOneQrCode(tenant.getId(), matched.getId());

            if (primaryBiz == null) primaryBiz = matched;
        }

        String token = jwtService.generateToken(user.getId(), tenant.getId(), user.getEmail(), member.getRole());
        UserProfileResponse profile = new UserProfileResponse(
                user.getId(), user.getEmail(), user.getFullName(), member.getRole(),
                tenant.getId(), tenant.getName(), tenant.isDemo()
        );
        return new AuthResponse(token, profile, true, primaryBiz != null ? primaryBiz.getId() : null);
    }

    private void ensureDefaultLanguages(UUID tenantId, UUID businessId) {
        if (!businessLanguageRepository.findAllByBusinessIdAndTenantId(businessId, tenantId).isEmpty()) return;
        for (Language lang : languageRepository.findAllByActiveTrueOrderByDisplayOrderAsc()) {
            BusinessLanguage bl = new BusinessLanguage();
            bl.setTenantId(tenantId);
            bl.setBusinessId(businessId);
            bl.setLanguageId(lang.getId());
            bl.setEnabled(true);
            bl.setDefault("en".equals(lang.getCode()));
            businessLanguageRepository.save(bl);
        }
    }

    private void ensureAtLeastOneQrCode(UUID tenantId, UUID businessId) {
        if (!qrCodeRepository.findAllByBusinessIdAndTenantIdOrderByCreatedAtDesc(businessId, tenantId).isEmpty()) return;
        QrCode qr = new QrCode();
        qr.setTenantId(tenantId);
        qr.setBusinessId(businessId);
        qr.setCode(generateUniqueQrCode());
        qr.setLabel("Main Counter Stand");
        qr.setLocationHint("Linked to Google Business Profile");
        qr.setDefaultLanguageCode("en");
        qr.setEnabled(true);
        qr.setScanCount(0);
        qrCodeRepository.save(qr);
    }

    private boolean isValidGoogleReviewUrl(String url) {
        String lower = url.toLowerCase(Locale.ROOT);
        return lower.contains("google.")
                || lower.contains("g.page")
                || lower.contains("goo.gl/maps")
                || lower.contains("maps.app.goo.gl");
    }

    private String generateSlug(String input) {
        String normalized = Normalizer.normalize(input, Normalizer.Form.NFD)
                .replaceAll("[^\\p{ASCII}]", "")
                .toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("^-|-$", "");
        if (normalized.isBlank()) normalized = "gbp-workspace";
        if (normalized.length() > 80) normalized = normalized.substring(0, 80);
        return normalized + "-" + UUID.randomUUID().toString().substring(0, 6);
    }

    private String generateUniqueQrCode() {
        for (int i = 0; i < 20; i++) {
            StringBuilder sb = new StringBuilder("QR");
            for (int j = 0; j < 6; j++) sb.append(QR_CHARS.charAt(RNG.nextInt(QR_CHARS.length())));
            String code = sb.toString();
            if (!qrCodeRepository.existsByCode(code)) return code;
        }
        return "QR" + UUID.randomUUID().toString().replace("-", "").substring(0, 8).toUpperCase();
    }

    private String enc(String v) {
        return URLEncoder.encode(v, StandardCharsets.UTF_8);
    }

    private String trimOrNull(String v) {
        return (v == null || v.isBlank()) ? null : v.trim();
    }

    private record GbpLocation(
            String name,
            String category,
            String description,
            String address,
            String city,
            String country,
            String phone,
            String website,
            String placeId,
            String reviewUrl
    ) {}

    private record GbpFetchResult(
            boolean hasBusinessAccount,
            String errorMessage,
            List<GbpLocation> locations
    ) {
        static GbpFetchResult rejected(String msg) {
            return new GbpFetchResult(false, msg, List.of());
        }
    }
}
