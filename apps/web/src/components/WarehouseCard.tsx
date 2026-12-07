import React from 'react';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { ChevronRightIcon } from '@fisherytrade/ui/icons';
import { classifyStorageTone } from '@fisherytrade/api/storage-types';
import type { CatalogProduct, WarehouseInfo } from '../server/catalog';
import { asLocale, href } from '../lib/site';
import { formatKg } from '../lib/format';
import { stockByWarehouse, warehouseMeta, warehouseSlug } from '../server/catalog';
import { ProductImage } from './ProductImage';

export interface WarehouseCardProps {
  warehouse: WarehouseInfo;
  products: CatalogProduct[];
  locale: string;
  className?: string;
}

export async function WarehouseCard({
  warehouse,
  products,
  locale,
  className = '',
}: WarehouseCardProps) {
  const loc = asLocale(locale);
  const isEn = loc === 'en';
  const t = await getTranslations({ locale: loc, namespace: 'Common' });
  const tc = await getTranslations({ locale: loc, namespace: 'Catalog' });
  const tw = await getTranslations({ locale: loc, namespace: 'Warehouses' });

  const meta = warehouseMeta(warehouse.code);
  const rows = stockByWarehouse(products, warehouse.id).filter((r) => r.availableStockKg > 0);
  const totalStockKg = rows.reduce((sum, r) => sum + r.availableStockKg, 0);
  const url = href(loc, `/gudang/${warehouseSlug(warehouse.code)}`);
  const storageTypes = warehouse.storageTypes?.length ? warehouse.storageTypes : ['Cold Storage'];
  const primaryTone = classifyStorageTone(storageTypes[0]);
  const conditionBadge =
    warehouse.storageCondition ||
    (storageTypes.length > 1
      ? storageTypes.join(' + ')
      : primaryTone === 'dry'
        ? isEn
          ? 'Dry · Ambient'
          : 'Dry · Kering'
        : warehouse.code === 'BTG-01'
          ? '-40°C IQF'
          : isEn
            ? '-25°C Frozen'
            : '-25°C Beku');

  return (
    <article
      className={`group relative flex flex-col w-full h-full overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-xs transition-all duration-300 hover:-translate-y-1 hover:border-ocean-500/40 hover:shadow-xl hover:shadow-ocean-950/5 has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ocean-600 has-[:focus-visible]:ring-offset-2 ${className}`}
    >
      {/* 1. Media Container: 16:10 / 4:3 (clean without zoom and text overlay) */}
      <div className="relative aspect-[16/10] sm:aspect-[4/3] w-full overflow-hidden bg-gradient-to-b from-slate-100 to-slate-200/60">
        <ProductImage
          src={warehouse.image || meta.image}
          alt={`${warehouse.name}, ${warehouse.city}`}
          missingLabel={t('photoMissing')}
          priority={true}
          className="object-cover w-full h-full"
        />
      </div>

      {/* 2. Content Body */}
      <div className="flex flex-1 flex-col p-3 sm:p-4 lg:p-5">
        {/* City, Province & Warehouse Code */}
        <div className="flex items-center justify-between gap-2">
          <p className="truncate text-[11px] sm:text-xs font-medium text-slate-500">
            {warehouse.city}, {warehouse.province}
          </p>
          <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-700">
            {warehouse.code}
          </span>
        </div>

        {/* Warehouse Title */}
        <h3 className="mt-1 line-clamp-2 min-h-[2.25rem] sm:min-h-[2.75rem] text-xs sm:text-base font-bold leading-snug text-slate-900 group-hover:text-ocean-700 transition-colors text-balance">
          <Link
            href={url}
            className="after:absolute after:inset-0 focus-visible:outline-none"
          >
            {warehouse.name}
          </Link>
        </h3>

        {/* Strategic Proximity / Feature Badge & Storage Zones */}
        <div className="mt-1.5 sm:mt-2 flex flex-wrap items-center gap-1">
          <span
            className="inline-flex max-w-full items-center truncate rounded-md bg-slate-100 px-1.5 sm:px-2 py-0.5 text-[10px] sm:text-xs font-medium text-slate-700"
            title={warehouse.address || meta.seaport}
          >
            {isEn ? meta.tagEn || 'Strategic Export Point' : meta.tag || 'Titik Ekspor Strategis'}
          </span>
          {storageTypes.map((st) => {
            const tone = classifyStorageTone(st);
            return (
              <span
                key={st}
                className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${
                  tone === 'dry'
                    ? 'bg-amber-50 text-amber-800 border border-amber-200/80'
                    : tone === 'cold'
                      ? 'bg-sky-50 text-sky-800 border border-sky-200/80'
                      : 'bg-slate-100 text-slate-700 border border-slate-200'
                }`}
              >
                {st}
              </span>
            );
          })}
        </div>

        {/* 3. High-Glanceability Stock & Storage Condition Card */}
        <div className="mt-2.5 sm:mt-3.5 rounded-lg bg-ocean-50/80 p-2 sm:p-2.5 transition-colors group-hover:bg-ocean-100/70">
          <div className="flex items-center justify-between text-[10px] sm:text-xs gap-1">
            <span className="font-semibold text-ocean-950/80 truncate">
              {t('stock')}
            </span>
            <span
              className={`inline-flex items-center gap-1 sm:gap-1.5 font-medium truncate ${
                primaryTone === 'dry' ? 'text-amber-800' : 'text-emerald-700'
              }`}
              title={conditionBadge}
            >
              <span
                className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                  primaryTone === 'dry' ? 'bg-amber-500' : 'bg-emerald-500'
                }`}
                aria-hidden="true"
              />
              <span className="truncate">{conditionBadge}</span>
            </span>
          </div>
          <div className="mt-1 flex flex-wrap items-baseline justify-between gap-1">
            <span className="text-xs sm:text-base font-extrabold tabular-nums text-ocean-900">
              {totalStockKg > 0 ? formatKg(totalStockKg, loc) : isEn ? 'Stock on request' : 'Stok Berjalan'}
            </span>
            <span className="text-[10px] sm:text-xs text-slate-600">
              {t('productCount', { count: rows.length })}
            </span>
          </div>
        </div>

        {/* 4. Footer: Action Cue & Circular Chevron Button */}
        <div className="mt-auto border-t border-slate-100 pt-2 sm:pt-3.5">
          <div className="flex items-center justify-between gap-1.5 sm:gap-2">
            <div className="min-w-0">
              <p className="text-[10px] sm:text-xs font-medium text-slate-500">
                {isEn ? 'Export Logistics Point' : 'Titik Logistik Ekspor'}
              </p>
              <span className="text-xs sm:text-sm font-bold text-ocean-700 group-hover:text-ocean-800 group-hover:underline transition-colors truncate block">
                {tw('open')}
              </span>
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
        </div>
      </div>
    </article>
  );
}
