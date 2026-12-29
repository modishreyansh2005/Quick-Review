package com.quickreview.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.UUID;

public class ServiceDtos {
    public record ServiceRequest(
            @NotBlank(message = "Service name is required")
            @Size(max = 140)
            String name,
            @Size(max = 500)
            String description,
            @Size(max = 60)
            String categoryTag,
            Boolean enabled,
            Integer displayOrder
    ) {}

    public record ServiceResponse(
            UUID id,
            UUID businessId,
            String name,
            String description,
            String categoryTag,
            boolean enabled,
            int displayOrder,
            Instant createdAt,
            Instant updatedAt
    ) {}
}
