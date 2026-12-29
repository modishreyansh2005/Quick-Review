package com.quickreview.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public class BusinessDtos {
    public record BusinessRequest(
            @NotBlank(message = "Business name is required")
            @Size(max = 180)
            String name,
            @NotBlank(message = "Business category is required")
            @Size(max = 100)
            String category,
            @Size(max = 1000)
            String description,
            @NotBlank(message = "Address is required")
            @Size(max = 300)
            String address,
            @Size(max = 100)
            String city,
            @NotBlank(message = "Country is required")
            @Size(max = 100)
            String country,
            @Size(max = 40)
            String phone,
            @Size(max = 300)
            String website,
            @NotBlank(message = "Google Business Profile review URL is required")
            @Size(max = 500)
            String googleReviewUrl,
            @Size(max = 160)
            String googlePlaceId,
            String defaultLanguageCode,
            List<String> supportedLanguageCodes
    ) {}

    public record OnboardingRequest(
            @NotBlank(message = "Business name is required")
            @Size(max = 180)
            String name,
            @NotBlank(message = "Business category is required")
            @Size(max = 100)
            String category,
            @Size(max = 1000)
            String description,
            @NotBlank(message = "Address is required")
            @Size(max = 300)
            String address,
            @Size(max = 100)
            String city,
            @NotBlank(message = "Country is required")
            @Size(max = 100)
            String country,
            @Size(max = 40)
            String phone,
            @Size(max = 300)
            String website,
            @NotBlank(message = "Google Business Profile review URL is required")
            @Size(max = 500)
            String googleReviewUrl,
            @Size(max = 160)
            String googlePlaceId,
            String defaultLanguageCode,
            List<String> supportedLanguageCodes,
            List<ServiceDtos.ServiceRequest> initialServices
    ) {}

    public record BusinessResponse(
            UUID id,
            String name,
            String category,
            String description,
            String address,
            String city,
            String country,
            String phone,
            String website,
            String googleReviewUrl,
            String googlePlaceId,
            String defaultLanguageCode,
            List<String> supportedLanguageCodes,
            boolean onboardingCompleted,
            boolean isDemo,
            Instant createdAt,
            Instant updatedAt
    ) {}
}
