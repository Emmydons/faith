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

    console.log(`🗑️ Deleting order: ${orderId}`);

    // Delete order items first
    const { error: itemsError } = await supabase
      .from('order_items')
      .delete()
      .eq('order_id', orderId);

    if (itemsError) {
      console.error('❌ Error deleting order items:', itemsError);
      throw new Error(`Failed to delete order items: ${itemsError.message}`);
    }

    console.log('✅ Order items deleted');

    // Delete the order
    const { error: orderError } = await supabase
      .from('orders')
      .delete()
      .eq('id', orderId);

    if (orderError) {
      console.error('❌ Error deleting order:', orderError);
      throw new Error(`Failed to delete order: ${orderError.message}`);
    }

    console.log('✅ Order deleted successfully');

    return NextResponse.json({
      success: true,
      message: 'Order deleted successfully',
    });
  } catch (error: any) {
    console.error('❌ Error in delete order API:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Failed to delete order' },
      { status: 500 }
    );
  }
}
