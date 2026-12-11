'use client';

import { Suspense } from 'react';
import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import PaymentSuccessContent from './payment-success-content';

// Mark this page as dynamic (requires runtime rendering)
export const dynamic = 'force-dynamic';

export default function PaymentSuccessPage() {
  return (
    <div className="flex flex-col min-h-screen bg-background">
      <Header />
      <Suspense fallback={
        <div className="flex-1 flex items-center justify-center">
          <p className="text-slate-600">Loading order details...</p>
        </div>
      }>
        <PaymentSuccessContent />
      </Suspense>
      <Footer />
    </div>
  );
}
