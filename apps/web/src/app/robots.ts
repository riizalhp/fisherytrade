import type { MetadataRoute } from 'next';
import { site } from '../lib/site';

// Satu aturan wildcard untuk semua crawler, termasuk crawler AI. Area akun dan API tidak dirayapi.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/api/', '/id/akun', '/en/akun', '/id/masuk', '/en/masuk', '/id/daftar', '/en/daftar'],
      },
    ],
    sitemap: `${site.url}/sitemap.xml`,
  };
}
