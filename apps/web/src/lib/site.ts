// Data perusahaan diambil dari environment agar situs tidak menampilkan kontak atau alamat
// yang belum dikonfirmasi pemilik. Kolom kosong tidak dirender di halaman maupun schema.
export const site = {
  name: 'FisheryTrade',
  url: (process.env.NEXT_PUBLIC_SITE_URL || 'https://fisherytrade.com').replace(/\/$/, ''),
  legalName: process.env.NEXT_PUBLIC_COMPANY_LEGAL_NAME || '',
  email: process.env.NEXT_PUBLIC_CONTACT_EMAIL || '',
  phone: process.env.NEXT_PUBLIC_CONTACT_PHONE || '',
  address: process.env.NEXT_PUBLIC_COMPANY_ADDRESS || '',
  linkedin: process.env.NEXT_PUBLIC_LINKEDIN_URL || '',
  adminUrl: process.env.NEXT_PUBLIC_ADMIN_URL || '',
  // Nomor sales/CS yang dipakai seluruh situs (format internasional tanpa tanda +).
  whatsapp: (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '6282241114959').replace(/\D/g, ''),
};

/** Tautan chat WhatsApp dengan pesan awal. */
export function whatsappUrl(message: string, phoneNumber?: string): string {
  const num = (phoneNumber || site.whatsapp).replace(/\D/g, '') || site.whatsapp;
  return `https://wa.me/${num}?text=${encodeURIComponent(message)}`;
}

/** Tampilkan nomor dalam format +62 822-4111-4959. */
export function formatPhone(value: string): string {
  const digits = value.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('62')) {
    const rest = digits.slice(2);
    const first = rest.slice(0, 3);
    const second = rest.slice(3, 7);
    const third = rest.slice(7);
    return `+62 ${first}-${second}${third ? `-${third}` : ''}`;
  }
  return `+${digits}`;
}

export const locales = ['id', 'en'] as const;
export type Locale = (typeof locales)[number];

export function asLocale(value: string): Locale {
  return value === 'en' ? 'en' : 'id';
}

/** Path lokal untuk tautan, contoh: href('en', '/produk') → '/en/produk'. */
export function href(locale: string, path = ''): string {
  const clean = path === '/' ? '' : path;
  return `/${locale}${clean}`;
}

/** URL absolut untuk canonical, sitemap, dan JSON-LD. */
export function absoluteUrl(path: string): string {
  return `${site.url}${path.startsWith('/') ? path : `/${path}`}`;
}

/** Metadata alternates (canonical + hreflang) untuk path tanpa prefix bahasa. */
export function alternates(locale: string, path = '') {
  const clean = path === '/' ? '' : path;
  return {
    canonical: absoluteUrl(`/${locale}${clean}`),
    languages: {
      id: absoluteUrl(`/id${clean}`),
      en: absoluteUrl(`/en${clean}`),
      'x-default': absoluteUrl(`/en${clean}`),
    },
  };
}

/** Hanya izinkan path relatif di situs ini untuk parameter ?next= (mencegah open redirect). */
export function safeNextPath(value: unknown, fallback: string): string {
  if (typeof value !== 'string') return fallback;
  if (!value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) return fallback;
  return value;
}
