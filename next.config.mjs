import withPWA from 'next-pwa';

/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    localPatterns: [
      { pathname: '/logo.png' },
      { pathname: '/hero.png' },
      { pathname: '/product1.png' },
      { pathname: '/product2.png' },
      { pathname: '/product3.png' },
      { pathname: '/product4.png' },
    ],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**.supabase.co',
      },
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
    ],
  },
  webpack: (config, { isServer }) => {
    config.optimization = {
      ...config.optimization,
      minimize: true,
      sideEffects: true,
    };
    return config;
  },
  productionBrowserSourceMaps: false,
  swcMinify: true,
}

const withPWAConfig = withPWA({
  dest: 'public',
  register: true,
  skipWaiting: true,
  sw: 'sw.js',
  disable: process.env.NODE_ENV === 'development',
})(nextConfig);

export default withPWAConfig;
