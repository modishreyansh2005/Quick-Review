package com.quickreview.repository;

import com.quickreview.entity.AiDraft;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public interface AiDraftRepository extends JpaRepository<AiDraft, UUID> {
    List<AiDraft> findAllByFeedbackIdOrderByCreatedAtAsc(UUID feedbackId);
    long countByBusinessIdAndTenantIdAndCreatedAtGreaterThanEqual(UUID businessId, UUID tenantId, Instant since);
}
