import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

export async function POST(request: NextRequest) {
  try {
    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      console.error('[Order Update] ❌ Missing Supabase configuration');
      return NextResponse.json(
        { success: false, message: 'Server configuration error' },
        { status: 500 }
      );
    }

    const { orderId, reference, userId } = await request.json();

    console.log('[Order Update] 📥 Request received:', { orderId, reference, userId });

    if (!orderId || !reference || !userId) {
      console.error('[Order Update] Missing fields:', { orderId, reference, userId });
      return NextResponse.json(
        { success: false, message: 'Missing required fields' },
        { status: 400 }
      );
    }

    console.log('[Order Update] Starting update for orderId:', orderId);

    // Create service role client to bypass RLS
    const supabaseClient = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false },
    });

    // First verify order exists
    const { data: orderCheck, error: checkError } = await supabaseClient
      .from('orders')
      .select('id, user_id, payment_status')
      .eq('id', orderId)
      .single();

    if (checkError) {
      console.error('[Order Update] ❌ Order check failed:', { error: checkError.message, code: checkError.code });
      return NextResponse.json(
        { success: false, message: `Order check failed: ${checkError.message}` },
        { status: 404 }
      );
    }

    if (!orderCheck) {
      console.error('[Order Update] ❌ Order not found:', orderId);
      return NextResponse.json(
        { success: false, message: 'Order not found' },
        { status: 404 }
      );
    }

    console.log('[Order Update] ✅ Order found:', { id: orderCheck.id, currentStatus: orderCheck.payment_status });

    // Update order with payment confirmation
    const { data, error } = await supabaseClient
      .from('orders')
      .update({
        payment_status: 'completed',
        status: 'processing',
        stripe_payment_id: reference,
      })
      .eq('id', orderId)
      .select()
      .single();

    if (error) {
      console.error('[Order Update] ❌ Update failed:', {
        message: error.message,
        code: error.code,
        details: error.details,
        hint: error.hint,
      });
      return NextResponse.json(
        { success: false, message: `Failed to update order: ${error.message}` },
        { status: 400 }
      );
    }

    if (!data) {
      console.error('[Order Update] ❌ No data returned after update');
      return NextResponse.json(
        { success: false, message: 'Update returned no data' },
        { status: 400 }
      );
    }

    console.log('[Order Update] ✅ Order updated successfully:', {
      orderId,
      newStatus: data.status,
      newPaymentStatus: data.payment_status,
      reference: reference,
    });

    return NextResponse.json({
      success: true,
      message: 'Order updated successfully',
      data,
    });
  } catch (error: any) {
    console.error('[Order Update] ❌ Unexpected error:', error.message || error);
    return NextResponse.json(
      { success: false, message: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
