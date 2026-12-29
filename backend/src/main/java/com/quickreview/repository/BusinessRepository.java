package com.quickreview.repository;

import com.quickreview.entity.Business;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface BusinessRepository extends JpaRepository<Business, UUID> {
    List<Business> findAllByTenantIdOrderByCreatedAtAsc(UUID tenantId);
    Optional<Business> findByIdAndTenantId(UUID id, UUID tenantId);
    Optional<Business> findFirstByTenantIdOrderByCreatedAtAsc(UUID tenantId);
}
