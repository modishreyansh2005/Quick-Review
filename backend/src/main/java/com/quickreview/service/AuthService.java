package com.quickreview.service;

import com.quickreview.dto.AuthDtos.*;
import com.quickreview.entity.Business;
import com.quickreview.entity.Tenant;
import com.quickreview.entity.TenantMember;
import com.quickreview.entity.User;
import com.quickreview.exception.ApiException;
import com.quickreview.repository.BusinessRepository;
import com.quickreview.repository.TenantMemberRepository;
import com.quickreview.repository.TenantRepository;
import com.quickreview.repository.UserRepository;
import com.quickreview.security.CurrentTenant;
import com.quickreview.security.JwtService;
import com.quickreview.security.TenantPrincipal;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.text.Normalizer;
import java.util.Locale;
import java.util.UUID;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final TenantRepository tenantRepository;
    private final TenantMemberRepository tenantMemberRepository;
    private final BusinessRepository businessRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final CurrentTenant currentTenant;

    public AuthService(
            UserRepository userRepository,
            TenantRepository tenantRepository,
            TenantMemberRepository tenantMemberRepository,
            BusinessRepository businessRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            CurrentTenant currentTenant
    ) {
        this.userRepository = userRepository;
        this.tenantRepository = tenantRepository;
        this.tenantMemberRepository = tenantMemberRepository;
        this.businessRepository = businessRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.currentTenant = currentTenant;
    }

    @Transactional
    public AuthResponse register(RegisterRequest req) {
        String email = req.email().trim().toLowerCase(Locale.ROOT);
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new ApiException(HttpStatus.CONFLICT, "An account with this email already exists.");
        }

        String workspaceName = (req.workspaceName() != null && !req.workspaceName().isBlank())
                ? req.workspaceName().trim()
                : req.fullName().trim() + "'s Workspace";

        Tenant tenant = new Tenant();
        tenant.setName(workspaceName);
        tenant.setSlug(generateUniqueSlug(workspaceName));
        tenant.setPlan("MVP");
        tenant.setDemo(false);
        tenant = tenantRepository.save(tenant);

        User user = new User();
        user.setEmail(email);
        user.setFullName(req.fullName().trim());
        user.setPasswordHash(passwordEncoder.encode(req.password()));
        user.setRole("OWNER");
        user.setActive(true);
        user = userRepository.save(user);

        TenantMember member = new TenantMember();
        member.setTenantId(tenant.getId());
        member.setUserId(user.getId());
        member.setRole("OWNER");
        tenantMemberRepository.save(member);

        String token = jwtService.generateToken(user.getId(), tenant.getId(), user.getEmail(), member.getRole());
        UserProfileResponse profile = new UserProfileResponse(
                user.getId(), user.getEmail(), user.getFullName(), member.getRole(),
                tenant.getId(), tenant.getName(), tenant.isDemo()
        );
        return new AuthResponse(token, profile, false, null);
    }

    public AuthResponse login(LoginRequest req) {
        String email = req.email().trim().toLowerCase(Locale.ROOT);
        User user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Invalid email or password."));

        if (!passwordEncoder.matches(req.password(), user.getPasswordHash())) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Invalid email or password.");
        }

        TenantMember member = tenantMemberRepository.findFirstByUserIdOrderByCreatedAtAsc(user.getId())
                .orElseThrow(() -> new ApiException(HttpStatus.FORBIDDEN, "No workspace found for this account."));

        Tenant tenant = tenantRepository.findById(member.getTenantId())
                .orElseThrow(() -> new ApiException(HttpStatus.FORBIDDEN, "Workspace not found."));

        Business primaryBusiness = businessRepository.findFirstByTenantIdOrderByCreatedAtAsc(tenant.getId()).orElse(null);
        boolean onboarded = primaryBusiness != null && primaryBusiness.isOnboardingCompleted();

        String token = jwtService.generateToken(user.getId(), tenant.getId(), user.getEmail(), member.getRole());
        UserProfileResponse profile = new UserProfileResponse(
                user.getId(), user.getEmail(), user.getFullName(), member.getRole(),
                tenant.getId(), tenant.getName(), tenant.isDemo()
        );
        return new AuthResponse(token, profile, onboarded, primaryBusiness != null ? primaryBusiness.getId() : null);
    }

    public UserProfileResponse getCurrentProfile() {
        TenantPrincipal principal = currentTenant.get();
        User user = userRepository.findById(principal.userId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "User not found."));
        Tenant tenant = tenantRepository.findById(principal.tenantId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Workspace not found."));
        return new UserProfileResponse(
                user.getId(), user.getEmail(), user.getFullName(), principal.role(),
                tenant.getId(), tenant.getName(), tenant.isDemo()
        );
    }

    @Transactional
    public UserProfileResponse updateProfile(UpdateProfileRequest req) {
        TenantPrincipal principal = currentTenant.get();
        User user = userRepository.findById(principal.userId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "User not found."));
        user.setFullName(req.fullName().trim());
        userRepository.save(user);
        return getCurrentProfile();
    }

    @Transactional
    public void changePassword(ChangePasswordRequest req) {
        TenantPrincipal principal = currentTenant.get();
        User user = userRepository.findById(principal.userId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "User not found."));
        if (!passwordEncoder.matches(req.currentPassword(), user.getPasswordHash())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Current password is incorrect.");
        }
        user.setPasswordHash(passwordEncoder.encode(req.newPassword()));
        userRepository.save(user);
    }

    private String generateUniqueSlug(String input) {
        String normalized = Normalizer.normalize(input, Normalizer.Form.NFD)
                .replaceAll("[^\\p{ASCII}]", "")
                .toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("^-|-$", "");
        if (normalized.isBlank()) normalized = "workspace";
        if (normalized.length() > 80) normalized = normalized.substring(0, 80);
        String suffix = UUID.randomUUID().toString().substring(0, 6);
        return normalized + "-" + suffix;
    }
}
