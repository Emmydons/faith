'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth-context';
import { useCartStore } from '@/lib/cart-store';
import { CheckCircle, ArrowLeft, Loader } from 'lucide-react';

interface OrderDetail {
  id: string;
  order_number: string;
  total_amount: number;
  subtotal: number;
  tax: number;
  shipping: number;
  status: string;
  payment_status: string;
  created_at: string;
  shipping_address: string;
  shipping_city: string;
  shipping_state: string;
  shipping_postal_code: string;
  shipping_country: string;
}

interface OrderItem {
  id: string;
  product_name: string;
  product_price: number;
  quantity: number;
  subtotal: number;
}

export default function PaymentSuccessContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, loading: authLoading } = useAuth();
  const { items: cartItems } = useCartStore();
  const orderId = searchParams.get('orderId');
  const errorParam = searchParams.get('error');
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [orderItems, setOrderItems] = useState<OrderItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Force clear cart on mount (success page = payment complete)
  useEffect(() => {
    console.log('[Success Page] Cart items on mount:', cartItems.length);
    if (cartItems.length > 0) {
      console.log('[Success Page] Force clearing cart items');
      useCartStore.setState({ items: [] });
    }
  }, []);

  useEffect(() => {
    const fetchOrder = async () => {
      try {
        // Wait for auth to load
        if (authLoading) {
          console.log('⏳ Waiting for auth to load...');
          return;
        }

        if (!orderId || !user) {
          console.log('No orderId or user, waiting...');
          // Don't set error here - just keep loading until we have both
          return;
        }

        console.log('✅ Auth loaded, fetching order:', { orderId, userId: user.id });
        setLoading(true); // Make sure we're in loading state during fetch

        // Fetch order details via API endpoint that uses service role
        const orderResponse = await fetch(`/api/orders/get?orderId=${orderId}&userId=${user.id}`);
        const orderData = await orderResponse.json();

        console.log('📦 Order fetch response:', { success: orderData.success, hasOrder: !!orderData.order });

        if (!orderData.success || !orderData.order) {
          console.error('Failed to fetch order:', orderData.message);
          // Silently fail - don't show error to user
          setLoading(false);
          return;
        }

        setOrder(orderData.order);

        // Fetch order items
        const { data: items, error: itemsError } = await supabase
          .from('order_items')
          .select('*')
          .eq('order_id', orderId);

        if (itemsError) {
          console.error('Error fetching order items:', itemsError);
          throw itemsError;
        }
        
        console.log('✅ Order items fetched:', items?.length || 0);
        setOrderItems(items || []);
        setError(''); // Clear any previous errors
      } catch (err: any) {
        console.error('❌ Error fetching order:', err);
        setError(err.message || 'Failed to fetch order');
      } finally {
        setLoading(false);
      }
    };

    fetchOrder();
  }, [orderId, user, authLoading, searchParams]);

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center">
          <Loader className="h-8 w-8 animate-spin text-[#702538] mx-auto mb-4" />
          <p className="text-slate-600">Loading order details...</p>
        </div>
      </div>
    );
  }

  // Show order details even if there was an error (order still exists)
  if (!order) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center max-w-md">
          <p className="text-red-600 mb-4">Order not found</p>
          <Button onClick={() => router.push('/')} className="bg-[#702538] hover:bg-[#541b2a]">
            Return to Home
          </Button>
        </div>
      </div>
    );
  }

  return (
    <main className="flex-1">
      <div className="container mx-auto px-4 py-8 md:py-12">
        {/* Error banner - only show if there was an update failure in URL */}
        {errorParam && (
          <div className="max-w-2xl mx-auto mb-6 bg-yellow-50 border border-yellow-200 rounded-lg p-4">
            <p className="text-yellow-800 font-semibold">⚠️ Order Update Notice</p>
            <p className="text-yellow-700 text-sm mt-1">Payment processing: {errorParam}</p>
            <p className="text-yellow-600 text-xs mt-2">Your order has been created and payment received. Our team will process it shortly.</p>
          </div>
        )}

        <div className="max-w-2xl mx-auto text-center mb-8">
          <CheckCircle className="h-16 w-16 text-[#702538] mx-auto mb-4" />
          <h1 className="text-3xl md:text-4xl font-bold text-[#0a192f] mb-2 tracking-tight">Thank You for Your Order!</h1>
          <p className="text-slate-600 text-lg">Your order has been successfully placed and payment confirmed.</p>
        </div>

        <div id="receipt-content" className="max-w-2xl mx-auto bg-white border-2 border-[#702538] rounded-lg p-6 md:p-8 mb-8 print:border-0 print:shadow-none">
          <div className="text-center mb-8 pb-6 border-b-2 border-slate-200">
            <h2 className="text-2xl md:text-3xl font-black text-[#702538] mb-2">BMC</h2>
            <p className="text-slate-600 text-sm">9th Collective</p>
            <p className="text-slate-500 text-xs mt-1">Plain Tees &amp; Everyday Essentials</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
            <div>
              <h3 className="text-sm font-bold text-slate-600 uppercase mb-3">Order Information</h3>
              <p className="text-sm mb-2"><span className="font-semibold">Order #:</span> {order.order_number}</p>
              <p className="text-sm mb-2"><span className="font-semibold">Date:</span> {new Date(order.created_at).toLocaleDateString()}</p>
              <p className="text-sm"><span className="font-semibold">Status:</span> <span className="text-[#702538] font-semibold">PAID</span></p>
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-600 uppercase mb-3">Shipping Address</h3>
              <p className="text-sm mb-2">{order.shipping_address}</p>
              <p className="text-sm mb-2">{order.shipping_city}, {order.shipping_state} {order.shipping_postal_code}</p>
              <p className="text-sm">{order.shipping_country}</p>
            </div>
          </div>

          <div className="mb-8">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b-2 border-slate-300">
                  <th className="text-left py-3 font-bold text-slate-700">Product</th>
                  <th className="text-right py-3 font-bold text-slate-700">Price</th>
                  <th className="text-right py-3 font-bold text-slate-700">Qty</th>
                  <th className="text-right py-3 font-bold text-slate-700">Total</th>
                </tr>
              </thead>
              <tbody>
                {orderItems.map((item: any) => (
                  <tr key={item.id} className="border-b border-slate-200">
                    <td className="py-3">{item.product_name}</td>
                    <td className="text-right">₦{parseFloat(item.product_price).toLocaleString('en-NG', { minimumFractionDigits: 2 })}</td>
                    <td className="text-right">{item.quantity}</td>
                    <td className="text-right font-semibold">₦{parseFloat(item.subtotal).toLocaleString('en-NG', { minimumFractionDigits: 2 })}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="bg-slate-50 p-4 rounded-lg mb-8">
            <div className="flex justify-between mb-2 text-sm">
              <span>Subtotal:</span>
              <span>₦{parseFloat(order.subtotal).toLocaleString('en-NG', { minimumFractionDigits: 2 })}</span>
            </div>
            <div className="flex justify-between mb-2 text-sm">
            </div>
            <div className="flex justify-between mb-3 text-sm border-b-2 border-slate-200 pb-2">
              <span>Shipping:</span>
              <span>₦{parseFloat(order.shipping).toLocaleString('en-NG', { minimumFractionDigits: 2 })}</span>
            </div>
            <div className="flex justify-between text-lg font-black text-[#702538]">
              <span>Total:</span>
              <span>₦{parseFloat(order.total_amount).toLocaleString('en-NG', { minimumFractionDigits: 2 })}</span>
            </div>
          </div>

          <div className="text-center pt-6 border-t-2 border-slate-200 text-xs text-slate-600">
            <p>Thank you for your purchase!</p>
            <p className="mt-2">Keep this receipt for your records</p>
          </div>
        </div>

        <div className="max-w-2xl mx-auto flex flex-col sm:flex-row gap-4 justify-center mb-8 print:hidden">
          <Button

            onClick={() => router.push('/shop')}
            variant="outline"
            className="flex items-center justify-center gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Continue Shopping
          </Button>
        </div>
      </div>
    </main>
  );
}
