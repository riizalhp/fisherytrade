import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { ChevronDownIcon, FilterIcon } from '@fisherytrade/ui/icons';
import { DEFAULT_STORAGE_TYPES, matchesStorageFilter, normalizeStorageTypes } from '@fisherytrade/api/storage-types';
import { COMMODITIES } from '../../../lib/commodities';
import { absoluteUrl, alternates, asLocale, href } from '../../../lib/site';
import { getProducts, getWarehouses, type CatalogProduct } from '../../../server/catalog';
import { ProductCard } from '../../../components/ProductCard';
import { Breadcrumbs } from '../../../components/Breadcrumbs';
import { JsonLd } from '../../../components/JsonLd';
import { Container, Notice, PageHeader } from '../../../components/PageShell';
import { CatalogFilters, type CatalogFilterValues } from '../../../components/catalog/CatalogFilters';
import { CatalogSearch } from '../../../components/catalog/CatalogSearch';

export const revalidate = 60;

type Search = Record<string, string | string[] | undefined>;

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Search>;
}): Promise<Metadata> {
  const { locale } = await params;
  const sp = await searchParams;
  const t = await getTranslations({ locale: asLocale(locale), namespace: 'Meta' });
  // Hasil filter tidak diindeks agar tidak ada ribuan URL duplikat. Hub komoditas yang diindeks.
  const filtered = Object.values(sp).some((v) => v !== undefined && v !== '');
  return {
    title: t('catalogTitle'),
    description: t('catalogDescription'),
    alternates: alternates(locale, '/produk'),
    robots: filtered ? { index: false, follow: true } : undefined,
  };
}

function one(v: string | string[] | undefined): string {
  return (Array.isArray(v) ? v[0] : v)?.trim() ?? '';
}

function parseFilters(sp: Search): CatalogFilterValues {
  const moq = Number(one(sp.moq));
  const urut = one(sp.urut);
  return {
    q: one(sp.q).slice(0, 80),
    komoditas: one(sp.komoditas),
    bentuk: one(sp.bentuk),
    grade: one(sp.grade),
    gudang: one(sp.gudang).toUpperCase(),
    penyimpanan: one(sp.penyimpanan),
    moq: Number.isFinite(moq) && moq > 0 ? moq : null,
    stok: one(sp.stok) === '1',
    urut: urut === 'harga' || urut === 'terbaru' ? urut : 'stok',
  };
}

function applyFilters(products: CatalogProduct[], f: CatalogFilterValues): CatalogProduct[] {
  const q = f.q.toLowerCase();
  const list = products.filter((p) => {
    if (q) {
      const text = [p.nameId, p.nameEn, p.species, p.scientificName, p.sku, p.form, p.grade].join(' ').toLowerCase();
      if (!text.includes(q)) return false;
    }
    if (f.komoditas && p.commodity?.slug !== f.komoditas) return false;
    if (f.bentuk && p.form !== f.bentuk) return false;
    if (f.grade && p.grade !== f.grade) return false;
    if (f.gudang && !p.stocks.some((s) => s.warehouse.code === f.gudang && s.availableStockKg > 0)) return false;
    if (f.penyimpanan && !matchesStorageFilter(p.storageType, f.penyimpanan)) return false;
    if (f.moq != null && p.minOrderKg > f.moq) return false;
    if (f.stok && p.totalStockKg <= 0) return false;
    return true;
  });
  return list.sort((a, b) => {
    if (f.urut === 'harga') return a.refPriceIdr - b.refPriceIdr;
    if (f.urut === 'terbaru') return (b.stockUpdatedAt ?? '').localeCompare(a.stockUpdatedAt ?? '');
    return b.totalStockKg - a.totalStockKg;
  });
}

const unique = (values: Array<string | null>) =>
  Array.from(new Set(values.filter((v): v is string => Boolean(v)))).sort((a, b) => a.localeCompare(b));

export default async function CatalogPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Search>;
}) {
  const { locale } = await params;
  const loc = asLocale(locale);
  const [filters, t, tc, productsRes, warehousesRes] = await Promise.all([
    searchParams.then(parseFilters),
    getTranslations({ locale: loc, namespace: 'Catalog' }),
    getTranslations({ locale: loc, namespace: 'Common' }),
    getProducts(),
    getWarehouses(),
  ]);
  const all = productsRes.data;
  const results = applyFilters(all, filters);
  const activeCount = [filters.komoditas, filters.bentuk, filters.grade, filters.gudang, filters.penyimpanan, filters.moq, filters.stok].filter(Boolean).length;

  const forms = unique(all.map((p) => p.form));
  const grades = unique(all.map((p) => p.grade));
  const storageTypes = normalizeStorageTypes([
    ...DEFAULT_STORAGE_TYPES,
    ...all.map((p) => p.storageType),
  ]);

  // Serialize to plain objects (menghilangkan RegExp dan instance non-plain)
  const commodityOptions = COMMODITIES.filter((c) => all.some((p) => p.commodity?.slug === c.slug)).map((c) => ({
    slug: c.slug,
    name: {
      id: c.name.id,
      en: c.name.en,
    },
  }));

  const warehouseOptions = warehousesRes.data.map((w) => ({
    id: w.id,
    code: w.code,
    name: w.name,
    city: w.city,
    province: w.province,
    address: w.address,
    storageTypes: w.storageTypes,
    storageCondition: w.storageCondition,
  }));

  return (
    <>
      <PageHeader title={t('title')} intro={t('intro')}>
        <Breadcrumbs
          items={[
            { label: tc('home'), href: href(loc) },
            { label: t('title'), href: href(loc, '/produk') },
          ]}
        />
      </PageHeader>

      <Container className="py-8">
        {!productsRes.ok && (
          <div className="mb-6">
            <Notice tone="warning">{tc('loadError')}</Notice>
          </div>
        )}

        {/* Layout Opsi A: Grid 2-kolom dengan Searchbar & Produk di Kolom Kanan */}
        <div className="grid gap-8 lg:grid-cols-[16rem_1fr] items-start">
          {/* Kolom Kiri: Sidebar Filter Desktop (Sticky) */}
          <aside className="hidden lg:block" aria-label={t('filters')}>
            <div className="sticky top-24 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
              <CatalogFilters
                idPrefix="desk"
                locale={loc}
                filters={filters}
                commodities={commodityOptions}
                forms={forms}
                grades={grades}
                storageTypes={storageTypes}
                warehouses={warehouseOptions}
                activeCount={activeCount}
              />
            </div>
          </aside>

          {/* Kolom Kanan: Searchbar + Kontrol + Grid Produk */}
          <div className="min-w-0 flex-1 space-y-5">
            {/* Searchbar Full Selebar Kolom Produk + Toolbar Hasil & Urutkan */}
            <CatalogSearch
              locale={loc}
              filters={filters}
              totalResults={results.length}
              warehouses={warehouseOptions}
              commodities={commodityOptions}
            />

            {/* Mobile Filter Collapsible (<details>) */}
            <details className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs lg:hidden">
              <summary className="flex min-h-12 cursor-pointer items-center justify-between px-4 text-sm font-semibold text-slate-900 bg-slate-50/60 hover:bg-slate-50 transition-colors">
                <div className="flex items-center gap-2">
                  <FilterIcon size={16} className="text-ocean-600" aria-hidden="true" />
                  <h2 className="inline text-sm font-bold text-slate-900">{t('filters')}</h2>
                </div>
                <div className="flex items-center gap-2">
                  {activeCount > 0 && (
                    <span className="rounded-full bg-ocean-100 px-2.5 py-0.5 text-xs font-bold text-ocean-800">
                      {t('filtersActive', { count: activeCount })}
                    </span>
                  )}
                  <ChevronDownIcon size={16} className="text-slate-400" aria-hidden="true" />
                </div>
              </summary>
              <div className="border-t border-slate-100 p-4 bg-white">
                <CatalogFilters
                  idPrefix="mob"
                  locale={loc}
                  filters={filters}
                  commodities={commodityOptions}
                  forms={forms}
                  grades={grades}
                  storageTypes={storageTypes}
                  warehouses={warehouseOptions}
                  activeCount={activeCount}
                  hideHeader={true}
                />
              </div>
            </details>

            {/* Grid Kartu Produk */}
            {results.length > 0 ? (
              <div className="grid grid-cols-2 gap-3 sm:gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {results.map((p) => (
                  <ProductCard key={p.id} product={p} locale={loc} />
                ))}
              </div>
            ) : productsRes.ok && all.length === 0 ? (
              <div className="rounded-2xl border border-slate-200/80 bg-white p-8 text-center space-y-3">
                <p className="text-slate-700 font-medium">{tc('emptyCatalog')}</p>
                <Link
                  href={href(loc)}
                  className="inline-flex min-h-9 items-center justify-center rounded-lg bg-ocean-50 px-4 text-xs font-semibold text-ocean-700 hover:bg-ocean-100 transition-colors"
                >
                  {tc('backHome')}
                </Link>
              </div>
            ) : productsRes.ok ? (
              <div className="rounded-2xl border border-slate-200/80 bg-white p-8 text-center space-y-3">
                <p className="text-slate-700 font-medium">{t('noResults')}</p>
                <Link
                  href={href(loc, '/produk')}
                  className="inline-flex min-h-9 items-center justify-center rounded-lg bg-ocean-50 px-4 text-xs font-semibold text-ocean-700 hover:bg-ocean-100 transition-colors"
                >
                  {t('reset')}
                </Link>
              </div>
            ) : null}
          </div>
        </div>
      </Container>

      {results.length > 0 && (
        <JsonLd
          data={{
            '@context': 'https://schema.org',
            '@type': 'ItemList',
            itemListElement: results.map((p, i) => ({
              '@type': 'ListItem',
              position: i + 1,
              url: absoluteUrl(href(loc, `/produk/${p.slug}`)),
              name: loc === 'en' ? p.nameEn : p.nameId,
            })),
          }}
        />
      )}
    </>
  );
}
