'use client';

import { Plus, Trash2 } from 'lucide-react';
import type { EditableProductStockVariant } from '@/lib/product-variants';

type Props = {
  variants: EditableProductStockVariant[];
  onChange: (variants: EditableProductStockVariant[]) => void;
};

export function ProductStockVariantEditor({ variants, onChange }: Props) {
  const update = (index: number, key: keyof EditableProductStockVariant, value: string) => {
    onChange(variants.map((variant, currentIndex) => currentIndex === index ? { ...variant, [key]: value } : variant));
  };

  return (
    <section className="space-y-4 rounded-xl border border-slate-200 p-4" aria-labelledby="stock-variants-heading">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="stock-variants-heading" className="font-semibold text-[#0a192f]">Stock by colour and size (optional)</h2>
          <p className="mt-1 text-sm text-slate-500">Add one row for every available combination. Each row has its own quantity.</p>
        </div>
        <button type="button" onClick={() => onChange([...variants, { color: '', size: '', quantity: '' }])} className="inline-flex min-h-10 items-center gap-2 rounded-md border border-[#702538] px-3 py-2 text-sm font-medium text-[#702538] hover:bg-[#702538]/5">
          <Plus className="h-4 w-4" /> Add combination
        </button>
      </div>
      {variants.length === 0 ? (
        <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-500">No colour and size stock combinations added. Existing product stock will be used.</p>
      ) : variants.map((variant, index) => (
        <div key={index} className="grid gap-3 rounded-lg bg-slate-50 p-3 sm:grid-cols-[1fr_1fr_0.7fr_auto] sm:items-end">
          <label className="block text-sm font-medium text-slate-700">Colour
            <input value={variant.color} onChange={(event) => update(index, 'color', event.target.value)} placeholder="e.g. Red" className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-2" />
          </label>
          <label className="block text-sm font-medium text-slate-700">Size
            <input value={variant.size} onChange={(event) => update(index, 'size', event.target.value)} placeholder="e.g. 24" className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-2" />
          </label>
          <label className="block text-sm font-medium text-slate-700">Quantity
            <input type="number" min="0" step="1" inputMode="numeric" value={variant.quantity} onChange={(event) => update(index, 'quantity', event.target.value)} placeholder="0" className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-2" />
          </label>
          <button type="button" onClick={() => onChange(variants.filter((_, currentIndex) => currentIndex !== index))} aria-label={`Remove combination ${index + 1}`} className="inline-flex h-10 items-center justify-center gap-2 rounded-md px-3 text-sm text-rose-700 hover:bg-rose-50">
            <Trash2 className="h-4 w-4" /><span className="sm:hidden">Remove</span>
          </button>
        </div>
      ))}
    </section>
  );
}
