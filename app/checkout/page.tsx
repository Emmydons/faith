'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/lib/auth-context';
import { useCartStore } from '@/lib/cart-store';
import { supabase } from '@/lib/supabase';
import { parseVariantSelectionStore, PRODUCT_VARIANT_SELECTIONS_KEY } from '@/lib/product-variants';
import { getShippingFeeWithTerminalAfrica, getTerminalAfricaAllQuotes } from '@/lib/terminal-africa';
import { ArrowLeft, Loader, Truck } from 'lucide-react';

// Mark this page as dynamic (depends on authentication)
export const dynamic = 'force-dynamic';

export default function CheckoutPage() {
  const router = useRouter();
  const { user, profile, loading: authLoading } = useAuth();
  const cartStore = useCartStore();
  const [isClient, setIsClient] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [availableStates, setAvailableStates] = useState<string[]>([]);
  const [deliveryAreas, setDeliveryAreas] = useState<Array<{ area_name: string; delivery_price: number }>>([]);
  const [shippingFee, setShippingFee] = useState<number>(0);
  const [shippingLoading, setShippingLoading] = useState(false);
  const [shippingQuotes, setShippingQuotes] = useState<Array<{
    id: string;
    courier: string;
    amount: number;
    currency: string;
    description: string;
    delivery_time?: string;
  }>>([]);
  const [selectedShippingId, setSelectedShippingId] = useState<string>('');

  // Form state
  const [formData, setFormData] = useState({
    fullName: profile?.full_name || '',
    email: user?.email || '',
    phone: profile?.phone || '',
    address: profile?.address || '',
    city: profile?.city || '',
    state: profile?.state || '',
    country: profile?.country || '',
  });

  useEffect(() => {
    setIsClient(true);
    const loadDeliveryLocations = async () => {
      const { data } = await supabase
        .from('delivery_locations')
        .select('state_name')
        .eq('is_active', true)
        .order('state_name', { ascending: true });
      setAvailableStates((data || []).map((location) => location.state_name));
    };
    loadDeliveryLocations();
    
    // Update page title for SEO
    document.title = 'Checkout - 9th Collective';
    document.querySelector('meta[name="description"]')?.setAttribute('content', 
      'Place your 9th Collective order on WhatsApp.');
  }, []);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/auth/login');
      return;
    }

    if (user && isClient && cartStore.items.length === 0) {
      cartStore.fetchCart(user.id);
    }
  }, [user, authLoading, isClient]);

  // Calculate shipping when state changes
  useEffect(() => {
    const calculateShipping = async () => {
      if (!formData.state) {
        setShippingFee(0);
        setShippingQuotes([]);
        setDeliveryAreas([]);
        return;
      }

      setShippingLoading(true);
      try {
        console.log(`📍 Fetching delivery price for: ${formData.state}`);

        // Fetch delivery price from our admin-managed database
        const params = new URLSearchParams({ state: formData.state });
        if (formData.city) params.set('area', formData.city);
        const response = await fetch(`/api/delivery/price?${params.toString()}`);
        const data = await response.json();

        if (data.success) {
          console.log(`✅ Delivery price: ₦${data.price} (${data.source})`);
          setShippingFee(data.price);
          setDeliveryAreas(data.areas || []);
          setShippingQuotes([]);
          setSelectedShippingId('');
        } else {
          console.error('Failed to fetch delivery price:', data.message);
          setShippingFee(4000); // Default fallback
        }
      } catch (err) {
        console.error('Error calculating shipping:', err);
        setShippingFee(4000); // Default fallback
      } finally {
        setShippingLoading(false);
      }
    };

    calculateShipping();
  }, [formData.state, formData.city]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => name === 'state'
      ? { ...prev, state: value, city: '' }
      : { ...prev, [name]: value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (!user) throw new Error('User not authenticated');

      // Calculate totals
      const orderNumber = `ORD-${Date.now()}`;
      const subtotal = cartStore.getTotal();
      const totalAmount = subtotal + shippingFee;

      // Prepare order items
      const orderItems = cartStore.items.map((item) => ({
        user_id: user.id,
        product_id: item.product_id,
        product_name: item.product?.name || 'Unknown Product',
        product_price: item.product?.sale_price || item.product?.price || 0,
        quantity: item.quantity,
        subtotal: (item.product?.sale_price || item.product?.price || 0) * item.quantity,
      }));

      console.log('📤 Creating order via /api/orders/create...');

      // Use the new API endpoint that uses service role key to bypass RLS
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) throw new Error('Your session expired. Please sign in again.');

      const response = await fetch('/api/orders/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          userId: user.id,
          orderNumber: orderNumber,
          status: 'pending',
          totalAmount: totalAmount,
          subtotal: subtotal,
          tax: 0,
          shipping: shippingFee,
          shippingAddress: formData.address,
          shippingCity: formData.city,
          shippingState: formData.state,
          shippingPostalCode: '',
          shippingCountry: formData.country,
          paymentStatus: 'pending',
          orderItems: orderItems,
        }),
      });

      const result = await response.json();

      if (!result.success) {
        throw new Error(result.message || 'Failed to create order');
      }

      console.log('✅ Order created successfully:', result.data.id);

      // Update user profile
      try {
        // @ts-ignore - Supabase types have 'never' type issue
        await supabase.from('users_profile').update({
          full_name: formData.fullName,
          phone: formData.phone,
          address: formData.address,
          city: formData.city,
          state: formData.state,
          country: formData.country,
        }).eq('id', user.id);
      } catch (profileError) {
        console.error('Profile update error:', profileError);
      }

      const selectedVariantsByProduct = parseVariantSelectionStore(localStorage.getItem(PRODUCT_VARIANT_SELECTIONS_KEY));
      const lines = cartStore.items.map((item) => {
        const price = item.product?.sale_price || item.product?.price || 0;
        return `• ${item.product?.name || 'Item'} × ${item.quantity} — ₦${(price * item.quantity).toLocaleString('en-NG')}`;
      });
      const linesWithOptions = cartStore.items.map((item, index) => {
        const options = Object.entries(selectedVariantsByProduct[item.product_id] || {}).map(([name, value]) => `${name}: ${value}`).join(', ');
        return options ? `${lines[index]} (Options: ${options})` : lines[index];
      });
      const message = [
        'Hello 9th Collective, I would like to confirm this order:',
        `Order: ${orderNumber}`,
        ...linesWithOptions,
        `Subtotal: ₦${subtotal.toLocaleString('en-NG')}`,
        `Delivery: ₦${shippingFee.toLocaleString('en-NG')}`,
        `Total: ₦${totalAmount.toLocaleString('en-NG')}`,
        `Customer: ${formData.fullName}`,
        `Phone: ${formData.phone}`,
        `Delivery address: ${formData.address}, ${formData.city}, ${formData.state}, ${formData.country}`,
        `Email: ${formData.email}`,
      ].join('\n');
      localStorage.removeItem(PRODUCT_VARIANT_SELECTIONS_KEY);
      await cartStore.clearCart(user.id);
      window.location.href = `https://wa.me/2349066445298?text=${encodeURIComponent(message)}`;
    } catch (err: any) {
      console.error('[Checkout] Error:', err);
      setError(err.message || 'Failed to process order');
    } finally {
      setLoading(false);
    }
  };

  if (!isClient) {
    return null;
  }

  if (authLoading) {
    return (
      <div className="flex flex-col min-h-screen bg-background">
        <Header />
        <Footer />
      </div>
    );
  }

  if (!user) {
    return null;
  }

  const total = cartStore.getTotal();
  const grandTotal = total + shippingFee;

  return (
    <div className="flex flex-col min-h-screen bg-background">
      <Header />

      <main className="flex-1">
        <div className="container mx-auto px-4 py-12">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <button
              onClick={() => router.push('/cart')}
              className="flex items-center gap-2 text-primary hover:text-primary/80 mb-8 font-medium"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Cart
            </button>

            <h1 className="text-4xl md:text-5xl font-black text-[#0a192f] mb-8 tracking-tight">Checkout</h1>
          </motion.div>

          {error && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="bg-red-500/10 border border-red-500/30 text-red-600 px-6 py-4 rounded-xl mb-8 font-medium"
            >
              {error}
            </motion.div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
            {/* Checkout Form */}
            <motion.div 
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6 }}
              className="lg:col-span-2"
            >
              <form onSubmit={handleSubmit} className="space-y-8">
                {/* Shipping Information */}
                <div className="bg-white/40 backdrop-blur-2xl border border-white/60 rounded-2xl p-8 shadow-lg">
                  <h2 className="text-2xl font-black text-[#0a192f] mb-6 tracking-tight">Shipping Address</h2>
                  <div className="grid grid-cols-2 gap-5">
                    <input
                      type="text"
                      name="fullName"
                      placeholder="Full Name"
                      value={formData.fullName}
                      onChange={handleInputChange}
                      required
                      className="col-span-2 px-4 py-3 border border-slate-200 rounded-xl bg-white/50 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                    />
                    <input
                      type="email"
                      name="email"
                      placeholder="Email"
                      value={formData.email}
                      onChange={handleInputChange}
                      required
                      className="col-span-2 px-4 py-3 border border-slate-200 rounded-xl bg-white/50 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                      disabled
                    />
                    <input
                      type="tel"
                      name="phone"
                      placeholder="Phone"
                      value={formData.phone}
                      onChange={handleInputChange}
                      className="col-span-2 px-4 py-3 border border-slate-200 rounded-xl bg-white/50 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                    />
                    <input
                      type="text"
                      name="address"
                      placeholder="Street Address"
                      value={formData.address}
                      onChange={handleInputChange}
                      required
                      className="col-span-2 px-4 py-3 border border-slate-200 rounded-xl bg-white/50 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                    />
                    {deliveryAreas.length ? (
                      <select name="city" value={formData.city} onChange={handleInputChange} required className="px-4 py-3 border border-slate-200 rounded-xl bg-white/50 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all">
                        <option value="">Select delivery area</option>
                        {deliveryAreas.map((area) => <option key={area.area_name} value={area.area_name}>{area.area_name} — ₦{Number(area.delivery_price).toLocaleString('en-NG')}</option>)}
                      </select>
                    ) : (
                      <input type="text" name="city" placeholder="City" value={formData.city} onChange={handleInputChange} required className="px-4 py-3 border border-slate-200 rounded-xl bg-white/50 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all" />
                    )}
                    <select
                      name="state"
                      value={formData.state}
                      onChange={handleInputChange}
                      required
                      className="px-4 py-3 border border-slate-200 rounded-xl bg-white/50 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                    >
                      <option value="">Select State</option>
                      {availableStates.map((state) => (
                        <option key={state} value={state}>
                          {state}
                        </option>
                      ))}
                    </select>

                    {/* Shipping Options */}
                    {formData.state && (
                      <div className="col-span-2 mt-4 p-4 bg-[#fff8dc] border border-[#ead58a] rounded-xl">
                        {shippingLoading ? (
                          <div className="flex items-center justify-center gap-2 py-6">
                            <Loader className="w-4 h-4 animate-spin" />
                            <span className="text-sm text-slate-600">Finding shipping options...</span>
                          </div>
                        ) : shippingQuotes.length > 0 ? (
                          <div className="space-y-2">
                            <p className="text-sm font-semibold text-slate-700 mb-3">
                              Available Courier Options:
                            </p>
                            {shippingQuotes.map((quote) => (
                              <label
                                key={quote.id}
                                className="flex items-center gap-3 p-3 border border-slate-200 rounded-lg cursor-pointer hover:bg-white transition-colors"
                              >
                                <input
                                  type="radio"
                                  name="shipping"
                                  value={quote.id}
                                  checked={selectedShippingId === quote.id}
                                  onChange={() => {
                                    setSelectedShippingId(quote.id);
                                    setShippingFee(quote.amount);
                                  }}
                                  className="w-4 h-4"
                                />
                                <div className="flex-1">
                                  <p className="font-semibold text-slate-900 text-sm">{quote.courier}</p>
                                  {quote.delivery_time && (
                                    <p className="text-xs text-slate-500">{quote.delivery_time}</p>
                                  )}
                                  {quote.description && (
                                    <p className="text-xs text-slate-500">{quote.description}</p>
                                  )}
                                </div>
                                <p className="font-bold text-primary whitespace-nowrap">
                                  ₦{quote.amount.toFixed(2)}
                                </p>
                              </label>
                            ))}
                          </div>
                        ) : (
                          <p className="text-sm text-slate-600">Using standard shipping rate</p>
                        )}
                      </div>
                    )}

                    
                    <input
                      type="text"
                      name="country"
                      placeholder="Country"
                      value={formData.country}
                      onChange={handleInputChange}
                      required
                      className="px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                </div>

                <Button type="submit" className="w-full lg:w-auto" disabled={loading}>
                  {loading ? 'Preparing your order…' : 'Place Order on WhatsApp'}
                </Button>
              </form>

            </motion.div>

            {/* Order Summary */}
            <div className="lg:col-span-1">
              <div className="border rounded-lg p-6 bg-muted sticky top-4">
                <h2 className="text-xl font-semibold mb-6">Order Summary</h2>

                <div className="space-y-3 mb-6 max-h-96 overflow-y-auto">
                  {cartStore.items.map((item) => (
                    <div key={item.id} className="flex justify-between text-sm">
                      <span className="flex-1">
                        {item.product?.name} x {item.quantity}
                      </span>
                      <span className="font-medium">
                        ₦{((item.product?.sale_price || item.product?.price || 0) * item.quantity).toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="border-t pt-4 space-y-3">
                  <div className="flex justify-between text-sm">
                    <span>Subtotal</span>
                    <span>₦{total.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <Truck className="w-4 h-4" />
                      <span>Shipping ({formData.state || 'Select State'})</span>
                    </div>
                    {shippingLoading ? (
                      <span className="flex items-center gap-1">
                        <Loader className="w-3 h-3 animate-spin" />
                        Calculating...
                      </span>
                    ) : shippingFee === 0 ? (
                      <span>Select state</span>
                    ) : (
                      <span>₦{shippingFee.toFixed(2)}</span>
                    )}
                  </div>
                  <div className="border-t pt-3 flex justify-between font-bold">
                    <span>Total</span>
                    <span>₦{grandTotal.toFixed(2)}</span>
                  </div>
                  {formData.state && (
                    <p className="text-xs text-slate-500 mt-2 flex items-center gap-1">
                      <Truck className="w-3 h-3" />
                      Powered by Terminal Africa logistics
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
