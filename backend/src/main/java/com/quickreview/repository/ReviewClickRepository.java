package com.quickreview.repository;

import com.quickreview.entity.ReviewClick;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.Instant;
import java.util.UUID;

public interface ReviewClickRepository extends JpaRepository<ReviewClick, UUID> {
    long countByBusinessIdAndTenantIdAndCreatedAtGreaterThanEqual(UUID businessId, UUID tenantId, Instant since);
}
