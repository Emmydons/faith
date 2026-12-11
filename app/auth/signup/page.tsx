'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { useAuth } from '@/lib/auth-context';
import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import { UserPlus, Eye, EyeOff } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function SignupPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [location, setLocation] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { signUp } = useAuth();
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    setLoading(true);

    try {
      await signUp(email, password, fullName, phone, location);
      router.push('/auth/login?message=Check your email to confirm your account');
    } catch (err: any) {
      setError(err.message || 'Failed to sign up');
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
              <UserPlus className="w-6 h-6" />
            </div>
            
            <p className="auth-eyebrow">9TH COLLECTIVE</p>
            <h1 className="text-3xl font-black text-[#0a192f] text-center mb-2 tracking-tight">Create your account</h1>
            <p className="text-center text-slate-500 mb-8 font-medium">A more personal way to shop your favourite edit</p>

            {error && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="bg-red-500/10 border border-red-500/30 text-red-600 px-4 py-3 rounded-xl mb-6 text-sm font-medium"
              >
                {error}
              </motion.div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="auth-label block text-sm font-bold mb-2">Full Name</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                  className="fashion-auth-input w-full px-4 py-3 border bg-white/50 focus:outline-none focus:ring-1 transition-all"
                  placeholder="John Doe"
                />
              </div>

              <div>
                <label className="auth-label block text-sm font-bold mb-2">Email Address</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="fashion-auth-input w-full px-4 py-3 border bg-white/50 focus:outline-none focus:ring-1 transition-all"
                  placeholder="you@example.com"
                />
              </div>

              <div>
                <label className="auth-label block text-sm font-bold mb-2">Phone Number</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="fashion-auth-input w-full px-4 py-3 border bg-white/50 focus:outline-none focus:ring-1 transition-all"
                  placeholder="+1 (555) 000-0000"
                />
              </div>

              <div>
                <label className="auth-label block text-sm font-bold mb-2">Location / Address</label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="fashion-auth-input w-full px-4 py-3 border bg-white/50 focus:outline-none focus:ring-1 transition-all"
                  placeholder="City, State"
                />
              </div>

              <div>
                <label className="auth-label block text-sm font-bold mb-2">Password</label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="fashion-auth-input w-full px-4 py-3 border bg-white/50 focus:outline-none focus:ring-1 transition-all pr-10"
                    placeholder="••••••••"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-3.5 text-slate-500 hover:text-slate-700 transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="auth-label block text-sm font-bold mb-2">Confirm Password</label>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    className="fashion-auth-input w-full px-4 py-3 border bg-white/50 focus:outline-none focus:ring-1 transition-all pr-10"
                    placeholder="••••••••"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-3.5 text-slate-500 hover:text-slate-700 transition-colors"
                  >
                    {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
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
                {loading ? 'Creating Account...' : 'Sign Up'}
              </motion.button>
            </form>

            <p className="mt-6 text-center text-sm text-muted-foreground">
              Already have an account?{' '}
              <Link href="/auth/login" className="text-primary hover:underline font-medium">
                Sign in
              </Link>
            </p>
          </div>
        </motion.div>
      </main>

      <Footer />
    </div>
  );
}
