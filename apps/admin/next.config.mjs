import path from 'node:path';

/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: [
    '@fisherytrade/api',
    '@fisherytrade/auth',
    '@fisherytrade/db',
    '@fisherytrade/ui',
  ],
  webpack: (config, { dir }) => {
    // Lihat apps/web: pnpm mengisolasi node_modules per paket, jadi dependensi
    // server milik @fisherytrade/auth dicari juga di node_modules paket itu.
    config.resolve.modules = [
      ...(config.resolve.modules ?? ['node_modules']),
      path.resolve(dir, '../../packages/auth/node_modules'),
    ];
    config.resolve.extensionAlias = {
      '.js': ['.ts', '.tsx', '.js'],
      '.jsx': ['.tsx', '.jsx'],
    };
    return config;
  },
};

export default nextConfig;
