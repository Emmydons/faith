'use client';

import { useState } from 'react';
import { ImageIcon, X } from 'lucide-react';

export function ProductImageLightbox({
  src,
  alt,
  className = '',
}: {
  src?: string | null;
  alt: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);

  if (!src) {
    return (
      <span className={`flex items-center justify-center bg-slate-100 text-slate-400 ${className}`} aria-label="Product image unavailable">
        <ImageIcon className="h-5 w-5" aria-hidden="true" />
      </span>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`block overflow-hidden bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#702538] ${className}`}
        aria-label={`View full image: ${alt}`}
      >
        <img src={src} alt={alt} className="h-full w-full object-cover transition-transform duration-200 hover:scale-105" />
      </button>
      {open && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Full image: ${alt}`}
          onClick={() => setOpen(false)}
        >
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="absolute right-4 top-4 rounded-full bg-white/10 p-2 text-white hover:bg-white/20"
            aria-label="Close full image"
          >
            <X className="h-6 w-6" />
          </button>
          <img
            src={src}
            alt={alt}
            className="max-h-[90vh] max-w-[92vw] object-contain"
            onClick={(event) => event.stopPropagation()}
          />
        </div>
      )}
    </>
  );
}
