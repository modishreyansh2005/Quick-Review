package com.quickreview.repository;

import com.quickreview.entity.CustomerSession;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

public interface CustomerSessionRepository extends JpaRepository<CustomerSession, UUID> {
    Optional<CustomerSession> findBySessionToken(String sessionToken);
    long countByBusinessIdAndTenantIdAndCreatedAtGreaterThanEqual(UUID businessId, UUID tenantId, Instant since);
    long countByBusinessIdAndTenantId(UUID businessId, UUID tenantId);
}
