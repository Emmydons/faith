-- Fix existing categories with NULL or empty slugs
UPDATE categories 
SET slug = LOWER(REPLACE(REPLACE(COALESCE(name, 'category'), ' ', '-'), '_', '-'))
WHERE slug IS NULL OR slug = '';

-- Ensure all slugs are non-empty (fallback to name if still empty)
UPDATE categories 
SET slug = 'category-' || SUBSTR(id::text, 1, 8)
WHERE slug IS NULL OR slug = '' OR slug = '---';

-- Add 'is_active' column to categories table if it doesn't exist
ALTER TABLE categories ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE;

-- Set all existing categories to active
UPDATE categories SET is_active = TRUE WHERE is_active IS NULL;

-- Create index for better query performance
CREATE INDEX IF NOT EXISTS idx_categories_is_active ON categories(is_active);

-- Drop existing constraints if they exist (to avoid conflicts)
ALTER TABLE categories DROP CONSTRAINT IF EXISTS categories_slug_not_null;

-- Add NOT NULL constraint to slug column
ALTER TABLE categories ALTER COLUMN slug SET NOT NULL;
