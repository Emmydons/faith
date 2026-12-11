import { create } from 'zustand';
import { supabase } from './supabase';
import type { Database } from './database.types';

type CartItem = Database['public']['Tables']['carts']['Row'] & {
  product?: Database['public']['Tables']['products']['Row'];
};

interface CartStore {
  items: CartItem[];
  loading: boolean;
  fetchCart: (userId: string) => Promise<void>;
  addItem: (userId: string, productId: string, quantity: number) => Promise<void>;
  removeItem: (cartId: string) => Promise<void>;
  updateQuantity: (cartId: string, quantity: number) => Promise<void>;
  clearCart: (userId: string) => Promise<void>;
  getTotal: () => number;
  getItemCount: () => number;
}

export const useCartStore = create<CartStore>((set, get) => ({
  items: [],
  loading: false,

  fetchCart: async (userId: string) => {
    set({ loading: true });
    try {
      const { data } = await supabase
        .from('carts')
        .select('*, product:products(*)')
        .eq('user_id', userId);

      set({ items: data || [] });
    } catch (error) {
      console.error('Error fetching cart:', error);
    } finally {
      set({ loading: false });
    }
  },

  addItem: async (userId: string, productId: string, quantity: number) => {
    try {
      const { error } = await supabase.from('carts').insert({
        user_id: userId,
        product_id: productId,
        quantity,
      });

      if (error?.code === '23505') {
        // Item already in cart, update quantity
        const cartItem = get().items.find((i) => i.product_id === productId);
        if (cartItem) {
          await get().updateQuantity(cartItem.id, cartItem.quantity + quantity);
        }
      } else if (!error) {
        await get().fetchCart(userId);
      }
    } catch (error) {
      console.error('Error adding to cart:', error);
    }
  },

  removeItem: async (cartId: string) => {
    try {
      await supabase.from('carts').delete().eq('id', cartId);
      set((state) => ({
        items: state.items.filter((item) => item.id !== cartId),
      }));
    } catch (error) {
      console.error('Error removing from cart:', error);
    }
  },

  updateQuantity: async (cartId: string, quantity: number) => {
    try {
      await supabase
        .from('carts')
        .update({ quantity })
        .eq('id', cartId);

      set((state) => ({
        items: state.items.map((item) =>
          item.id === cartId ? { ...item, quantity } : item
        ),
      }));
    } catch (error) {
      console.error('Error updating quantity:', error);
    }
  },

  clearCart: async (userId: string) => {
    try {
      await supabase.from('carts').delete().eq('user_id', userId);
      set({ items: [] });
    } catch (error) {
      console.error('Error clearing cart:', error);
    }
  },

  getTotal: () => {
    return get().items.reduce((total, item) => {
      const price = item.product?.sale_price || item.product?.price || 0;
      return total + price * item.quantity;
    }, 0);
  },

  getItemCount: () => {
    return get().items.reduce((count, item) => count + item.quantity, 0);
  },
}));
