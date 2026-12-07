import type { Locale } from './site';

export interface Commodity {
  slug: string;
  name: Record<Locale, string>;
  /** Nama ilmiah atau kelompok spesies, ditampilkan sebagai keterangan. */
  scientific: string;
  /** Kalimat pengenal komoditas. Hanya fakta umum, bukan klaim tentang perusahaan. */
  about: Record<Locale, string>;
  match: RegExp;
  /** Foto contoh jenis barang di /public. Dipakai bila produk belum punya foto sendiri. */
  samplePhoto?: string;
}

// Urutan penting: cakalang dicek sebelum tuna karena nama Inggrisnya "skipjack tuna".
export const COMMODITIES: Commodity[] = [
  {
    slug: 'cakalang',
    name: { id: 'Cakalang', en: 'Skipjack tuna' },
    scientific: 'Katsuwonus pelamis',
    about: {
      id: 'Cakalang (Katsuwonus pelamis) adalah ikan pelagis yang banyak dipakai industri pengalengan dan pengolahan, misalnya katsuobushi.',
      en: 'Skipjack tuna (Katsuwonus pelamis) is a pelagic fish widely used by canneries and processors, for example for katsuobushi.',
    },
    match: /katsuwonus|skipjack|cakalang/i,
    samplePhoto: '/images/products/02-cakalang-utuh-beku.webp',
  },
  {
    slug: 'tuna',
    name: { id: 'Tuna', en: 'Tuna' },
    scientific: 'Thunnus spp.',
    about: {
      id: 'Tuna dari genus Thunnus, termasuk tuna sirip kuning (Thunnus albacares), dijual dalam bentuk utuh maupun olahan seperti loin dan steak.',
      en: 'Tuna from the genus Thunnus, including yellowfin (Thunnus albacares), is traded whole or processed into loins and steaks.',
    },
    match: /thunnus|tuna/i,
    samplePhoto: '/images/products/08-yellowfin-tuna-loin-beku.webp',
  },
  {
    slug: 'udang-vaname',
    name: { id: 'Udang vaname', en: 'Vannamei shrimp' },
    scientific: 'Litopenaeus vannamei',
    about: {
      id: 'Udang vaname (Litopenaeus vannamei) adalah udang budidaya. Ukurannya biasanya ditulis sebagai jumlah ekor per pon, misalnya 26/30.',
      en: 'Vannamei shrimp (Litopenaeus vannamei) is a farmed shrimp. Size is usually written as pieces per pound, for example 26/30.',
    },
    match: /vannamei|vaname|litopenaeus|penaeus|shrimp|udang/i,
    samplePhoto: '/images/products/06-udang-vaname-beku-fresh.webp',
  },
  {
    slug: 'cumi',
    name: { id: 'Cumi-cumi', en: 'Squid' },
    scientific: 'Loligo spp., Uroteuthis spp.',
    about: {
      id: 'Cumi-cumi dijual utuh, dalam bentuk tube yang sudah dibersihkan, atau dipotong cincin.',
      en: 'Squid is sold whole, as cleaned tubes, or cut into rings.',
    },
    match: /loligo|uroteuthis|squid|cumi/i,
    samplePhoto: '/images/products/03-cumi-tube-kupas-bersih.webp',
  },
  {
    slug: 'gurita',
    name: { id: 'Gurita', en: 'Octopus' },
    scientific: 'Octopus spp.',
    about: {
      id: 'Gurita biasanya dibersihkan dari isi perut, paruh, dan mata, lalu dibekukan dalam bentuk bulat (ball type) atau bunga.',
      en: 'Octopus is usually cleaned of guts, beak, and eyes, then frozen in ball or flower shape.',
    },
    match: /octopus|gurita/i,
    samplePhoto: '/images/products/09-gurita-beku-ball-shape.webp',
  },
  {
    slug: 'ubur-ubur',
    name: { id: 'Ubur-ubur kering', en: 'Dried salted jellyfish' },
    scientific: 'Rhopilema spp.',
    about: {
      id: 'Ubur-ubur asin kering (dried salted jellyfish) diproses melalui penggaraman bertahap hingga kadar air rendah dan disimpan di gudang kering (dry storage).',
      en: 'Dried salted jellyfish is processed through multi-stage salting to low moisture content and held in dry ambient storage.',
    },
    match: /rhopilema|jellyfish|ubur/i,
  },
];

export function commodityOf(product: {
  species?: string | null;
  scientificName?: string | null;
  nameId?: string | null;
  nameEn?: string | null;
}): Commodity | undefined {
  const text = [product.scientificName, product.species, product.nameEn, product.nameId]
    .filter(Boolean)
    .join(' ');
  return COMMODITIES.find((c) => c.match.test(text));
}

export function commodityBySlug(slug: string): Commodity | undefined {
  return COMMODITIES.find((c) => c.slug === slug);
}

export interface GlossaryTerm {
  term: string;
  match: RegExp;
  definition: Record<Locale, string>;
}

// Istilah bentuk olahan dan kemasan yang muncul di data produk.
export const GLOSSARY: GlossaryTerm[] = [
  {
    term: 'HLSO',
    match: /\bHLSO\b|headless shell-on/i,
    definition: {
      id: 'Headless Shell-On: udang tanpa kepala, kulit masih utuh.',
      en: 'Headless Shell-On: shrimp with the head removed and the shell left on.',
    },
  },
  {
    term: 'PD',
    match: /\bPD\b|peeled deveined/i,
    definition: {
      id: 'Peeled Deveined: udang dikupas dan saluran pencernaannya dibuang.',
      en: 'Peeled Deveined: shrimp peeled with the vein removed.',
    },
  },
  {
    term: 'PUD',
    match: /\bPUD\b|peeled undeveined/i,
    definition: {
      id: 'Peeled Undeveined: udang dikupas, saluran pencernaan tidak dibuang.',
      en: 'Peeled Undeveined: shrimp peeled with the vein left in.',
    },
  },
  {
    term: 'PDTO',
    match: /\bPDTO\b|tail[- ]on/i,
    definition: {
      id: 'Peeled Deveined Tail-On: udang dikupas dan dibersihkan, ekor tetap ada.',
      en: 'Peeled Deveined Tail-On: shrimp peeled and deveined with the tail left on.',
    },
  },
  {
    term: 'IQF',
    match: /\bIQF\b/i,
    definition: {
      id: 'Individually Quick Frozen: setiap potong dibekukan terpisah sehingga tidak menempel satu sama lain.',
      en: 'Individually Quick Frozen: each piece is frozen separately so pieces do not stick together.',
    },
  },
  {
    term: 'IVP',
    match: /\bIVP\b/i,
    definition: {
      id: 'Individually Vacuum Packed: setiap potong dikemas vakum sendiri.',
      en: 'Individually Vacuum Packed: each piece is vacuum sealed on its own.',
    },
  },
  {
    term: 'Block frozen',
    match: /block frozen/i,
    definition: {
      id: 'Produk dibekukan bersama dalam satu balok, biasanya dengan lapisan air.',
      en: 'Product frozen together into one block, usually with water.',
    },
  },
  {
    term: 'Whole round',
    match: /whole round/i,
    definition: {
      id: 'Ikan utuh, belum disiangi.',
      en: 'Whole fish, not gutted.',
    },
  },
  {
    term: 'Loin',
    match: /\bloin\b/i,
    definition: {
      id: 'Potongan daging memanjang dari punggung atau perut ikan, tanpa tulang.',
      en: 'A long boneless cut taken from the back or belly of the fish.',
    },
  },
  {
    term: 'Master carton',
    match: /master carton/i,
    definition: {
      id: 'Karton luar yang berisi beberapa kemasan dalam, satuan yang dihitung saat memuat kontainer.',
      en: 'The outer carton holding several inner packs; the unit counted when loading a container.',
    },
  },
  {
    term: 'Dried Salted',
    match: /dried\s*salted|asin kering/i,
    definition: {
      id: 'Produk hasil laut yang diawetkan dengan penggaraman dan pengeringan sehingga stabil di gudang kering (dry storage).',
      en: 'Seafood preserved by salting and drying so it remains stable in dry ambient storage.',
    },
  },
];

export function glossaryFor(texts: Array<string | null | undefined>): GlossaryTerm[] {
  const joined = texts.filter(Boolean).join(' ');
  return GLOSSARY.filter((g) => g.match.test(joined));
}
