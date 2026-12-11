import { Metadata } from 'next'

export function generateProductMetadata(product: {
  name: string
  description: string
  price: number
  image_url?: string
  slug: string
}): Metadata {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'

  return {
    title: `${product.name} | PRIME NEX TECHNOLOGY`,
    description: product.description,
    openGraph: {
      title: product.name,
      description: product.description,
      url: `${baseUrl}/product/${product.slug}`,
      images: product.image_url
        ? [
            {
              url: product.image_url,
              width: 1200,
              height: 630,
              alt: product.name,
            },
          ]
        : undefined,
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: product.name,
      description: product.description,
      images: product.image_url ? [product.image_url] : undefined,
    },
  }
}

export function generateCategoryMetadata(category: string): Metadata {
  return {
    title: `${category} Products | PRIME NEX TECHNOLOGY`,
    description: `Browse our selection of ${category.toLowerCase()} products. Premium solar panels and renewable energy solutions.`,
    openGraph: {
      title: `${category} Products`,
      description: `Browse our selection of ${category.toLowerCase()} products.`,
      type: 'website',
    },
  }
}

export const structuredData = {
  organization: {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'PRIME NEX TECHNOLOGY',
    url: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
    logo: `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/logo.png`,
    description: 'Premium solar panels, renewable energy systems, and sustainable technology solutions',
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'Customer Service',
      email: 'support@primenex.com',
    },
  },
  product: (product: any) => ({
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.description,
    brand: {
      '@type': 'Brand',
      name: 'PRIME NEX TECHNOLOGY',
    },
    offers: {
      '@type': 'Offer',
      url: `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/product/${product.slug}`,
      priceCurrency: 'USD',
      price: product.price.toString(),
      availability: product.stock > 0 ? 'InStock' : 'OutOfStock',
    },
  }),
  localBusiness: {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    name: 'PRIME NEX TECHNOLOGY',
    image: `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/logo.png`,
    description: 'Premium solar energy and renewable technology solutions',
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'Your Street Address',
      addressLocality: 'Your City',
      addressRegion: 'Your State',
      postalCode: 'Your Zip',
      addressCountry: 'US',
    },
  },
}
