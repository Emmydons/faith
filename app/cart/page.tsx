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
import { Trash2, ArrowLeft, ShoppingCart, CheckCircle } from 'lucide-react';
import { parseVariantSelectionStore, PRODUCT_VARIANT_SELECTIONS_KEY } from '@/lib/product-variants';

export default function CartPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const cartStore = useCartStore();
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
    
    // Update page title for SEO
    document.title = "Shopping Cart | 9th Collective";
    document.querySelector('meta[name="description"]')?.setAttribute('content', 
      "Review your selection of plain tees and everyday essentials at 9th Collective.");
  }, []);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/auth/login');
      return;
    }

    if (user && isClient) {
      cartStore.fetchCart(user.id);
    }
  }, [user, authLoading, isClient]);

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
  const subtotal = total;
  const grandTotal = subtotal;

  return (
    <div className="flex flex-col min-h-screen bg-background">
      <Header />

      <main className="flex-1">
        <div className="container mx-auto px-4 py-12">
          {/* Header */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8 sm:mb-12"
          >
            <button
              onClick={() => router.push('/shop')}
              className="flex items-center gap-2 text-primary hover:text-primary/80 mb-3 sm:mb-4 font-medium text-sm sm:text-base"
            >
              <ArrowLeft className="w-4 h-4" />
              Continue Shopping
            </button>
            <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-black text-[#0a192f] tracking-tight">Shopping Cart</h1>
          </motion.div>

          {cartStore.items.length === 0 ? (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-12 sm:py-16 md:py-20"
            >
              <ShoppingCart className="w-16 sm:w-20 h-16 sm:h-20 mx-auto text-slate-400 mb-4 sm:mb-6" />
              <h2 className="text-2xl sm:text-3xl font-bold text-[#0a192f] mb-2 sm:mb-4">Your cart is empty</h2>
              <p className="text-slate-600 mb-6 sm:mb-8 max-w-md mx-auto text-sm sm:text-base lg:text-lg">
                Add some items to get started with your solar energy solution.
              </p>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => router.push('/shop')}
                className="bg-[#ff7a00] text-white font-bold py-2 sm:py-3 px-6 sm:px-8 rounded-xl shadow-lg shadow-orange-500/20 hover:bg-[#e66e00] transition-colors text-sm sm:text-base"
              >
                Start Shopping
              </motion.button>
            </motion.div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8">
              {/* Cart Items */}
              <div className="lg:col-span-2 space-y-3 sm:space-y-4">
                {cartStore.items.map((item, i) => (
                  <motion.div 
                    key={item.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className="bg-white/40 backdrop-blur-xl border border-white/60 rounded-2xl p-6 flex gap-6 hover:shadow-lg transition-shadow"
                  >
                    {/* Product Image */}
                    <div className="w-24 h-24 bg-muted rounded-lg flex-shrink-0 overflow-hidden">
                      {item.product?.image_url ? (
                        <img
                          src={item.product.image_url}
                          alt={item.product.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                          No image
                        </div>
                      )}
                    </div>

                    {/* Product Details */}
                    <div className="flex-1 min-w-0">
                      <Link
                        href={`/product/${item.product?.slug}`}
                        className="font-semibold hover:text-primary line-clamp-2"
                      >
                        {item.product?.name}
                      </Link>
                      <p className="text-sm text-muted-foreground mt-1">
                        SKU: {item.product?.sku || 'N/A'}
                      </p>
                      {Object.entries(parseVariantSelectionStore(typeof window !== 'undefined' ? localStorage.getItem(PRODUCT_VARIANT_SELECTIONS_KEY) : null)[item.product_id] || {}).map(([name, value]) => (
                        <p key={name} className="text-sm text-muted-foreground">{name}: {value}</p>
                      ))}
                      <p className="text-lg font-bold mt-2">
                        ₦{((item.product?.sale_price || item.product?.price || 0) * item.quantity).toFixed(2)}
                      </p>
                    </div>

                    {/* Quantity & Actions */}
                    <div className="flex flex-col items-end gap-2">
                      {/* Quantity */}
                      <div className="flex items-center border rounded-lg">
                        <button
                          onClick={() =>
                            cartStore.updateQuantity(item.id, Math.max(1, item.quantity - 1))
                          }
                          className="px-2 py-1 hover:bg-muted"
                        >
                          −
                        </button>
                        <span className="px-3 py-1 min-w-10 text-center text-sm">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() =>
                            cartStore.updateQuantity(item.id, item.quantity + 1)
                          }
                          className="px-2 py-1 hover:bg-muted"
                        >
                          +
                        </button>
                      </div>

                      {/* Remove Button */}
                      <button
                        onClick={() => cartStore.removeItem(item.id)}
                        className="text-destructive hover:bg-destructive/10 p-2 rounded-lg transition-colors"
                        title="Remove from cart"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </motion.div>
                ))}
              </div>

              {/* Order Summary */}
              <div className="lg:col-span-1">
                <div className="border rounded-lg p-6 bg-muted">
                  <h2 className="text-xl font-semibold mb-6">Order Summary</h2>

                  <div className="space-y-4 mb-6">
                    <div className="flex justify-between text-sm">
                      <span>Subtotal</span>
                      <span>₦{subtotal.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>Shipping</span>
                      <span className="text-muted-foreground">Calculated at checkout</span>
                    </div>
                  </div>

                  <div className="border-t pt-4 mb-6">
                    <div className="flex justify-between font-bold text-lg">
                      <span>Total</span>
                      <span>₦{grandTotal.toFixed(2)}</span>
                    </div>
                  </div>

                  <Button
                    asChild
                    className="w-full mb-3"
                    onClick={() => {
                      // Will navigate to checkout in next step
                    }}
                  >
                    <Link href="/checkout">Proceed to Checkout</Link>
                  </Button>

                  <Button variant="outline" asChild className="w-full">
                    <Link href="/shop">Continue Shopping</Link>
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
