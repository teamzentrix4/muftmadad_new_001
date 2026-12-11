import { IMAGE_HOSTS } from './src/lib/image-source.mjs';

/** @type {import('next').NextConfig} */
const nextConfig = {
  env: {
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL ||
      (process.env.NODE_ENV === 'production' ? 'https://muftmadad-new-001.vercel.app/api' : 'http://localhost:4002/api'),
  },
  images: {
    remotePatterns: IMAGE_HOSTS.map(hostname => ({ protocol: 'https', hostname, port: '' })),
  },
};

export default nextConfig;
