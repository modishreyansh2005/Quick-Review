-- Quick Review MVP - Initial Schema (PostgreSQL & H2 PostgreSQL-mode compatible)
-- All identifiers use UUIDs and every tenant-owned table enforces tenant_id isolation.

CREATE TABLE languages (
    id UUID PRIMARY KEY,
    code VARCHAR(10) NOT NULL UNIQUE,
    name VARCHAR(60) NOT NULL,
    native_name VARCHAR(60) NOT NULL,
    direction VARCHAR(10) NOT NULL DEFAULT 'ltr',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    display_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE tenants (
    id UUID PRIMARY KEY,
    name VARCHAR(160) NOT NULL,
    slug VARCHAR(120) NOT NULL UNIQUE,
    plan VARCHAR(40) NOT NULL DEFAULT 'MVP',
    is_demo BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE users (
    id UUID PRIMARY KEY,
    email VARCHAR(180) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(120) NOT NULL,
    role VARCHAR(40) NOT NULL DEFAULT 'OWNER',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE tenant_members (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role VARCHAR(40) NOT NULL DEFAULT 'OWNER',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_tenant_member UNIQUE (tenant_id, user_id)
);

CREATE TABLE businesses (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    name VARCHAR(180) NOT NULL,
    category VARCHAR(100) NOT NULL,
    description VARCHAR(1000),
    address VARCHAR(300) NOT NULL,
    city VARCHAR(100),
    country VARCHAR(100) NOT NULL,
    phone VARCHAR(40),
    website VARCHAR(300),
    google_review_url VARCHAR(500),
    google_place_id VARCHAR(160),
    default_language_code VARCHAR(10) NOT NULL DEFAULT 'en',
    onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE,
    is_demo BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE business_languages (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    language_id UUID NOT NULL REFERENCES languages(id) ON DELETE CASCADE,
    is_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    is_default BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_business_language UNIQUE (business_id, language_id)
);

CREATE TABLE business_services (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    name VARCHAR(140) NOT NULL,
    description VARCHAR(500),
    category_tag VARCHAR(60),
    is_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    display_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE qr_codes (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    code VARCHAR(40) NOT NULL UNIQUE,
    label VARCHAR(140) NOT NULL,
    location_hint VARCHAR(180),
    default_language_code VARCHAR(10) NOT NULL DEFAULT 'en',
    default_service_id UUID REFERENCES business_services(id) ON DELETE SET NULL,
    is_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    scan_count INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE customer_sessions (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    qr_code_id UUID REFERENCES qr_codes(id) ON DELETE SET NULL,
    session_token VARCHAR(120) NOT NULL UNIQUE,
    language_code VARCHAR(10) NOT NULL DEFAULT 'en',
    user_agent VARCHAR(400),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    last_seen_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE customer_feedback (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    qr_code_id UUID REFERENCES qr_codes(id) ON DELETE SET NULL,
    session_id UUID REFERENCES customer_sessions(id) ON DELETE SET NULL,
    service_id UUID REFERENCES business_services(id) ON DELETE SET NULL,
    language_code VARCHAR(10) NOT NULL DEFAULT 'en',
    original_feedback VARCHAR(2000) NOT NULL,
    selected_tone VARCHAR(30),
    final_review_text VARCHAR(2000),
    customer_rating INTEGER,
    copied_to_clipboard BOOLEAN NOT NULL DEFAULT FALSE,
    is_demo BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE ai_drafts (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    feedback_id UUID NOT NULL REFERENCES customer_feedback(id) ON DELETE CASCADE,
    tone VARCHAR(30) NOT NULL,
    language_code VARCHAR(10) NOT NULL,
    draft_text VARCHAR(2000) NOT NULL,
    provider VARCHAR(40) NOT NULL DEFAULT 'MOCK',
    model VARCHAR(80),
    was_selected BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE review_clicks (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    qr_code_id UUID REFERENCES qr_codes(id) ON DELETE SET NULL,
    session_id UUID REFERENCES customer_sessions(id) ON DELETE SET NULL,
    feedback_id UUID REFERENCES customer_feedback(id) ON DELETE SET NULL,
    destination_url VARCHAR(500) NOT NULL,
    language_code VARCHAR(10),
    is_demo BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE analytics_events (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    qr_code_id UUID REFERENCES qr_codes(id) ON DELETE SET NULL,
    session_id UUID REFERENCES customer_sessions(id) ON DELETE SET NULL,
    feedback_id UUID REFERENCES customer_feedback(id) ON DELETE SET NULL,
    event_type VARCHAR(50) NOT NULL,
    language_code VARCHAR(10),
    metadata VARCHAR(1000),
    is_demo BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for tenant isolation and fast analytics queries
CREATE INDEX idx_tenant_members_user ON tenant_members(user_id);
CREATE INDEX idx_businesses_tenant ON businesses(tenant_id);
CREATE INDEX idx_services_tenant_biz ON business_services(tenant_id, business_id);
CREATE INDEX idx_qr_codes_tenant_biz ON qr_codes(tenant_id, business_id);
CREATE INDEX idx_sessions_tenant_biz ON customer_sessions(tenant_id, business_id);
CREATE INDEX idx_feedback_tenant_biz_created ON customer_feedback(tenant_id, business_id, created_at);
CREATE INDEX idx_ai_drafts_feedback ON ai_drafts(feedback_id);
CREATE INDEX idx_review_clicks_tenant_biz ON review_clicks(tenant_id, business_id, created_at);
CREATE INDEX idx_analytics_tenant_biz_type_created ON analytics_events(tenant_id, business_id, event_type, created_at);
