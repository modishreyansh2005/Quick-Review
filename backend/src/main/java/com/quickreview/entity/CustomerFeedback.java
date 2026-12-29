package com.quickreview.entity;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "customer_feedback")
public class CustomerFeedback {
    @Id
    private UUID id;

    @Column(name = "tenant_id", nullable = false)
    private UUID tenantId;

    @Column(name = "business_id", nullable = false)
    private UUID businessId;

    @Column(name = "qr_code_id")
    private UUID qrCodeId;

    @Column(name = "session_id")
    private UUID sessionId;

    @Column(name = "service_id")
    private UUID serviceId;

    @Column(name = "language_code", nullable = false, length = 10)
    private String languageCode = "en";

    @Column(name = "original_feedback", nullable = false, length = 2000)
    private String originalFeedback;

    @Column(name = "selected_tone", length = 30)
    private String selectedTone;

    @Column(name = "final_review_text", length = 2000)
    private String finalReviewText;

    @Column(name = "customer_rating")
    private Integer customerRating;

    @Column(name = "copied_to_clipboard", nullable = false)
    private boolean copiedToClipboard = false;

    @Column(name = "is_demo", nullable = false)
    private boolean demo = false;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    public CustomerFeedback() {}

    @PrePersist
    public void prePersist() {
        if (id == null) id = UUID.randomUUID();
        if (createdAt == null) createdAt = Instant.now();
        updatedAt = Instant.now();
    }

    @PreUpdate
    public void preUpdate() {
        updatedAt = Instant.now();
    }

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }
    public UUID getTenantId() { return tenantId; }
    public void setTenantId(UUID tenantId) { this.tenantId = tenantId; }
    public UUID getBusinessId() { return businessId; }
    public void setBusinessId(UUID businessId) { this.businessId = businessId; }
    public UUID getQrCodeId() { return qrCodeId; }
    public void setQrCodeId(UUID qrCodeId) { this.qrCodeId = qrCodeId; }
    public UUID getSessionId() { return sessionId; }
    public void setSessionId(UUID sessionId) { this.sessionId = sessionId; }
    public UUID getServiceId() { return serviceId; }
    public void setServiceId(UUID serviceId) { this.serviceId = serviceId; }
    public String getLanguageCode() { return languageCode; }
    public void setLanguageCode(String languageCode) { this.languageCode = languageCode; }
    public String getOriginalFeedback() { return originalFeedback; }
    public void setOriginalFeedback(String originalFeedback) { this.originalFeedback = originalFeedback; }
    public String getSelectedTone() { return selectedTone; }
    public void setSelectedTone(String selectedTone) { this.selectedTone = selectedTone; }
    public String getFinalReviewText() { return finalReviewText; }
    public void setFinalReviewText(String finalReviewText) { this.finalReviewText = finalReviewText; }
    public Integer getCustomerRating() { return customerRating; }
    public void setCustomerRating(Integer customerRating) { this.customerRating = customerRating; }
    public boolean isCopiedToClipboard() { return copiedToClipboard; }
    public void setCopiedToClipboard(boolean copiedToClipboard) { this.copiedToClipboard = copiedToClipboard; }
    public boolean isDemo() { return demo; }
    public void setDemo(boolean demo) { this.demo = demo; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
