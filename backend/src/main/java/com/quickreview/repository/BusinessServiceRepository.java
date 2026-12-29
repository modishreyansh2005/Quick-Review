package com.quickreview.repository;

import com.quickreview.entity.BusinessService;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface BusinessServiceRepository extends JpaRepository<BusinessService, UUID> {
    List<BusinessService> findAllByBusinessIdAndTenantIdOrderByDisplayOrderAscCreatedAtAsc(UUID businessId, UUID tenantId);
    List<BusinessService> findAllByBusinessIdAndEnabledTrueOrderByDisplayOrderAscCreatedAtAsc(UUID businessId);
    Optional<BusinessService> findByIdAndTenantId(UUID id, UUID tenantId);
}
