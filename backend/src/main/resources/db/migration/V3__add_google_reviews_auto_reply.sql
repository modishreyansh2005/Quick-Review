-- V3: Google Business Profile Reviews Inbox & AI Auto-Reply Settings

CREATE TABLE auto_reply_settings (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    business_id UUID NOT NULL UNIQUE REFERENCES businesses(id) ON DELETE CASCADE,
    enabled BOOLEAN NOT NULL DEFAULT TRUE,
    reply_tone VARCHAR(30) NOT NULL DEFAULT 'warm',
    reply_mode VARCHAR(30) NOT NULL DEFAULT 'ALL',
    signature VARCHAR(180),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE google_reviews (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    external_review_id VARCHAR(160) NOT NULL,
    reviewer_name VARCHAR(120) NOT NULL,
    star_rating INTEGER NOT NULL,
    review_comment VARCHAR(2000),
    language_code VARCHAR(10) NOT NULL DEFAULT 'en',
    review_date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    ai_reply_text VARCHAR(2000),
    reply_status VARCHAR(30) NOT NULL DEFAULT 'PENDING',
    reply_provider VARCHAR(40),
    replied_at TIMESTAMP WITH TIME ZONE,
    is_demo BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_biz_external_review UNIQUE (business_id, external_review_id)
);

CREATE INDEX idx_google_reviews_tenant_biz ON google_reviews(tenant_id, business_id, review_date);
CREATE INDEX idx_google_reviews_status ON google_reviews(business_id, reply_status);
