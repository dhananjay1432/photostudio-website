-- Photo Studio Database Schema for Supabase
-- Run this in the Supabase SQL Editor to set up your database

-- Enable RLS (Row Level Security) by default
-- Note: You may need to configure RLS policies based on your security requirements

-- 1. Services Table
CREATE TABLE IF NOT EXISTS services (
    id BIGSERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    icon TEXT,
    price_starting DECIMAL(10,2),
    features JSONB, -- JSON array of features
    is_active BOOLEAN DEFAULT true,
    display_order INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Gallery Items Table
CREATE TABLE IF NOT EXISTS gallery_items (
    id BIGSERIAL PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT,
    category TEXT NOT NULL,
    image_path TEXT NOT NULL,
    image_alt TEXT,
    is_featured BOOLEAN DEFAULT false,
    display_order INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Contacts Table
CREATE TABLE IF NOT EXISTS contacts (
    id BIGSERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT,
    service TEXT NOT NULL,
    message TEXT,
    status TEXT DEFAULT 'new' CHECK (status IN ('new', 'pending', 'completed', 'cancelled')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. Bookings Table
CREATE TABLE IF NOT EXISTS bookings (
    id BIGSERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT,
    service_id BIGINT REFERENCES services(id),
    preferred_date DATE,
    preferred_time TIME,
    location TEXT,
    special_requests TEXT,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'completed', 'cancelled')),
    total_amount DECIMAL(10,2),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 5. Admin Users Table
CREATE TABLE IF NOT EXISTS admin_users (
    id BIGSERIAL PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    name TEXT NOT NULL,
    role TEXT DEFAULT 'admin' CHECK (role IN ('admin', 'super_admin')),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    last_login TIMESTAMP WITH TIME ZONE,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_gallery_items_category ON gallery_items(category);
CREATE INDEX IF NOT EXISTS idx_gallery_items_featured ON gallery_items(is_featured) WHERE is_featured = true;
CREATE INDEX IF NOT EXISTS idx_contacts_status ON contacts(status);
CREATE INDEX IF NOT EXISTS idx_contacts_created_at ON contacts(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings(status);
CREATE INDEX IF NOT EXISTS idx_bookings_service_id ON bookings(service_id);
CREATE INDEX IF NOT EXISTS idx_bookings_preferred_date ON bookings(preferred_date);
CREATE INDEX IF NOT EXISTS idx_services_active ON services(is_active) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_admin_users_email ON admin_users(email);

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply updated_at triggers to all tables
CREATE TRIGGER update_services_updated_at BEFORE UPDATE ON services
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_gallery_items_updated_at BEFORE UPDATE ON gallery_items
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_contacts_updated_at BEFORE UPDATE ON contacts
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_bookings_updated_at BEFORE UPDATE ON bookings
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_admin_users_updated_at BEFORE UPDATE ON admin_users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Insert sample data

-- Sample Services
INSERT INTO services (name, description, icon, price_starting, features, display_order)
VALUES 
    ('Portrait Photography', 'Professional headshots and personal portraits with studio lighting and expert composition.', '📸', 150.00, '["Individual portraits", "Family photos", "Professional headshots", "Maternity shoots"]', 1),
    ('Wedding Photography', 'Complete wedding day coverage capturing every precious moment of your special celebration.', '💍', 800.00, '["Ceremony photography", "Reception coverage", "Bridal portraits", "Family group photos", "Candid moments"]', 2),
    ('Pre-Wedding Shoots', 'Romantic pre-wedding photography sessions to capture your love story before the big day.', '💕', 300.00, '["Engagement sessions", "Couple portraits", "Outdoor locations", "Save-the-date photos", "Theme-based shoots"]', 3),
    ('Commercial Photography', 'High-quality commercial photography for businesses, products, and corporate events.', '🏢', 200.00, '["Product photography", "Corporate events", "Business portraits", "Marketing materials"]', 4),
    ('Event Photography', 'Comprehensive event coverage capturing all the important moments of your special occasions.', '🎉', 250.00, '["Birthday parties", "Corporate events", "Anniversaries", "Celebrations"]', 5)
ON CONFLICT (name) DO NOTHING;

-- Sample Gallery Items
INSERT INTO gallery_items (title, description, category, image_path, image_alt, display_order)
VALUES 
    ('Portrait Session', 'Professional headshot', 'portrait', 'images/portrait-1.jpg', 'Portrait Photography Sample', 1),
    ('Product Shoot', 'Commercial photography', 'commercial', 'images/commercial-1.jpg', 'Commercial Photography Sample', 2),
    ('Wedding Ceremony', 'Beautiful wedding moments', 'wedding', 'images/wedding-1.jpg', 'Wedding Photography Sample', 3),
    ('Wedding Reception', 'Celebration and joy captured', 'wedding', 'images/wedding-2.jpg', 'Wedding Reception Photography', 4),
    ('Engagement Session', 'Romantic couple portraits', 'prewedding', 'images/prewedding-1.jpg', 'Pre-Wedding Photography Sample', 5),
    ('Outdoor Romance', 'Love story in nature', 'prewedding', 'images/prewedding-2.jpg', 'Pre-Wedding Outdoor Shoot', 6),
    ('Corporate Event', 'Professional event coverage', 'event', 'images/event-1.jpg', 'Event Photography Sample', 7)
ON CONFLICT DO NOTHING;

-- Note: Admin user will be created by the application with proper password hashing
-- You should run the application to create the default admin user, or manually create one using bcrypt

-- Basic RLS Policies (adjust according to your security needs)
-- These are restrictive by default - you may need to modify them

-- Enable RLS on all tables
ALTER TABLE services ENABLE ROW LEVEL SECURITY;
ALTER TABLE gallery_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_users ENABLE ROW LEVEL SECURITY;

-- Public read access for services and gallery
CREATE POLICY "Public services are viewable by everyone" ON services
    FOR SELECT USING (is_active = true);

CREATE POLICY "Public gallery items are viewable by everyone" ON gallery_items
    FOR SELECT USING (true);

-- Admin-only access for contacts, bookings, and admin_users
-- Note: You'll need to implement proper auth policies based on your authentication setup
CREATE POLICY "Contacts are viewable by admins only" ON contacts
    FOR ALL USING (false); -- Replace with proper admin check

CREATE POLICY "Bookings are viewable by admins only" ON bookings
    FOR ALL USING (false); -- Replace with proper admin check

CREATE POLICY "Admin users are manageable by admins only" ON admin_users
    FOR ALL USING (false); -- Replace with proper admin check

-- Allow public inserts for contacts and bookings (from website forms)
CREATE POLICY "Anyone can create contacts" ON contacts
    FOR INSERT WITH CHECK (true);

CREATE POLICY "Anyone can create bookings" ON bookings
    FOR INSERT WITH CHECK (true);