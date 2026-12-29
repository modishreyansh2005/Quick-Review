package com.quickreview.dto;

import java.util.UUID;

public class LanguageDtos {
    public record BusinessLanguageResponse(
            UUID languageId,
            String code,
            String name,
            String nativeName,
            String direction,
            boolean enabled,
            boolean isDefault,
            int displayOrder
    ) {}

    public record UpdateBusinessLanguageRequest(
            boolean enabled,
            boolean isDefault
    ) {}
}
