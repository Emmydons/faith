import { NextRequest, NextResponse } from 'next/server';

const PAYSTACK_SECRET_KEY = process.env.PAYSTACK_SECRET_KEY;
const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

export async function POST(request: NextRequest) {
  try {
    if (!PAYSTACK_SECRET_KEY) {
      console.error('[Paystack Initialize] ❌ PAYSTACK_SECRET_KEY is not set');
      return NextResponse.json(
        { success: false, message: 'Payment configuration error' },
        { status: 500 }
      );
    }

    const { email, amount, orderId, fullName } = await request.json();

    if (!email || !amount || !orderId) {
      return NextResponse.json(
        { success: false, message: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Initialize transaction with Paystack (server-side)
    const response = await fetch('https://api.paystack.co/transaction/initialize', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${PAYSTACK_SECRET_KEY}`,
      },
      body: JSON.stringify({
        email: email,
        amount: amount,
        callback_url: `${APP_URL}/api/payment/callback`,
        metadata: {
          orderId: orderId,
          orderNumber: `ORD-${Date.now()}`,
          custom_fields: [
            {
              display_name: 'Customer Name',
              variable_name: 'customer_name',
              value: fullName,
            },
          ],
        },
      }),
    });

    const data = await response.json();

    if (!data.status) {
      return NextResponse.json(
        { success: false, message: data.message || 'Failed to initialize payment' },
        { status: 400 }
      );
    }

    console.log('[Paystack Initialize] ✅ Transaction initialized:', {
      reference: data.data.reference,
      orderId,
      callbackUrl: `${APP_URL}/api/payment/callback`,
    });

    return NextResponse.json({
      success: true,
      authorizationUrl: data.data.authorization_url,
      accessCode: data.data.access_code,
      reference: data.data.reference,
    });
  } catch (error: any) {
    console.error('[Paystack Initialize] ❌ Error:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
