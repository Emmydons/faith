'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import { useAuth } from '@/lib/auth-context';
import { motion } from 'framer-motion';
import { User, Mail, Phone, MapPin, LogOut, Edit2, Package, Key } from 'lucide-react';
import { supabase } from '@/lib/supabase';

export default function AccountPage() {
  const { user, profile, loading, signOut } = useAuth();
  const router = useRouter();
  const [isEditing, setIsEditing] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [formData, setFormData] = useState({
    full_name: '',
    phone: '',
    address: '',
    city: '',
    state: '',
    postal_code: '',
    country: '',
  });
  const [saving, setSaving] = useState(false);
  const [profileRetry, setProfileRetry] = useState(0);

  useEffect(() => {
    if (!loading && !user) {
      router.push('/auth/login');
    }
  }, [user, loading, router]);

  // Update formData whenever profile from context changes
  useEffect(() => {
    if (profile) {
      console.log('✅ Profile updated in account page, syncing form data:', profile);
      setFormData({
        full_name: profile.full_name || '',
        phone: profile.phone || '',
        address: profile.address || '',
        city: profile.city || '',
        state: profile.state || '',
        postal_code: profile.postal_code || '',
        country: profile.country || '',
      });
    }
  }, [profile]);

  // Refetch profile if it's still empty after user is loaded
  useEffect(() => {
    if (user && !profile && profileRetry < 5) {
      const timer = setTimeout(async () => {
        console.log(`⏳ Retrying profile fetch (attempt ${profileRetry + 1})...`);
        const { data } = await supabase
          .from('users_profile')
          .select('*')
          .eq('id', user.id)
          .maybeSingle();

        if (data) {
          console.log('✅ Profile refetched successfully:', data);
          setFormData({
            full_name: data.full_name || '',
            phone: data.phone || '',
            address: data.address || '',
            city: data.city || '',
            state: data.state || '',
            postal_code: data.postal_code || '',
            country: data.country || '',
          });
        }
        setProfileRetry(prev => prev + 1);
      }, 1000);

      return () => clearTimeout(timer);
    }
  }, [user, profile, profileRetry]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSave = async () => {
    if (!user) return;

    setSaving(true);
    try {
      const { error } = await supabase
        .from('users_profile')
        .update(formData)
        .eq('id', user.id);

      if (error) throw error;

      setIsEditing(false);
      alert('Profile updated successfully!');
    } catch (error: any) {
      alert('Error updating profile: ' + (error?.message || 'Unknown error'));
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      console.log('🔐 Starting logout...');
      await signOut();
      console.log('✅ Logout successful, redirecting to home...');
      router.push('/');
    } catch (error) {
      console.error('❌ Logout error:', error);
      alert('Error during logout. Please try again.');
      setIsLoggingOut(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-[#0a192f]">Loading your profile...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div className="fashion-account flex flex-col min-h-screen bg-white">
      <Header />

      <main className="flex-1 py-16 px-4">
        <div className="max-w-4xl mx-auto">
          {/* Page Title */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="mb-12"
          >
            <p className="shop-eyebrow">9TH COLLECTIVE</p>
            <h1 className="account-title">Your account</h1>
            <p className="text-slate-500 text-lg">Manage your details and keep track of your orders</p>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-6">
            {/* Profile Card */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="md:col-span-1"
            >
              <div className="fashion-account-card bg-white border border-slate-100 p-6 shadow-sm transition-shadow">
                <div className="account-avatar w-20 h-20 flex items-center justify-center mx-auto mb-4">
                  <User className="w-10 h-10 text-white" />
                </div>
                <h2 className="text-center text-xl font-bold text-[#0a192f] mb-1">
                  {formData.full_name || 'User'}
                </h2>
                <p className="text-center text-sm text-slate-500 break-all mb-6">{user.email}</p>
                <Link href="/auth/change-password" className="w-full block mb-3">
                  <button className="account-primary w-full font-bold py-2 px-4 transition-colors flex items-center justify-center gap-2">
                    <Key className="w-4 h-4" />
                    Change Password
                  </button>
                </Link>
                <button
                  onClick={handleLogout}
                  disabled={isLoggingOut}
                  className="account-danger w-full font-bold py-2 px-4 transition-colors flex items-center justify-center gap-2"
                >
                  <LogOut className="w-4 h-4" />
                  {isLoggingOut ? 'Logging out...' : 'Logout'}
                </button>
              </div>
            </motion.div>

            {/* Info Cards */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="md:col-span-2"
            >
              <div className="fashion-account-card bg-white border border-slate-100 p-8 shadow-sm">
                <div className="flex items-center justify-between mb-8">
                  <h3 className="text-2xl font-bold text-[#0a192f]">Profile Information</h3>
                  {!isEditing && (
                    <button
                      onClick={() => setIsEditing(true)}
                      className="account-primary font-bold py-2 px-4 transition-colors flex items-center gap-2"
                    >
                      <Edit2 className="w-4 h-4" />
                      Edit
                    </button>
                  )}
                </div>

                {!isEditing ? (
                  /* Display Mode */
                  <div className="space-y-6">
                    {/* Email */}
                    <div className="flex gap-4">
                      <Mail className="w-5 h-5 text-[#702538] flex-shrink-0 mt-1" />
                      <div className="flex-1">
                        <p className="text-sm text-slate-500 font-medium">Email</p>
                        <p className="text-[#0a192f] font-semibold">{user.email}</p>
                      </div>
                    </div>

                    {/* Phone */}
                    <div className="flex gap-4">
                      <Phone className="w-5 h-5 text-[#702538] flex-shrink-0 mt-1" />
                      <div className="flex-1">
                        <p className="text-sm text-slate-500 font-medium">Phone</p>
                        <p className="text-[#0a192f] font-semibold">{formData.phone || '-'}</p>
                      </div>
                    </div>

                    {/* Address */}
                    <div className="flex gap-4">
                      <MapPin className="w-5 h-5 text-[#702538] flex-shrink-0 mt-1" />
                      <div className="flex-1">
                        <p className="text-sm text-slate-500 font-medium">Location</p>
                        <p className="text-[#0a192f] font-semibold">
                          {[formData.city, formData.state, formData.postal_code, formData.country]
                            .filter(Boolean)
                            .join(', ') || '-'}
                        </p>
                        {formData.address && (
                          <p className="text-slate-600 text-sm mt-1">{formData.address}</p>
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  /* Edit Mode */
                  <div className="space-y-5">
                    <div>
                      <label className="block text-sm font-bold text-[#0a192f] mb-2">Full Name</label>
                      <input
                        type="text"
                        name="full_name"
                        value={formData.full_name}
                        onChange={handleInputChange}
                        className="fashion-account-input w-full px-4 py-3 border bg-white focus:outline-none focus:ring-1 transition-all"
                        placeholder="Enter your full name"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-bold text-[#0a192f] mb-2">Phone</label>
                      <input
                        type="tel"
                        name="phone"
                        value={formData.phone}
                        onChange={handleInputChange}
                        className="fashion-account-input w-full px-4 py-3 border bg-white focus:outline-none focus:ring-1 transition-all"
                        placeholder="+1 (555) 000-0000"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-bold text-[#0a192f] mb-2">Address</label>
                      <input
                        type="text"
                        name="address"
                        value={formData.address}
                        onChange={handleInputChange}
                        className="fashion-account-input w-full px-4 py-3 border bg-white focus:outline-none focus:ring-1 transition-all"
                        placeholder="Street address"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-bold text-[#0a192f] mb-2">City</label>
                        <input
                          type="text"
                          name="city"
                          value={formData.city}
                          onChange={handleInputChange}
                          className="fashion-account-input w-full px-4 py-3 border bg-white focus:outline-none focus:ring-1 transition-all"
                          placeholder="City"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-bold text-[#0a192f] mb-2">State</label>
                        <input
                          type="text"
                          name="state"
                          value={formData.state}
                          onChange={handleInputChange}
                          className="fashion-account-input w-full px-4 py-3 border bg-white focus:outline-none focus:ring-1 transition-all"
                          placeholder="State"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-bold text-[#0a192f] mb-2">Postal Code</label>
                        <input
                          type="text"
                          name="postal_code"
                          value={formData.postal_code}
                          onChange={handleInputChange}
                          className="fashion-account-input w-full px-4 py-3 border bg-white focus:outline-none focus:ring-1 transition-all"
                          placeholder="Postal Code"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-bold text-[#0a192f] mb-2">Country</label>
                        <input
                          type="text"
                          name="country"
                          value={formData.country}
                          onChange={handleInputChange}
                          className="fashion-account-input w-full px-4 py-3 border bg-white focus:outline-none focus:ring-1 transition-all"
                          placeholder="Country"
                        />
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex gap-4 pt-4">
                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={handleSave}
                        disabled={saving}
                        className="account-primary flex-1 font-bold py-3 px-4 transition-colors disabled:opacity-50"
                      >
                        {saving ? 'Saving...' : 'Save Changes'}
                      </motion.button>
                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => setIsEditing(false)}
                        className="account-secondary flex-1 font-bold py-3 px-4 transition-colors"
                      >
                        Cancel
                      </motion.button>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </div>

          {/* Quick Links Section */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="mt-12"
          >
              <h2 className="account-title account-title-small mb-4">Your orders</h2>
            <Link
              href="/account/orders"
              className="fashion-account-card block bg-white border border-slate-100 p-6 shadow-sm hover:shadow-md transition-all"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-[#702538]/10 flex items-center justify-center">
                  <Package className="w-6 h-6 text-[#702538]" />
                </div>
                <div>
                  <h3 className="font-bold text-[#0a192f]">My Orders</h3>
                  <p className="text-sm text-slate-500">View your order history and status</p>
                </div>
              </div>
            </Link>
          </motion.div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
