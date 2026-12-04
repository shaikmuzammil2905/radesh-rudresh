-- Migration 001: Centralized Approvals, User Accounts, Approval History, Notifications & Products Sync

CREATE TABLE IF NOT EXISTS user_accounts (
    id VARCHAR(64) PRIMARY KEY,
    role VARCHAR(20) NOT NULL CHECK (role IN ('admin', 'vendor', 'worker', 'customer')),
    full_name VARCHAR(150) NOT NULL,
    email VARCHAR(255),
    phone VARCHAR(30),
    password_hash TEXT NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'pending'
      CHECK (status IN ('pending', 'approved', 'rejected', 'suspended', 'changes_requested')),
    is_approved BOOLEAN NOT NULL DEFAULT false,
    approved_by VARCHAR(64),
    approved_at TIMESTAMPTZ,
    rejection_reason TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_user_accounts_email ON user_accounts (LOWER(email));
CREATE INDEX IF NOT EXISTS idx_user_accounts_phone ON user_accounts (phone);

CREATE TABLE IF NOT EXISTS platform_applications (
    id VARCHAR(64) PRIMARY KEY,
    applicant_type VARCHAR(20) NOT NULL CHECK (applicant_type IN ('vendor', 'worker')),
    full_name VARCHAR(150) NOT NULL,
    email VARCHAR(255) NOT NULL,
    phone VARCHAR(30) NOT NULL,
    application_data JSONB NOT NULL DEFAULT '{}',
    document_urls JSONB NOT NULL DEFAULT '[]',
    status VARCHAR(30) NOT NULL DEFAULT 'pending'
      CHECK (status IN ('pending', 'approved', 'rejected', 'suspended', 'changes_requested')),
    user_id VARCHAR(64) REFERENCES user_accounts(id) ON DELETE SET NULL,
    rejection_reason TEXT,
    requested_changes TEXT,
    approved_by VARCHAR(64),
    approved_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_applications_type_status ON platform_applications (applicant_type, status);

CREATE TABLE IF NOT EXISTS approval_history (
    id VARCHAR(64) PRIMARY KEY,
    application_id VARCHAR(64) NOT NULL,
    entity_type VARCHAR(20) NOT NULL CHECK (entity_type IN ('vendor', 'worker', 'product')),
    admin_id VARCHAR(64) NOT NULL,
    admin_name VARCHAR(150),
    action VARCHAR(30) NOT NULL,
    reason TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS platform_notifications (
    id VARCHAR(64) PRIMARY KEY,
    target_role VARCHAR(20) NOT NULL,
    target_user_id VARCHAR(64),
    event_type VARCHAR(50) NOT NULL,
    title VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,
    reference_id VARCHAR(64),
    read BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
