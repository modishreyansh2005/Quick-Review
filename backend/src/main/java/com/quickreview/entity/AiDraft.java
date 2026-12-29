package com.quickreview.entity;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "ai_drafts")
public class AiDraft {
    @Id
    private UUID id;

    @Column(name = "tenant_id", nullable = false)
    private UUID tenantId;

    @Column(name = "business_id", nullable = false)
    private UUID businessId;

    @Column(name = "feedback_id", nullable = false)
    private UUID feedbackId;

    @Column(nullable = false, length = 30)
    private String tone;

    @Column(name = "language_code", nullable = false, length = 10)
    private String languageCode;

    @Column(name = "draft_text", nullable = false, length = 2000)
    private String draftText;

    @Column(nullable = false, length = 40)
    private String provider = "MOCK";

    @Column(length = 80)
    private String model;

    @Column(name = "was_selected", nullable = false)
    private boolean wasSelected = false;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    public AiDraft() {}

    @PrePersist
    public void prePersist() {
        if (id == null) id = UUID.randomUUID();
        if (createdAt == null) createdAt = Instant.now();
    }

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }
    public UUID getTenantId() { return tenantId; }
    public void setTenantId(UUID tenantId) { this.tenantId = tenantId; }
    public UUID getBusinessId() { return businessId; }
    public void setBusinessId(UUID businessId) { this.businessId = businessId; }
    public UUID getFeedbackId() { return feedbackId; }
    public void setFeedbackId(UUID feedbackId) { this.feedbackId = feedbackId; }
    public String getTone() { return tone; }
    public void setTone(String tone) { this.tone = tone; }
    public String getLanguageCode() { return languageCode; }
    public void setLanguageCode(String languageCode) { this.languageCode = languageCode; }
    public String getDraftText() { return draftText; }
    public void setDraftText(String draftText) { this.draftText = draftText; }
    public String getProvider() { return provider; }
    public void setProvider(String provider) { this.provider = provider; }
    public String getModel() { return model; }
    public void setModel(String model) { this.model = model; }
    public boolean isWasSelected() { return wasSelected; }
    public void setWasSelected(boolean wasSelected) { this.wasSelected = wasSelected; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}
