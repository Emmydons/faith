import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_PUBLIC_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export async function GET(request: NextRequest) {
  try {
    if (!SUPABASE_URL || !SUPABASE_PUBLIC_KEY) {
      return NextResponse.json(
        { success: false, message: 'Missing Supabase configuration' },
        { status: 503 }
      );
    }

    const token = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '');
    if (!token) {
      return NextResponse.json({ success: false, message: 'Sign in is required' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '0');
    const itemsPerPage = 20;
    const from = page * itemsPerPage;
    const to = from + itemsPerPage - 1;

    // Use the signed-in admin session so order access is checked by Supabase RLS.
    const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLIC_KEY, {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    if (authError || !user) {
      return NextResponse.json({ success: false, message: 'Your session is invalid or expired' }, { status: 401 });
    }
    const { data: profile, error: profileError } = await supabase
      .from('users_profile')
      .select('is_admin')
      .eq('id', user.id)
      .maybeSingle();
    if (profileError || !profile?.is_admin) {
      return NextResponse.json({ success: false, message: 'Admin access is required' }, { status: 403 });
    }

    // Fetch orders under the verified admin session.
    const { data: orders, error } = await supabase
      .from('orders')
      .select(`
        id,
        order_number,
        total_amount,
        status,
        payment_status,
        created_at,
        shipping_address,
        shipping_city,
        shipping_state,
        shipping_postal_code,
        user_id
      `)
      .order('created_at', { ascending: false })
      .range(from, to);

    if (error) {
      throw new Error(error.message);
    }

    // Fetch customer details for each order
    const enrichedOrders = await Promise.all(
      (orders || []).map(async (order: any) => {
        // Fetch user profile
        const { data: profile } = await supabase
          .from('users_profile')
          .select('full_name, phone, email')
          .eq('id', order.user_id)
          .single();

        // Fetch order items
        const { data: items } = await supabase
          .from('order_items')
          .select('product_id, product_name, quantity, product_price, products(image_url)')
          .eq('order_id', order.id);

        return {
          ...order,
          users_profile: profile || { full_name: 'N/A', phone: 'N/A', email: 'N/A' },
          order_items: (items || []).map((item: any) => ({
            ...item,
            image_url: item.products?.image_url || null,
          })),
        };
      })
    );

    return NextResponse.json({
      success: true,
      data: enrichedOrders,
    });
  } catch (error: any) {
    console.error('[Admin Orders API] ❌ Error:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Failed to fetch orders' },
      { status: 500 }
    );
  }
}
