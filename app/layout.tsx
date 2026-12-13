import type { Metadata, Viewport } from 'next'
import Script from 'next/script'
import { Analytics } from '@vercel/analytics/next'
import { AuthProvider } from '@/lib/auth-context'
import { Toaster } from 'sonner'
import './globals.css'

const siteUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
const siteName = '9th Collective'
const siteDescription = 'Shop plain t-shirts and everyday wardrobe essentials from 9th Collective in Nigeria. Comfortable, easy-to-style tees available online.'

export const metadata: Metadata = {
  title: { default: '9th Collective | Plain Tees in Nigeria', template: '%s | 9th Collective' },
  description: siteDescription,
  applicationName: siteName,
  keywords: ['9th Collective', 'plain tees Nigeria', 'plain t-shirts Nigeria', 'basic t-shirts', 'everyday wardrobe essentials', 'plain tees Jos', 'plain tees Onitsha'],
  metadataBase: new URL(siteUrl),
  robots: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1, 'max-video-preview': -1, googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1, 'max-video-preview': -1 } },
  openGraph: { type: 'website', locale: 'en_NG', url: siteUrl, title: '9th Collective | Plain Tees in Nigeria', description: siteDescription, siteName, images: [{ url: '/hero.png', alt: '9th Collective plain tees and everyday essentials' }] },
  twitter: { card: 'summary_large_image', title: '9th Collective | Plain Tees in Nigeria', description: siteDescription, images: ['/hero.png'] },
  alternates: { canonical: siteUrl },
  icons: { icon: '/logo.png', apple: '/logo.png' },
}

export const viewport: Viewport = { width: 'device-width', initialScale: 1, maximumScale: 5, userScalable: true, themeColor: [{ media: '(prefers-color-scheme: light)', color: '#ffffff' }, { media: '(prefers-color-scheme: dark)', color: '#0a0a0a' }] }

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'Organization', '@id': `${siteUrl}/#organization`, name: siteName, url: siteUrl, logo: `${siteUrl}/logo.png`, description: siteDescription, email: 'faithokoyeonyinye@gmail.com', telephone: '+2349064714010', sameAs: ['https://www.instagram.com/p/DV05r3XjFGi/', 'https://www.tiktok.com/@the.9th.collective'], areaServed: { '@type': 'Country', name: 'Nigeria' } },
      { '@type': 'ClothingStore', '@id': `${siteUrl}/#store`, name: siteName, url: siteUrl, image: `${siteUrl}/hero.png`, logo: `${siteUrl}/logo.png`, description: siteDescription, telephone: '+2349064714010', priceRange: '₦₦', areaServed: [{ '@type': 'City', name: 'Jos' }, { '@type': 'City', name: 'Onitsha' }] },
      { '@type': 'WebSite', '@id': `${siteUrl}/#website`, name: siteName, url: siteUrl, publisher: { '@id': `${siteUrl}/#organization` }, potentialAction: { '@type': 'SearchAction', target: { '@type': 'EntryPoint', urlTemplate: `${siteUrl}/shop?search={search_term_string}` }, 'query-input': 'required name=search_term_string' } },
    ],
  }

  return (
    <html lang="en" className="bg-background">
      <head>
        <Script id="org-schema" type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="white" />
        <meta name="apple-mobile-web-app-title" content={siteName} />
        <link rel="manifest" href="/manifest.json" />
      </head>
      <body className="font-sans antialiased">
        <AuthProvider>{children}</AuthProvider>
        <Toaster position="top-right" />
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
