import type { Metadata } from 'next'

const SITE_NAME = '9th Collective'
const SITE_URL = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
const SITE_DESCRIPTION = 'Shop plain t-shirts and everyday wardrobe essentials from 9th Collective in Nigeria.'

export function generateProductMetadata(product: { name: string; description: string; price: number; image_url?: string; slug: string }): Metadata {
  const url = `${SITE_URL}/product/${product.slug}`
  return {
    title: `${product.name} | ${SITE_NAME}`,
    description: product.description,
    alternates: { canonical: url },
    openGraph: { title: product.name, description: product.description, url, type: 'website', images: product.image_url ? [{ url: product.image_url, alt: product.name }] : undefined },
    twitter: { card: 'summary_large_image', title: product.name, description: product.description, images: product.image_url ? [product.image_url] : undefined },
  }
}

export function generateCategoryMetadata(category: string): Metadata {
  const description = `Browse ${category.toLowerCase()} plain tees and everyday essentials from ${SITE_NAME}, available in Nigeria.`
  return { title: `${category} | ${SITE_NAME}`, description, openGraph: { title: `${category} | ${SITE_NAME}`, description, type: 'website' } }
}

export const structuredData = {
  organization: {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: SITE_NAME,
    url: SITE_URL,
    logo: `${SITE_URL}/logo.png`,
    description: SITE_DESCRIPTION,
    email: 'faithokoyeonyinye@gmail.com',
    telephone: '+2349064714010',
    areaServed: { '@type': 'Country', name: 'Nigeria' },
    sameAs: ['https://www.instagram.com/p/DV05r3XjFGi/', 'https://www.tiktok.com/@the.9th.collective'],
  },
  product: (product: any) => ({
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.description,
    image: product.image_url ? [product.image_url] : undefined,
    brand: { '@type': 'Brand', name: SITE_NAME },
    offers: { '@type': 'Offer', url: `${SITE_URL}/product/${product.slug}`, priceCurrency: 'NGN', price: product.price.toString(), availability: product.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock' },
  }),
  localBusiness: {
    '@context': 'https://schema.org',
    '@type': 'ClothingStore',
    name: SITE_NAME,
    url: SITE_URL,
    image: `${SITE_URL}/logo.png`,
    description: SITE_DESCRIPTION,
    telephone: '+2349064714010',
    address: { '@type': 'PostalAddress', addressLocality: 'Jos', addressRegion: 'Plateau State', addressCountry: 'NG' },
    areaServed: [{ '@type': 'City', name: 'Jos' }, { '@type': 'City', name: 'Onitsha' }],
  },
}
