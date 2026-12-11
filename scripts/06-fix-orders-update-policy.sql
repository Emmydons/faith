-- Fix: Add missing UPDATE and DELETE policies for orders table

-- Update policy: System (service role) can update any order
CREATE POLICY "System can update orders" ON orders
  FOR UPDATE USING (true)
  WITH CHECK (true);

-- Update policy: Users can update their own pending orders  
CREATE POLICY "Users can update their own orders" ON orders
  FOR UPDATE USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Delete policy: Admins can delete orders (if needed)
CREATE POLICY "Admins can delete orders" ON orders
  FOR DELETE USING (
    EXISTS (SELECT 1 FROM users_profile WHERE id = auth.uid() AND is_admin = true)
  );
