import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
export async function POST(request: NextRequest) {
  try {
    const accessToken = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '');
    const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!supabaseUrl || !publishableKey || !accessToken) {
      return NextResponse.json(
        { success: false, message: 'Sign in is required to place an order' },
        { status: 401 }
      );
    }
    const supabase = createClient(supabaseUrl, publishableKey, {
      global: { headers: { Authorization: `Bearer ${accessToken}` } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: { user }, error: authError } = await supabase.auth.getUser(accessToken);
    if (authError || !user) {
      return NextResponse.json(
        { success: false, message: 'Your session is invalid. Please sign in again.' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const {
      userId,
      orderNumber,
      status,
      totalAmount,
      subtotal,
      tax,
      shipping,
      shippingAddress,
      shippingCity,
      shippingState,
      shippingPostalCode,
      shippingCountry,
      paymentStatus,
      orderItems,
    } = body;

    if (!userId || userId !== user.id) {
      return NextResponse.json(
        { success: false, message: 'User ID is required' },
        { status: 400 }
      );
    }

    // Create the order as the authenticated customer; RLS verifies ownership.
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .insert({
        user_id: userId,
        order_number: orderNumber,
        status: status || 'pending',
        total_amount: totalAmount,
        subtotal: subtotal,
        tax: tax,
        shipping: shipping,
        shipping_address: shippingAddress,
        shipping_city: shippingCity,
        shipping_state: shippingState,
        shipping_postal_code: shippingPostalCode,
        shipping_country: shippingCountry,
        payment_status: paymentStatus || 'pending',
      })
      .select()
      .single();

    if (orderError) {
      console.error('Order insert error:', orderError);
      return NextResponse.json(
        { success: false, message: 'Failed to create order: ' + orderError.message },
        { status: 500 }
      );
    }

    // Create order items as the authenticated customer; RLS verifies ownership.
    if (orderItems && orderItems.length > 0) {
      const itemsWithOrderId = orderItems.map((item: any) => ({
        ...item,
        order_id: order.id,
      }));

      const { error: itemsError } = await supabase
        .from('order_items')
        .insert(itemsWithOrderId);

      if (itemsError) {
        console.error('Order items insert error:', itemsError);
        // Don't fail the whole request if items fail - order was already created
        console.warn('Warning: Order items creation failed, but order was created');
      }
    }

    return NextResponse.json({
      success: true,
      message: 'Order created successfully',
      data: order,
    });
  } catch (err: any) {
    console.error('[ERROR] Create order:', err);
    return NextResponse.json(
      { success: false, message: 'Internal server error: ' + err.message },
      { status: 500 }
    );
  }
}
