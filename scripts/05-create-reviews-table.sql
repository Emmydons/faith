-- Drop existing reviews table if it exists (incomplete)
DROP TABLE IF EXISTS reviews CASCADE;

-- Create reviews table for product ratings and comments
CREATE TABLE reviews (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  rating INT NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(product_id, user_id, order_id)
);

-- Create index for faster queries
CREATE INDEX idx_reviews_product_id ON reviews(product_id);
CREATE INDEX idx_reviews_user_id ON reviews(user_id);
CREATE INDEX idx_reviews_order_id ON reviews(order_id);

-- Enable RLS
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;

-- RLS Policy: Users can view all reviews
CREATE POLICY "Anyone can view reviews" ON reviews FOR SELECT USING (true);

-- RLS Policy: Users can only insert their own reviews
CREATE POLICY "Users can insert own reviews" ON reviews FOR INSERT 
WITH CHECK (auth.uid() = user_id);

-- RLS Policy: Users can update their own reviews
CREATE POLICY "Users can update own reviews" ON reviews FOR UPDATE 
USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- RLS Policy: Users can delete their own reviews
CREATE POLICY "Users can delete own reviews" ON reviews FOR DELETE 
USING (auth.uid() = user_id);
