import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { supabase } from '@/lib/supabase';

const PAYSTACK_SECRET_KEY = process.env.PAYSTACK_SECRET_KEY;

export async function POST(request: NextRequest) {
  try {
    if (!PAYSTACK_SECRET_KEY) {
      console.error('[Paystack Webhook] ❌ PAYSTACK_SECRET_KEY is not set');
      return NextResponse.json({ success: false }, { status: 401 });
    }

    // Get the raw body for signature verification
    const rawBody = await request.text();
    const signature = request.headers.get('x-paystack-signature') || '';

    // Verify Paystack signature
    const hash = crypto
      .createHmac('sha512', PAYSTACK_SECRET_KEY)
      .update(rawBody)
      .digest('hex');

    if (hash !== signature) {
      console.warn('[Paystack Webhook] ⚠️ Invalid signature');
      return NextResponse.json({ success: false }, { status: 401 });
    }

    const event = JSON.parse(rawBody);

    // Handle successful payment
    if (event.event === 'charge.success') {
      const { reference, metadata, amount } = event.data;

      console.log('[Paystack Webhook] ✅ Charge successful:', {
        reference,
        orderId: metadata.orderId,
        amount,
      });

      // Update order payment status in database
      const { error: updateError } = await (supabase as any)
        .from('orders')
        .update({
          payment_status: 'completed',
          status: 'processing',
          payment_reference: reference,
        })
        .eq('id', metadata.orderId);

      if (updateError) {
        console.error('[Paystack Webhook] ❌ Database update error:', updateError);
        return NextResponse.json({ success: false, error: updateError }, { status: 500 });
      }

      return NextResponse.json({ success: true });
    }

    // Handle failed payment
    if (event.event === 'charge.failed') {
      const { reference, metadata } = event.data;

      console.log('[Paystack Webhook] ❌ Charge failed:', {
        reference,
        orderId: metadata.orderId,
      });

      // Update order payment status
      const { error: updateError } = await (supabase as any)
        .from('orders')
        .update({
          payment_status: 'failed',
          status: 'cancelled',
        })
        .eq('id', metadata.orderId);

      if (updateError) {
        console.error('[Paystack Webhook] ❌ Database update error:', updateError);
        return NextResponse.json({ success: false, error: updateError }, { status: 500 });
      }

      return NextResponse.json({ success: true });
    }

    console.log('[Paystack Webhook] ℹ️ Unhandled event:', event.event);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('[Paystack Webhook] ❌ Error:', error);
    return NextResponse.json(
      { success: false, message: error.message },
      { status: 500 }
    );
  }
}
