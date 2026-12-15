import { NextRequest, NextResponse } from 'next/server';
import { createAdminApiClient } from '@/lib/admin-api-auth';

export async function POST(request: NextRequest) {
  try {
    const auth = await createAdminApiClient(request);
    if (!auth.ok) return auth.response;

    const { supabase } = auth;
    const body = await request.json();
    const { orderId } = body;

    if (!orderId) {
      return NextResponse.json(
        { success: false, message: 'Order ID is required' },
        { status: 400 }
      );
    }

    // Complete the order and decrement stock atomically in Supabase.
    const { error } = await supabase.rpc('complete_order_and_decrement_stock', {
      p_order_id: orderId,
    });

    if (error) {
      console.error('Supabase error:', error);
      return NextResponse.json(
        { success: false, message: 'Failed to complete order and update stock: ' + error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Order marked as completed',
    });
  } catch (err: any) {
    console.error('[ERROR] Complete order:', err);
    return NextResponse.json(
      { success: false, message: 'Internal server error: ' + err.message },
      { status: 500 }
    );
  }
}
