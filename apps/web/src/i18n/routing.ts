import { defineRouting } from 'next-intl/routing';
import { createNavigation } from 'next-intl/navigation';

export const routing = defineRouting({
  locales: ['id', 'en'],
  // Pembeli utama berasal dari luar negeri. Pengunjung yang browsernya meminta bahasa Indonesia
  // tetap diarahkan ke /id oleh deteksi Accept-Language next-intl.
  defaultLocale: 'en',
  localePrefix: 'always',
});

export const { Link, redirect, usePathname, useRouter, getPathname } =
  createNavigation(routing);
