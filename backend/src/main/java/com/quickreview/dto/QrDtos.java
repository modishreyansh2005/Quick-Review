package com.quickreview.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.UUID;

public class QrDtos {
    public record CreateQrRequest(
            UUID businessId,
            @NotBlank(message = "QR label is required")
            @Size(max = 140)
            String label,
            @Size(max = 180)
            String locationHint,
            String defaultLanguageCode,
            UUID defaultServiceId
    ) {}

    public record UpdateQrRequest(
            @Size(max = 140)
            String label,
            @Size(max = 180)
            String locationHint,
            String defaultLanguageCode,
            UUID defaultServiceId,
            Boolean enabled
    ) {}

    public record QrResponse(
            UUID id,
            UUID businessId,
            String businessName,
            String code,
            String label,
            String locationHint,
            String defaultLanguageCode,
            UUID defaultServiceId,
            String defaultServiceName,
            boolean enabled,
            int scanCount,
            String destinationUrl,
            Instant createdAt,
            Instant updatedAt
    ) {}
}
