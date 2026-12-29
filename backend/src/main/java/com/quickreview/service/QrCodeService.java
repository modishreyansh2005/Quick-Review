package com.quickreview.service;

import com.quickreview.dto.QrDtos.*;
import com.quickreview.entity.Business;
import com.quickreview.entity.BusinessService;
import com.quickreview.entity.QrCode;
import com.quickreview.exception.ApiException;
import com.quickreview.repository.BusinessRepository;
import com.quickreview.repository.BusinessServiceRepository;
import com.quickreview.repository.QrCodeRepository;
import com.quickreview.security.CurrentTenant;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.util.List;
import java.util.UUID;

@Service
public class QrCodeService {

    private static final String CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final SecureRandom RANDOM = new SecureRandom();

    private final QrCodeRepository qrCodeRepository;
    private final BusinessRepository businessRepository;
    private final BusinessServiceRepository businessServiceRepository;
    private final CurrentTenant currentTenant;
    private final String frontendUrl;

    public QrCodeService(
            QrCodeRepository qrCodeRepository,
            BusinessRepository businessRepository,
            BusinessServiceRepository businessServiceRepository,
            CurrentTenant currentTenant,
            @Value("${app.frontend-url:http://localhost:5173}") String frontendUrl
    ) {
        this.qrCodeRepository = qrCodeRepository;
        this.businessRepository = businessRepository;
        this.businessServiceRepository = businessServiceRepository;
        this.currentTenant = currentTenant;
        this.frontendUrl = frontendUrl.replaceAll("/+$", "");
    }

    public List<QrResponse> listQrCodes(UUID businessId) {
        UUID tenantId = currentTenant.get().tenantId();
        List<QrCode> codes = (businessId != null)
                ? qrCodeRepository.findAllByBusinessIdAndTenantIdOrderByCreatedAtDesc(businessId, tenantId)
                : qrCodeRepository.findAllByTenantIdOrderByCreatedAtDesc(tenantId);
        return codes.stream().map(this::toResponse).toList();
    }

    @Transactional
    public QrResponse createQrCode(CreateQrRequest req) {
        UUID tenantId = currentTenant.get().tenantId();
        Business biz = (req.businessId() != null)
                ? businessRepository.findByIdAndTenantId(req.businessId(), tenantId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Business not found."))
                : businessRepository.findFirstByTenantIdOrderByCreatedAtAsc(tenantId)
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Please complete business onboarding first."));

        if (req.defaultServiceId() != null) {
            businessServiceRepository.findByIdAndTenantId(req.defaultServiceId(), tenantId)
                    .filter(s -> s.getBusinessId().equals(biz.getId()))
                    .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Selected default service does not belong to this business."));
        }

        QrCode qr = new QrCode();
        qr.setTenantId(tenantId);
        qr.setBusinessId(biz.getId());
        qr.setCode(generateUniqueCode());
        qr.setLabel(req.label().trim());
        qr.setLocationHint(req.locationHint() != null && !req.locationHint().isBlank() ? req.locationHint().trim() : null);
        qr.setDefaultLanguageCode(req.defaultLanguageCode() != null && !req.defaultLanguageCode().isBlank()
                ? req.defaultLanguageCode().trim().toLowerCase()
                : biz.getDefaultLanguageCode());
        qr.setDefaultServiceId(req.defaultServiceId());
        qr.setEnabled(true);
        qr.setScanCount(0);

        return toResponse(qrCodeRepository.save(qr));
    }

    @Transactional
    public QrResponse updateQrCode(UUID qrId, UpdateQrRequest req) {
        UUID tenantId = currentTenant.get().tenantId();
        QrCode qr = qrCodeRepository.findByIdAndTenantId(qrId, tenantId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "QR code not found."));

        if (req.label() != null && !req.label().isBlank()) qr.setLabel(req.label().trim());
        if (req.locationHint() != null) qr.setLocationHint(req.locationHint().isBlank() ? null : req.locationHint().trim());
        if (req.defaultLanguageCode() != null && !req.defaultLanguageCode().isBlank()) {
            qr.setDefaultLanguageCode(req.defaultLanguageCode().trim().toLowerCase());
        }
        if (req.defaultServiceId() != null) {
            qr.setDefaultServiceId(req.defaultServiceId());
        }
        if (req.enabled() != null) {
            qr.setEnabled(req.enabled());
        }
        return toResponse(qrCodeRepository.save(qr));
    }

    @Transactional
    public QrResponse toggleQrCode(UUID qrId, boolean enabled) {
        UUID tenantId = currentTenant.get().tenantId();
        QrCode qr = qrCodeRepository.findByIdAndTenantId(qrId, tenantId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "QR code not found."));
        qr.setEnabled(enabled);
        return toResponse(qrCodeRepository.save(qr));
    }

    @Transactional
    public void deleteQrCode(UUID qrId) {
        UUID tenantId = currentTenant.get().tenantId();
        QrCode qr = qrCodeRepository.findByIdAndTenantId(qrId, tenantId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "QR code not found."));
        qrCodeRepository.delete(qr);
    }

    private QrResponse toResponse(QrCode qr) {
        String bizName = businessRepository.findById(qr.getBusinessId()).map(Business::getName).orElse("Business");
        String serviceName = qr.getDefaultServiceId() != null
                ? businessServiceRepository.findById(qr.getDefaultServiceId()).map(BusinessService::getName).orElse(null)
                : null;
        return new QrResponse(
                qr.getId(), qr.getBusinessId(), bizName, qr.getCode(), qr.getLabel(),
                qr.getLocationHint(), qr.getDefaultLanguageCode(), qr.getDefaultServiceId(),
                serviceName, qr.isEnabled(), qr.getScanCount(),
                frontendUrl + "/r/" + qr.getCode(),
                qr.getCreatedAt(), qr.getUpdatedAt()
        );
    }

    private String generateUniqueCode() {
        for (int attempt = 0; attempt < 20; attempt++) {
            StringBuilder sb = new StringBuilder("QR");
            for (int i = 0; i < 6; i++) {
                sb.append(CODE_CHARS.charAt(RANDOM.nextInt(CODE_CHARS.length())));
            }
            String candidate = sb.toString();
            if (!qrCodeRepository.existsByCode(candidate)) {
                return candidate;
            }
        }
        return "QR" + UUID.randomUUID().toString().replace("-", "").substring(0, 8).toUpperCase();
    }
}
