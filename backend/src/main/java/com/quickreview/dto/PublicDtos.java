package com.quickreview.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.UUID;

public class PublicDtos {
    public record PublicServiceItem(UUID id, String name, String description, String categoryTag) {}
    public record PublicLanguageItem(String code, String name, String nativeName) {}

    public record PublicQrExperienceResponse(
            UUID qrCodeId,
            String qrCode,
            String qrLabel,
            boolean enabled,
            UUID businessId,
            String businessName,
            String businessCategory,
            String businessDescription,
            String address,
            String city,
            String country,
            String googleReviewUrl,
            String defaultLanguageCode,
            UUID defaultServiceId,
            List<PublicLanguageItem> languages,
            List<PublicServiceItem> services,
            String aiProviderMode
    ) {}

    public record ScanRequest(
            String sessionToken,
            String languageCode
    ) {}

    public record ScanResponse(
            String sessionToken,
            UUID sessionId,
            int scanCount
    ) {}

    public record GenerateDraftsRequest(
            String sessionToken,
            UUID serviceId,
            @NotBlank(message = "Please choose a language")
            String languageCode,
            @Size(max = 1800)
            String feedbackText,
            List<String> highlights,
            Integer variant
    ) {}

    public record AiDraftItem(
            UUID id,
            String tone,
            String text,
            String provider,
            String model
    ) {}

    public record GenerateDraftsResponse(
            UUID feedbackId,
            String provider,
            String model,
            boolean usedFallback,
            List<AiDraftItem> drafts
    ) {}

    public record SelectReviewRequest(
            UUID feedbackId,
            String sessionToken,
            String selectedTone,
            @Size(max = 2000)
            String finalReviewText,
            @Min(1) @Max(5)
            Integer customerRating,
            String languageCode
    ) {}

    public record TrackEventRequest(
            String sessionToken,
            UUID feedbackId,
            String languageCode,
            String metadata
    ) {}

    public record ClickResponse(
            UUID clickId,
            String destinationUrl
    ) {}
}
