package com.quickreview.repository;

import com.quickreview.entity.CustomerFeedback;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface CustomerFeedbackRepository extends JpaRepository<CustomerFeedback, UUID> {
    Optional<CustomerFeedback> findByIdAndBusinessId(UUID id, UUID businessId);
    List<CustomerFeedback> findAllByBusinessIdAndTenantIdAndCreatedAtGreaterThanEqualOrderByCreatedAtDesc(UUID businessId, UUID tenantId, Instant since);
    List<CustomerFeedback> findAllByBusinessIdAndTenantIdOrderByCreatedAtDesc(UUID businessId, UUID tenantId);
    long countByBusinessIdAndTenantIdAndCreatedAtGreaterThanEqual(UUID businessId, UUID tenantId, Instant since);
    boolean existsByBusinessIdAndTenantIdAndDemoTrue(UUID businessId, UUID tenantId);
}
