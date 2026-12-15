-- 9th Collective / Faith project: all-in-one Supabase SQL setup
--
-- Run this file once in the Supabase SQL Editor.
-- It uses bella-world-collection.sql as the canonical, rerunnable schema and
-- includes the existing seed data below. Older repair scripts are intentionally
-- not replayed because their changes are already included here and some of them
-- conflict with the final schema (for example, dropping order_items.user_id).
--
-- Included canonical source: bella-world-collection.sql
-- Included seed source: 02-seed-data.sql

-- Bella's World Collection: consolidated schema for a fresh Supabase project.
-- Run once in Supabase SQL Editor. Create an admin account through signup first,
-- then use the final UPDATE below with that account's email.

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE IF NOT EXISTS categories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(255) NOT NULL,
  slug VARCHAR(255) NOT NULL UNIQUE,
  description TEXT,
  image_url VARCHAR(1024),
  display_order INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS products (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(255) NOT NULL,
  slug VARCHAR(255) NOT NULL UNIQUE,
  description TEXT NOT NULL,
  long_description TEXT,
  price DECIMAL(10,2) NOT NULL,
  sale_price DECIMAL(10,2),
  stock INTEGER DEFAULT 0,
  category_id UUID REFERENCES categories(id) ON DELETE SET NULL,
  image_url VARCHAR(1024),
  gallery_urls TEXT[] DEFAULT '{}',
  specifications JSONB,
  sku VARCHAR(100) UNIQUE,
  rating DECIMAL(3,2) DEFAULT 0,
  review_count INTEGER DEFAULT 0,
  display_order INTEGER DEFAULT 0,
  is_featured BOOLEAN DEFAULT FALSE,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS users_profile (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email VARCHAR(255) NOT NULL UNIQUE,
  full_name VARCHAR(255),
  avatar_url VARCHAR(1024),
  phone VARCHAR(20),
  address VARCHAR(500),
  city VARCHAR(100),
  state VARCHAR(100),
  postal_code VARCHAR(20),
  country VARCHAR(100),
  is_admin BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS carts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  quantity INTEGER NOT NULL DEFAULT 1,
  added_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, product_id)
);

CREATE TABLE IF NOT EXISTS orders (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  order_number VARCHAR(50) NOT NULL UNIQUE,
  status VARCHAR(50) DEFAULT 'pending',
  total_amount DECIMAL(10,2) NOT NULL,
  subtotal DECIMAL(10,2) NOT NULL,
  tax DECIMAL(10,2) DEFAULT 0,
  shipping DECIMAL(10,2) DEFAULT 0,
  shipping_address VARCHAR(500),
  shipping_city VARCHAR(100),
  shipping_state VARCHAR(100),
  shipping_postal_code VARCHAR(20),
  shipping_country VARCHAR(100),
  stripe_payment_id VARCHAR(255),
  payment_status VARCHAR(50) DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS order_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id UUID REFERENCES products(id) ON DELETE SET NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  product_name VARCHAR(255) NOT NULL,
  product_price DECIMAL(10,2) NOT NULL,
  quantity INTEGER NOT NULL,
  subtotal DECIMAL(10,2) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS reviews (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  title VARCHAR(255),
  comment TEXT,
  helpful_count INTEGER DEFAULT 0,
  is_verified_purchase BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(product_id, user_id, order_id)
);

CREATE TABLE IF NOT EXISTS delivery_locations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  state_name VARCHAR(100) NOT NULL UNIQUE,
  delivery_price DECIMAL(10,2) NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS delivery_areas (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  delivery_location_id UUID NOT NULL REFERENCES delivery_locations(id) ON DELETE CASCADE,
  area_name VARCHAR(120) NOT NULL,
  delivery_price DECIMAL(10,2) NOT NULL CHECK (delivery_price >= 0),
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (delivery_location_id, area_name)
);

-- Ensure gallery and option data exist on databases created from older schema versions.
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS gallery_urls TEXT[] NOT NULL DEFAULT '{}';
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS specifications JSONB;

INSERT INTO delivery_locations (state_name, delivery_price) VALUES
  ('Abia', 4000), ('Adamawa', 6000), ('Akwa Ibom', 5500), ('Anambra', 4000),
  ('Bauchi', 5500), ('Bayelsa', 5000), ('Bornu', 6500), ('Cross River', 6000),
  ('Delta', 4500), ('Ebonyi', 4500), ('Edo', 3500), ('Ekiti', 3500),
  ('Enugu', 4500), ('Gombe', 5500), ('Imo', 4000), ('Jigawa', 5500),
  ('Kaduna', 4500), ('Kano', 5500), ('Katsina', 5500), ('Kebbi', 5000),
  ('Kogi', 4000), ('Kwara', 4000), ('Lagos', 2500), ('Nasarawa', 4500),
  ('Niger', 4000), ('Ogun', 3000), ('Ondo', 3500), ('Osun', 3500),
  ('Oyo', 3500), ('Plateau', 5000), ('Rivers', 5000), ('Sokoto', 5500),
  ('Taraba', 5500), ('Yobe', 6000), ('Zamfara', 5500), ('Abuja', 4000)
ON CONFLICT (state_name) DO NOTHING;

CREATE INDEX IF NOT EXISTS idx_products_category_id ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_is_active ON products(is_active);
CREATE INDEX IF NOT EXISTS idx_products_is_featured ON products(is_featured);
CREATE INDEX IF NOT EXISTS idx_carts_user_id ON carts(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_user_id ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_order_items_user_id ON order_items(user_id);
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_reviews_product_id ON reviews(product_id);
CREATE INDEX IF NOT EXISTS idx_reviews_user_id ON reviews(user_id);
CREATE INDEX IF NOT EXISTS idx_reviews_order_id ON reviews(order_id);
CREATE INDEX IF NOT EXISTS idx_delivery_locations_active ON delivery_locations(is_active);
CREATE INDEX IF NOT EXISTS idx_delivery_areas_location_active ON delivery_areas(delivery_location_id, is_active);

-- Complete an order and reduce stock exactly once.
-- The row lock and completed-status check make repeated admin clicks safe.
CREATE OR REPLACE FUNCTION public.complete_order_and_decrement_stock(p_order_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  order_status TEXT;
  item RECORD;
BEGIN
  IF NOT public.current_user_is_admin() THEN
    RAISE EXCEPTION 'Admin access is required';
  END IF;

  SELECT status INTO order_status
  FROM public.orders
  WHERE id = p_order_id
  FOR UPDATE;

  IF order_status IS NULL THEN
    RAISE EXCEPTION 'Order not found';
  END IF;

  IF order_status = 'completed' THEN
    RETURN;
  END IF;

  IF order_status = 'cancelled' THEN
    RAISE EXCEPTION 'Cancelled orders cannot be completed';
  END IF;

  FOR item IN
    SELECT product_id, quantity
    FROM public.order_items
    WHERE order_id = p_order_id AND product_id IS NOT NULL
  LOOP
    UPDATE public.products
    SET stock = stock - item.quantity,
        updated_at = CURRENT_TIMESTAMP
    WHERE id = item.product_id
      AND stock >= item.quantity;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Insufficient stock for product %', item.product_id;
    END IF;
  END LOOP;

  UPDATE public.orders
  SET status = 'completed', updated_at = CURRENT_TIMESTAMP
  WHERE id = p_order_id;
END;
$$;

REVOKE ALL ON FUNCTION public.complete_order_and_decrement_stock(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.complete_order_and_decrement_stock(UUID) TO authenticated;

-- Keep customer profiles in sync with Supabase Auth signups.
CREATE OR REPLACE FUNCTION public.handle_new_user_profile()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.users_profile (id, email, full_name, is_admin)
  VALUES (
    NEW.id,
    NEW.email,
    NEW.raw_user_meta_data->>'full_name',
    LOWER(NEW.email) = 'faithokoyeonyinye@gmail.com'
  )
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    is_admin = public.users_profile.is_admin OR EXCLUDED.is_admin;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created_profile ON auth.users;
CREATE TRIGGER on_auth_user_created_profile
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user_profile();

ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE users_profile ENABLE ROW LEVEL SECURITY;
ALTER TABLE carts ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE delivery_locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE delivery_areas ENABLE ROW LEVEL SECURITY;

-- Policies are dropped/recreated so the script can be rerun safely.
DROP POLICY IF EXISTS "Categories are publicly readable" ON categories;
CREATE POLICY "Categories are publicly readable" ON categories FOR SELECT USING (is_active = TRUE);
DROP POLICY IF EXISTS "Admins can manage categories" ON categories;
CREATE POLICY "Admins can manage categories" ON categories FOR ALL USING
  (EXISTS (SELECT 1 FROM users_profile WHERE id = auth.uid() AND is_admin = TRUE))
  WITH CHECK (EXISTS (SELECT 1 FROM users_profile WHERE id = auth.uid() AND is_admin = TRUE));

DROP POLICY IF EXISTS "Active products are publicly readable" ON products;
CREATE POLICY "Active products are publicly readable" ON products FOR SELECT USING (is_active = TRUE);
DROP POLICY IF EXISTS "Admins can read all products" ON products;
CREATE POLICY "Admins can read all products" ON products FOR SELECT USING
  (EXISTS (SELECT 1 FROM users_profile WHERE id = auth.uid() AND is_admin = TRUE));
DROP POLICY IF EXISTS "Admins can manage products" ON products;
CREATE POLICY "Admins can manage products" ON products FOR ALL USING
  (EXISTS (SELECT 1 FROM users_profile WHERE id = auth.uid() AND is_admin = TRUE))
  WITH CHECK (EXISTS (SELECT 1 FROM users_profile WHERE id = auth.uid() AND is_admin = TRUE));

DROP POLICY IF EXISTS "Users can read their own profile" ON users_profile;
CREATE POLICY "Users can read their own profile" ON users_profile FOR SELECT USING (auth.uid() = id);
-- Security-definer role check lets admins read all customer profile rows without recursive RLS.
CREATE OR REPLACE FUNCTION public.current_user_is_admin()
RETURNS BOOLEAN
LANGUAGE SQL
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM public.users_profile WHERE id = auth.uid() AND is_admin = TRUE);
$$;
GRANT EXECUTE ON FUNCTION public.current_user_is_admin() TO anon, authenticated;
DROP POLICY IF EXISTS "Admins can read all profiles" ON users_profile;
CREATE POLICY "Admins can read all profiles" ON users_profile FOR SELECT USING (public.current_user_is_admin());
-- Product uploads use this public bucket so storefront image URLs are readable.
INSERT INTO storage.buckets (id, name, public)
VALUES ('prime-nex', 'prime-nex', TRUE)
ON CONFLICT (id) DO UPDATE SET public = EXCLUDED.public;
DROP POLICY IF EXISTS "Product images are publicly readable" ON storage.objects;
CREATE POLICY "Product images are publicly readable" ON storage.objects FOR SELECT TO anon, authenticated
  USING (bucket_id = 'prime-nex');
DROP POLICY IF EXISTS "Admins upload product images" ON storage.objects;
CREATE POLICY "Admins upload product images" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'prime-nex' AND public.current_user_is_admin());
DROP POLICY IF EXISTS "Users can update their own profile" ON users_profile;
CREATE POLICY "Users can update their own profile" ON users_profile FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
-- RLS limits rows, so also limit which profile columns customers may change.
REVOKE UPDATE ON public.users_profile FROM anon, authenticated;
GRANT UPDATE (full_name, avatar_url, phone, address, city, state, postal_code, country, updated_at)
  ON public.users_profile TO authenticated;

DROP POLICY IF EXISTS "Users manage their own cart" ON carts;
CREATE POLICY "Users manage their own cart" ON carts FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users and admins read orders" ON orders;
CREATE POLICY "Users and admins read orders" ON orders FOR SELECT USING
  (auth.uid() = user_id OR EXISTS (SELECT 1 FROM users_profile WHERE id = auth.uid() AND is_admin = TRUE));
DROP POLICY IF EXISTS "Users create their own orders" ON orders;
CREATE POLICY "Users create their own orders" ON orders FOR INSERT WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Admins manage orders" ON orders;
CREATE POLICY "Admins manage orders" ON orders FOR UPDATE USING
  (EXISTS (SELECT 1 FROM users_profile WHERE id = auth.uid() AND is_admin = TRUE))
  WITH CHECK (EXISTS (SELECT 1 FROM users_profile WHERE id = auth.uid() AND is_admin = TRUE));
DROP POLICY IF EXISTS "Admins delete orders" ON orders;
CREATE POLICY "Admins delete orders" ON orders FOR DELETE USING
  (EXISTS (SELECT 1 FROM users_profile WHERE id = auth.uid() AND is_admin = TRUE));

DROP POLICY IF EXISTS "Users and admins read order items" ON order_items;
CREATE POLICY "Users and admins read order items" ON order_items FOR SELECT USING
  (auth.uid() = user_id OR EXISTS (SELECT 1 FROM users_profile WHERE id = auth.uid() AND is_admin = TRUE));
DROP POLICY IF EXISTS "Users create their own order items" ON order_items;
CREATE POLICY "Users create their own order items" ON order_items FOR INSERT WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Admins manage order items" ON order_items;
CREATE POLICY "Admins manage order items" ON order_items FOR ALL USING
  (EXISTS (SELECT 1 FROM users_profile WHERE id = auth.uid() AND is_admin = TRUE))
  WITH CHECK (EXISTS (SELECT 1 FROM users_profile WHERE id = auth.uid() AND is_admin = TRUE));

DROP POLICY IF EXISTS "Reviews are publicly readable" ON reviews;
CREATE POLICY "Reviews are publicly readable" ON reviews FOR SELECT USING (TRUE);
DROP POLICY IF EXISTS "Users manage their own reviews" ON reviews;
CREATE POLICY "Users manage their own reviews" ON reviews FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Public can read active delivery locations" ON delivery_locations;
CREATE POLICY "Public can read active delivery locations" ON delivery_locations FOR SELECT USING (is_active = TRUE);
DROP POLICY IF EXISTS "Admins manage delivery locations" ON delivery_locations;
CREATE POLICY "Admins manage delivery locations" ON delivery_locations FOR ALL USING
  (EXISTS (SELECT 1 FROM users_profile WHERE id = auth.uid() AND is_admin = TRUE))
  WITH CHECK (EXISTS (SELECT 1 FROM users_profile WHERE id = auth.uid() AND is_admin = TRUE));

DROP POLICY IF EXISTS "Public can read active delivery areas" ON delivery_areas;
CREATE POLICY "Public can read active delivery areas" ON delivery_areas FOR SELECT USING (
  is_active = TRUE AND EXISTS (
    SELECT 1 FROM delivery_locations WHERE id = delivery_location_id AND is_active = TRUE
  )
);
DROP POLICY IF EXISTS "Admins manage delivery areas" ON delivery_areas;
CREATE POLICY "Admins manage delivery areas" ON delivery_areas FOR ALL USING
  (EXISTS (SELECT 1 FROM users_profile WHERE id = auth.uid() AND is_admin = TRUE))
  WITH CHECK (EXISTS (SELECT 1 FROM users_profile WHERE id = auth.uid() AND is_admin = TRUE));

-- After creating the owner account in Supabase Auth (or signing up through the site),
-- promote it to admin by running this in the Supabase SQL Editor:
UPDATE public.users_profile
SET is_admin = TRUE
WHERE LOWER(email) = 'faithokoyeonyinye@gmail.com';



-- ============================================================
-- Existing seed data
-- ============================================================

-- Seed Categories
INSERT INTO categories (name, slug, description, display_order) VALUES
('Solar Panels', 'solar-panels', 'High-efficiency photovoltaic solar panels for residential and commercial use', 1),
('Inverters', 'inverters', 'Grid-tied and off-grid inverters for solar energy systems', 2),
('Battery Storage', 'battery-storage', 'Advanced battery systems for energy storage and backup power', 3),
('Mounting Systems', 'mounting-systems', 'Roof and ground mounting hardware for solar installations', 4),
('Monitoring & Control', 'monitoring-control', 'Smart monitoring and control systems for solar installations', 5),
('Accessories', 'accessories', 'Cables, connectors, breakers, and other solar system accessories', 6)
ON CONFLICT (slug) DO NOTHING;

-- Seed Products
INSERT INTO products (name, slug, category_id, description, long_description, price, stock, sku, is_featured, is_active, display_order)
SELECT id, 'premium-400w-panel', categories.id, 
  '400W High-Efficiency Monocrystalline Solar Panel', 
  'Industry-leading 400W monocrystalline solar panel with 22% efficiency rating. Durable tempered glass construction with 25-year warranty.',
  499.99, 150, 'PANEL-400W-MONO', true, true, 1
FROM categories WHERE slug = 'solar-panels'
UNION ALL
SELECT id, 'professional-6kw-inverter', categories.id,
  '6kW Three-Phase Hybrid Inverter',
  'Advanced hybrid inverter with integrated battery management and grid-tie capabilities. Perfect for residential and small commercial systems.',
  2499.99, 50, 'INV-6KW-HYBRID', true, true, 1
FROM categories WHERE slug = 'inverters'
UNION ALL
SELECT id, 'lithium-ion-battery-10kwh', categories.id,
  '10kWh Lithium-Ion Battery Storage System',
  'High-capacity lithium-ion battery system with integrated battery management. Provides 10 years of reliable energy storage.',
  5999.99, 30, 'BATT-10KWH-LI', true, true, 1
FROM categories WHERE slug = 'battery-storage'
UNION ALL
SELECT id, 'aluminum-roof-mount', categories.id,
  'Aluminum Roof Mounting System',
  'Complete roof mounting system for up to 8 solar panels. Includes all hardware and installation guides.',
  899.99, 100, 'MOUNT-ROOF-8PNL', false, true, 1
FROM categories WHERE slug = 'mounting-systems'
UNION ALL
SELECT id, 'smart-monitoring-portal', categories.id,
  'Smart Monitoring & Analytics Portal',
  'Real-time monitoring system with mobile app, web dashboard, and advanced analytics for your solar system performance.',
  299.99, 200, 'MONITOR-SMART-PRO', true, true, 1
FROM categories WHERE slug = 'monitoring-control'
UNION ALL
SELECT id, 'solar-cables-100m', categories.id,
  '4mm² PV Solar Cable - 100m',
  'UV-resistant solar cable rated for outdoor PV installations. 100-meter spool of high-quality copper conductor.',
  149.99, 75, 'CABLE-4MM-100M', false, true, 1
FROM categories WHERE slug = 'accessories'
ON CONFLICT (slug) DO NOTHING;

-- Update stock for featured products
UPDATE products SET stock = 200 WHERE is_featured = true;


