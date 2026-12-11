'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import { Button } from '@/components/ui/button';
import { StructuredData } from '@/components/structured-data';
import { supabase } from '@/lib/supabase';
import type { Database } from '@/lib/database.types';
import { Star, ArrowLeft, ShoppingCart, CheckCircle } from 'lucide-react';
import { parseProductVariants, parseProductStockVariants, parseVariantSelectionStore, PRODUCT_VARIANT_SELECTIONS_KEY, type ProductVariantSelection } from '@/lib/product-variants';

type Product = Database['public']['Tables']['products']['Row'];

interface ProductDetailPageProps {
  params: Promise<{
    slug: string;
  }>;
}

export default function ProductDetailPage({ params: paramsPromise }: ProductDetailPageProps) {
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [addingToCart, setAddingToCart] = useState(false);
  const [added, setAdded] = useState(false);
  const [selectedImage, setSelectedImage] = useState('');
  const [selectedVariants, setSelectedVariants] = useState<ProductVariantSelection>({});
  const [variantError, setVariantError] = useState('');
  const [reviews, setReviews] = useState<any[]>([]);
  const [avgRating, setAvgRating] = useState(0);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const fetchProduct = async () => {
      const params = await paramsPromise;
      const { data, error } = await (supabase as any)
        .from('products')
        .select('*')
        .eq('slug', params.slug)
        .single();

      if (!error && data) {
        setProduct(data);
        setSelectedImage(data.image_url || data.gallery_urls?.[0] || '');
        fetchReviews(data.id);
        
        // Update page title and meta tags for SEO
        document.title = `${data.name} | 9th Collective`;
        document.querySelector('meta[name="description"]')?.setAttribute('content', 
          data.description?.substring(0, 160) || `Discover ${data.name} at 9th Collective. Order through WhatsApp checkout.`);
      } else {
        router.push('/shop');
      }
      setLoading(false);
    };

    fetchProduct();
  }, [paramsPromise, router]);

  const fetchReviews = async (productId: string) => {
    try {
      setReviewsLoading(true);
      console.log('📥 Fetching reviews for product:', productId);
      
      const response = await fetch(`/api/reviews?productId=${productId}`);
      const data = await response.json();

      console.log('📤 Reviews API response:', data);

      if (data.success) {
        console.log('✅ Reviews loaded:', data.data.reviews?.length || 0, 'reviews');
        console.log('⭐ Average rating:', data.data.averageRating);
        setReviews(data.data.reviews || []);
        setAvgRating(data.data.averageRating || 0);
      } else {
        console.error('❌ Reviews API error:', data.message);
      }
    } catch (err) {
      console.error('❌ Error fetching reviews:', err);
    } finally {
      setReviewsLoading(false);
    }
  };

  const handleAddToCart = async () => {
    if (!product) return;

    const variants = parseProductVariants(product.specifications);
    const stockVariants = parseProductStockVariants(product.specifications);
    const missingStockChoice = stockVariants.length && (!selectedVariants.Color || !selectedVariants.Size);
    const selectedStockVariant = stockVariants.find((variant) => variant.color === selectedVariants.Color && variant.size === selectedVariants.Size);
    if (missingStockChoice || (stockVariants.length && !selectedStockVariant)) {
      setVariantError('Please choose an available colour and size combination.');
      return;
    }
    if (selectedStockVariant && selectedStockVariant.quantity < quantity) {
      setVariantError(`Only ${selectedStockVariant.quantity} of this colour and size are available.`);
      return;
    }
    const missingVariant = stockVariants.length ? undefined : variants.find((variant) => !selectedVariants[variant.name]);
    if (missingVariant) {
      setVariantError(`Please choose ${missingVariant.name.toLowerCase()} before adding this item.`);
      return;
    }
    setVariantError('');

    const { data: session } = await supabase.auth.getSession();

    if (!session.session) {
      router.push('/auth/login');
      return;
    }

    setAddingToCart(true);
    try {
      const storedSelections = parseVariantSelectionStore(localStorage.getItem(PRODUCT_VARIANT_SELECTIONS_KEY));
      if (variants.length || stockVariants.length) {
        storedSelections[product.id] = selectedVariants;
        localStorage.setItem(PRODUCT_VARIANT_SELECTIONS_KEY, JSON.stringify(storedSelections));
      }
      // @ts-ignore - Supabase types have 'never' type issue
      const { error } = await (supabase as any).from('carts').insert({
        user_id: session.session.user.id,
        product_id: product.id,
        quantity: quantity,
      });

      if (!error) {
        setAdded(true);
        setTimeout(() => {
          router.push('/cart');
        }, 1500);
      }
    } catch (err) {
      console.error('Error adding to cart:', err);
    } finally {
      setAddingToCart(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col min-h-screen bg-background">
        <Header />
        <Footer />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="flex flex-col min-h-screen bg-background">
        <Header />
        <div className="flex-1 flex items-center justify-center">
          <p className="text-slate-600">Product not found</p>
        </div>
        <Footer />
      </div>
    );
  }

  const hasDiscount = product.sale_price && product.sale_price < product.price;
  const displayPrice = product.sale_price || product.price;
  const galleryImages = Array.from(new Set([product.image_url, ...(product.gallery_urls || [])].filter((image): image is string => Boolean(image))));
  const variants = parseProductVariants(product.specifications);
  const stockVariants = parseProductStockVariants(product.specifications);
  const stockColors = Array.from(new Set(stockVariants.map((variant) => variant.color)));
  const stockSizes = Array.from(new Set(stockVariants.filter((variant) => !selectedVariants.Color || variant.color === selectedVariants.Color).map((variant) => variant.size)));
  const selectedStockVariant = stockVariants.find((variant) => variant.color === selectedVariants.Color && variant.size === selectedVariants.Size);
  const availableStock = stockVariants.length ? selectedStockVariant?.quantity || 0 : product.stock;
  const canSelectStockVariant = !stockVariants.length || Boolean(selectedStockVariant && selectedStockVariant.quantity > 0);

  return (
    <div className="flex flex-col min-h-screen">
      <Header />

      <main className="flex-1">
        <div className="container mx-auto px-4 py-8">
          {/* Back Button */}
          <button
            onClick={() => router.back()}
            className="flex items-center gap-2 text-primary hover:text-primary/80 mb-8"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8 mb-8">
            {/* Image */}
            <div className="space-y-3">
              <div className="relative bg-[#f7f4f2] rounded-lg p-4 sm:p-6 md:p-8 flex items-center justify-center aspect-square">
              {selectedImage ? (
                <Image
                  src={selectedImage}
                  alt={product.name}
                  fill
                  priority
                  sizes="(max-width: 768px) 100vw, 50vw"
                  quality={80}
                  className="object-contain"
                  onError={(event) => { event.currentTarget.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="400" height="400"%3E%3Crect fill="%23f0f0f0" width="400" height="400"/%3E%3Ctext x="50%25" y="50%25" text-anchor="middle" dy=".3em" fill="%23999" font-family="system-ui"%3ENo Image Available%3C/text%3E%3C/svg%3E'; }}
                />
              ) : (
                <div className="text-center text-muted-foreground">
                  <p>No image available</p>
                </div>
              )}
              </div>
              {galleryImages.length > 1 && (
                <div className="flex gap-2 overflow-x-auto pb-1" aria-label="Product images">
                  {galleryImages.map((image, index) => (
                    <button key={`${image}-${index}`} type="button" onClick={() => setSelectedImage(image)} aria-label={`Show product image ${index + 1}`} aria-pressed={selectedImage === image} className={`relative h-16 w-16 flex-shrink-0 overflow-hidden rounded-md border-2 ${selectedImage === image ? 'border-[#702538]' : 'border-transparent'}`}>
                      <Image src={image} alt="" fill sizes="64px" quality={60} className="object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Product Details */}
            <div className="flex flex-col">
              {/* Title */}
              <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold mb-3 sm:mb-4">{product.name}</h1>

              {/* Rating */}
              <div className="flex items-center gap-2 sm:gap-3 mb-4 sm:mb-6">
                <div className="flex">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      className={`w-4 sm:w-5 h-4 sm:h-5 ${
                        i < Math.round(avgRating || product.rating)
                          ? 'fill-primary text-primary'
                          : 'text-muted-foreground'
                      }`}
                    />
                  ))}
                </div>
                <span className="text-xs sm:text-sm text-muted-foreground">
                  {product.review_count || 0} reviews
                </span>
              </div>

              {/* Price */}
              <div className="mb-4 sm:mb-6">
                <div className="flex items-baseline gap-2 mb-2 flex-wrap">
                  <span className="text-2xl sm:text-3xl font-bold">₦{displayPrice.toFixed(2)}</span>
                  {hasDiscount && (
                    <span className="text-base sm:text-lg text-muted-foreground line-through">
                      ₦{product.price.toFixed(2)}
                    </span>
                  )}
                </div>
                {hasDiscount && (
                  <p className="text-xs sm:text-sm text-[#702538]">
                    Save ₦{(product.price - displayPrice).toFixed(2)}
                  </p>
                )}
              </div>

              {/* Description */}
              <p className="text-xs sm:text-sm text-muted-foreground mb-4 sm:mb-6">{product.description}</p>

              {/* Stock Status */}
              <p className={`text-xs sm:text-sm font-semibold mb-4 sm:mb-6 ${availableStock > 0 ? 'text-[#702538]' : 'text-destructive'}`}>
                {stockVariants.length
                  ? selectedStockVariant ? `${selectedStockVariant.quantity} in stock for this colour and size` : 'Choose a colour and size to check availability'
                  : product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}
              </p>

              {stockVariants.length > 0 ? (
                <fieldset className="mb-5 space-y-4 rounded-lg border border-slate-200 p-4">
                  <legend className="px-2 text-sm font-semibold">Choose colour and size</legend>
                  <label className="block text-sm font-medium">Colour
                    <select value={selectedVariants.Color || ''} onChange={(event) => { setSelectedVariants({ Color: event.target.value, Size: '' }); setQuantity(1); setVariantError(''); }} className="mt-1 block w-full rounded-md border border-slate-200 bg-white px-3 py-2">
                      <option value="">Select colour</option>
                      {stockColors.map((color) => <option key={color} value={color}>{color}</option>)}
                    </select>
                  </label>
                  <label className="block text-sm font-medium">Size
                    <select value={selectedVariants.Size || ''} onChange={(event) => { setSelectedVariants((current) => ({ ...current, Size: event.target.value })); setQuantity(1); setVariantError(''); }} disabled={!selectedVariants.Color} className="mt-1 block w-full rounded-md border border-slate-200 bg-white px-3 py-2 disabled:bg-slate-100">
                      <option value="">Select size</option>
                      {stockSizes.map((size) => {
                        const combination = stockVariants.find((variant) => variant.color === selectedVariants.Color && variant.size === size);
                        return <option key={size} value={size} disabled={!combination || combination.quantity === 0}>{size}{combination?.quantity === 0 ? ' — Sold out' : ''}</option>;
                      })}
                    </select>
                  </label>
                </fieldset>
              ) : variants.length > 0 && (
                <fieldset className="mb-5 space-y-4 rounded-lg border border-slate-200 p-4">
                  <legend className="px-2 text-sm font-semibold">Choose your options</legend>
                  {variants.map((variant) => (
                    <label key={variant.name} className="block text-sm font-medium">
                      {variant.name}
                      <select value={selectedVariants[variant.name] || ''} onChange={(event) => setSelectedVariants((current) => ({ ...current, [variant.name]: event.target.value }))} className="mt-1 block w-full rounded-md border border-slate-200 bg-white px-3 py-2">
                        <option value="">Select {variant.name.toLowerCase()}</option>
                        {variant.options.map((option) => <option key={option} value={option}>{option}</option>)}
                      </select>
                    </label>
                  ))}
                </fieldset>
              )}
              {variantError && <p role="alert" className="mb-3 text-sm text-rose-700">{variantError}</p>}

              {/* Quantity Selector */}
              {availableStock > 0 && canSelectStockVariant && (
                <div className="flex items-center gap-3 sm:gap-4 mb-6">
                  <label className="text-xs sm:text-sm font-medium">Quantity:</label>
                  <div className="flex items-center border rounded-lg">
                    <button
                      onClick={() => setQuantity(Math.max(1, quantity - 1))}
                      className="px-2 sm:px-3 py-2 hover:bg-muted text-sm">
                      −
                    </button>
                    <span className="px-4 py-2 min-w-12 text-center">{quantity}</span>
                    <button
                      onClick={() => setQuantity(Math.min(availableStock, quantity + 1))}
                      className="px-3 py-2 hover:bg-muted"
                    >
                      +
                    </button>
                  </div>
                </div>
              )}

              {/* Add to Cart Button */}
              <Button
                onClick={handleAddToCart}
                disabled={availableStock === 0 || !canSelectStockVariant || addingToCart}
                size="lg"
                className="w-full mb-4"
              >
                <ShoppingCart className="w-5 h-5 mr-2" />
                {addingToCart ? 'Adding...' : 'Add to Cart'}
              </Button>

              {/* Long Description */}
              {product.long_description && (
                <div className="border-t pt-6 mt-6">
                  <h3 className="text-lg font-semibold mb-3">Product Details</h3>
                  <p className="text-muted-foreground whitespace-pre-line">
                    {product.long_description}
                  </p>
                </div>
              )}

              {/* Specifications */}
              {product.specifications && Object.entries(product.specifications as Record<string, unknown>).some(([key]) => key !== 'variants' && key !== 'stockVariants') && (
                <div className="border-t pt-6 mt-6">
                  <h3 className="text-lg font-semibold mb-3">Specifications</h3>
                  <div className="space-y-2">
                    {Object.entries(product.specifications as Record<string, unknown>).filter(([key]) => key !== 'variants' && key !== 'stockVariants').map(
                      ([key, value]) => (
                        <div key={key} className="flex justify-between text-sm">
                          <span className="font-medium">{key}:</span>
                          <span className="text-muted-foreground">{String(value)}</span>
                        </div>
                      )
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Reviews Section */}
          <div className="border-t pt-12">
            <h2 className="text-2xl sm:text-3xl font-bold mb-6">Customer Reviews</h2>
            
            {reviewsLoading ? (
              <div className="text-center py-8">
                <p className="text-muted-foreground">Loading reviews...</p>
              </div>
            ) : reviews.length === 0 ? (
              <div className="bg-slate-50 rounded-lg p-8 text-center">
                <p className="text-muted-foreground">No reviews yet. Be the first to review this product!</p>
              </div>
            ) : (
              <>
                {/* Average Rating Summary */}
                <div className="bg-slate-50 rounded-lg p-6 mb-6">
                  <div className="flex items-center gap-4">
                    <div>
                      <p className="text-sm text-muted-foreground mb-2">Average Rating</p>
                      <p className="text-4xl font-bold">{avgRating.toFixed(1)}</p>
                      <div className="flex items-center gap-1 mt-2">
                        {[...Array(5)].map((_, i) => (
                          <Star
                            key={i}
                            className={`w-4 h-4 ${
                              i < Math.round(avgRating)
                                ? 'fill-yellow-400 text-yellow-400'
                                : 'text-muted-foreground'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">{reviews.length} review{reviews.length !== 1 ? 's' : ''}</p>
                    </div>
                  </div>
                </div>

                {/* Reviews List */}
                <div className="space-y-4">
                  {reviews.map((review, idx) => (
                    <div key={review.id || idx} className="border rounded-lg p-4 sm:p-6">
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <p className="font-semibold">{review.users_profile?.full_name || 'Anonymous'}</p>
                          <p className="text-xs sm:text-sm text-muted-foreground">
                            {new Date(review.created_at).toLocaleDateString()}
                          </p>
                        </div>
                        <div className="flex gap-1">
                          {[...Array(5)].map((_, i) => (
                            <Star
                              key={i}
                              className={`w-4 h-4 ${
                                i < review.rating
                                  ? 'fill-yellow-400 text-yellow-400'
                                  : 'text-muted-foreground'
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                      {review.comment && (
                        <p className="text-sm text-muted-foreground">{review.comment}</p>
                      )}
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </main>

      {/* SEO Structured Data */}
      {product && (
        <StructuredData
          data={{
            '@context': 'https://schema.org/',
            '@type': 'Product',
            'name': product.name,
            'description': product.description,
            'image': galleryImages,
            'brand': {
              '@type': 'Brand',
              'name': "9th Collective",
            },
            'offers': {
              '@type': 'Offer',
              'url': typeof window !== 'undefined' ? window.location.href : '',
              'priceCurrency': 'NGN',
              'price': product.sale_price || product.price,
              'availability': product.stock > 0 ? 'InStock' : 'OutOfStock',
            },
            'aggregateRating': {
              '@type': 'AggregateRating',
              'ratingValue': avgRating,
              'reviewCount': reviews.length,
            },
            'review': reviews.map((r: any) => ({
              '@type': 'Review',
              'author': {
                '@type': 'Person',
                'name': r.users_profile?.full_name || 'Anonymous',
              },
              'reviewRating': {
                '@type': 'Rating',
                'ratingValue': r.rating,
              },
              'reviewBody': r.comment,
            })),
          }}
        />
      )}

      <Footer />
    </div>
  );
}
