import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

export async function POST(request: NextRequest) {
  try {
    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      console.error('[Cart Clear] ❌ Missing Supabase configuration');
      return NextResponse.json(
        { success: false, message: 'Server configuration error' },
        { status: 500 }
      );
    }

    const { userId } = await request.json();

    if (!userId) {
      return NextResponse.json(
        { success: false, message: 'Missing userId' },
        { status: 400 }
      );
    }

    console.log('[Cart Clear] 📥 Request to clear cart for user:', userId);

    // Create service role client to bypass RLS
    const supabaseClient = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false },
    });

    // Clear all cart items for this user
    const { error, count } = await supabaseClient
      .from('carts')
      .delete()
      .eq('user_id', userId);

    if (error) {
      console.error('[Cart Clear] ❌ Failed to clear cart:', {
        message: error.message,
        code: error.code,
      });
      return NextResponse.json(
        { success: false, message: `Failed to clear cart: ${error.message}` },
        { status: 400 }
      );
    }

    console.log('[Cart Clear] ✅ Cart cleared successfully, deleted:', count, 'items');

    return NextResponse.json({
      success: true,
      message: 'Cart cleared',
      deletedCount: count,
    });
  } catch (err: any) {
    console.error('[Cart Clear] ❌ Error:', err);
    return NextResponse.json(
      { success: false, message: err.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
