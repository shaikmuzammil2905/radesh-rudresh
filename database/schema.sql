-- ====================================================================
-- RADHESH & RUDRESH INFRA DEVELOPERS PVT. LTD.
-- AWS RDS PostgreSQL Relational Database Schema
-- ====================================================================

-- Enable UUID extension if needed
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. VENDORS & SUPPLIERS
CREATE TABLE IF NOT EXISTS vendors (
    id VARCHAR(64) PRIMARY KEY,
    business_name VARCHAR(255) NOT NULL,
    contact_person VARCHAR(255),
    email VARCHAR(255) UNIQUE NOT NULL,
    phone VARCHAR(32) NOT NULL,
    password VARCHAR(255) NOT NULL,
    address TEXT,
    city VARCHAR(100),
    state VARCHAR(100),
    pincode VARCHAR(20),
    gstin VARCHAR(50),
    pan VARCHAR(50),
    bank_account VARCHAR(50),
    ifsc VARCHAR(50),
    status VARCHAR(32) DEFAULT 'Active',
    kyc_status VARCHAR(32) DEFAULT 'Approved',
    commission_percent NUMERIC(5,2) DEFAULT 8.0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_vendors_email ON vendors(email);
CREATE INDEX IF NOT EXISTS idx_vendors_phone ON vendors(phone);

-- 2. PRODUCTS & MARBLE SLAB INVENTORY
CREATE TABLE IF NOT EXISTS products (
    id VARCHAR(64) PRIMARY KEY,
    vendor_id VARCHAR(64) REFERENCES vendors(id) ON DELETE SET NULL,
    name VARCHAR(255) NOT NULL,
    category VARCHAR(100) NOT NULL,
    price_per_sqft NUMERIC(10,2) NOT NULL,
    admin_final_price NUMERIC(10,2),
    vendor_price NUMERIC(10,2),
    rating NUMERIC(3,2) DEFAULT 4.8,
    review_count INTEGER DEFAULT 120,
    stock_sqft INTEGER DEFAULT 5000,
    min_order_sqft INTEGER DEFAULT 50,
    description TEXT,
    features JSONB DEFAULT '{}'::jsonb,
    image VARCHAR(512),
    gallery JSONB DEFAULT '[]'::jsonb,
    status VARCHAR(32) DEFAULT 'In Stock',
    approval_status VARCHAR(32) DEFAULT 'Pending',
    published BOOLEAN DEFAULT false,
    admin_feedback TEXT,
    commission_percent NUMERIC(5,2) DEFAULT 8.0,
    submitted_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    reviewed_at TIMESTAMP WITH TIME ZONE,
    published_at TIMESTAMP WITH TIME ZONE,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
CREATE INDEX IF NOT EXISTS idx_products_vendor ON products(vendor_id);
CREATE INDEX IF NOT EXISTS idx_products_approval ON products(approval_status);
CREATE INDEX IF NOT EXISTS idx_products_published ON products(published);

-- 2B. PRODUCT PRICE AUDIT & HISTORY (Tracks all Vendor/Admin Price Changes)
CREATE TABLE IF NOT EXISTS product_price_history (
    id VARCHAR(64) PRIMARY KEY,
    product_id VARCHAR(64) REFERENCES products(id) ON DELETE CASCADE,
    prev_vendor_price NUMERIC(10,2),
    new_vendor_price NUMERIC(10,2),
    prev_admin_final_price NUMERIC(10,2),
    new_admin_final_price NUMERIC(10,2),
    changed_by VARCHAR(32) NOT NULL, -- 'Admin' | 'Vendor'
    changed_by_name VARCHAR(128),
    change_reason TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_price_history_product ON product_price_history(product_id);

-- 3. WORKERS & ARTISANS (Customer Roster)
CREATE TABLE IF NOT EXISTS workers (
    id VARCHAR(64) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    skill VARCHAR(150) NOT NULL,
    category VARCHAR(100) NOT NULL,
    rating NUMERIC(3,2) DEFAULT 4.9,
    review_count INTEGER DEFAULT 85,
    experience_years INTEGER DEFAULT 5,
    distance_km NUMERIC(5,1) DEFAULT 2.5,
    is_online BOOLEAN DEFAULT true,
    is_available_now BOOLEAN DEFAULT true,
    service_area VARCHAR(255),
    about TEXT,
    photo VARCHAR(512),
    portfolio_images JSONB DEFAULT '[]'::jsonb,
    phone VARCHAR(32) DEFAULT '+91 98480 12345',
    whatsapp VARCHAR(32) DEFAULT '+91 98480 12345',
    verified BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 4. PARTNERS (Fleet Drivers & Transporters)
CREATE TABLE IF NOT EXISTS partners (
    id VARCHAR(64) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    phone VARCHAR(32) UNIQUE NOT NULL,
    role VARCHAR(50) NOT NULL, -- 'Worker' or 'Rider'
    service_category VARCHAR(100),
    city VARCHAR(100),
    experience_years INTEGER DEFAULT 3,
    status VARCHAR(32) DEFAULT 'Approved',
    on_duty BOOLEAN DEFAULT false,
    active_jobs_count INTEGER DEFAULT 0,
    total_completed_jobs INTEGER DEFAULT 0,
    total_earnings NUMERIC(12,2) DEFAULT 0,
    vehicle_type VARCHAR(100),
    vehicle_number VARCHAR(50),
    driving_license VARCHAR(100),
    aadhaar_number VARCHAR(50),
    bank_account VARCHAR(50),
    ifsc VARCHAR(50),
    photo VARCHAR(512),
    last_active TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_partners_phone ON partners(phone);

-- 5. CUSTOMERS
CREATE TABLE IF NOT EXISTS customers (
    id VARCHAR(64) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255),
    phone VARCHAR(32) NOT NULL,
    city VARCHAR(100),
    total_orders INTEGER DEFAULT 0,
    total_spent NUMERIC(12,2) DEFAULT 0,
    status VARCHAR(32) DEFAULT 'Active',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 6. ORDERS (Master Order Lifecycle)
CREATE TABLE IF NOT EXISTS orders (
    id VARCHAR(64) PRIMARY KEY,
    customer_id VARCHAR(64) REFERENCES customers(id) ON DELETE SET NULL,
    customer_name VARCHAR(255) NOT NULL,
    customer_phone VARCHAR(32) NOT NULL,
    customer_email VARCHAR(255),
    contact_name VARCHAR(255),
    contact_phone VARCHAR(32),
    site_address TEXT NOT NULL,
    pickup_location JSONB NOT NULL DEFAULT '{"name":"Radhesh & Rudresh Central Stockyard","address":"Plot 42, Marble Industrial Complex, Banjara Hills Rd 12, Hyderabad","phone":"+91 98480 12345","coordinates":[78.4357,17.4156]}'::jsonb,
    delivery_coordinates JSONB NOT NULL DEFAULT '[78.3845, 17.4483]'::jsonb,
    subtotal NUMERIC(12,2) NOT NULL,
    delivery_charges NUMERIC(10,2) DEFAULT 0,
    total_amount NUMERIC(12,2) NOT NULL,
    payment_method VARCHAR(50) NOT NULL,
    payment_status VARCHAR(32) DEFAULT 'Pending',
    payment_id VARCHAR(100),
    status VARCHAR(50) NOT NULL DEFAULT 'Placed',
    scheduled_delivery_date VARCHAR(50),
    scheduled_delivery_weekday VARCHAR(50),
    scheduled_delivery_time VARCHAR(100),
    delivery_notes TEXT,
    tracking_step INTEGER DEFAULT 1,
    driver_location JSONB DEFAULT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at DESC);

-- 7. ORDER ITEMS
CREATE TABLE IF NOT EXISTS order_items (
    id SERIAL PRIMARY KEY,
    order_id VARCHAR(64) NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    product_id VARCHAR(64),
    product_name VARCHAR(255) NOT NULL,
    product_image VARCHAR(512),
    product_category VARCHAR(100),
    price_per_sqft NUMERIC(10,2) NOT NULL,
    area_sqft NUMERIC(10,2) NOT NULL,
    subtotal NUMERIC(12,2) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);

-- 8. ORDER STATUS HISTORY AUDIT
CREATE TABLE IF NOT EXISTS order_status_history (
    id SERIAL PRIMARY KEY,
    order_id VARCHAR(64) NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    status VARCHAR(50) NOT NULL,
    notes TEXT,
    updated_by VARCHAR(100) DEFAULT 'System',
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_order_status_history_order ON order_status_history(order_id);

-- 9. WORKER ARTISAN BOOKINGS
CREATE TABLE IF NOT EXISTS worker_bookings (
    id VARCHAR(64) PRIMARY KEY,
    worker_id VARCHAR(64),
    worker_name VARCHAR(255) NOT NULL,
    worker_skill VARCHAR(150),
    worker_photo VARCHAR(512),
    requirement_type VARCHAR(50) NOT NULL,
    number_of_workers INTEGER DEFAULT 1,
    date VARCHAR(50) NOT NULL,
    time_slot VARCHAR(100) NOT NULL,
    site_address TEXT NOT NULL,
    job_description TEXT,
    rate_per_unit NUMERIC(10,2) DEFAULT 0,
    total_amount NUMERIC(12,2) DEFAULT 0,
    status VARCHAR(50) DEFAULT 'Accepted',
    payment_method VARCHAR(50) DEFAULT 'Direct Artisan Discussion',
    payment_id VARCHAR(100),
    payment_status VARCHAR(32) DEFAULT 'Pending',
    tracking_step INTEGER DEFAULT 1,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 10. PAYMENTS (Razorpay Transactions)
CREATE TABLE IF NOT EXISTS payments (
    id VARCHAR(64) PRIMARY KEY,
    razorpay_order_id VARCHAR(100),
    razorpay_payment_id VARCHAR(100) NOT NULL,
    amount NUMERIC(12,2) NOT NULL,
    currency VARCHAR(10) DEFAULT 'INR',
    status VARCHAR(50) DEFAULT 'captured',
    customer_name VARCHAR(255),
    customer_phone VARCHAR(32),
    reference_type VARCHAR(50),
    reference_id VARCHAR(64),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_payments_reference ON payments(reference_id);

-- 11. COUPONS & OFFERS
CREATE TABLE IF NOT EXISTS coupons (
    id VARCHAR(64) PRIMARY KEY,
    code VARCHAR(50) UNIQUE NOT NULL,
    description TEXT,
    discount_type VARCHAR(20) NOT NULL, -- 'percentage' or 'flat'
    discount_value NUMERIC(10,2) NOT NULL,
    min_order_value NUMERIC(10,2) DEFAULT 0,
    max_discount NUMERIC(10,2),
    valid_until VARCHAR(50),
    active BOOLEAN DEFAULT true,
    usage_count INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 12. ENQUIRIES & CUSTOM QUOTES
CREATE TABLE IF NOT EXISTS enquiries (
    id VARCHAR(64) PRIMARY KEY,
    customer_name VARCHAR(255) NOT NULL,
    email VARCHAR(255),
    phone VARCHAR(32) NOT NULL,
    project_type VARCHAR(100),
    location VARCHAR(255),
    message TEXT NOT NULL,
    status VARCHAR(32) DEFAULT 'New',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 13. PROJECTS SHOWCASE
CREATE TABLE IF NOT EXISTS projects (
    id VARCHAR(64) PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    client VARCHAR(255),
    location VARCHAR(255),
    category VARCHAR(100),
    image VARCHAR(512),
    gallery_images JSONB DEFAULT '[]'::jsonb,
    description TEXT,
    completion_year VARCHAR(20),
    featured BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 14. GALLERY ITEMS
CREATE TABLE IF NOT EXISTS gallery (
    id VARCHAR(64) PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    category VARCHAR(100),
    image VARCHAR(512) NOT NULL,
    dimensions VARCHAR(50),
    location VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 15. SUPPORT TICKETS
CREATE TABLE IF NOT EXISTS support_tickets (
    id VARCHAR(64) PRIMARY KEY,
    user_type VARCHAR(50) NOT NULL,
    user_name VARCHAR(255) NOT NULL,
    user_phone VARCHAR(32),
    subject VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    priority VARCHAR(20) DEFAULT 'Normal',
    status VARCHAR(32) DEFAULT 'Open',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 16. VENDOR & WORKER WALLET WITHDRAWALS
CREATE TABLE IF NOT EXISTS withdrawals (
    id VARCHAR(64) PRIMARY KEY,
    user_type VARCHAR(50) NOT NULL,
    user_id VARCHAR(64) NOT NULL,
    user_name VARCHAR(255) NOT NULL,
    amount NUMERIC(12,2) NOT NULL,
    bank_account VARCHAR(50),
    ifsc VARCHAR(50),
    status VARCHAR(32) DEFAULT 'Pending',
    requested_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    processed_at TIMESTAMP WITH TIME ZONE
);

-- 17. SITE SETTINGS & METADATA
CREATE TABLE IF NOT EXISTS site_settings (
    id VARCHAR(64) PRIMARY KEY DEFAULT 'primary',
    company_name VARCHAR(255) DEFAULT 'Radhesh & Rudresh Infra Developers Pvt. Ltd.',
    support_phone VARCHAR(32) DEFAULT '+91 98480 12345',
    support_email VARCHAR(255) DEFAULT 'support@radheshrudresh.com',
    corporate_address TEXT DEFAULT 'Plot 42, Road No. 12, Banjara Hills, Hyderabad, Telangana - 500034',
    gst_number VARCHAR(50) DEFAULT '36AAACR9284P1Z3',
    min_order_value NUMERIC(10,2) DEFAULT 5000.0,
    platform_commission_percent NUMERIC(5,2) DEFAULT 8.0,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 18. AUDIT LOGS
CREATE TABLE IF NOT EXISTS audit_logs (
    id VARCHAR(64) PRIMARY KEY,
    action VARCHAR(100) NOT NULL,
    details TEXT NOT NULL,
    user_name VARCHAR(100) DEFAULT 'Admin',
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_timestamp ON audit_logs(timestamp DESC);
