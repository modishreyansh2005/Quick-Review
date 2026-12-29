package com.quickreview.repository;

import com.quickreview.entity.QrCode;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface QrCodeRepository extends JpaRepository<QrCode, UUID> {
    List<QrCode> findAllByBusinessIdAndTenantIdOrderByCreatedAtDesc(UUID businessId, UUID tenantId);
    List<QrCode> findAllByTenantIdOrderByCreatedAtDesc(UUID tenantId);
    Optional<QrCode> findByIdAndTenantId(UUID id, UUID tenantId);
    Optional<QrCode> findByCode(String code);
    boolean existsByCode(String code);
}
