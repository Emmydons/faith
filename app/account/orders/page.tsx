'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import { useAuth } from '@/lib/auth-context';
import { supabase } from '@/lib/supabase';
import { Badge } from '@/components/ui/badge';
import { motion } from 'framer-motion';
import { ArrowLeft, Package, Star } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { ProductImageLightbox } from '@/components/product-image-lightbox';

interface Order {
  id: string;
  order_number: string;
  total_amount: number;
  status: string;
  payment_status: string;
  created_at: string;
  order_items?: Array<{
    product_id?: string;
    product_name: string;
    quantity: number;
    product_price: number;
    subtotal: number;
    image_url?: string | null;
  }>;
}

export default function OrdersPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [ratingForm, setRatingForm] = useState<{ [key: string]: { rating: number; comment: string; submitting: boolean } }>({});
  const [expandedRating, setExpandedRating] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/auth/login');
      return;
    }

    if (user) {
      fetchOrders();
    }
  }, [user, authLoading, router]);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const { data, error: fetchError } = await (supabase as any)
        .from('orders')
        .select('id, order_number, total_amount, status, payment_status, created_at')
        .eq('user_id', user?.id)
        .order('created_at', { ascending: false });

      if (fetchError) throw fetchError;
      
      // Fetch order items for each order
      const ordersWithItems = await Promise.all(
        (data || []).map(async (order) => {
          const { data: items } = await (supabase as any)
            .from('order_items')
            .select('product_id, product_name, quantity, product_price, subtotal, products(image_url)')
            .eq('order_id', order.id);
          return {
            ...order,
            order_items: (items || []).map((item: any) => ({
              ...item,
              image_url: item.products?.image_url || null,
            })),
          };
        })
      );
      
      setOrders(ordersWithItems);
    } catch (err: any) {
      console.error('Error fetching orders:', err);
      setError(err.message || 'Failed to load orders');
    } finally {
      setLoading(false);
    }
  };

  const submitReview = async (orderId: string, productId: string) => {
    const key = `${orderId}-${productId}`;
    const formData = ratingForm[key];

    if (!formData || !formData.rating) {
      toast.error('Please select a rating');
      return;
    }

    setRatingForm(prev => ({
      ...prev,
      [key]: { ...prev[key], submitting: true }
    }));

    try {
      // Get the session token
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session?.access_token) {
        console.error('❌ No session token found');
        throw new Error('No active session');
      }

      console.log('✅ Session token retrieved, length:', session.access_token.length);
      console.log('📤 Sending review with Authorization header');

      const response = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`
        },
        body: JSON.stringify({
          productId,
          orderId,
          rating: formData.rating,
          comment: formData.comment || null,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Failed to submit review');
      }

      toast.success('Review submitted successfully!');
      setExpandedRating(null);
      setRatingForm(prev => {
        const newForm = { ...prev };
        delete newForm[key];
        return newForm;
      });
    } catch (err: any) {
      console.error('Error submitting review:', err);
      toast.error(err.message || 'Failed to submit review');
    } finally {
      setRatingForm(prev => ({
        ...prev,
        [key]: { ...prev[key], submitting: false }
      }));
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'processing':
        return 'bg-[#fff8dc] text-[#80651b]';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'cancelled':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getPaymentColor = (status: string) => {
    return status === 'completed' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800';
  };

  if (authLoading || loading) {
    return (
      <div className="flex flex-col min-h-screen bg-background">
        <Header />
        <div className="flex-1 flex items-center justify-center">
          <p className="text-slate-600">Loading orders...</p>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-background">
      <Header />

      <main className="flex-1">
        <div className="container mx-auto px-4 py-12">
          <Link href="/account" className="inline-flex items-center gap-2 text-primary hover:text-primary/80 mb-8 font-medium">
            <ArrowLeft className="w-4 h-4" />
            Back to Account
          </Link>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <h1 className="text-4xl md:text-5xl font-black text-[#0a192f] mb-8 tracking-tight">My Orders</h1>

            {error && (
              <div className="bg-red-500/10 border border-red-500/30 text-red-600 px-6 py-4 rounded-xl mb-8">
                {error}
              </div>
            )}

            {orders.length === 0 ? (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="bg-white/40 backdrop-blur-xl border border-white/60 rounded-2xl p-12 text-center"
              >
                <Package className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-600 text-lg mb-4">No orders yet</p>
                <Link
                  href="/shop"
                  className="inline-block bg-[#702538] hover:bg-[#541b2a] text-white font-semibold px-6 py-3 rounded-xl"
                >
                  Start Shopping
                </Link>
              </motion.div>
            ) : (
              <div className="space-y-4">
                {orders.map((order, index) => (
                  <motion.div
                    key={order.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className="bg-white rounded-xl border border-slate-200 p-6 hover:shadow-lg transition-shadow"
                  >
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4 items-center pb-4 border-b">
                      <div>
                        <p className="text-sm text-slate-600">Order Number</p>
                        <p className="font-semibold text-[#0a192f]">{order.order_number}</p>
                      </div>

                      <div>
                        <p className="text-sm text-slate-600">Total Amount</p>
                        <p className="font-semibold text-lg">₦{order.total_amount.toFixed(2)}</p>
                      </div>

                      <div>
                        <p className="text-sm text-slate-600">Status</p>
                        <div className="flex gap-2 flex-wrap">
                          <Badge className={getStatusColor(order.status)}>
                            {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                          </Badge>
                          <Badge className={getPaymentColor(order.payment_status)}>
                            {order.payment_status === 'completed' ? 'Paid' : 'Pending'}
                          </Badge>
                        </div>
                      </div>

                      <div>
                        <p className="text-sm text-slate-600">Date</p>
                        <p className="font-semibold">
                          {new Date(order.created_at).toLocaleDateString()}
                        </p>
                      </div>
                    </div>

                    {/* Products in Order */}
                    <div className="mt-4">
                      <p className="text-sm font-semibold text-[#0a192f] mb-3">Items Ordered:</p>
                      <div className="space-y-2">
                        {order.order_items && order.order_items.length > 0 ? (
                          order.order_items.map((item, idx) => {
                            const ratingKey = `${order.id}-${item.product_id}`;
                            const isExpanded = expandedRating === ratingKey;
                            const formData = ratingForm[ratingKey] || { rating: 0, comment: '' };
                            
                            return (
                              <div key={idx} className="bg-slate-50 p-4 rounded-lg border border-slate-200">
                                <div className="flex justify-between items-start mb-3">
                                  <div className="flex min-w-0 items-center gap-3">
                                    <ProductImageLightbox
                                      src={item.image_url}
                                      alt={item.product_name}
                                      className="h-16 w-16 shrink-0 rounded-md"
                                    />
                                    <div>
                                      <p className="font-medium text-[#0a192f]">{item.product_name}</p>
                                      <p className="text-sm text-slate-600">Qty: {item.quantity}</p>
                                    </div>
                                  </div>
                                  <div className="text-right">
                                    <p className="text-slate-600">₦{item.product_price.toFixed(2)}</p>
                                    <p className="font-semibold">₦{item.subtotal.toFixed(2)}</p>
                                  </div>
                                </div>

                                {order.status === 'completed' && (
                                  <div className="mt-3 pt-3 border-t border-slate-200">
                                    {!isExpanded ? (
                                      <button
                                        onClick={() => setExpandedRating(ratingKey)}
                                        className="text-sm text-primary hover:underline font-medium"
                                      >
                                        ★ Leave a rating
                                      </button>
                                    ) : (
                                      <div className="space-y-3">
                                        <div>
                                          <p className="text-sm font-semibold mb-2">Rate this product:</p>
                                          <div className="flex gap-2">
                                            {[1, 2, 3, 4, 5].map((star) => (
                                              <button
                                                key={star}
                                                onClick={() => setRatingForm(prev => ({
                                                  ...prev,
                                                  [ratingKey]: { ...formData, rating: star }
                                                }))}
                                                className="transition-transform hover:scale-110"
                                              >
                                                <Star
                                                  size={24}
                                                  className={star <= formData.rating ? 'fill-yellow-400 text-yellow-400' : 'text-slate-300'}
                                                />
                                              </button>
                                            ))}
                                          </div>
                                        </div>

                                        <div>
                                          <textarea
                                            value={formData.comment || ''}
                                            onChange={(e) => setRatingForm(prev => ({
                                              ...prev,
                                              [ratingKey]: { ...formData, comment: e.target.value }
                                            }))}
                                            placeholder="Share your thoughts (optional)"
                                            className="w-full text-sm p-2 border border-slate-300 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-primary"
                                            rows={3}
                                          />
                                        </div>

                                        <div className="flex gap-2">
                                          <Button
                                            onClick={() => submitReview(order.id, item.product_id!)}
                                            disabled={formData.submitting || !formData.rating}
                                            className="flex-1 text-sm bg-primary hover:bg-primary/90"
                                          >
                                            {formData.submitting ? 'Submitting...' : 'Submit Review'}
                                          </Button>
                                          <Button
                                            onClick={() => {
                                              setExpandedRating(null);
                                              setRatingForm(prev => {
                                                const newForm = { ...prev };
                                                delete newForm[ratingKey];
                                                return newForm;
                                              });
                                            }}
                                            variant="outline"
                                            className="flex-1 text-sm"
                                          >
                                            Cancel
                                          </Button>
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            );
                          })
                        ) : (
                          <p className="text-slate-600 text-sm">No items found</p>
                        )}
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </motion.div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
