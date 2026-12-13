import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';

export async function POST() {
  try {
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL || '',
      process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || ''
    );

    // Sign out the user
    const { error } = await supabase.auth.signOut();

    if (error) {
      console.error('Logout error:', error);
      return NextResponse.json(
        { error: 'Failed to logout', details: error.message },
        { status: 500 }
      );
    }

    // Redirect to home page
    return NextResponse.json({ success: true, message: 'Logged out successfully' }, { status: 200 });
  } catch (error: any) {
    console.error('Logout exception:', error);
    return NextResponse.json(
      { error: 'Server error during logout' },
      { status: 500 }
    );
  }
}

export async function GET() {
  // Handle GET requests too (some clients send GET)
  return POST();
}
