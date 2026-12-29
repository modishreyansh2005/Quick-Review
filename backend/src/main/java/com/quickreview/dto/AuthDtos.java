package com.quickreview.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.UUID;

public class AuthDtos {
    public record RegisterRequest(
            @NotBlank(message = "Full name is required")
            @Size(min = 2, max = 120, message = "Full name must be between 2 and 120 characters")
            String fullName,
            @NotBlank(message = "Email is required")
            @Email(message = "Please enter a valid email address")
            String email,
            @NotBlank(message = "Password is required")
            @Size(min = 8, max = 100, message = "Password must be at least 8 characters")
            String password,
            @Size(max = 160)
            String workspaceName
    ) {}

    public record LoginRequest(
            @NotBlank(message = "Email is required")
            @Email(message = "Please enter a valid email address")
            String email,
            @NotBlank(message = "Password is required")
            String password
    ) {}

    public record UpdateProfileRequest(
            @NotBlank(message = "Full name is required")
            @Size(min = 2, max = 120)
            String fullName
    ) {}

    public record ChangePasswordRequest(
            @NotBlank(message = "Current password is required")
            String currentPassword,
            @NotBlank(message = "New password is required")
            @Size(min = 8, max = 100, message = "New password must be at least 8 characters")
            String newPassword
    ) {}

    public record UserProfileResponse(
            UUID id,
            String email,
            String fullName,
            String role,
            UUID tenantId,
            String tenantName,
            boolean isDemoTenant
    ) {}

    public record AuthResponse(
            String token,
            UserProfileResponse user,
            boolean hasCompletedOnboarding,
            UUID primaryBusinessId
    ) {}

    public record GoogleAuthStatusResponse(
            boolean oauthConfigured,
            String authorizationUrl,
            String scopes
    ) {}

    public record GoogleBusinessConnectRequest(
            @NotBlank(message = "Google account email is required")
            @Email(message = "Please enter a valid Google email address")
            String email,
            @NotBlank(message = "Full name is required")
            @Size(min = 2, max = 120)
            String fullName,
            @NotBlank(message = "Google Business Profile name is required")
            @Size(min = 2, max = 180)
            String businessName,
            @Size(max = 100)
            String category,
            @Size(max = 300)
            String address,
            @Size(max = 100)
            String city,
            @Size(max = 100)
            String country,
            @Size(max = 500)
            String googleReviewUrl,
            @Size(max = 160)
            String googlePlaceId
    ) {}
}
