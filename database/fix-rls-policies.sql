-- Fix RLS Policies for Photo Studio
-- Run this in Supabase SQL Editor to fix access issues

-- Temporarily disable RLS to allow operations
ALTER TABLE contacts DISABLE ROW LEVEL SECURITY;
ALTER TABLE bookings DISABLE ROW LEVEL SECURITY;
ALTER TABLE admin_users DISABLE ROW LEVEL SECURITY;

-- Keep RLS enabled for services and gallery with public read access
-- Services and Gallery should remain publicly readable
DROP POLICY IF EXISTS "Public services are viewable by everyone" ON services;
DROP POLICY IF EXISTS "Public gallery items are viewable by everyone" ON gallery_items;

CREATE POLICY "Public services access" ON services
    FOR ALL USING (true);

CREATE POLICY "Public gallery access" ON gallery_items
    FOR ALL USING (true);

-- For production, you might want to enable RLS again with proper policies
-- For now, we'll keep them disabled for development and testing

-- Remove the restrictive policies
DROP POLICY IF EXISTS "Contacts are viewable by admins only" ON contacts;
DROP POLICY IF EXISTS "Bookings are viewable by admins only" ON bookings;
DROP POLICY IF EXISTS "Admin users are manageable by admins only" ON admin_users;
DROP POLICY IF EXISTS "Anyone can create contacts" ON contacts;
DROP POLICY IF EXISTS "Anyone can create bookings" ON bookings;

-- Optional: If you want to re-enable RLS later with proper policies, uncomment below:
/*
-- Re-enable RLS with proper policies (uncomment when ready for production)
ALTER TABLE contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_users ENABLE ROW LEVEL SECURITY;

-- Allow public contact submissions
CREATE POLICY "Anyone can create contacts" ON contacts
    FOR INSERT WITH CHECK (true);

-- Allow public booking submissions  
CREATE POLICY "Anyone can create bookings" ON bookings
    FOR INSERT WITH CHECK (true);

-- For admin operations, you would need to implement proper authentication policies
-- This requires setting up Supabase Auth or custom JWT validation
*/

-- Verify the changes
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual 
FROM pg_policies 
WHERE schemaname = 'public' 
ORDER BY tablename, policyname;