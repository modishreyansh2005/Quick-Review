package com.quickreview.repository;

import com.quickreview.entity.GoogleReview;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface GoogleReviewRepository extends JpaRepository<GoogleReview, UUID> {
    List<GoogleReview> findAllByBusinessIdAndTenantIdOrderByReviewDateDesc(UUID businessId, UUID tenantId);
    Optional<GoogleReview> findByIdAndTenantId(UUID id, UUID tenantId);
    boolean existsByBusinessIdAndExternalReviewId(UUID businessId, String externalReviewId);
    long countByBusinessIdAndTenantId(UUID businessId, UUID tenantId);
}
