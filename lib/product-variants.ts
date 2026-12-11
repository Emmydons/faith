export type ProductVariant = {
  name: string;
  options: string[];
  quantities: Record<string, number>;
};

export type EditableProductVariant = {
  name: string;
  options: string;
  quantities: Record<string, string>;
};

export type ProductVariantSelection = Record<string, string>;

export type ProductStockVariant = {
  color: string;
  size: string;
  quantity: number;
};

export type EditableProductStockVariant = {
  color: string;
  size: string;
  quantity: string;
};

export const PRODUCT_VARIANT_SELECTIONS_KEY = 'bwc-product-variant-selections';

export function parseProductStockVariants(specifications: unknown): ProductStockVariant[] {
  if (!specifications || typeof specifications !== 'object' || Array.isArray(specifications)) return [];
  const stockVariants = (specifications as Record<string, unknown>).stockVariants;
  if (!Array.isArray(stockVariants)) return [];
  return stockVariants.flatMap((variant): ProductStockVariant[] => {
    if (!variant || typeof variant !== 'object' || Array.isArray(variant)) return [];
    const item = variant as Record<string, unknown>;
    if (typeof item.color !== 'string' || typeof item.size !== 'string') return [];
    return [{
      color: item.color.trim(),
      size: item.size.trim(),
      quantity: Math.max(0, Math.floor(Number(item.quantity) || 0)),
    }];
  }).filter((variant) => variant.color && variant.size);
}

export function parseProductVariants(specifications: unknown): ProductVariant[] {
  if (!specifications || typeof specifications !== 'object' || Array.isArray(specifications)) return [];

  const variants = (specifications as Record<string, unknown>).variants;
  if (!Array.isArray(variants)) return [];

  return variants.flatMap((variant): ProductVariant[] => {
    if (!variant || typeof variant !== 'object') return [];
    const { name, options, quantities } = variant as { name?: unknown; options?: unknown; quantities?: unknown };
    if (typeof name !== 'string' || !name.trim() || !Array.isArray(options)) return [];
    const cleanOptions = options.filter((option): option is string => typeof option === 'string').map((option) => option.trim()).filter(Boolean);
    const cleanQuantities: Record<string, number> = {};
    if (quantities && typeof quantities === 'object' && !Array.isArray(quantities)) {
      for (const option of cleanOptions) {
        const quantity = (quantities as Record<string, unknown>)[option];
        cleanQuantities[option] = Number.isFinite(Number(quantity)) ? Math.max(0, Number(quantity)) : 0;
      }
    }
    return cleanOptions.length ? [{ name: name.trim(), options: cleanOptions, quantities: cleanQuantities }] : [];
  });
}

export function parseVariantSelectionStore(value: string | null): Record<string, ProductVariantSelection> {
  if (!value) return {};
  try {
    const parsed: unknown = JSON.parse(value);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? parsed as Record<string, ProductVariantSelection>
      : {};
  } catch {
    return {};
  }
}
