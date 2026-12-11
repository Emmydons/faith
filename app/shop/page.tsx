'use client';

import { useState, useEffect } from 'react';
import type { FormEvent } from 'react';
import { motion } from 'framer-motion';
import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import { ProductCard } from '@/components/product-card';
import { StructuredData } from '@/components/structured-data';
import { supabase } from '@/lib/supabase';
import { useCartStore } from '@/lib/cart-store';
import type { Database } from '@/lib/database.types';
import { useRouter } from 'next/navigation';
import { Search as SearchIcon, ChevronLeft, ChevronRight } from 'lucide-react';
import { toast } from 'sonner';

type Product = Database['public']['Tables']['products']['Row'];
type Category = Database['public']['Tables']['categories']['Row'];
const PRODUCTS_PER_PAGE = 4;

export default function ShopPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchInput, setSearchInput] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalProducts, setTotalProducts] = useState(0);
  const router = useRouter();

  useEffect(() => {
    // Update page title for SEO
    document.title = "Shop Plain Tees | 9th Collective";
    document.querySelector('meta[name="description"]')?.setAttribute('content', 
      "Explore plain tees and everyday essentials from 9th Collective in Nigeria. Find pieces that feel unmistakably yours.");
  }, []);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const { data, error } = await supabase.from('categories').select('*').order('display_order', { ascending: true });
        if (error) throw error;
        setCategories(data || []);
      } catch (error) {
        console.error('Error fetching categories:', error);
      }
    };
    fetchCategories();
  }, []);

  useEffect(() => {
    let cancelled = false;
    const fetchProducts = async () => {
      setLoading(true);
      try {
        let query = supabase.from('products').select('*', { count: 'exact' })
          .eq('is_active', true).order('display_order', { ascending: true });
        if (selectedCategory) query = query.eq('category_id', selectedCategory);
        const normalizedSearch = searchTerm.trim().replace(/[,.()%]/g, ' ').replace(/\s+/g, ' ');
        if (normalizedSearch) query = query.or(`name.ilike.%${normalizedSearch}%,description.ilike.%${normalizedSearch}%`);

        const start = (currentPage - 1) * PRODUCTS_PER_PAGE;
        const { data, count, error } = await query.range(start, start + PRODUCTS_PER_PAGE - 1);
        if (error) throw error;
        if (!cancelled) {
          setProducts(data || []);
          setTotalProducts(count || 0);
        }
      } catch (error) {
        console.error('Error fetching products:', error);
        if (!cancelled) {
          setProducts([]);
          setTotalProducts(0);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    fetchProducts();
    return () => { cancelled = true; };
  }, [selectedCategory, searchTerm, currentPage]);

  const submitSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setCurrentPage(1);
    setSearchTerm(searchInput.trim());
  };

  const selectCategory = (categoryId: string | null) => {
    setSelectedCategory(categoryId);
    setCurrentPage(1);
  };

  const totalPages = Math.max(1, Math.ceil(totalProducts / PRODUCTS_PER_PAGE));

  const handleAddToCart = async (productId: string) => {
    const { data: session } = await supabase.auth.getSession();
    
    if (!session?.session) {
      router.push('/auth/login');
      return;
    }

    // Get product name for toast
    const product = products.find(p => p.id === productId);
    const productName = product?.name || 'Product';

    try {
      // Use upsert to handle both insert and update
      const { error } = await supabase
        .from('carts')
        .upsert(
          {
            user_id: session.session.user.id,
            product_id: productId,
            quantity: 1,
          },
          {
            onConflict: 'user_id,product_id',
          }
        );

      if (error) {
        console.error('Error adding to cart:', error);
        toast.error('Failed to add product to cart');
        return;
      }

      // Refresh cart store
      await useCartStore.getState().fetchCart(session.session.user.id);
      toast.success(`${productName} added to cart!`);
    } catch (err) {
      console.error('Error adding to cart:', err);
      toast.error('Failed to add product to cart');
    }
  };

  return (
    <div className="fashion-shop flex flex-col min-h-screen bg-background">
      <Header />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="shop-hero">
          <div className="container mx-auto px-5 md:px-10">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
            >
              <p className="shop-eyebrow">9TH COLLECTIVE · THE TEE EDIT</p>
              <h1>Find your<br /><em>forever favourite.</em></h1>
              <p className="shop-description">
                Thoughtfully chosen pieces for everyday confidence and every special occasion.
              </p>
            </motion.div>
          </div>
        </section>

        {/* Shop Section */}
        <section className="shop-catalog">
          <div className="container mx-auto px-5 md:px-10">
            <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .5 }}>
              <div className="shop-toolbar">
                <div>
                  <p className="shop-eyebrow">PLAIN TEES · EVERYDAY ESSENTIALS</p>
                  <h2>Shop the collection</h2>
                </div>
                {/* Search */}
                <form className="shop-search" onSubmit={submitSearch} role="search">
                  <label className="shop-label" htmlFor="shop-search-input">SEARCH THE EDIT</label>
                  <div className="relative">
                    <SearchIcon className="absolute left-3 top-3.5 w-4 h-4 text-[#8b7774]" />
                    <input
                      id="shop-search-input"
                      type="text"
                      placeholder="Search pieces..."
                      value={searchInput}
                      onChange={(e) => setSearchInput(e.target.value)}
                      className="shop-search-input w-full pl-10 pr-20 py-3 border bg-white focus:outline-none focus:ring-1 focus:ring-[#702538] transition-all"
                    />
                    <button type="submit" aria-label="Search products" className="absolute right-2 top-1/2 -translate-y-1/2 rounded-sm bg-[#702538] px-3 py-2 text-xs font-semibold tracking-wide text-white hover:bg-[#57202e]">Search</button>
                  </div>
                </form>

              </div>
              {/* Categories */}
              <div className="shop-categories">
                    <motion.button
                      whileHover={{ y: -2 }}
                      onClick={() => selectCategory(null)}
                      className={`shop-category ${
                        selectedCategory === null
                          ? 'shop-category-active'
                          : ''
                      }`}
                    >
                      All Products
                    </motion.button>
                    {categories.map((category) => (
                      <motion.button
                        key={category.id}
                        whileHover={{ y: -2 }}
                        onClick={() => selectCategory(category.id)}
                        className={`shop-category ${
                          selectedCategory === category.id
                            ? 'shop-category-active'
                            : ''
                        }`}
                      >
                        {/footwear|shoes/i.test(category.name) ? 'Everyday Essentials' : category.name}
                      </motion.button>
                    ))}
                  </div>
              </motion.div>

              {/* Products Grid */}
              <div className="shop-results">
                <div className="shop-result-count">{loading ? 'CURATING THE COLLECTION…' : `${totalProducts} PIECES IN THIS EDIT`}</div>
                {products.length === 0 && !loading ? (
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="shop-empty text-center py-16 border"
                  >
                    <p className="text-slate-600 mb-4 text-lg">
                      No products found. Try adjusting your search or filters.
                    </p>
                  </motion.div>
                ) : !loading && (
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.6 }}
                    className="shop-product-grid"
                  >
                    {products.map((product, i) => (
                      <motion.div
                        key={product.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.05 }}
                      >
                        <ProductCard
                          product={product}
                          priority={i === 0}
                          onAddToCart={() => handleAddToCart(product.id)}
                        />
                      </motion.div>
                    ))}
                  </motion.div>
                )}
                {!loading && totalProducts > PRODUCTS_PER_PAGE && (
                  <nav aria-label="Product pages" className="mt-8 flex items-center justify-center gap-4">
                    <button type="button" onClick={() => setCurrentPage((page) => Math.max(1, page - 1))} disabled={currentPage === 1} className="inline-flex items-center gap-1 rounded border px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"><ChevronLeft className="h-4 w-4" />Previous</button>
                    <span className="text-sm text-slate-600">Page {currentPage} of {totalPages}</span>
                    <button type="button" onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))} disabled={currentPage >= totalPages} className="inline-flex items-center gap-1 rounded border px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40">Next<ChevronRight className="h-4 w-4" /></button>
                  </nav>
                )}
              </div>
          </div>
        </section>
      </main>

      {/* SEO Structured Data - Product Collection */}
      {products.length > 0 && (
        <StructuredData
          data={{
            '@context': 'https://schema.org/',
            '@type': 'CollectionPage',
            'name': "9th Collective - Plain Tees",
            'description': "Shop plain tees and everyday essentials from 9th Collective in Nigeria.",
            'url': `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/shop`,
            'mainEntity': {
              '@type': 'ItemList',
              'numberOfItems': totalProducts,
              'itemListElement': products.map((product, index) => ({
                '@type': 'ListItem',
                'position': ((currentPage - 1) * PRODUCTS_PER_PAGE) + index + 1,
                'name': product.name,
                'url': `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/product/${product.slug}`,
                'image': product.image_url,
                'offers': {
                  '@type': 'Offer',
                  'priceCurrency': 'NGN',
                  'price': product.sale_price || product.price,
                },
              })),
            },
          }}
        />
      )}

      <Footer />
    </div>
  );
}
