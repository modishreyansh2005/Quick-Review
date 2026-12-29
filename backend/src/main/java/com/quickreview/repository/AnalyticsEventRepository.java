package com.quickreview.repository;

import com.quickreview.entity.AnalyticsEvent;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public interface AnalyticsEventRepository extends JpaRepository<AnalyticsEvent, UUID> {
    List<AnalyticsEvent> findAllByBusinessIdAndTenantIdAndCreatedAtGreaterThanEqualOrderByCreatedAtDesc(UUID businessId, UUID tenantId, Instant since);
    List<AnalyticsEvent> findTop25ByBusinessIdAndTenantIdOrderByCreatedAtDesc(UUID businessId, UUID tenantId);
    long countByBusinessIdAndTenantIdAndEventTypeAndCreatedAtGreaterThanEqual(UUID businessId, UUID tenantId, String eventType, Instant since);
    boolean existsByBusinessIdAndTenantIdAndDemoTrue(UUID businessId, UUID tenantId);
}
