package com.quickreview.repository;

import com.quickreview.entity.BusinessLanguage;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface BusinessLanguageRepository extends JpaRepository<BusinessLanguage, UUID> {
    List<BusinessLanguage> findAllByBusinessIdAndTenantId(UUID businessId, UUID tenantId);
    List<BusinessLanguage> findAllByBusinessIdAndEnabledTrue(UUID businessId);
    Optional<BusinessLanguage> findByBusinessIdAndLanguageIdAndTenantId(UUID businessId, UUID languageId, UUID tenantId);
}
