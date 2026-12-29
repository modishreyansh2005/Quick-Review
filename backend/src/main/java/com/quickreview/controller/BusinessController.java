package com.quickreview.controller;

import com.quickreview.dto.BusinessDtos.*;
import com.quickreview.dto.LanguageDtos.*;
import com.quickreview.dto.ServiceDtos.*;
import com.quickreview.service.BusinessManagementService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/businesses")
public class BusinessController {

    private final BusinessManagementService businessService;

    public BusinessController(BusinessManagementService businessService) {
        this.businessService = businessService;
    }

    @GetMapping
    public List<BusinessResponse> listBusinesses() {
        return businessService.listBusinesses();
    }

    @PostMapping("/onboarding")
    public ResponseEntity<BusinessResponse> completeOnboarding(@Valid @RequestBody OnboardingRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(businessService.completeOnboarding(request));
    }

    @PostMapping
    public ResponseEntity<BusinessResponse> createBusiness(@Valid @RequestBody BusinessRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(businessService.createBusiness(request));
    }

    @GetMapping("/{businessId}")
    public BusinessResponse getBusiness(@PathVariable UUID businessId) {
        return businessService.getBusiness(businessId);
    }

    @PutMapping("/{businessId}")
    public BusinessResponse updateBusiness(@PathVariable UUID businessId, @Valid @RequestBody BusinessRequest request) {
        return businessService.updateBusiness(businessId, request);
    }

    // --- Services ---

    @GetMapping("/{businessId}/services")
    public List<ServiceResponse> listServices(@PathVariable UUID businessId) {
        return businessService.listServices(businessId);
    }

    @PostMapping("/{businessId}/services")
    public ResponseEntity<ServiceResponse> createService(
            @PathVariable UUID businessId,
            @Valid @RequestBody ServiceRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(businessService.createService(businessId, request));
    }

    @PutMapping("/{businessId}/services/{serviceId}")
    public ServiceResponse updateService(
            @PathVariable UUID businessId,
            @PathVariable UUID serviceId,
            @Valid @RequestBody ServiceRequest request
    ) {
        return businessService.updateService(businessId, serviceId, request);
    }

    @PatchMapping("/{businessId}/services/{serviceId}/toggle")
    public ServiceResponse toggleService(
            @PathVariable UUID businessId,
            @PathVariable UUID serviceId,
            @RequestBody Map<String, Boolean> body
    ) {
        boolean enabled = Boolean.TRUE.equals(body.get("enabled"));
        return businessService.toggleService(businessId, serviceId, enabled);
    }

    @DeleteMapping("/{businessId}/services/{serviceId}")
    public ResponseEntity<Void> deleteService(@PathVariable UUID businessId, @PathVariable UUID serviceId) {
        businessService.deleteService(businessId, serviceId);
        return ResponseEntity.noContent().build();
    }

    // --- Languages ---

    @GetMapping("/{businessId}/languages")
    public List<BusinessLanguageResponse> listLanguages(@PathVariable UUID businessId) {
        return businessService.listLanguages(businessId);
    }

    @PutMapping("/{businessId}/languages/{languageCode}")
    public List<BusinessLanguageResponse> updateLanguage(
            @PathVariable UUID businessId,
            @PathVariable String languageCode,
            @RequestBody UpdateBusinessLanguageRequest request
    ) {
        return businessService.updateLanguage(businessId, languageCode, request);
    }
}
