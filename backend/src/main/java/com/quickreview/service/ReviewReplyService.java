package com.quickreview.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.quickreview.dto.ReviewDtos.*;
import com.quickreview.entity.AutoReplySetting;
import com.quickreview.entity.Business;
import com.quickreview.entity.GoogleReview;
import com.quickreview.exception.ApiException;
import com.quickreview.repository.AutoReplySettingRepository;
import com.quickreview.repository.GoogleReviewRepository;
import com.quickreview.security.CurrentTenant;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.*;

@Service
public class ReviewReplyService {

    private static final Logger log = LoggerFactory.getLogger(ReviewReplyService.class);

    private final BusinessManagementService businessService;
    private final GoogleReviewRepository reviewRepository;
    private final AutoReplySettingRepository settingRepository;
    private final CurrentTenant currentTenant;
    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;

    private final String openAiKey;
    private final String openAiModel;
    private final String openAiBaseUrl;

    public ReviewReplyService(
            BusinessManagementService businessService,
            GoogleReviewRepository reviewRepository,
            AutoReplySettingRepository settingRepository,
            CurrentTenant currentTenant,
            ObjectMapper objectMapper,
            @Value("${app.openai.api-key:}") String openAiKey,
            @Value("${app.openai.model:gpt-4o-mini}") String openAiModel,
            @Value("${app.openai.base-url:https://api.openai.com/v1}") String openAiBaseUrl
    ) {
        this.businessService = businessService;
        this.reviewRepository = reviewRepository;
        this.settingRepository = settingRepository;
        this.currentTenant = currentTenant;
        this.objectMapper = objectMapper;
        this.openAiKey = openAiKey != null ? openAiKey.trim() : "";
        this.openAiModel = openAiModel != null && !openAiModel.isBlank() ? openAiModel.trim() : "gpt-4o-mini";
        this.openAiBaseUrl = openAiBaseUrl != null ? openAiBaseUrl.replaceAll("/+$", "") : "https://api.openai.com/v1";
        this.httpClient = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();
    }

    public ReviewsInboxResponse getInbox(UUID businessId) {
        Business biz = businessService.requireBusiness(businessId);
        UUID tenantId = currentTenant.get().tenantId();

        AutoReplySetting setting = getOrCreateSetting(tenantId, biz);
        List<GoogleReview> reviews = reviewRepository
                .findAllByBusinessIdAndTenantIdOrderByReviewDateDesc(biz.getId(), tenantId);

        int repliedCount = (int) reviews.stream()
                .filter(r -> "AUTO_REPLIED".equals(r.getReplyStatus()) || "PUBLISHED".equals(r.getReplyStatus()))
                .count();
        int pendingCount = reviews.size() - repliedCount;
        double avgRating = reviews.isEmpty() ? 0.0
                : Math.round(reviews.stream().mapToInt(GoogleReview::getStarRating).average().orElse(0.0) * 10.0) / 10.0;
        boolean includesDemo = reviews.stream().anyMatch(GoogleReview::isDemo);

        return new ReviewsInboxResponse(
                toSettingResponse(setting),
                reviews.size(),
                repliedCount,
                pendingCount,
                avgRating,
                openAiKey.isBlank() ? "MOCK_FALLBACK" : "OPENAI",
                includesDemo,
                reviews.stream().map(this::toReviewResponse).toList()
        );
    }

    @Transactional
    public AutoReplySettingResponse updateSettings(UUID businessId, UpdateAutoReplySettingRequest req) {
        Business biz = businessService.requireBusiness(businessId);
        UUID tenantId = currentTenant.get().tenantId();
        AutoReplySetting setting = getOrCreateSetting(tenantId, biz);

        setting.setEnabled(req.enabled());
        setting.setReplyTone(normalizeTone(req.replyTone()));
        setting.setReplyMode(normalizeMode(req.replyMode()));
        setting.setSignature(req.signature() != null && !req.signature().isBlank() ? req.signature().trim() : null);

        return toSettingResponse(settingRepository.save(setting));
    }

    /**
     * Fetches newly posted Google Business Profile reviews (uses live demo sync stream when
     * direct GBP OAuth review polling credentials are not configured) and automatically generates
     * & publishes AI replies according to the business's auto-reply rules.
     */
    @Transactional
    public SyncReviewsResponse syncAndAutoReply(UUID businessId) {
        Business biz = businessService.requireBusiness(businessId);
        UUID tenantId = currentTenant.get().tenantId();
        AutoReplySetting setting = getOrCreateSetting(tenantId, biz);

        int fetched = 0;
        int autoReplied = 0;

        // Fetch one new incoming review in MVP demo sync mode so the owner can test live auto-reply!
        long existingCount = reviewRepository.countByBusinessIdAndTenantId(biz.getId(), tenantId);
        String extId = "gbp_sync_" + (existingCount + 1) + "_" + System.currentTimeMillis() / 10000;
        if (!reviewRepository.existsByBusinessIdAndExternalReviewId(biz.getId(), extId)) {
            GoogleReview sample = buildIncomingSampleReview(tenantId, biz.getId(), extId, (int) existingCount);
            sample = reviewRepository.save(sample);
            fetched++;

            if (setting.isEnabled() && shouldAutoPublish(setting, sample.getStarRating())) {
                ReplyResult reply = generateReply(biz.getName(), sample, setting);
                sample.setAiReplyText(reply.text());
                sample.setReplyProvider(reply.provider());
                sample.setReplyStatus("AUTO_REPLIED");
                sample.setRepliedAt(Instant.now());
                reviewRepository.save(sample);
                autoReplied++;
            } else {
                ReplyResult draft = generateReply(biz.getName(), sample, setting);
                sample.setAiReplyText(draft.text());
                sample.setReplyProvider(draft.provider());
                sample.setReplyStatus("DRAFT");
                reviewRepository.save(sample);
            }
        }

        // Also auto-reply any existing PENDING / DRAFT reviews matching rules when auto-reply is ON
        if (setting.isEnabled()) {
            List<GoogleReview> all = reviewRepository
                    .findAllByBusinessIdAndTenantIdOrderByReviewDateDesc(biz.getId(), tenantId);
            for (GoogleReview rev : all) {
                if ("PENDING".equals(rev.getReplyStatus()) || "DRAFT".equals(rev.getReplyStatus())) {
                    if (shouldAutoPublish(setting, rev.getStarRating())) {
                        ReplyResult reply = generateReply(biz.getName(), rev, setting);
                        rev.setAiReplyText(reply.text());
                        rev.setReplyProvider(reply.provider());
                        rev.setReplyStatus("AUTO_REPLIED");
                        rev.setRepliedAt(Instant.now());
                        reviewRepository.save(rev);
                        autoReplied++;
                    }
                }
            }
        }

        List<GoogleReviewResponse> updated = reviewRepository
                .findAllByBusinessIdAndTenantIdOrderByReviewDateDesc(biz.getId(), tenantId)
                .stream()
                .map(this::toReviewResponse)
                .toList();

        return new SyncReviewsResponse(fetched, autoReplied, "DEMO_GBP_SYNC", updated);
    }

    @Transactional
    public GoogleReviewResponse regenerateReply(UUID businessId, UUID reviewId) {
        Business biz = businessService.requireBusiness(businessId);
        UUID tenantId = currentTenant.get().tenantId();
        AutoReplySetting setting = getOrCreateSetting(tenantId, biz);

        GoogleReview rev = reviewRepository.findByIdAndTenantId(reviewId, tenantId)
                .filter(r -> r.getBusinessId().equals(biz.getId()))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Review not found."));

        ReplyResult reply = generateReply(biz.getName(), rev, setting);
        rev.setAiReplyText(reply.text());
        rev.setReplyProvider(reply.provider());
        if (!"PUBLISHED".equals(rev.getReplyStatus()) && !"AUTO_REPLIED".equals(rev.getReplyStatus())) {
            rev.setReplyStatus("DRAFT");
        }
        return toReviewResponse(reviewRepository.save(rev));
    }

    @Transactional
    public GoogleReviewResponse saveOrPublishReply(UUID businessId, UUID reviewId, UpdateReplyRequest req) {
        Business biz = businessService.requireBusiness(businessId);
        UUID tenantId = currentTenant.get().tenantId();

        GoogleReview rev = reviewRepository.findByIdAndTenantId(reviewId, tenantId)
                .filter(r -> r.getBusinessId().equals(biz.getId()))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Review not found."));

        rev.setAiReplyText(req.replyText().trim());
        if (req.publish()) {
            rev.setReplyStatus("PUBLISHED");
            rev.setRepliedAt(Instant.now());
        } else {
            rev.setReplyStatus("DRAFT");
        }
        return toReviewResponse(reviewRepository.save(rev));
    }

    public ReplyResult generateReply(String businessName, GoogleReview review, AutoReplySetting setting) {
        String lang = normalizeLang(review.getLanguageCode());
        String tone = normalizeTone(setting.getReplyTone());
        String sig = setting.getSignature() != null && !setting.getSignature().isBlank()
                ? " — " + setting.getSignature().trim()
                : "";

        if (!openAiKey.isBlank()) {
            try {
                String aiText = callOpenAiForReply(businessName, review, lang, tone, sig);
                if (aiText != null && !aiText.isBlank()) {
                    return new ReplyResult(aiText, "OPENAI");
                }
            } catch (Exception ex) {
                log.warn("OpenAI auto-reply failed, using multilingual fallback: {}", ex.getMessage());
            }
        }
        return new ReplyResult(buildSmartMockReply(businessName, review, lang, tone, sig), "MOCK_FALLBACK");
    }

    private String callOpenAiForReply(String businessName, GoogleReview review, String lang, String tone, String sig) throws Exception {
        String langName = switch (lang) {
            case "hi" -> "Hindi (Devanagari script)";
            case "gu" -> "Gujarati (Gujarati script)";
            default -> "English";
        };
        String systemPrompt = """
                You write polite, genuine Google Business Profile owner replies in %s.
                Tone: %s.
                Keep it concise (2-3 sentences). Personalize with the reviewer's name if provided.
                If the rating is 1-3 stars, acknowledge their concern sincerely and invite them to reach out directly — never argue or be defensive.
                Do not invent discounts or promises not authorized.
                Return ONLY the reply text.
                """.formatted(langName, tone);

        String userPrompt = "Business: " + businessName
                + "\nReviewer: " + review.getReviewerName()
                + "\nRating: " + review.getStarRating() + "/5"
                + "\nReview: " + (review.getReviewComment() != null ? review.getReviewComment() : "(star rating only)")
                + (!sig.isBlank() ? "\nSignature to append at the end:" + sig : "");

        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("model", openAiModel);
        payload.put("temperature", 0.6);
        payload.put("messages", List.of(
                Map.of("role", "system", "content", systemPrompt),
                Map.of("role", "user", "content", userPrompt)
        ));

        HttpRequest req = HttpRequest.newBuilder()
                .uri(URI.create(openAiBaseUrl + "/chat/completions"))
                .timeout(Duration.ofSeconds(18))
                .header("Authorization", "Bearer " + openAiKey)
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(objectMapper.writeValueAsString(payload)))
                .build();

        HttpResponse<String> res = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
        if (res.statusCode() < 200 || res.statusCode() >= 300) {
            throw new RuntimeException("OpenAI HTTP " + res.statusCode());
        }
        JsonNode root = objectMapper.readTree(res.body());
        return root.path("choices").path(0).path("message").path("content").asText("").trim();
    }

    private String buildSmartMockReply(String businessName, GoogleReview r, String lang, String tone, String sig) {
        String name = r.getReviewerName().split(" ")[0];
        int stars = r.getStarRating();

        return switch (lang) {
            case "hi" -> {
                if (stars >= 4) {
                    yield ("concise".equals(tone)
                            ? "धन्यवाद " + name + "! आपकी प्रतिक्रिया हमारे लिए बहुत मूल्यवान है। फिर से आपका स्वागत है।"
                            : "आपकी शानदार समीक्षा के लिए बहुत-बहुत धन्यवाद, " + name + "! हमें खुशी है कि आपको " + businessName + " में अच्छा अनुभव मिला। जल्द ही फिर से आपकी सेवा करने की उम्मीद है।") + sig;
                } else {
                    yield "अपना ईमानदार फीडबैक साझा करने के लिए धन्यवाद, " + name + "। आपकी असुविधा के लिए हमें खेद है और हम अपनी सेवा को बेहतर बनाने के लिए इसे गंभीरता से लेंगे। अगली बार हमें बेहतर अनुभव देने का अवसर ज़रूर दें।" + sig;
                }
            }
            case "gu" -> {
                if (stars >= 4) {
                    yield ("concise".equals(tone)
                            ? "આભાર " + name + "! તમારો પ્રતિભાવ અમારા માટે ખૂબ મહત્વપૂર્ણ છે. ફરીથી પધારજો."
                            : "તમારા સુંદર રિવ્યૂ બદલ ખૂબ ખૂબ આભાર, " + name + "! અમને આનંદ છે કે " + businessName + " ખાતે તમારો અનુભવ સારો રહ્યો. જલ્દી જ ફરી તમારી સેવા કરવાની આશા છે.") + sig;
                } else {
                    yield "તમારો પ્રમાણિક પ્રતિભાવ શેર કરવા બદલ આભાર, " + name + ". તમને થયેલી અસુવિધા બદલ અમને દિલથી ખેદ છે. અમે આ બાબત પર ચોક્કસ સુધારો કરીશું. ફરી એકવાર અમને વધુ સારી સેવા આપવાની તક આપશો." + sig;
                }
            }
            default -> {
                if (stars >= 4) {
                    yield switch (tone) {
                        case "professional" -> "Thank you for your thoughtful review, " + name + ". We truly appreciate your support and are glad your visit to " + businessName + " met expectations. We look forward to welcoming you again." + sig;
                        case "concise" -> "Thanks so much for visiting " + businessName + ", " + name + "! We really appreciate your feedback and hope to see you again soon." + sig;
                        default -> "Thank you so much for taking the time to share this, " + name + "! We're delighted you had a great visit to " + businessName + " and can't wait to welcome you back." + sig;
                    };
                } else {
                    yield "Thank you for sharing your honest feedback, " + name + ". We're sorry your experience at " + businessName + " didn't fully meet expectations. We're reviewing this with our team so we can improve, and we'd appreciate another chance to serve you better." + sig;
                }
            }
        };
    }

    private GoogleReview buildIncomingSampleReview(UUID tenantId, UUID bizId, String extId, int idx) {
        String[][] pool = {
                {"Karan Mehta", "5", "Freshly brewed coffee and quick service right at the counter. Really enjoyed the calm atmosphere!", "en"},
                {"नेहा शर्मा", "4", "अच्छी जगह है और साफ-सफाई का ध्यान रखा गया है। सुबह के समय सेवा थोड़ी और तेज़ हो सकती है।", "hi"},
                {"ધ્રુવ પટેલ", "5", "સ્ટાફનો વ્યવહાર ખૂબ નમ્ર હતો અને કોફી સરસ હતી. ફરીથી ચોક્કસ આવીશ.", "gu"},
                {"Ananya Rao", "3", "Food quality was good, though weekend seating took about 15 minutes.", "en"}
        };
        String[] pick = pool[idx % pool.length];
        GoogleReview r = new GoogleReview();
        r.setTenantId(tenantId);
        r.setBusinessId(bizId);
        r.setExternalReviewId(extId);
        r.setReviewerName(pick[0]);
        r.setStarRating(Integer.parseInt(pick[1]));
        r.setReviewComment(pick[2]);
        r.setLanguageCode(pick[3]);
        r.setReviewDate(Instant.now().minus(5 + (idx % 30), ChronoUnit.MINUTES));
        r.setReplyStatus("PENDING");
        r.setDemo(true);
        return r;
    }

    private boolean shouldAutoPublish(AutoReplySetting setting, int starRating) {
        return switch (setting.getReplyMode()) {
            case "ALL" -> true;
            case "FOUR_PLUS_ONLY" -> starRating >= 4;
            default -> false; // MANUAL_APPROVAL
        };
    }

    private AutoReplySetting getOrCreateSetting(UUID tenantId, Business biz) {
        return settingRepository.findByBusinessIdAndTenantId(biz.getId(), tenantId)
                .orElseGet(() -> {
                    AutoReplySetting s = new AutoReplySetting();
                    s.setTenantId(tenantId);
                    s.setBusinessId(biz.getId());
                    s.setEnabled(true);
                    s.setReplyTone("warm");
                    s.setReplyMode("FOUR_PLUS_ONLY");
                    s.setSignature(biz.getName() + " Team");
                    return settingRepository.save(s);
                });
    }

    private String normalizeTone(String t) {
        if (t == null) return "warm";
        return switch (t.toLowerCase(Locale.ROOT)) {
            case "professional" -> "professional";
            case "concise" -> "concise";
            default -> "warm";
        };
    }

    private String normalizeMode(String m) {
        if (m == null) return "FOUR_PLUS_ONLY";
        return switch (m.toUpperCase(Locale.ROOT)) {
            case "ALL" -> "ALL";
            case "MANUAL_APPROVAL" -> "MANUAL_APPROVAL";
            default -> "FOUR_PLUS_ONLY";
        };
    }

    private String normalizeLang(String l) {
        if (l == null) return "en";
        return switch (l.toLowerCase(Locale.ROOT)) {
            case "hi" -> "hi";
            case "gu" -> "gu";
            default -> "en";
        };
    }

    private AutoReplySettingResponse toSettingResponse(AutoReplySetting s) {
        return new AutoReplySettingResponse(
                s.getId(), s.getBusinessId(), s.isEnabled(),
                s.getReplyTone(), s.getReplyMode(), s.getSignature(), s.getUpdatedAt()
        );
    }

    private GoogleReviewResponse toReviewResponse(GoogleReview r) {
        return new GoogleReviewResponse(
                r.getId(), r.getBusinessId(), r.getExternalReviewId(), r.getReviewerName(),
                r.getStarRating(), r.getReviewComment(), r.getLanguageCode(), r.getReviewDate(),
                r.getAiReplyText(), r.getReplyStatus(), r.getReplyProvider(), r.getRepliedAt(), r.isDemo()
        );
    }

    public record ReplyResult(String text, String provider) {}
}
