package com.quickreview.repository;

import com.quickreview.entity.AutoReplySetting;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;
import java.util.UUID;

public interface AutoReplySettingRepository extends JpaRepository<AutoReplySetting, UUID> {
    Optional<AutoReplySetting> findByBusinessIdAndTenantId(UUID businessId, UUID tenantId);
}
