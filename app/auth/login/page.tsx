'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { useAuth } from '@/lib/auth-context';
import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import { Eye, EyeOff, LogIn } from 'lucide-react';
import { supabase } from '@/lib/supabase';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { signIn } = useAuth();
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      await signIn(email, password);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Could not load your account after signing in');
      const { data: profile, error: profileError } = await supabase
        .from('users_profile')
        .select('is_admin')
        .eq('id', user.id)
        .maybeSingle();
      if (profileError) throw profileError;
      if (
        user.email?.toLowerCase() === 'admin@bellasworldcollectin.com.ng' &&
        !profile?.is_admin
      ) {
        setError('Your admin role is not enabled yet. Run the admin promotion UPDATE in the Supabase SQL Editor, then sign in again.');
        return;
      }
      router.push(profile?.is_admin ? '/admin' : '/account');
    } catch (err: any) {
      setError(err.message || 'Failed to sign in');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fashion-auth-page flex flex-col min-h-screen bg-background">
      <Header />

      <main className="auth-main flex-1 flex items-center justify-center py-12 px-4">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="auth-card-wrap w-full max-w-md"
        >
          <div className="fashion-auth-card bg-white/40 backdrop-blur-2xl border border-white/60 rounded-3xl p-8 md:p-10 shadow-2xl">
            <div className="fashion-auth-icon flex items-center justify-center w-12 h-12 mx-auto mb-6">
              <LogIn className="w-6 h-6" />
            </div>
            
            <p className="auth-eyebrow">9TH COLLECTIVE</p>
            <h1 className="text-3xl font-black text-[#0a192f] text-center mb-2 tracking-tight">Welcome back</h1>
            <p className="text-center text-slate-500 mb-8 font-medium">Sign in to your 9th Collective account</p>

            {error && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="bg-red-500/10 border border-red-500/30 text-red-600 px-4 py-3 rounded-xl mb-6 text-sm font-medium"
              >
                {error}
              </motion.div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="auth-label block text-sm font-bold mb-2">Email Address</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  required
                  className="fashion-auth-input w-full px-4 py-3 border bg-white/50 focus:outline-none focus:ring-1 transition-all"
                  placeholder="you@example.com"
                />
              </div>

              <div>
                <label className="auth-label block text-sm font-bold mb-2">Password</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="off"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    required
                    className="fashion-auth-input w-full px-4 py-3 border bg-white/50 focus:outline-none focus:ring-1 transition-all pr-12"
                    placeholder="••••••••"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((visible) => !visible)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-[#702538] transition-colors"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    aria-pressed={showPassword}
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                type="submit"
                disabled={loading}
                className="fashion-auth-submit w-full text-white font-bold py-3 px-4 mt-6 transition-colors disabled:opacity-50"
              >
                {loading ? 'Signing In...' : 'Sign In'}
              </motion.button>
            </form>

            <p className="mt-8 text-center text-sm text-slate-500">
              Don&apos;t have an account?{' '}
              <Link href="/auth/signup" className="text-primary hover:underline font-medium">
                Sign up
              </Link>
            </p>
          </div>
        </motion.div>
      </main>

      <Footer />
    </div>
  );
}
