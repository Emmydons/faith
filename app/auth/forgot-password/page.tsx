'use client';

import { useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import { ArrowLeft, Check } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { toast } from 'sonner';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/auth/reset-password`,
      });

      if (error) throw error;

      setSubmitted(true);
      toast.success('Password reset email sent! Check your inbox.');
    } catch (err: any) {
      console.error('Password reset error:', err);
      setError(err.message || 'Failed to send reset email. Please try again.');
      toast.error(err.message || 'Failed to send reset email');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-background">
      <Header />

      <main className="flex-1 flex items-center justify-center py-12 px-4">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="w-full max-w-md"
        >
          <div className="bg-white/40 backdrop-blur-2xl border border-white/60 rounded-3xl p-8 md:p-10 shadow-2xl">
            {/* Back Button */}
            <Link href="/auth/login" className="flex items-center gap-2 text-primary hover:text-primary/80 mb-6 font-medium text-sm">
              <ArrowLeft className="w-4 h-4" />
              Back to Login
            </Link>

            {submitted ? (
              <>
                <div className="flex items-center justify-center w-12 h-12 bg-green-100 rounded-2xl mx-auto mb-6">
                  <Check className="w-6 h-6 text-[#702538]" />
                </div>
                
                <h1 className="text-2xl font-black text-[#0a192f] text-center mb-2 tracking-tight">Check Your Email</h1>
                <p className="text-center text-slate-600 mb-6 font-medium">
                  We&apos;ve sent a password reset link to <span className="font-bold text-[#0a192f]">{email}</span>
                </p>

                <div className="bg-[#fff8dc] border border-[#ead58a] rounded-xl p-4 mb-6">
                  <p className="text-sm text-[#80651b]">
                    📧 <strong>Didn&apos;t get the email?</strong> Check your spam folder or try again with a different email address.
                  </p>
                </div>

                <Link href="/auth/login" className="w-full">
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className="w-full bg-[#ff7a00] text-white font-bold py-3 px-4 rounded-xl shadow-lg shadow-orange-500/20 hover:bg-[#e66e00] transition-colors"
                  >
                    Back to Login
                  </motion.button>
                </Link>
              </>
            ) : (
              <>
                <h1 className="text-2xl font-black text-[#0a192f] text-center mb-2 tracking-tight">Forgot Password?</h1>
                <p className="text-center text-slate-600 mb-6 font-medium">
                  Enter your email address and we&apos;ll send you a link to reset your password.
                </p>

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
                    <label className="block text-sm font-bold mb-2 text-[#0a192f]">Email Address</label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      className="w-full px-4 py-3 border border-slate-200 rounded-xl bg-white/50 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                      placeholder="you@example.com"
                    />
                  </div>

                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    type="submit"
                    disabled={loading}
                    className="w-full bg-[#ff7a00] text-white font-bold py-3 px-4 rounded-xl mt-6 shadow-lg shadow-orange-500/20 hover:bg-[#e66e00] transition-colors disabled:opacity-50"
                  >
                    {loading ? 'Sending...' : 'Send Reset Link'}
                  </motion.button>
                </form>

                <p className="mt-6 text-center text-sm text-slate-500">
                  Remember your password?{' '}
                  <Link href="/auth/login" className="text-primary hover:underline font-medium">
                    Sign in
                  </Link>
                </p>
              </>
            )}
          </div>
        </motion.div>
      </main>

      <Footer />
    </div>
  );
}
