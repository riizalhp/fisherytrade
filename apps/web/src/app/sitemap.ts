import type { MetadataRoute } from 'next';
import { COMMODITIES } from '../lib/commodities';
import { absoluteUrl, locales } from '../lib/site';
import { getProducts, getWarehouses, warehouseSlug } from '../server/catalog';

export const dynamic = 'force-dynamic';

const STATIC_PATHS = ['/perusahaan', '/beranda', '/produk', '/gudang', '/cara-membeli', '/mutu', '/tentang', '/kontak', '/faq', '/alat/kalkulator-kontainer'];

function entry(path: string, lastModified?: string): MetadataRoute.Sitemap[number] {
  return {
    url: absoluteUrl(`/en${path}`),
    lastModified: lastModified ? new Date(lastModified) : undefined,
    alternates: {
      languages: Object.fromEntries(locales.map((l) => [l, absoluteUrl(`/${l}${path}`)])),
    },
  };
}

/** Satu entri per halaman (URL EN) dengan alternates hreflang ke versi ID. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, warehouses] = await Promise.all([getProducts(), getWarehouses()]);
  const items: MetadataRoute.Sitemap = STATIC_PATHS.map((p) => entry(p));

  // Hub komoditas hanya bila punya produk, agar tidak ada halaman tipis di sitemap.
  for (const c of COMMODITIES) {
    const list = products.data.filter((p) => p.commodity?.slug === c.slug);
    if (list.length === 0) continue;
    const latest = list.map((p) => p.stockUpdatedAt ?? p.updatedAt).sort().pop();
    items.push(entry(`/komoditas/${c.slug}`, latest));
  }
  for (const p of products.data) {
    const latest = [p.updatedAt, p.stockUpdatedAt ?? ''].sort().pop();
    items.push(entry(`/produk/${p.slug}`, latest));
  }
  for (const w of warehouses.data) {
    items.push(entry(`/gudang/${warehouseSlug(w.code)}`));
  }
  return items;
}
