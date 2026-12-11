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
