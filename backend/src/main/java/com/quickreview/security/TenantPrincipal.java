package com.quickreview.security;

import java.util.UUID;

public record TenantPrincipal(
        UUID userId,
        UUID tenantId,
        String email,
        String fullName,
        String role
) {}
