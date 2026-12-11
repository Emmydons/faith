import type { Metadata, Viewport } from 'next'
import Script from 'next/script'
import { Analytics } from '@vercel/analytics/next'
import { AuthProvider } from '@/lib/auth-context'
import { Toaster } from 'sonner'
import './globals.css'

export const metadata: Metadata = {
  title: "9th Collective | Plain Tees for Everyday",
  description: "Shop clean, comfortable plain tees from 9th Collective. Everyday essentials available in Nigeria.",
  applicationName: "9th Collective",
  keywords: ['9th Collective', 'plain tees Nigeria', 'plain t-shirts', 'everyday essentials', 'Jos', 'Onitsha'],
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'),
  robots: {
    index: true,
    follow: true,
    'max-image-preview': 'large',
    'max-snippet': -1,
    'max-video-preview': -1,
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
    title: "9th Collective | Plain Tees for Everyday",
    description: "Shop considered plain tees and everyday essentials from 9th Collective in Nigeria.",
    siteName: "9th Collective",
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
          alt: "9th Collective plain tees and everyday essentials",
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: "9th Collective | Plain Tees for Everyday",
    description: "Discover plain tees and everyday essentials from 9th Collective in Nigeria.",
    images: ['/og-image.png'],
  },
  alternates: {
    canonical: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
  },
  icons: {
    icon: [
      {
        url: '/icon-light-32x32.png',
        media: '(prefers-color-scheme: light)',
      },
      {
        url: '/icon-dark-32x32.png',
        media: '(prefers-color-scheme: dark)',
      },
      {
        url: '/icon.svg',
        type: 'image/svg+xml',
      },
    ],
    apple: '/apple-icon.png',
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#0a0a0a' },
  ],
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className="bg-background">
      <head>
        {/* SEO Structured Data - Organization Schema */}
        <Script
          id="org-schema"
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'Store',
              'name': "9th Collective",
              'url': process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
              'logo': `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/logo.png`,
              'description': "Plain tees and everyday essentials from 9th Collective in Nigeria.",
              'telephone': '+2349064714010',
              'address': { '@type': 'PostalAddress', 'addressLocality': 'Jos / Onitsha', 'addressRegion': 'Plateau / Anambra', 'addressCountry': 'NG' },
              'areaServed': { '@type': 'Country', 'name': 'Nigeria' },
              'sameAs': [
                'https://www.instagram.com/p/DV05r3XjFGi/?img_index=5&knvt=MTY3cnp4dXh6aG5qag==',
                'https://www.tiktok.com/@the.9th.collective',
              ],
              'contactPoint': {
                '@type': 'ContactPoint',
                'contactType': 'Customer Service',
              },
            }),
          }}
        />

        {/* PWA Meta Tags */}
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="white" />
        <meta name="apple-mobile-web-app-title" content="9th Collective" />
        <meta name="theme-color" content="#ffffff" />
        <meta name="msapplication-TileColor" content="#ffffff" />
        <meta name="msapplication-config" content="/browserconfig.xml" />
        
        {/* PWA Splash Screens (Apple) */}
        <link rel="apple-touch-startup-image" href="/icons/icon-512x512.png" media="(prefers-color-scheme: light)" />
        <link rel="apple-touch-startup-image" href="/icons/icon-512x512.png" media="(prefers-color-scheme: dark)" />
        <link rel="manifest" href="/manifest.json" />
      </head>
      <body className="font-sans antialiased">
        <AuthProvider>
          {children}
        </AuthProvider>
        <Toaster position="top-right" />
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
