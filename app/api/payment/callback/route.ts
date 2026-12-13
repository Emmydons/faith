import { NextRequest, NextResponse } from 'next/server';

const PAYSTACK_SECRET_KEY = process.env.PAYSTACK_SECRET_KEY;
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const reference = searchParams.get('reference');

    if (!reference) {
      return NextResponse.redirect(new URL('/checkout?error=no-reference', request.url));
    }

    if (!PAYSTACK_SECRET_KEY) {
      console.error('[Paystack Callback] ❌ PAYSTACK_SECRET_KEY is not set');
      return NextResponse.redirect(new URL('/checkout?error=config-error', request.url));
    }

    // Verify payment with Paystack
    const paystackResponse = await fetch(
      `https://api.paystack.co/transaction/verify/${reference}`,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${PAYSTACK_SECRET_KEY}`,
        },
      }
    );

    const paystackData = await paystackResponse.json();

    if (!paystackData.status || paystackData.data.status !== 'success') {
      console.error('[Paystack Callback] ❌ Payment verification failed:', paystackData);
      return NextResponse.redirect(new URL('/checkout?error=payment-failed', request.url));
    }

    // Get order ID from metadata
    const orderId = paystackData.data.metadata?.orderId;

    if (!orderId) {
      console.error('[Paystack Callback] ❌ No orderId in metadata');
      return NextResponse.redirect(new URL('/checkout?error=no-order', request.url));
    }

    // Get user ID first to pass to update endpoint
    const orderCheckResponse = await fetch(
      `${SUPABASE_URL}/rest/v1/orders?id=eq.${orderId}&select=user_id`,
      {
        method: 'GET',
        headers: {
          'apikey': SUPABASE_SERVICE_ROLE_KEY!,
          'Authorization': `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
        },
      }
    );

    const orderCheckData = await orderCheckResponse.json();
    if (!orderCheckData || orderCheckData.length === 0) {
      console.error('[Paystack Callback] ❌ Order not found');
      const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
      return NextResponse.redirect(new URL(`/checkout/success?orderId=${orderId}&error=order-not-found`, baseUrl));
    }

    const userId = orderCheckData[0].user_id;

    // Use internal update endpoint (works with service role)
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
    const updateResponse = await fetch(
      `${baseUrl}/api/payment/update-order`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          orderId,
          reference,
          userId,
        }),
      }
    );

    const updateData = await updateResponse.json();
    if (!updateData.success) {
      console.error('[Paystack Callback] ❌ Failed to update order:', updateData.message);
      return NextResponse.redirect(new URL(`/checkout/success?orderId=${orderId}&error=order-update-failed`, baseUrl));
    }

    // Clear cart using API endpoint (background, non-critical)
    try {
      await fetch(
        `${baseUrl}/api/cart/clear`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ userId }),
        }
      );
    } catch (err) {
      console.error('[Paystack Callback] Cart clear error (non-critical):', err);
    }

    console.log('[Paystack Callback] ✅ Payment verified and order updated:', {
      reference,
      orderId,
      amount: paystackData.data.amount,
    });

    // Redirect to success page
    return NextResponse.redirect(new URL(`/checkout/success?orderId=${orderId}`, baseUrl));
  } catch (error: any) {
    console.error('[Paystack Callback] ❌ Error:', error);
    return NextResponse.redirect(new URL('/checkout?error=callback-error', request.url));
  }
}
