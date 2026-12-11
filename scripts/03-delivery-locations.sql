-- Create delivery_locations table for admin to manage shipping prices
CREATE TABLE IF NOT EXISTS delivery_locations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  state_name VARCHAR(100) NOT NULL UNIQUE,
  delivery_price DECIMAL(10, 2) NOT NULL,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Enable RLS
ALTER TABLE delivery_locations ENABLE ROW LEVEL SECURITY;

-- Allow public to read delivery locations (for calculating shipping)
CREATE POLICY "Allow public read access to delivery_locations" 
ON delivery_locations 
FOR SELECT 
TO public 
USING (is_active = true);

-- Allow only admins to insert/update/delete
CREATE POLICY "Allow admins to manage delivery_locations"
ON delivery_locations
FOR ALL
USING (
  auth.jwt() ->> 'role' = 'authenticated' AND
  EXISTS (
    SELECT 1 FROM users_profile 
    WHERE id = auth.uid() AND is_admin = true
  )
);

-- Insert default delivery prices for all Nigerian states
INSERT INTO delivery_locations (state_name, delivery_price) VALUES
('Lagos', 2500),
('Abuja', 4000),
('Port Harcourt', 5000),
('Kano', 5500),
('Ibadan', 3500),
('Benin', 3500),
('Enugu', 4500),
('Kaduna', 4500),
('Owerri', 4000),
('Akwa Ibom', 5500),
('Cross River', 6000),
('Calabar', 6000),
('Oyo', 3500),
('Osun', 3500),
('Ekiti', 3500),
('Kwara', 4000),
('Kogi', 4000),
('Niger', 4000),
('Nasarawa', 4500),
('Plateau', 5000),
('Bauchi', 5500),
('Gombe', 5500),
('Yobe', 6000),
('Borno', 6500),
('Adamawa', 6000),
('Taraba', 5500),
('Kebbi', 5000),
('Sokoto', 5500),
('Zamfara', 5500),
('Jigawa', 5500),
('Bayelsa', 5000),
('Rivers', 5000),
('Delta', 4500),
('Edo', 3500),
('Ondo', 3500),
('Ogun', 3000),
('Abia', 4000),
('Anambra', 4000),
('Ebonyi', 4500),
('Imо', 4000),
('Osun', 3500),
('Ekiti', 3500),
('Ondo', 3500),
('Lagos Island', 3000),
('Ikorodu', 3500),
('Epe', 4000),
('Ibeju-Lekki', 4500)
ON CONFLICT (state_name) DO NOTHING;
