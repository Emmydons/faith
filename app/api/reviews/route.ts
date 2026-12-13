import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const serviceRoleKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const publicKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || '';

export async function POST(request: NextRequest) {
  try {
    console.log('📥 POST /api/reviews');
    
    // Get auth header
    const authHeader = request.headers.get('authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      console.error('❌ No Bearer token');
      return NextResponse.json(
        { success: false, message: 'Unauthorized - please log in' },
        { status: 401 }
      );
    }

    // Extract token
    const token = authHeader.slice(7);
    console.log('✅ Token extracted, length:', token.length);

    // Decode JWT token WITHOUT calling Supabase
    // Supabase tokens are standard JWTs we can decode locally
    let userId: string;
    try {
      const parts = token.split('.');
      if (parts.length !== 3) {
        throw new Error('Invalid JWT format');
      }
      
      // Decode payload (part 2) - JWT payloads are base64url encoded
      const payload = JSON.parse(
        Buffer.from(parts[1], 'base64url').toString('utf-8')
      );
      
      userId = payload.sub;
      console.log('👤 User ID from token:', userId);
      
      if (!userId) {
        throw new Error('No user ID in token');
      }
    } catch (decodeError: any) {
      console.error('❌ Failed to decode token:', decodeError.message);
      return NextResponse.json(
        { success: false, message: 'Invalid token' },
        { status: 401 }
      );
    }

    if (!supabaseUrl || !serviceRoleKey) {
      return NextResponse.json(
        { success: false, message: 'Review submission is not configured on the server' },
        { status: 503 }
      );
    }

    // Review submission needs the server-side service role key.
    const supabaseClient = createClient(supabaseUrl, serviceRoleKey);
    console.log('✅ Service role client created');

    const body = await request.json();
    const { productId, orderId, rating, comment } = body;

    // Validate input
    if (!productId || !orderId || !rating) {
      return NextResponse.json(
        { success: false, message: 'Missing required fields' },
        { status: 400 }
      );
    }

    if (rating < 1 || rating > 5) {
      return NextResponse.json(
        { success: false, message: 'Rating must be between 1 and 5' },
        { status: 400 }
      );
    }

    console.log('📋 Validating order:', orderId, 'for user:', userId);

    // Check if order belongs to user (using service role)
    const { data: order, error: orderError } = await supabaseClient
      .from('orders')
      .select('id')
      .eq('id', orderId)
      .eq('user_id', userId)
      .single();

    if (orderError || !order) {
      console.error('❌ Order validation failed:', orderError);
      return NextResponse.json(
        { success: false, message: 'Order not found or does not belong to you' },
        { status: 403 }
      );
    }
    console.log('✅ Order validated:', orderId);

    // Check if order contains this product (using service role)
    const { data: orderItem, error: itemError } = await supabaseClient
      .from('order_items')
      .select('id')
      .eq('order_id', orderId)
      .eq('product_id', productId)
      .single();

    if (itemError || !orderItem) {
      console.error('❌ Order item validation failed:', itemError);
      return NextResponse.json(
        { success: false, message: 'Product not found in this order' },
        { status: 403 }
      );
    }
    console.log('✅ Order item validated:', productId);

    // Insert review (will upsert if already exists) - using service role
    const { data: review, error: reviewError } = await supabaseClient
      .from('reviews')
      .upsert(
        {
          product_id: productId,
          user_id: userId,
          order_id: orderId,
          rating,
          comment: comment || null,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'product_id,user_id,order_id' }
      )
      .select()
      .single();

    if (reviewError) {
      console.error('❌ Review insert error:', reviewError);
      return NextResponse.json(
        { success: false, message: 'Failed to save review' },
        { status: 500 }
      );
    }
    console.log('✅ Review saved successfully for product:', productId, 'rating:', rating);

    // Update product rating and review count
    console.log('📊 Updating product stats...');
    const { data: allReviews, error: statsError } = await supabaseClient
      .from('reviews')
      .select('rating')
      .eq('product_id', productId);

    if (!statsError && allReviews && allReviews.length > 0) {
      const avgRating = allReviews.reduce((sum: number, r: any) => sum + r.rating, 0) / allReviews.length;
      const reviewCount = allReviews.length;

      const { error: updateError } = await supabaseClient
        .from('products')
        .update({
          rating: parseFloat(avgRating.toFixed(1)),
          review_count: reviewCount,
        })
        .eq('id', productId);

      if (updateError) {
        console.error('⚠️ Failed to update product stats:', updateError);
      } else {
        console.log('✅ Product stats updated - avg rating:', avgRating.toFixed(1), 'review count:', reviewCount);
      }
    }

    return NextResponse.json({
      success: true,
      message: 'Review submitted successfully',
      data: review,
    });
  } catch (err: any) {
    console.error('[ERROR] Submit review:', err);
    return NextResponse.json(
      { success: false, message: 'Internal server error: ' + err.message },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const productId = searchParams.get('productId');
    console.log('📥 GET /api/reviews - productId:', productId);

    if (!productId) {
      return NextResponse.json(
        { success: false, message: 'Product ID is required' },
        { status: 400 }
      );
    }

    // Public review reads can use the publishable/anon key; prefer service role
    // when configured so the endpoint can also enrich reviews with profile names.
    const readKey = serviceRoleKey || publicKey;
    if (!supabaseUrl || !readKey) {
      return NextResponse.json(
        { success: false, message: 'Reviews are not configured on the server' },
        { status: 503 }
      );
    }
    const supabaseClient = createClient(supabaseUrl, readKey);
    console.log('✅ Service role client created');

    // Fetch all reviews for product - simplified query without relation
    const { data: reviews, error } = await supabaseClient
      .from('reviews')
      .select('*')
      .eq('product_id', productId)
      .order('created_at', { ascending: false });

    console.log('📋 Query result:', { reviewCount: reviews?.length || 0, error: error?.message });

    if (error) {
      console.error('❌ Fetch reviews error:', error);
      return NextResponse.json(
        { success: false, message: 'Failed to fetch reviews: ' + error.message },
        { status: 500 }
      );
    }

    if (!reviews || reviews.length === 0) {
      console.log('⚠️ No reviews found for product:', productId);
      return NextResponse.json({
        success: true,
        data: {
          reviews: [],
          averageRating: 0,
          totalReviews: 0,
        },
      });
    }

    console.log('✅ Found', reviews.length, 'reviews');

    // Fetch user profiles separately
    const userIds = [...new Set(reviews.map((r: any) => r.user_id))];
    console.log('👥 Fetching profiles for', userIds.length, 'users');

    const { data: profiles, error: profileError } = await supabaseClient
      .from('users_profile')
      .select('id, full_name')
      .in('id', userIds);

    if (profileError) {
      console.warn('⚠️ Could not fetch user profiles:', profileError);
    }

    // Merge profiles with reviews
    const profileMap = profiles?.reduce((acc: any, p: any) => {
      acc[p.id] = p;
      return acc;
    }, {}) || {};

    const enrichedReviews = reviews.map((r: any) => ({
      ...r,
      users_profile: profileMap[r.user_id] || { full_name: 'Anonymous', id: r.user_id },
    }));

    console.log('✅ Enriched', enrichedReviews.length, 'reviews with user data');

    // Calculate average rating
    const avgRating = enrichedReviews.length > 0
      ? (enrichedReviews.reduce((sum: number, r: any) => sum + r.rating, 0) / enrichedReviews.length).toFixed(1)
      : 0;

    console.log('⭐ Average rating:', avgRating);

    return NextResponse.json({
      success: true,
      data: {
        reviews: enrichedReviews || [],
        averageRating: parseFloat(avgRating as string),
        totalReviews: enrichedReviews?.length || 0,
      },
    });
  } catch (err: any) {
    console.error('[ERROR] Get reviews:', err);
    return NextResponse.json(
      { success: false, message: 'Internal server error: ' + err.message },
      { status: 500 }
    );
  }
}
