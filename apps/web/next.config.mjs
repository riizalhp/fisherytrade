import path from 'node:path';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ['@fisherytrade/api', '@fisherytrade/auth', '@fisherytrade/db', '@fisherytrade/ui'],
  images: {
    unoptimized: true,
  },
  webpack: (config, { dir }) => {
    // pnpm mengisolasi node_modules per paket. Webpack hanya mencari di
    // node_modules aplikasi, jadi paket server milik @fisherytrade/auth
    // (nodemailer untuk OTP) perlu ditambahkan sebagai jalur cadangan.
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

export default withNextIntl(nextConfig);
