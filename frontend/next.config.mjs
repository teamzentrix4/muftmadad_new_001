import { IMAGE_HOSTS } from './src/lib/image-source.mjs';

const onVercel = process.env.VERCEL === '1';
const deployedBackend = 'https://muftmadad-new-001.vercel.app/api';

/** @type {import('next').NextConfig} */
const nextConfig = {
  env: {
    NEXT_PUBLIC_API_URL: onVercel ? '/api' : process.env.NEXT_PUBLIC_API_URL ||
      (process.env.NODE_ENV === 'production' ? 'https://muftmadad-new-001.vercel.app/api' : 'http://localhost:4002/api'),
  },
  async rewrites() {
    return {
      fallback: onVercel ? [{ source: '/api/:path*', destination: deployedBackend + '/:path*' }] : [],
    };
  },
  images: {
    remotePatterns: IMAGE_HOSTS.map(hostname => ({ protocol: 'https', hostname, port: '' })),
  },
};

export default nextConfig;
