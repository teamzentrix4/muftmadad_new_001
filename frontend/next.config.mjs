import { IMAGE_HOSTS } from './src/lib/image-source.mjs';

const onVercel = process.env.VERCEL === '1';
const deployedBackend = 'https://muftmadad-new-001.vercel.app/api';
const configuredBackend = process.env.BACKEND_API_URL ||
  (!onVercel && process.env.NEXT_PUBLIC_API_URL !== '/api' && process.env.NEXT_PUBLIC_API_URL) ||
  (onVercel || process.env.NODE_ENV === 'production' ? deployedBackend : 'http://localhost:4002/api');
const backendApi = configuredBackend.replace(/\/+$/, '').replace(/(?:\/api)+$/, '') + '/api';

/** @type {import('next').NextConfig} */
const nextConfig = {
  env: {
    NEXT_PUBLIC_API_URL: '/api',
  },
  async rewrites() {
    return {
      fallback: [{ source: '/api/:path*', destination: backendApi + '/:path*' }],
    };
  },
  images: {
    remotePatterns: IMAGE_HOSTS.map(hostname => ({ protocol: 'https', hostname, port: '' })),
  },
};

export default nextConfig;
