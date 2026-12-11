-- Ensure users_profile exists for all users in orders table
INSERT INTO users_profile (id, email, full_name)
SELECT DISTINCT o.user_id, u.email, u.raw_user_meta_data->>'full_name' as full_name
FROM orders o
JOIN auth.users u ON o.user_id = u.id
WHERE NOT EXISTS (
  SELECT 1 FROM users_profile up WHERE up.id = o.user_id
)
ON CONFLICT (id) DO NOTHING;

-- Fix order_items by removing the user_id column if it exists
ALTER TABLE order_items DROP COLUMN IF EXISTS user_id CASCADE;
