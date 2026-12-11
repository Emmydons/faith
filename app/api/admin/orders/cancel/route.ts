import { NextRequest, NextResponse } from 'next/server';
import { createAdminApiClient } from '@/lib/admin-api-auth';

export async function POST(request: NextRequest) {
  try {
    const auth = await createAdminApiClient(request);
    if (!auth.ok) return auth.response;

    const { orderId } = await request.json();

    if (!orderId) {
      return NextResponse.json(
        { success: false, message: 'Order ID is required' },
        { status: 400 }
      );
    }

    const { supabase } = auth;

    console.log(`❌ Cancelling order: ${orderId}`);

    const { error } = await supabase
      .from('orders')
      .update({ status: 'cancelled' })
      .eq('id', orderId);

    if (error) {
      console.error('❌ Error cancelling order:', error);
      throw new Error(`Failed to cancel order: ${error.message}`);
    }

    console.log('✅ Order cancelled successfully');

    return NextResponse.json({
      success: true,
      message: 'Order cancelled successfully',
    });
  } catch (error: any) {
    console.error('❌ Error in cancel order API:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Failed to cancel order' },
      { status: 500 }
    );
  }
}
