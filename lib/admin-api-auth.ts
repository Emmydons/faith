import { NextRequest, NextResponse } from 'next/server';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

type AdminApiClientResult =
  | { ok: true; supabase: SupabaseClient }
  | { ok: false; response: NextResponse };

export async function createAdminApiClient(request: NextRequest): Promise<AdminApiClientResult> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publicKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!supabaseUrl || !publicKey) {
    return {
      ok: false,
      response: NextResponse.json(
        { success: false, message: 'Supabase public configuration is missing on the server' },
        { status: 503 }
      ),
    };
  }

  const token = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '');
  if (!token) {
    return {
      ok: false,
      response: NextResponse.json(
        { success: false, message: 'Sign in is required' },
        { status: 401 }
      ),
    };
  }

  const supabase = createClient(supabaseUrl, publicKey, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: { user }, error: authError } = await supabase.auth.getUser(token);
  if (authError || !user) {
    return {
      ok: false,
      response: NextResponse.json(
        { success: false, message: 'Your session is invalid or expired. Please sign in again.' },
        { status: 401 }
      ),
    };
  }

  const { data: profile, error: profileError } = await supabase
    .from('users_profile')
    .select('is_admin')
    .eq('id', user.id)
    .maybeSingle();

  if (profileError || !profile?.is_admin) {
    return {
      ok: false,
      response: NextResponse.json(
        { success: false, message: 'Admin access is required' },
        { status: 403 }
      ),
    };
  }

  return { ok: true, supabase };
}
