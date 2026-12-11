-- PRIME NEX Database Fixes and Updates
-- Run this SQL in your Supabase SQL Editor to fix all issues

-- ============================================
-- 1. FIX order_items table - Add missing user_id column
-- ============================================
ALTER TABLE order_items 
ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;

-- Update existing order_items to have user_id from their order
UPDATE order_items 
SET user_id = orders.user_id 
FROM orders 
WHERE order_items.order_id = orders.id 
AND order_items.user_id IS NULL;

-- Make user_id NOT NULL for all future inserts
ALTER TABLE order_items 
ALTER COLUMN user_id SET NOT NULL;

-- ============================================
-- 2. UPDATE RLS Policy for order_items table
-- ============================================
-- Drop existing RLS policies if they exist
DROP POLICY IF EXISTS "Users can view their order items" ON order_items;
DROP POLICY IF EXISTS "Users can create their order items" ON order_items;
DROP POLICY IF EXISTS "Admins can view all order items" ON order_items;

-- Create proper RLS policies
CREATE POLICY "Users can view their order items"
ON order_items FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their order items"
ON order_items FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins can view all order items"
ON order_items FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM users_profile 
    WHERE users_profile.id = auth.uid() 
    AND users_profile.is_admin = true
  )
);

-- ============================================
-- 3. Fix orders table RLS policies
-- ============================================
-- Drop existing policies
DROP POLICY IF EXISTS "Users can view their orders" ON orders;
DROP POLICY IF EXISTS "Users can create orders" ON orders;
DROP POLICY IF EXISTS "Users can update their orders" ON orders;
DROP POLICY IF EXISTS "Admins can view all orders" ON orders;
DROP POLICY IF EXISTS "Admins can update any order" ON orders;

-- Create proper RLS policies for orders
CREATE POLICY "Users can view their orders"
ON orders FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can create orders"
ON orders FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their orders"
ON orders FOR UPDATE
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins can view all orders"
ON orders FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM users_profile 
    WHERE users_profile.id = auth.uid() 
    AND users_profile.is_admin = true
  )
);

CREATE POLICY "Admins can update any order"
ON orders FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM users_profile 
    WHERE users_profile.id = auth.uid() 
    AND users_profile.is_admin = true
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM users_profile 
    WHERE users_profile.id = auth.uid() 
    AND users_profile.is_admin = true
  )
);

CREATE POLICY "Admins can delete any order"
ON orders FOR DELETE
USING (
  EXISTS (
    SELECT 1 FROM users_profile 
    WHERE users_profile.id = auth.uid() 
    AND users_profile.is_admin = true
  )
);

-- ============================================
-- 4. Verify column existence and types
-- ============================================
-- Check order_items structure
-- SELECT column_name, data_type, is_nullable 
-- FROM information_schema.columns 
-- WHERE table_name = 'order_items';

-- Check orders structure
-- SELECT column_name, data_type, is_nullable 
-- FROM information_schema.columns 
-- WHERE table_name = 'orders';

-- ============================================
-- 5. Create index for better performance
-- ============================================
CREATE INDEX IF NOT EXISTS idx_order_items_user_id ON order_items(user_id);
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_orders_user_id ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);

-- ============================================
-- Verify everything is working
-- ============================================
-- Run these queries to verify:
-- SELECT COUNT(*) FROM order_items WHERE user_id IS NULL;  -- Should be 0
-- SELECT * FROM order_items LIMIT 5;  -- Should show user_id column
