'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { ArrowRight, Instagram, MoveUpRight } from 'lucide-react';
import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import { StructuredData } from '@/components/structured-data';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth-context';

type FeaturedProduct = { id: string; name: string; image_url: string | null; slug: string };

const productShowcase = [
  { src: '/product1.png', alt: '9th Collective plain tee 01' },
  { src: '/product2.png', alt: '9th Collective plain tee 02' },
  { src: '/product3.png', alt: '9th Collective plain tee 03' },
  { src: '/product4.png', alt: '9th Collective plain tee 04' },
];

function WhatsAppIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="48" height="48" role="img" aria-label="WhatsApp icon">
      <circle cx="24" cy="24" r="22" fill="#d4af37" />
      <path fill="#FFFFFF" d="M34.6 13.4A14.9 14.9 0 0 0 11.4 31.3L9.5 38.5l7.4-1.9a14.9 14.9 0 0 0 7.1 1.8h.01a14.9 14.9 0 0 0 10.6-25ZM24 35.9a12.3 12.3 0 0 1-6.3-1.7l-.45-.27-4.4 1.15 1.17-4.28-.29-.46a12.3 12.3 0 1 1 10.27 5.72Zm6.75-9.22c-.37-.18-2.19-1.08-2.53-1.2-.34-.13-.59-.18-.84.18-.25.37-.96 1.2-1.18 1.45-.22.25-.44.28-.81.09-.37-.18-1.56-.57-2.97-1.83-1.1-.98-1.84-2.19-2.05-2.56-.21-.37-.02-.57.16-.75.17-.17.37-.44.55-.65.18-.22.25-.37.37-.62.12-.25.06-.46-.03-.65-.09-.18-.84-2.02-1.15-2.76-.3-.72-.61-.62-.84-.63h-.72c-.25 0-.65.09-.99.46-.34.37-1.3 1.27-1.3 3.1 0 1.83 1.33 3.6 1.52 3.85.18.25 2.62 4 6.35 5.61.89.38 1.58.61 2.12.78.89.28 1.7.24 2.34.15.71-.11 2.19-.89 2.5-1.76.31-.86.31-1.6.22-1.76-.09-.15-.34-.25-.71-.43Z" />
    </svg>
  );
}

export default function HomePage() {
  const [featuredProducts, setFeaturedProducts] = useState<FeaturedProduct[]>([]);
  const { loading: authLoading } = useAuth();

  useEffect(() => {
    if (authLoading) return;
    const fetchFeaturedProducts = async () => {
      const { data, error } = await supabase.from('products').select('id, name, image_url, slug')
        .eq('is_featured', true).eq('is_active', true).limit(4);
      if (error) console.error('Could not load featured products:', error.message);
      else if (data) setFeaturedProducts(data);
    };
    fetchFeaturedProducts();
  }, [authLoading]);

  return (
    <main className="fashion-home min-h-screen bg-white text-[#171412]">
      <div className="announcement-bar">Plain tees, made to be lived in <span>·</span> Easy everyday style</div>
      <Header />

      <motion.section className="fashion-hero">
        <motion.div className="fashion-hero-copy" initial={{ opacity: 0, x: -28 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: .75, ease: 'easeOut' }}>
          <p className="eyebrow"><span /> 9TH COLLECTIVE · PLAIN TEES</p>
          <h1>9TH —<br /><em>Effortless style everyday.</em></h1>
          <p className="fashion-hero-description">Clean, comfortable plain tees for every version of you. Simple essentials, thoughtfully made for everyday wear.</p>
          <Link href="/shop" className="fashion-button">SHOP THE TEES <ArrowRight size={16} /></Link>
          <div className="hero-note"><span>01 — 04</span><span>NEW SEASON · NEW PERSPECTIVE</span></div>
        </motion.div>
        <section className="product-orbit-section hero-orbit-section" aria-labelledby="product-orbit-heading">
          <div className="product-orbit-heading">
            <p className="eyebrow">THE 9TH EDIT</p>
            <h2 id="product-orbit-heading">Everyday, in rotation.</h2>
            <p>Four easy pieces. One effortless uniform.</p>
          </div>
          <div className="product-orbit" aria-label="Rotating selection of 9th Collective plain tees">
            <div className="product-orbit-ring">
              {productShowcase.map((product, index) => (
                <div className={`orbit-card orbit-card-${index + 1}`} key={product.src}>
                  <div className="orbit-card-face"><Image src={product.src} alt={product.alt} fill sizes="(max-width: 640px) 34vw, 190px" /></div>
                </div>
              ))}
            </div>
            <div className="orbit-center-mark">9TH<span>COLLECTIVE</span></div>
          </div>
        </section>
        <div className="hero-vertical">9TH COLLECTIVE — NIGERIA</div>
      </motion.section>

      <motion.section className="fashion-intro" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: .5 }} transition={{ duration: .65 }}>
        <p className="eyebrow">ESSENTIALS WITH A POINT OF VIEW</p>
        <h2>Keep it simple.<br /><em>Make it yours.</em></h2>
        <Link href="/about" className="text-link">OUR STORY <ArrowRight size={14} /></Link>
      </motion.section>

      <section className="mx-auto max-w-5xl px-6 py-14 md:py-20" aria-labelledby="store-faq-heading">
        <p className="eyebrow">A FEW HELPFUL DETAILS</p>
        <h2 id="store-faq-heading" className="mb-7 text-3xl font-semibold text-[#171412] md:text-4xl">9th Collective, at a glance</h2>
        <div className="divide-y divide-[#e9e1df] border-y border-[#e9e1df]">
          <details className="group py-5">
            <summary className="cursor-pointer list-none pr-6 font-semibold text-[#171412] marker:hidden">What can I shop at 9th Collective?</summary>
            <p className="mt-3 max-w-3xl text-sm leading-7 text-[#625856]">Shop plain tees and everyday wardrobe essentials designed for easy, effortless styling.</p>
          </details>
          <details className="group py-5">
            <summary className="cursor-pointer list-none pr-6 font-semibold text-[#171412] marker:hidden">Where is the store located?</summary>
            <p className="mt-3 max-w-3xl text-sm leading-7 text-[#625856]">Find us in Jos, Plateau State or Onitsha, Anambra State.</p>
          </details>
          <details className="group py-5">
            <summary className="cursor-pointer list-none pr-6 font-semibold text-[#171412] marker:hidden">How do I place an order?</summary>
            <p className="mt-3 max-w-3xl text-sm leading-7 text-[#625856]">Choose your pieces on the website and continue checkout through WhatsApp.</p>
          </details>
          <details className="group py-5">
            <summary className="cursor-pointer list-none pr-6 font-semibold text-[#171412] marker:hidden">How can I call the store?</summary>
            <p className="mt-3 max-w-3xl text-sm leading-7 text-[#625856]">Call 09064714010.</p>
          </details>
        </div>
      </section>

      <motion.section className="fashion-featured" id="featured" initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true, amount: .15 }} transition={{ duration: .6 }}>
        <div className="section-heading">
          <div><p className="eyebrow">CURATED FOR YOU</p><h2>The collection</h2></div>
          <Link href="/shop" className="text-link">VIEW EVERYTHING <ArrowRight size={14} /></Link>
        </div>
        {featuredProducts.length ? (
          <div className="fashion-product-grid">
            {featuredProducts.map((product, index) => (
              <motion.div key={product.id} className="fashion-product" initial={{ opacity: 0, y: 28 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: .2 }} transition={{ duration: .55, delay: index * .12 }}>
              <Link href={`/product/${product.slug}`}>
                <div className="fashion-product-image">
                  {product.image_url ? <Image src={product.image_url} alt={product.name} fill sizes="(max-width: 768px) 50vw, 25vw" quality={70} onError={(event) => { event.currentTarget.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="300" height="300"%3E%3Crect fill="%23f0f0f0" width="300" height="300"/%3E%3Ctext x="50%25" y="50%25" text-anchor="middle" dy=".3em" fill="%23999" font-family="system-ui"%3ENo Image%3C/text%3E%3C/svg%3E'; }} /> : <div className="flex h-full items-center justify-center text-sm text-slate-500">Image coming soon</div>}
                  <span className="product-index">0{index + 1}</span>
                  <span className="product-open"><MoveUpRight size={17} /></span>
                </div>
                <span className="product-name">{product.name}</span>
                <span className="product-caption">9TH COLLECTIVE · PLAIN TEES</span>
              </Link>
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="collection-empty"><span>9TH</span><p>Our latest edit is being put together.</p><Link href="/shop" className="text-link">EXPLORE THE SHOP <ArrowRight size={14} /></Link></div>
        )}
      </motion.section>

      <motion.section className="fashion-quote" initial={{ opacity: 0, scale: .98 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true, amount: .35 }} transition={{ duration: .7 }}>
        <span className="quote-mark">“</span>
        <p>Elegance is when the inside is as beautiful as the outside.</p>
          <span className="eyebrow">THE 9TH COLLECTIVE COMMUNITY</span>
      </motion.section>

      <motion.section className="fashion-follow" initial={{ opacity: 0, y: 22 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: .45 }} transition={{ duration: .6 }}>
        <div><p className="eyebrow">A LITTLE MORE 9TH</p><h2>Come say <em>hello.</em></h2></div>
        <Link href="https://www.instagram.com/p/DV05r3XjFGi/?img_index=5&knvt=MTY3cnp4dXh6aG5qag==" target="_blank" rel="noreferrer" className="fashion-button fashion-button-outline"><Instagram size={16} /> FOLLOW ALONG <ArrowRight size={14} /></Link>
      </motion.section>

      <motion.div className="fashion-hero-image fashion-hero-image-lower" role="img" aria-label="9th Collective plain tee collection" initial={{ opacity: 0, scale: 1.04 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true, amount: .25 }} transition={{ duration: 1.1, ease: 'easeOut' }}>
        <div className="hero-image-wash" />
        <span className="hero-image-caption">A STUDY IN SIMPLICITY<br />9TH COLLECTIVE, EST. 2026</span>
        <span className="hero-image-index">9C / 001</span>
      </motion.div>

      <motion.a
        href="https://wa.me/2349066445298"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat with 9th Collective on WhatsApp"
        title="Chat with us on WhatsApp"
        whileHover={{ scale: 1.08, y: -2 }}
        whileTap={{ scale: .96 }}
        className="home-whatsapp"
      >
        <WhatsAppIcon />
      </motion.a>
      <Footer />
      <StructuredData
        data={{
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: [
            { '@type': 'Question', name: 'What can I shop at 9th Collective?', acceptedAnswer: { '@type': 'Answer', text: 'Shop plain tees and everyday wardrobe essentials designed for easy, effortless styling.' } },
            { '@type': 'Question', name: 'Where is the store located?', acceptedAnswer: { '@type': 'Answer', text: 'Find us in Jos, Plateau State or Onitsha, Anambra State.' } },
            { '@type': 'Question', name: 'How do I place an order?', acceptedAnswer: { '@type': 'Answer', text: 'Choose your pieces on the website and continue checkout through WhatsApp.' } },
            { '@type': 'Question', name: 'How can I call the store?', acceptedAnswer: { '@type': 'Answer', text: 'Call 09064714010.' } },
          ],
        }}
      />
    </main>
  );
}
