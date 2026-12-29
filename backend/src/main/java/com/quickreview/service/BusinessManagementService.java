package com.quickreview.service;

import com.quickreview.dto.BusinessDtos.*;
import com.quickreview.dto.LanguageDtos.*;
import com.quickreview.dto.ServiceDtos.*;
import com.quickreview.entity.Business;
import com.quickreview.entity.BusinessLanguage;
import com.quickreview.entity.BusinessService;
import com.quickreview.entity.Language;
import com.quickreview.exception.ApiException;
import com.quickreview.repository.BusinessLanguageRepository;
import com.quickreview.repository.BusinessRepository;
import com.quickreview.repository.BusinessServiceRepository;
import com.quickreview.repository.LanguageRepository;
import com.quickreview.security.CurrentTenant;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

@Service
public class BusinessManagementService {

    private final BusinessRepository businessRepository;
    private final LanguageRepository languageRepository;
    private final BusinessLanguageRepository businessLanguageRepository;
    private final BusinessServiceRepository businessServiceRepository;
    private final CurrentTenant currentTenant;

    public BusinessManagementService(
            BusinessRepository businessRepository,
            LanguageRepository languageRepository,
            BusinessLanguageRepository businessLanguageRepository,
            BusinessServiceRepository businessServiceRepository,
            CurrentTenant currentTenant
    ) {
        this.businessRepository = businessRepository;
        this.languageRepository = languageRepository;
        this.businessLanguageRepository = businessLanguageRepository;
        this.businessServiceRepository = businessServiceRepository;
        this.currentTenant = currentTenant;
    }

    public List<BusinessResponse> listBusinesses() {
        UUID tenantId = currentTenant.get().tenantId();
        return businessRepository.findAllByTenantIdOrderByCreatedAtAsc(tenantId)
                .stream()
                .map(this::toBusinessResponse)
                .toList();
    }

    public BusinessResponse getBusiness(UUID businessId) {
        Business biz = requireBusiness(businessId);
        return toBusinessResponse(biz);
    }

    @Transactional
    public BusinessResponse completeOnboarding(OnboardingRequest req) {
        UUID tenantId = currentTenant.get().tenantId();
        Business biz = businessRepository.findFirstByTenantIdOrderByCreatedAtAsc(tenantId).orElse(new Business());
        biz.setTenantId(tenantId);
        biz.setName(req.name().trim());
        biz.setCategory(req.category().trim());
        biz.setDescription(trimOrNull(req.description()));
        biz.setAddress(req.address().trim());
        biz.setCity(trimOrNull(req.city()));
        biz.setCountry(req.country().trim());
        biz.setPhone(trimOrNull(req.phone()));
        biz.setWebsite(trimOrNull(req.website()));
        biz.setGoogleReviewUrl(normalizeUrl(req.googleReviewUrl()));
        biz.setGooglePlaceId(trimOrNull(req.googlePlaceId()));
        biz.setDefaultLanguageCode(normalizeLang(req.defaultLanguageCode()));
        biz.setOnboardingCompleted(true);
        biz = businessRepository.save(biz);

        syncLanguages(tenantId, biz.getId(), req.supportedLanguageCodes(), biz.getDefaultLanguageCode());

        if (req.initialServices() != null && !req.initialServices().isEmpty()) {
            int order = 0;
            for (ServiceRequest s : req.initialServices()) {
                if (s.name() == null || s.name().isBlank()) continue;
                BusinessService entity = new BusinessService();
                entity.setTenantId(tenantId);
                entity.setBusinessId(biz.getId());
                entity.setName(s.name().trim());
                entity.setDescription(trimOrNull(s.description()));
                entity.setCategoryTag(trimOrNull(s.categoryTag()));
                entity.setEnabled(s.enabled() == null || s.enabled());
                entity.setDisplayOrder(order++);
                businessServiceRepository.save(entity);
            }
        }
        return toBusinessResponse(biz);
    }

    @Transactional
    public BusinessResponse createBusiness(BusinessRequest req) {
        UUID tenantId = currentTenant.get().tenantId();
        Business biz = new Business();
        biz.setTenantId(tenantId);
        applyBusinessFields(biz, req);
        biz.setOnboardingCompleted(true);
        biz = businessRepository.save(biz);
        syncLanguages(tenantId, biz.getId(), req.supportedLanguageCodes(), biz.getDefaultLanguageCode());
        return toBusinessResponse(biz);
    }

    @Transactional
    public BusinessResponse updateBusiness(UUID businessId, BusinessRequest req) {
        Business biz = requireBusiness(businessId);
        applyBusinessFields(biz, req);
        biz.setOnboardingCompleted(true);
        biz = businessRepository.save(biz);
        if (req.supportedLanguageCodes() != null) {
            syncLanguages(biz.getTenantId(), biz.getId(), req.supportedLanguageCodes(), biz.getDefaultLanguageCode());
        }
        return toBusinessResponse(biz);
    }

    // --- Services CRUD ---

    public List<ServiceResponse> listServices(UUID businessId) {
        Business biz = requireBusiness(businessId);
        return businessServiceRepository
                .findAllByBusinessIdAndTenantIdOrderByDisplayOrderAscCreatedAtAsc(biz.getId(), biz.getTenantId())
                .stream()
                .map(this::toServiceResponse)
                .toList();
    }

    @Transactional
    public ServiceResponse createService(UUID businessId, ServiceRequest req) {
        Business biz = requireBusiness(businessId);
        int nextOrder = businessServiceRepository
                .findAllByBusinessIdAndTenantIdOrderByDisplayOrderAscCreatedAtAsc(biz.getId(), biz.getTenantId())
                .size();
        BusinessService service = new BusinessService();
        service.setTenantId(biz.getTenantId());
        service.setBusinessId(biz.getId());
        service.setName(req.name().trim());
        service.setDescription(trimOrNull(req.description()));
        service.setCategoryTag(trimOrNull(req.categoryTag()));
        service.setEnabled(req.enabled() == null || req.enabled());
        service.setDisplayOrder(req.displayOrder() != null ? req.displayOrder() : nextOrder);
        return toServiceResponse(businessServiceRepository.save(service));
    }

    @Transactional
    public ServiceResponse updateService(UUID businessId, UUID serviceId, ServiceRequest req) {
        Business biz = requireBusiness(businessId);
        BusinessService service = businessServiceRepository.findByIdAndTenantId(serviceId, biz.getTenantId())
                .filter(s -> s.getBusinessId().equals(biz.getId()))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Service not found."));
        service.setName(req.name().trim());
        service.setDescription(trimOrNull(req.description()));
        service.setCategoryTag(trimOrNull(req.categoryTag()));
        if (req.enabled() != null) service.setEnabled(req.enabled());
        if (req.displayOrder() != null) service.setDisplayOrder(req.displayOrder());
        return toServiceResponse(businessServiceRepository.save(service));
    }

    @Transactional
    public ServiceResponse toggleService(UUID businessId, UUID serviceId, boolean enabled) {
        Business biz = requireBusiness(businessId);
        BusinessService service = businessServiceRepository.findByIdAndTenantId(serviceId, biz.getTenantId())
                .filter(s -> s.getBusinessId().equals(biz.getId()))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Service not found."));
        service.setEnabled(enabled);
        return toServiceResponse(businessServiceRepository.save(service));
    }

    @Transactional
    public void deleteService(UUID businessId, UUID serviceId) {
        Business biz = requireBusiness(businessId);
        BusinessService service = businessServiceRepository.findByIdAndTenantId(serviceId, biz.getTenantId())
                .filter(s -> s.getBusinessId().equals(biz.getId()))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Service not found."));
        businessServiceRepository.delete(service);
    }

    // --- Language Management ---

    public List<BusinessLanguageResponse> listLanguages(UUID businessId) {
        Business biz = requireBusiness(businessId);
        List<Language> allLanguages = languageRepository.findAllByActiveTrueOrderByDisplayOrderAsc();
        Map<UUID, BusinessLanguage> existingMap = new HashMap<>();
        for (BusinessLanguage bl : businessLanguageRepository.findAllByBusinessIdAndTenantId(biz.getId(), biz.getTenantId())) {
            existingMap.put(bl.getLanguageId(), bl);
        }

        List<BusinessLanguageResponse> responses = new ArrayList<>();
        for (Language lang : allLanguages) {
            BusinessLanguage bl = existingMap.get(lang.getId());
            boolean enabled = bl != null ? bl.isEnabled() : lang.getCode().equals("en");
            boolean isDefault = bl != null ? bl.isDefault() : lang.getCode().equals(biz.getDefaultLanguageCode());
            responses.add(new BusinessLanguageResponse(
                    lang.getId(), lang.getCode(), lang.getName(), lang.getNativeName(),
                    lang.getDirection(), enabled, isDefault, lang.getDisplayOrder()
            ));
        }
        return responses;
    }

    @Transactional
    public List<BusinessLanguageResponse> updateLanguage(UUID businessId, String languageCode, UpdateBusinessLanguageRequest req) {
        Business biz = requireBusiness(businessId);
        Language lang = languageRepository.findByCode(languageCode.toLowerCase(Locale.ROOT))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Language not supported."));

        List<Language> allLanguages = languageRepository.findAllByActiveTrueOrderByDisplayOrderAsc();
        ensureLanguageRecordsExist(biz, allLanguages);

        List<BusinessLanguage> records = businessLanguageRepository.findAllByBusinessIdAndTenantId(biz.getId(), biz.getTenantId());
        BusinessLanguage target = records.stream()
                .filter(r -> r.getLanguageId().equals(lang.getId()))
                .findFirst()
                .orElseThrow();

        boolean willBeEnabled = req.isDefault() || req.enabled();
        long enabledCountAfter = records.stream()
                .filter(r -> r.getId().equals(target.getId()) ? willBeEnabled : r.isEnabled())
                .count();
        if (enabledCountAfter == 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "At least one customer language must remain enabled.");
        }

        target.setEnabled(willBeEnabled);
        if (req.isDefault()) {
            for (BusinessLanguage r : records) {
                r.setDefault(r.getId().equals(target.getId()));
            }
            biz.setDefaultLanguageCode(lang.getCode());
            businessRepository.save(biz);
        } else if (target.isDefault() && !willBeEnabled) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Set another language as default before disabling this one.");
        }
        businessLanguageRepository.saveAll(records);
        return listLanguages(businessId);
    }

    public Business requireBusiness(UUID businessId) {
        UUID tenantId = currentTenant.get().tenantId();
        return businessRepository.findByIdAndTenantId(businessId, tenantId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Business not found."));
    }

    private void syncLanguages(UUID tenantId, UUID businessId, List<String> codes, String defaultCode) {
        List<Language> allLanguages = languageRepository.findAllByActiveTrueOrderByDisplayOrderAsc();
        Set<String> enabledCodes = new HashSet<>();
        if (codes != null && !codes.isEmpty()) {
            codes.forEach(c -> enabledCodes.add(c.toLowerCase(Locale.ROOT)));
        } else {
            enabledCodes.add("en");
            enabledCodes.add("hi");
            enabledCodes.add("gu");
        }
        String normalizedDefault = normalizeLang(defaultCode);
        enabledCodes.add(normalizedDefault);

        for (Language lang : allLanguages) {
            BusinessLanguage bl = businessLanguageRepository
                    .findByBusinessIdAndLanguageIdAndTenantId(businessId, lang.getId(), tenantId)
                    .orElseGet(BusinessLanguage::new);
            bl.setTenantId(tenantId);
            bl.setBusinessId(businessId);
            bl.setLanguageId(lang.getId());
            bl.setEnabled(enabledCodes.contains(lang.getCode()));
            bl.setDefault(lang.getCode().equals(normalizedDefault));
            businessLanguageRepository.save(bl);
        }
    }

    private void ensureLanguageRecordsExist(Business biz, List<Language> allLanguages) {
        for (Language lang : allLanguages) {
            boolean exists = businessLanguageRepository
                    .findByBusinessIdAndLanguageIdAndTenantId(biz.getId(), lang.getId(), biz.getTenantId())
                    .isPresent();
            if (!exists) {
                BusinessLanguage bl = new BusinessLanguage();
                bl.setTenantId(biz.getTenantId());
                bl.setBusinessId(biz.getId());
                bl.setLanguageId(lang.getId());
                bl.setEnabled(true);
                bl.setDefault(lang.getCode().equals(biz.getDefaultLanguageCode()));
                businessLanguageRepository.save(bl);
            }
        }
    }

    private void applyBusinessFields(Business biz, BusinessRequest req) {
        biz.setName(req.name().trim());
        biz.setCategory(req.category().trim());
        biz.setDescription(trimOrNull(req.description()));
        biz.setAddress(req.address().trim());
        biz.setCity(trimOrNull(req.city()));
        biz.setCountry(req.country().trim());
        biz.setPhone(trimOrNull(req.phone()));
        biz.setWebsite(trimOrNull(req.website()));
        biz.setGoogleReviewUrl(normalizeUrl(req.googleReviewUrl()));
        biz.setGooglePlaceId(trimOrNull(req.googlePlaceId()));
        if (req.defaultLanguageCode() != null && !req.defaultLanguageCode().isBlank()) {
            biz.setDefaultLanguageCode(normalizeLang(req.defaultLanguageCode()));
        }
    }

    private BusinessResponse toBusinessResponse(Business b) {
        List<Language> allLangs = languageRepository.findAllByActiveTrueOrderByDisplayOrderAsc();
        Map<UUID, String> langCodeMap = new HashMap<>();
        allLangs.forEach(l -> langCodeMap.put(l.getId(), l.getCode()));
        List<String> supported = businessLanguageRepository.findAllByBusinessIdAndTenantId(b.getId(), b.getTenantId())
                .stream()
                .filter(BusinessLanguage::isEnabled)
                .map(bl -> langCodeMap.get(bl.getLanguageId()))
                .filter(Objects::nonNull)
                .toList();
        if (supported.isEmpty()) supported = List.of("en");

        return new BusinessResponse(
                b.getId(), b.getName(), b.getCategory(), b.getDescription(), b.getAddress(),
                b.getCity(), b.getCountry(), b.getPhone(), b.getWebsite(), b.getGoogleReviewUrl(),
                b.getGooglePlaceId(), b.getDefaultLanguageCode(), supported, b.isOnboardingCompleted(),
                b.isDemo(), b.getCreatedAt(), b.getUpdatedAt()
        );
    }

    private ServiceResponse toServiceResponse(BusinessService s) {
        return new ServiceResponse(
                s.getId(), s.getBusinessId(), s.getName(), s.getDescription(),
                s.getCategoryTag(), s.isEnabled(), s.getDisplayOrder(), s.getCreatedAt(), s.getUpdatedAt()
        );
    }

    private String normalizeLang(String code) {
        if (code == null || code.isBlank()) return "en";
        String c = code.trim().toLowerCase(Locale.ROOT);
        return (c.equals("en") || c.equals("hi") || c.equals("gu")) ? c : "en";
    }

    private String normalizeUrl(String url) {
        if (url == null || url.isBlank()) return null;
        String trimmed = url.trim();
        if (!trimmed.startsWith("http://") && !trimmed.startsWith("https://")) {
            return "https://" + trimmed;
        }
        return trimmed;
    }

    private String trimOrNull(String value) {
        if (value == null || value.isBlank()) return null;
        return value.trim();
    }
}
