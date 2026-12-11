import { NextRequest, NextResponse } from 'next/server';

const PAYSTACK_SECRET_KEY = process.env.PAYSTACK_SECRET_KEY;

export async function POST(request: NextRequest) {
  try {
    if (!PAYSTACK_SECRET_KEY) {
      console.error('[Payment Verification] ❌ PAYSTACK_SECRET_KEY is not set');
      return NextResponse.json(
        { success: false, message: 'Payment configuration error' },
        { status: 500 }
      );
    }

    const { reference, orderId } = await request.json();

    if (!reference || !orderId) {
      return NextResponse.json(
        { success: false, message: 'Missing reference or orderId' },
        { status: 400 }
      );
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
      return NextResponse.json(
        { success: false, message: 'Payment verification failed' },
        { status: 400 }
      );
    }

    // Payment verified successfully
    console.log('[Payment Verification] ✅ Payment verified:', {
      reference,
      orderId,
      amount: paystackData.data.amount,
    });

    return NextResponse.json({
      success: true,
      message: 'Payment verified successfully',
      data: paystackData.data,
    });
  } catch (error: any) {
    console.error('[Payment Verification] ❌ Error:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
