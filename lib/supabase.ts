import { createClient } from '@supabase/supabase-js';
import type { Database } from './database.types';

// Supabase clients require the project root URL. Normalise old deployments
// that may still have `/rest/v1` or `/auth/v1` saved in the environment value.
const configuredSupabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseUrl = configuredSupabaseUrl?.replace(/\/(rest\/v1|auth\/v1)\/?$/, '').replace(/\/$/, '');
const supabaseAnonKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

// Single client instance for browser
export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
  },
});
