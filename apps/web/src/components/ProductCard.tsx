import React from 'react';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { ChevronRightIcon } from '@fisherytrade/ui/icons';
import { classifyStorageTone } from '@fisherytrade/api/storage-types';
import type { CatalogProduct } from '../server/catalog';
import { asLocale, href } from '../lib/site';
import { formatIdr, formatKg, formatUsd } from '../lib/format';
import { ProductImage } from './ProductImage';

/** Stok dianggap terbatas bila total kurang dari dua kali MOQ. */
export function isLowStock(p: CatalogProduct) {
  return p.totalStockKg > 0 && p.totalStockKg < p.minOrderKg * 2;
}

/** Menghapus pengulangan grade dari judul produk jika grade sudah tertera jelas di badge kartu. */
export function cleanDisplayTitle(name: string, grade: string | null): string {
  if (!grade) return name;
  const match = grade.match(/^Grade\s+[A-Za-z0-9+-]+/i);
  if (!match) return name;
  const gradeKey = match[0];
  const regex = new RegExp(`\\b${gradeKey}\\b`, 'gi');
  const cleaned = name.replace(regex, '').replace(/\s{2,}/g, ' ').trim();
  return cleaned || name;
}

export interface WarehouseProductContext {
  warehouseCode: string;
  warehouseName: string;
  availableStockKg: number;
}

export async function ProductCard({
  product,
  locale,
  warehouseContext,
}: {
  product: CatalogProduct;
  locale: string;
  warehouseContext?: WarehouseProductContext;
}) {
  const loc = asLocale(locale);
  const isEn = loc === 'en';
  const t = await getTranslations({ locale: loc, namespace: 'Common' });
  const tc = await getTranslations({ locale: loc, namespace: 'Catalog' });
  const rawName = loc === 'en' ? product.nameEn : product.nameId;
  const displayName = cleanDisplayTitle(rawName, product.grade);
  const warehousesWithStock = product.stocks.filter((s) => s.availableStockKg > 0).length;
  const url = href(loc, `/produk/${product.slug}`);

  const isSashimi = product.grade?.toLowerCase().includes('sashimi') || product.grade?.includes('AAA');
  const storageTone = classifyStorageTone(product.storageType);

  return (
    <article className="group relative flex flex-col w-full h-full overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-xs transition-all duration-300 hover:-translate-y-1 hover:border-ocean-500/40 hover:shadow-xl hover:shadow-ocean-950/5 has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ocean-600 has-[:focus-visible]:ring-offset-2">
      {/* 1. Media Container: 4:3 (clean without zoom and text overlay) */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-gradient-to-b from-slate-100 to-slate-200/60">
        <ProductImage
          src={product.photo?.src}
          alt={`${displayName}, ${product.form}`}
          missingLabel={t('photoMissing')}
        />
      </div>

      {/* 2. Content Body */}
      <div className="flex flex-1 flex-col p-3 sm:p-5">
        {/* Taxonomy / Scientific Name (Baris mandiri, tidak terpotong) */}
        <p className="truncate text-[11px] sm:text-xs font-medium italic text-slate-600">
          {product.scientificName || product.species}
        </p>

        {/* Product Title (Tinggi 2-baris terkunci agar baseline semua kartu sejajar) */}
        <h3 className="mt-1 line-clamp-2 min-h-[2.25rem] sm:min-h-[2.75rem] text-xs sm:text-base font-bold leading-snug text-slate-900 group-hover:text-ocean-700 transition-colors text-balance">
          <Link
            href={url}
            className="after:absolute after:inset-0 focus-visible:outline-none"
          >
            {displayName}
          </Link>
        </h3>

        {/* Product Grade & Processing Form Micro-Badges */}
        {(product.grade || product.form) && (
          <div className="mt-1.5 sm:mt-2 flex flex-wrap items-center gap-1.5">
            {product.grade && (
              <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-1.5 sm:px-2 py-0.5 text-[10px] sm:text-xs font-semibold text-slate-800">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isSashimi ? 'bg-emerald-500' : 'bg-cyan-600'
                  }`}
                  aria-hidden="true"
                />
                <span className="truncate">{product.grade}</span>
              </span>
            )}
            {product.form && (
              <span
                className="inline-flex max-w-full items-center truncate rounded-md bg-slate-100 px-1.5 sm:px-2 py-0.5 text-[10px] sm:text-xs font-medium text-slate-700"
                title={product.form}
              >
                {product.form}
              </span>
            )}
            <span
              className={`inline-flex items-center rounded-md px-1.5 sm:px-2 py-0.5 text-[10px] sm:text-xs font-semibold ${
                storageTone === 'dry'
                  ? 'bg-amber-50 text-amber-800 border border-amber-200/80'
                  : storageTone === 'cold'
                    ? 'bg-sky-50 text-sky-800 border border-sky-200/80'
                    : 'bg-slate-100 text-slate-700 border border-slate-200'
              }`}
              title={product.storageRequirement || product.storageType}
            >
              {product.storageType}
            </span>
          </div>
        )}

        {/* 3. High-Glanceability Stock & Cold Storage Card (Posisi vertikal identik di semua kartu) */}
        <div className="mt-2.5 sm:mt-3.5 rounded-lg bg-ocean-50/80 p-2 sm:p-2.5 transition-colors group-hover:bg-ocean-100/70">
          <div className="flex items-center justify-between text-[10px] sm:text-xs">
            <span className="font-semibold text-ocean-950/80 truncate">
              {warehouseContext ? (isEn ? 'Warehouse Stock' : 'Stok di Gudang Ini') : t('stock')}
            </span>
            <span className="inline-flex items-center gap-1 sm:gap-1.5 font-medium text-emerald-700 shrink-0">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
              {warehouseContext
                ? (isEn ? `In ${warehouseContext.warehouseCode}` : `Di ${warehouseContext.warehouseCode}`)
                : tc('inWarehouses', { count: warehousesWithStock })}
            </span>
          </div>
          <div className="mt-1 flex flex-wrap items-baseline justify-between gap-1">
            <span className="text-xs sm:text-base font-extrabold tabular-nums text-ocean-900">
              {warehouseContext
                ? formatKg(warehouseContext.availableStockKg, loc)
                : product.totalStockKg > 0
                  ? formatKg(product.totalStockKg, loc)
                  : t('stockOut')}
            </span>
            <span className="text-[10px] sm:text-xs text-slate-600">
              {t('moq')}: <strong className="font-semibold text-slate-800">{formatKg(product.minOrderKg, loc)}</strong>
            </span>
          </div>
        </div>

        {isLowStock(product) && (
          <p className="mt-1.5 sm:mt-2 inline-flex items-center gap-1 sm:gap-1.5 w-fit rounded-md border border-amber-200/80 bg-amber-50 px-2 sm:px-2.5 py-0.5 sm:py-1 text-[10px] sm:text-xs font-semibold text-amber-800">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-500" aria-hidden="true" />
            {t('lowStock')}
          </p>
        )}

        {/* 4. Footer: Price & Action Cue */}
        <div className="mt-auto border-t border-slate-100 pt-2.5 sm:pt-3.5">
          <div className="flex items-center justify-between gap-1.5 sm:gap-2">
            <div className="min-w-0">
              <p className="text-[10px] sm:text-xs font-medium text-slate-600">{t('refPrice')}</p>
              <div className="flex items-baseline gap-1 whitespace-nowrap">
                <span className="text-sm sm:text-lg font-black tabular-nums text-slate-900">
                  {formatIdr(product.refPriceIdr, loc)}
                </span>
                <span className="text-[10px] sm:text-xs font-normal text-slate-600">{t('perKg')}</span>
              </div>
              {product.refPriceUsd != null && (
                <p className="text-[10px] sm:text-xs font-medium tabular-nums text-slate-600 whitespace-nowrap">
                  ≈ {formatUsd(product.refPriceUsd, loc)}{t('perKg')}
                </p>
              )}
            </div>

            {/* Action Affordance Button */}
            <div
              className="flex h-6 w-6 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200/80 bg-slate-50 text-slate-600 shadow-2xs transition-all duration-200 group-hover:border-ocean-600 group-hover:bg-ocean-600 group-hover:text-white"
              aria-hidden="true"
            >
              <ChevronRightIcon size={12} className="transition-transform duration-200 group-hover:translate-x-0.5 sm:hidden" />
              <ChevronRightIcon size={16} className="transition-transform duration-200 group-hover:translate-x-0.5 hidden sm:block" />
            </div>
          </div>

          {warehouseContext && (
            <div className="mt-3 pt-2.5 border-t border-slate-100">
              <Link
                href={`${href(loc, '/akun/negosiasi/mulai')}?produk=${encodeURIComponent(product.slug)}&gudang=${encodeURIComponent(warehouseContext.warehouseCode)}`}
                className="relative z-10 inline-flex h-9 w-full items-center justify-center rounded-xl bg-ocean-600 text-xs font-semibold text-white shadow-2xs hover:bg-ocean-700 active:scale-[0.98] transition-all"
              >
                {isEn ? 'Request Quote from this Warehouse' : 'Minta Penawaran dari Gudang Ini'}
              </Link>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
