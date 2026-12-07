import 'server-only';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { cache } from 'react';
import { unstable_cache } from 'next/cache';
import { DEFAULT_STORAGE_TYPES, normalizeStorageTypes } from '@fisherytrade/api/storage-types';
import { api } from '../trpc/server';
import { commodityOf, type Commodity } from '../lib/commodities';

export interface StockRow {
  availableStockKg: number;
  updatedAt: string;
  warehouse: {
    id: string;
    code: string;
    name: string;
    city: string;
    province: string;
    storageTypes: string[];
    storageCondition: string | null;
  };
}

export interface CatalogProduct {
  id: string;
  sku: string;
  slug: string;
  nameId: string;
  nameEn: string;
  species: string;
  scientificName: string | null;
  form: string;
  grade: string | null;
  packaging: string;
  minOrderKg: number;
  refPriceIdr: number;
  refPriceUsd: number | null;
  images: string[];
  descriptionId: string | null;
  descriptionEn: string | null;
  storageType: string;
  storageRequirement: string | null;
  updatedAt: string;
  stocks: StockRow[];
  totalStockKg: number;
  /** Waktu pembaruan stok terakhir di semua gudang produk ini. */
  stockUpdatedAt: string | null;
  commodity: Commodity | null;
  /** Foto utama. sample = true bila memakai foto contoh komoditas, bukan foto produk ini. */
  photo: { src: string; sample: boolean } | null;
}

export interface WarehouseInfo {
  id: string;
  code: string;
  name: string;
  city: string;
  province: string;
  address: string | null;
  image?: string;
  images?: string[];
  storageTypes: string[];
  storageCondition: string | null;
  tag?: string;
  tagEn?: string;
  seaport?: string;
}

export type Loaded<T> = { ok: true; data: T } | { ok: false; data: T };

// Path gambar lokal yang filenya tidak ada di /public dibuang di server, supaya halaman langsung
// menampilkan bidang netral "Foto belum tersedia" tanpa ikon gambar rusak sebelum hydration.
const publicDir = path.join(process.cwd(), 'public');
const imageExistsCache = new Map<string, boolean>();
const imageExists = (src: string) => {
  if (!src.startsWith('/') || src.startsWith('/api/media/')) return true;
  const cached = imageExistsCache.get(src);
  if (cached !== undefined) return cached;
  const exists = existsSync(path.join(publicDir, decodeURIComponent(src.split('?')[0])));
  imageExistsCache.set(src, exists);
  return exists;
};

const toIso = (value: unknown): string =>
  value instanceof Date ? value.toISOString() : String(value ?? '');

function normalize(p: any): CatalogProduct {
  const stocks: StockRow[] = (p.stocks ?? []).map((s: any) => ({
    availableStockKg: Number(s.availableStockKg ?? 0),
    updatedAt: toIso(s.updatedAt),
    warehouse: {
      id: s.warehouse.id,
      code: s.warehouse.code,
      name: s.warehouse.name,
      city: s.warehouse.city,
      province: s.warehouse.province ?? '',
      storageTypes: normalizeStorageTypes(s.warehouse.storageTypes),
      storageCondition: s.warehouse.storageCondition ?? null,
    },
  }));
  const stockUpdatedAt = stocks.reduce<string | null>(
    (latest, s) => (!latest || s.updatedAt > latest ? s.updatedAt : latest),
    null
  );
  const images = ((p.images ?? []) as string[]).filter((src) => typeof src === 'string' && src && imageExists(src));
  const commodity = commodityOf(p) ?? null;
  const photo = images[0]
    ? { src: images[0], sample: false }
    : commodity?.samplePhoto && imageExists(commodity.samplePhoto)
      ? { src: commodity.samplePhoto, sample: true }
      : null;
  return {
    id: p.id,
    sku: p.sku,
    slug: p.slug,
    nameId: p.nameId,
    nameEn: p.nameEn,
    species: p.species,
    scientificName: p.scientificName ?? null,
    form: p.form,
    grade: p.grade ?? null,
    packaging: p.packaging,
    minOrderKg: p.minOrderKg,
    refPriceIdr: p.refPriceIdr,
    refPriceUsd: p.refPriceUsd == null ? null : Number(p.refPriceUsd),
    images,
    descriptionId: p.descriptionId ?? null,
    descriptionEn: p.descriptionEn ?? null,
    storageType: typeof p.storageType === 'string' && p.storageType.trim() ? p.storageType.trim() : DEFAULT_STORAGE_TYPES[0],
    storageRequirement: p.storageRequirement ?? null,
    updatedAt: toIso(p.updatedAt),
    stocks,
    totalStockKg: stocks.reduce((sum, s) => sum + s.availableStockKg, 0),
    stockUpdatedAt,
    commodity,
    photo,
  };
}

const fetchProductsCached = unstable_cache(
  async () => {
    const rows = await api.product.list();
    return rows.map(normalize);
  },
  ['catalog-products-list'],
  {
    revalidate: 60,
    tags: ['catalog-products'],
  }
);

const fetchWarehousesCached = unstable_cache(
  async () => {
    return await api.warehouse.list();
  },
  ['catalog-warehouses-list'],
  {
    revalidate: 300,
    tags: ['catalog-warehouses'],
  }
);

const fetchProductBySlugCached = unstable_cache(
  async (slug: string) => {
    const row = await api.product.bySlug({ slug });
    if (!row.isActive) return null;
    return normalize(row);
  },
  ['catalog-product-by-slug'],
  {
    revalidate: 60,
    tags: ['catalog-products'],
  }
);

/** Semua produk aktif. Menggunakan cache server 60 detik untuk navigasi cepat. */
export const getProducts = cache(async (): Promise<Loaded<CatalogProduct[]>> => {
  try {
    const data = await fetchProductsCached();
    return { ok: true, data };
  } catch (error) {
    console.error('Gagal memuat katalog:', error);
    return { ok: false, data: [] };
  }
});

export const getProductBySlug = cache(
  async (slug: string): Promise<{ ok: boolean; product: CatalogProduct | null }> => {
    try {
      const product = await fetchProductBySlugCached(slug);
      return { ok: true, product };
    } catch (error: any) {
      if (error?.code === 'NOT_FOUND') return { ok: true, product: null };
      console.error('Gagal memuat produk:', error);
      return { ok: false, product: null };
    }
  }
);

export const WAREHOUSE_METADATA: Record<
  string,
  { image: string; tag: string; tagEn: string; seaport: string }
> = {
  'BTG-01': {
    image: '/images/warehouses/cold-storage-bitung.webp',
    tag: 'Sentra Tuna Pasifik',
    tagEn: 'Pacific Tuna Hub',
    seaport: 'PPS Bitung',
  },
  'DPS-01': {
    image: '/images/warehouses/cold-storage-benoa.webp',
    tag: 'Kargo Udara & Pelabuhan',
    tagEn: 'Air Freight & Port',
    seaport: 'Pelabuhan Benoa & DPS',
  },
  'JKT-01': {
    image: '/images/warehouses/cold-storage-muara-baru.webp',
    tag: 'Hub Ekspor Utama',
    tagEn: 'Main Export Hub',
    seaport: 'Muara Baru & Tj. Priok',
  },
  'LMG-01': {
    image: '/images/warehouses/cold-storage-lamongan.webp',
    tag: 'Sentra Pengolahan',
    tagEn: 'Processing Center',
    seaport: 'Brondong & Tj. Perak',
  },
};

export function warehouseImage(code: string): string {
  const meta = WAREHOUSE_METADATA[code.toUpperCase()];
  if (meta && imageExists(meta.image)) return meta.image;
  return '/images/hero-processing-room.webp';
}

export function warehouseMeta(code: string) {
  return (
    WAREHOUSE_METADATA[code.toUpperCase()] ?? {
      image: '/images/hero-processing-room.webp',
      tag: 'Cold Chain -25°C',
      tagEn: 'Cold Chain -25°C',
      seaport: 'Pelabuhan Ekspor',
    }
  );
}

export const getWarehouses = cache(async (): Promise<Loaded<WarehouseInfo[]>> => {
  try {
    const rows = await fetchWarehousesCached();
    return {
      ok: true,
      data: rows.map((w: any) => {
        const meta = warehouseMeta(w.code);
        const rawList = Array.isArray(w.images) ? (w.images as string[]) : [];
        const combined = [
          ...rawList,
          ...(typeof w.imageUrl === 'string' && w.imageUrl.trim() ? [w.imageUrl.trim()] : []),
        ]
          .map((u) => (typeof u === 'string' ? u.trim() : ''))
          .filter((u) => Boolean(u) && imageExists(u));
        const uniqueImages = Array.from(new Set(combined));
        const finalImages = uniqueImages.length > 0 ? uniqueImages : [meta.image];
        return {
          id: w.id,
          code: w.code,
          name: w.name,
          city: w.city,
          province: w.province,
          address: w.address ?? null,
          image: finalImages[0],
          images: finalImages,
          storageTypes: normalizeStorageTypes(w.storageTypes),
          storageCondition: w.storageCondition ?? null,
          tag: meta.tag,
          tagEn: meta.tagEn,
          seaport: meta.seaport,
        };
      }),
    };
  } catch (error) {
    console.error('Gagal memuat gudang:', error);
    return { ok: false, data: [] };
  }
});

export function warehouseSlug(code: string): string {
  return code.toLowerCase();
}

export function latestStockUpdate(products: CatalogProduct[]): string | null {
  return products.reduce<string | null>(
    (latest, p) =>
      p.stockUpdatedAt && (!latest || p.stockUpdatedAt > latest) ? p.stockUpdatedAt : latest,
    null
  );
}

/** Stok per gudang dari daftar produk (endpoint stok gudang hanya untuk admin). */
export function stockByWarehouse(products: CatalogProduct[], warehouseId: string) {
  return products
    .map((p) => {
      const row = p.stocks.find((s) => s.warehouse.id === warehouseId);
      return row ? { product: p, availableStockKg: row.availableStockKg, updatedAt: row.updatedAt } : null;
    })
    .filter((r): r is { product: CatalogProduct; availableStockKg: number; updatedAt: string } => r !== null);
}
