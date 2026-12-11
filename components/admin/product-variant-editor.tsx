'use client';

import { Plus, Trash2 } from 'lucide-react';
import type { EditableProductVariant } from '@/lib/product-variants';

type ProductVariantEditorProps = {
  variants: EditableProductVariant[];
  onChange: (variants: EditableProductVariant[]) => void;
};

export function ProductVariantEditor({ variants, onChange }: ProductVariantEditorProps) {
  const updateVariant = (index: number, key: 'name' | 'options', value: string) => {
    onChange(variants.map((variant, currentIndex) => currentIndex === index ? { ...variant, [key]: value } : variant));
  };

  const updateQuantity = (index: number, option: string, value: string) => {
    onChange(variants.map((variant, currentIndex) => currentIndex === index
      ? { ...variant, quantities: { ...variant.quantities, [option]: value } }
      : variant));
  };

  return (
    <section className="space-y-4 rounded-xl border border-slate-200 p-4" aria-labelledby="product-variants-heading">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="product-variants-heading" className="font-semibold text-[#0a192f]">Options and quantities (optional)</h2>
          <p className="mt-1 text-sm text-slate-500">Add choices such as colour or size, then set the stock quantity for each choice.</p>
        </div>
        <button type="button" onClick={() => onChange([...variants, { name: '', options: '', quantities: {} }])} className="inline-flex min-h-10 items-center gap-2 rounded-md border border-[#702538] px-3 py-2 text-sm font-medium text-[#702538] hover:bg-[#702538]/5">
          <Plus className="h-4 w-4" /> Add option
        </button>
      </div>
      {variants.map((variant, index) => (
        <div key={index} className="grid gap-3 rounded-lg bg-slate-50 p-3 sm:grid-cols-[minmax(0,0.75fr)_minmax(0,1.5fr)_auto] sm:items-end">
          <label className="block text-sm font-medium text-slate-700">
            Option name
            <input value={variant.name} onChange={(event) => updateVariant(index, 'name', event.target.value)} placeholder="e.g. Colour" className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-2" />
          </label>
          <div className="space-y-2 sm:col-span-2">
            {Array.from(new Set(variant.options.split(',').map((option) => option.trim()).filter(Boolean))).map((option) => (
              <label key={option} className="flex items-center justify-between gap-4 rounded-md border border-slate-200 bg-white px-3 py-2 text-sm">
                <span className="font-medium text-slate-700">{option} quantity</span>
                <input type="number" min="0" step="1" inputMode="numeric" aria-label={`${option} quantity`} value={variant.quantities[option] ?? ''} onChange={(event) => updateQuantity(index, option, event.target.value)} placeholder="0" className="w-28 rounded-md border border-slate-200 px-3 py-2" />
              </label>
            ))}
          </div>
          <label className="block text-sm font-medium text-slate-700">
            Choices (separate with commas)
            <input value={variant.options} onChange={(event) => updateVariant(index, 'options', event.target.value)} placeholder="e.g. Black, Burgundy, Cream" className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-2" />
          </label>
          <button type="button" onClick={() => onChange(variants.filter((_, currentIndex) => currentIndex !== index))} aria-label={`Remove option ${index + 1}`} className="inline-flex h-10 items-center justify-center gap-2 rounded-md px-3 text-sm text-rose-700 hover:bg-rose-50">
            <Trash2 className="h-4 w-4" /><span className="sm:hidden">Remove</span>
          </button>
        </div>
      ))}
    </section>
  );
}
