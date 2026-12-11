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

    console.log(`✅ Accepting order: ${orderId}`);

    const { error } = await supabase
      .from('orders')
      .update({ status: 'processing' })
      .eq('id', orderId);

    if (error) {
      console.error('❌ Error accepting order:', error);
      throw new Error(`Failed to accept order: ${error.message}`);
    }

    console.log('✅ Order accepted successfully');

    return NextResponse.json({
      success: true,
      message: 'Order accepted successfully',
    });
  } catch (error: any) {
    console.error('❌ Error in accept order API:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Failed to accept order' },
      { status: 500 }
    );
  }
}
