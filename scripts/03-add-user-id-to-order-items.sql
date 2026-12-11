-- Migration: Add user_id to order_items table for RLS compliance
-- This migration adds the user_id column to order_items to support Row-Level Security policies

-- Add user_id column to order_items
ALTER TABLE order_items
ADD COLUMN user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;

-- Add index on user_id for better query performance
CREATE INDEX IF NOT EXISTS idx_order_items_user_id ON order_items(user_id);

-- Create RLS policy for order_items if not exists
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;

-- Create policy: Users can only see their own order items
DROP POLICY IF EXISTS "Users can view their own order items" ON order_items;
CREATE POLICY "Users can view their own order items"
  ON order_items FOR SELECT
  USING (auth.uid() = user_id);

-- Create policy: Users can only insert their own order items
DROP POLICY IF EXISTS "Users can insert their own order items" ON order_items;
CREATE POLICY "Users can insert their own order items"
  ON order_items FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Create policy: Users can only update their own order items
DROP POLICY IF EXISTS "Users can update their own order items" ON order_items;
CREATE POLICY "Users can update their own order items"
  ON order_items FOR UPDATE
  USING (auth.uid() = user_id);

-- Create policy: Users can only delete their own order items
DROP POLICY IF EXISTS "Users can delete their own order items" ON order_items;
CREATE POLICY "Users can delete their own order items"
  ON order_items FOR DELETE
  USING (auth.uid() = user_id);

-- Add admin policy: Admins can do everything
DROP POLICY IF EXISTS "Admins can manage all order items" ON order_items;
CREATE POLICY "Admins can manage all order items"
  ON order_items FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM users_profile
      WHERE users_profile.id = auth.uid() AND users_profile.is_admin = TRUE
    )
  );
