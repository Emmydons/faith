'use client';

import Link from 'next/link';
import Image from 'next/image';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ShoppingCart } from 'lucide-react';
import type { Database } from '@/lib/database.types';
import { parseProductStockVariants } from '@/lib/product-variants';

type Product = Database['public']['Tables']['products']['Row'];
const NO_IMAGE = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="300" height="300"%3E%3Crect fill="%23f0f0f0" width="300" height="300"/%3E%3Ctext x="50%25" y="50%25" text-anchor="middle" dy=".3em" fill="%23999" font-family="system-ui" font-size="14"%3ENo Image%3C/text%3E%3C/svg%3E';

interface ProductCardProps {
  product: Product;
  onAddToCart?: (productId: string) => void;
  priority?: boolean;
}

export function ProductCard({ product, onAddToCart, priority = false }: ProductCardProps) {
  const hasDiscount = product.sale_price && product.sale_price < product.price;
  const discountPercent = hasDiscount
    ? Math.round(((product.price - product.sale_price) / product.price) * 100)
    : 0;
  const requiresVariantSelection = parseProductStockVariants(product.specifications).length > 0;

  return (
    <Card className="fashion-product-card overflow-hidden transition-shadow duration-300 flex flex-col h-full">
      {/* Image Container */}
      <Link href={`/product/${product.slug}`} aria-label={`View ${product.name}`} className="relative block w-full aspect-square bg-muted overflow-hidden">
        {product.image_url ? (
          <Image
            src={product.image_url}
            alt={product.name}
            fill
            sizes="(max-width: 1024px) 50vw, 25vw"
            quality={75}
            priority={priority}
            className="object-cover transition-transform duration-300 hover:scale-105"
            onError={(event) => { event.currentTarget.src = NO_IMAGE; }}
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-muted-foreground">Image coming soon</div>
        )}

        {/* Discount Badge */}
        {hasDiscount && (
          <div className="absolute top-3 right-3 bg-destructive text-destructive-foreground px-2 py-1 rounded-md text-xs font-bold">
            -{discountPercent}%
          </div>
        )}

        {/* Featured Badge */}
        {product.is_featured && (
          <div className="absolute top-3 left-3 bg-primary text-primary-foreground px-2 py-1 rounded-md text-xs font-bold">
            Featured
          </div>
        )}
      </Link>

      {/* Content */}
      <div className="p-4 flex-grow flex flex-col">
        {/* Category */}
        <p className="text-xs text-muted-foreground uppercase tracking-wider mb-2">
          9th Collective
        </p>

        {/* Title */}
        <Link
          href={`/product/${product.slug}`}
          className="font-semibold text-sm hover:text-primary transition-colors line-clamp-2 mb-2"
        >
          {product.name}
        </Link>

        {/* Description */}
        <p className="text-xs text-muted-foreground line-clamp-2 mb-3 flex-grow">
          {product.description}
        </p>

        {/* Price */}
        <div className="mb-4">
          <div className="flex items-baseline gap-2 mb-1">
            <span className="font-bold text-base sm:text-lg">
              ₦{product.sale_price ? product.sale_price.toFixed(0) : product.price.toFixed(0)}
            </span>
            {hasDiscount && (
              <span className="text-xs text-muted-foreground line-through">
                ₦{product.price.toFixed(0)}
              </span>
            )}
          </div>
        </div>

        {/* Stock Status */}
        <p className={`text-xs mb-4 ${product.stock > 0 ? 'text-[#702538]' : 'text-destructive'}`}>
          {product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}
        </p>

        {/* Add to Cart Button */}
        {requiresVariantSelection ? (
          <Button asChild className="w-full"><Link href={`/product/${product.slug}`}>Choose colour and size</Link></Button>
        ) : (
          <Button onClick={() => onAddToCart?.(product.id)} disabled={product.stock === 0} className="w-full">
            <ShoppingCart className="w-4 h-4 mr-2" />Add to Cart
          </Button>
        )}
      </div>
    </Card>
  );
}
