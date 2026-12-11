"use client";

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShoppingCart, User, Search, Menu, X } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { useCartStore } from '@/lib/cart-store';

export function Header() {
  const [isOpen, setIsOpen] = useState(false);
  const [isClient, setIsClient] = useState(false);
  const { user, loading } = useAuth();
  const { items, fetchCart } = useCartStore();
  const pathname = usePathname();
  const cartCount = isClient ? items.length : 0;

  useEffect(() => {
    setIsClient(true);
  }, []);

  useEffect(() => {
    setIsOpen(false);
  }, [pathname]);

  // Fetch cart when user changes (but not on success page - cart is cleared there)
  useEffect(() => {
    if (isClient && user && !loading && !pathname?.includes('/success')) {
      fetchCart(user.id);
    }
  }, [isClient, user?.id, loading, fetchCart, pathname]);

  return (
    <header className="fashion-header nav-sticky w-full px-5 md:px-10">
      <div className="container mx-auto flex items-center justify-between">
        
        {/* LOGO SECTION */}
        <Link href="/" className="flex items-center gap-3 group">
          <motion.div whileHover={{ scale: 1.03 }} className="fashion-logo-wrap">
            <Image src="/logo.png?v=2" alt="9th Collective" width={150} height={64} priority className="fashion-logo" />
          </motion.div>
        </Link>

        {/* DESKTOP NAVIGATION */}
        <nav className="hidden lg:flex items-center space-x-10">
          {[
            { label: 'Home', href: '/' },
            { label: 'Shop', href: '/shop' },
            { label: 'Profile', href: '/account' },
            { label: 'About', href: '/about' },
            { label: 'Contact', href: '/contact' }
          ].map((item) => (
            <Link 
              key={item.label} 
              href={item.href}
              className="fashion-nav-link"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* ACTION ICONS */}
        <div className="flex items-center gap-6">
          <Link href="/shop" className="relative group p-2 -m-2">
            <Search className="w-[18px] h-[18px] text-[#4a403d] group-hover:text-[#702538] transition-colors" />
          </Link>
          
          <Link href="/cart" className="relative group p-2 -m-2">
            <ShoppingCart className="w-[18px] h-[18px] text-[#4a403d] group-hover:text-[#702538] transition-colors" />
            <AnimatePresence>
              {cartCount > 0 && (
                <motion.span 
                  key="cart-badge"
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  exit={{ scale: 0 }}
                  className="absolute -top-2 -right-2 bg-[#702538] text-white text-[10px] rounded-full w-4 h-4 flex items-center justify-center font-bold"
                >
                  {cartCount}
                </motion.span>
              )}
            </AnimatePresence>
          </Link>

          <Link 
            href={user ? "/account" : "/auth/login"}
            className="relative group p-2 -m-2"
            title={user ? "View Account" : "Login"}
          >
            <User className="w-[18px] h-[18px] text-[#4a403d] group-hover:text-[#702538] transition-colors" />
          </Link>

          {/* MOBILE MENU TOGGLE */}
          <button 
            className="lg:hidden text-[#171412]"
            onClick={() => setIsOpen(!isOpen)}
            aria-label={isOpen ? 'Close navigation' : 'Open navigation'}
            aria-expanded={isOpen}
            aria-controls="customer-mobile-navigation"
            type="button"
          >
            {isOpen ? <X /> : <Menu />}
          </button>
        </div>
      </div>

      {/* MOBILE NAV DROPDOWN */}
      <AnimatePresence>
        {isOpen && (
          <motion.div 
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            id="customer-mobile-navigation"
            className="lg:hidden fixed inset-x-0 top-[76px] z-[60] max-h-[calc(100dvh-76px)] overflow-y-auto overscroll-contain border-t border-[#eee7e5] bg-white shadow-xl"
          >
            <nav aria-label="Mobile navigation" className="flex flex-col gap-1 px-4 py-4">
              {[
                { label: 'Home', href: '/' },
                { label: 'Shop', href: '/shop' },
                { label: 'Profile', href: '/account' },
                { label: 'About', href: '/about' },
                { label: 'Contact', href: '/contact' }
              ].map((item) => (
                <Link 
                  key={item.label} 
                  href={item.href}
                  className="block min-h-12 rounded px-4 py-3 font-medium text-lg text-[#171412] hover:bg-[#702538]/5 hover:text-[#702538] transition-colors"
                  onClick={() => setIsOpen(false)}
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
