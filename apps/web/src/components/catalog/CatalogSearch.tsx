'use client';

import React, { useTransition, useCallback, useState, useEffect } from 'react';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { ChevronDownIcon, CloseIcon, SearchIcon } from '@fisherytrade/ui/icons';
import type { CatalogFilterValues } from './CatalogFilters';
import type { WarehouseInfo } from '../../server/catalog';
import type { Locale } from '../../lib/site';

interface CatalogSearchProps {
  locale: Locale;
  filters: CatalogFilterValues;
  totalResults: number;
  warehouses: WarehouseInfo[];
  commodities: Array<{ slug: string; name: Record<Locale, string> }>;
}

export function CatalogSearch({
  locale,
  filters,
  totalResults,
  warehouses,
  commodities,
}: CatalogSearchProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const t = useTranslations('Catalog');

  const [query, setQuery] = useState(filters.q);

  useEffect(() => {
    setQuery(filters.q);
  }, [filters.q]);

  const updateParam = useCallback(
    (name: string, value: string | null) => {
      const params = new URLSearchParams(searchParams.toString());
      if (value === null || value === undefined || value === '') {
        params.delete(name);
      } else {
        params.set(name, value);
      }
      const qs = params.toString();
      startTransition(() => {
        router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
      });
    },
    [searchParams, pathname, router]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateParam('q', query.trim() || null);
  };

  const handleClear = () => {
    setQuery('');
    updateParam('q', null);
  };

  const handleResetAll = () => {
    startTransition(() => {
      router.replace(pathname, { scroll: false });
    });
  };

  // Nama label untuk chips
  const activeCommodity = commodities.find((c) => c.slug === filters.komoditas)?.name[locale];
  const activeWarehouse = warehouses.find((w) => w.code === filters.gudang)?.name;

  const hasAnyFilter = Boolean(
    filters.q ||
      filters.komoditas ||
      filters.bentuk ||
      filters.grade ||
      filters.gudang ||
      filters.penyimpanan ||
      filters.moq ||
      filters.stok
  );

  return (
    <div className="w-full space-y-3">
      {/* 1. Full-Width Search Bar */}
      <form onSubmit={handleSubmit} role="search" className="flex w-full gap-2">
        <label htmlFor="catalog-q" className="sr-only">
          {t('searchLabel')}
        </label>
        <div className="relative flex min-w-0 flex-1 items-center rounded-xl border border-slate-300 bg-white px-3.5 shadow-2xs focus-within:border-ocean-600 focus-within:ring-2 focus-within:ring-ocean-600/20 transition-all">
          <SearchIcon size={18} aria-hidden="true" className="text-slate-400 shrink-0" />
          <input
            id="catalog-q"
            name="q"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('searchPlaceholder')}
            className="h-11 w-full bg-transparent pl-2.5 pr-8 text-sm sm:text-base text-slate-800 placeholder:text-slate-500 outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={handleClear}
              aria-label="Hapus pencarian"
              className="absolute right-3 flex h-5 w-5 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-slate-800 transition-colors"
            >
              <CloseIcon size={12} />
            </button>
          )}
        </div>
        <button
          type="submit"
          className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-xl bg-ocean-600 px-5 text-sm font-semibold text-white shadow-xs hover:bg-ocean-700 active:bg-ocean-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ocean-600/30 transition-all cursor-pointer"
        >
          {t('searchLabel')}
        </button>
      </form>

      {/* 2. Toolbar: Hasil Produk & Urutkan */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div className="flex items-center gap-2">
          <p className="text-sm font-bold text-slate-900" aria-live="polite">
            {t('results', { count: totalResults })}
          </p>
          {isPending && (
            <span
              className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-ocean-600 border-t-transparent"
              aria-hidden="true"
            />
          )}
        </div>

        {/* Dropdown Urutkan di Kanan Atas Hasil */}
        <div className="flex items-center gap-2">
          <label htmlFor="catalog-sort" className="text-xs font-semibold text-slate-600 whitespace-nowrap">
            {t('sort')}:
          </label>
          <div className="relative">
            <select
              id="catalog-sort"
              value={filters.urut}
              onChange={(e) => updateParam('urut', e.target.value === 'stok' ? null : e.target.value)}
              className="h-9 appearance-none rounded-lg border border-slate-200/90 bg-white pl-3 pr-8 text-xs font-semibold text-slate-800 shadow-2xs hover:border-slate-300 focus:border-ocean-600 focus:outline-none focus:ring-2 focus:ring-ocean-600/20 cursor-pointer transition-all"
            >
              <option value="stok">{t('sortStock')}</option>
              <option value="harga">{t('sortPriceAsc')}</option>
              <option value="terbaru">{t('sortUpdated')}</option>
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-2.5 text-slate-400">
              <ChevronDownIcon size={14} className="text-slate-500" aria-hidden="true" />
            </div>
          </div>
        </div>
      </div>

      {/* 3. Filter Chips Aktif (Glanceable & Cepat Dihapus) */}
      {hasAnyFilter && (
        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
          {filters.q && (
            <button
              type="button"
              onClick={() => updateParam('q', null)}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-100 border border-slate-200/80 px-2.5 py-1 text-xs font-medium text-slate-800 hover:bg-slate-200 hover:text-slate-900 transition-colors cursor-pointer"
            >
              <span>Kata kunci: <strong>&ldquo;{filters.q}&rdquo;</strong></span>
              <CloseIcon size={12} className="text-slate-500" />
            </button>
          )}

          {activeCommodity && (
            <button
              type="button"
              onClick={() => updateParam('komoditas', null)}
              className="inline-flex items-center gap-1 rounded-lg bg-ocean-50 border border-ocean-200/80 px-2.5 py-1 text-xs font-medium text-ocean-900 hover:bg-ocean-100 transition-colors cursor-pointer"
            >
              <span>{t('commodity')}: <strong>{activeCommodity}</strong></span>
              <CloseIcon size={12} className="text-ocean-600" />
            </button>
          )}

          {filters.bentuk && (
            <button
              type="button"
              onClick={() => updateParam('bentuk', null)}
              className="inline-flex items-center gap-1 rounded-lg bg-ocean-50 border border-ocean-200/80 px-2.5 py-1 text-xs font-medium text-ocean-900 hover:bg-ocean-100 transition-colors cursor-pointer"
            >
              <span>{t('form')}: <strong>{filters.bentuk}</strong></span>
              <CloseIcon size={12} className="text-ocean-600" />
            </button>
          )}

          {filters.grade && (
            <button
              type="button"
              onClick={() => updateParam('grade', null)}
              className="inline-flex items-center gap-1 rounded-lg bg-ocean-50 border border-ocean-200/80 px-2.5 py-1 text-xs font-medium text-ocean-900 hover:bg-ocean-100 transition-colors cursor-pointer"
            >
              <span>{t('grade')}: <strong>{filters.grade}</strong></span>
              <CloseIcon size={12} className="text-ocean-600" />
            </button>
          )}

          {activeWarehouse && (
            <button
              type="button"
              onClick={() => updateParam('gudang', null)}
              className="inline-flex items-center gap-1 rounded-lg bg-ocean-50 border border-ocean-200/80 px-2.5 py-1 text-xs font-medium text-ocean-900 hover:bg-ocean-100 transition-colors cursor-pointer"
            >
              <span>{t('warehouse')}: <strong>{activeWarehouse}</strong></span>
              <CloseIcon size={12} className="text-ocean-600" />
            </button>
          )}

          {filters.penyimpanan && (
            <button
              type="button"
              onClick={() => updateParam('penyimpanan', null)}
              className="inline-flex items-center gap-1 rounded-lg bg-ocean-50 border border-ocean-200/80 px-2.5 py-1 text-xs font-medium text-ocean-900 hover:bg-ocean-100 transition-colors cursor-pointer"
            >
              <span>{t('storageType')}: <strong>{filters.penyimpanan}</strong></span>
              <CloseIcon size={12} className="text-ocean-600" />
            </button>
          )}

          {filters.moq != null && (
            <button
              type="button"
              onClick={() => updateParam('moq', null)}
              className="inline-flex items-center gap-1 rounded-lg bg-ocean-50 border border-ocean-200/80 px-2.5 py-1 text-xs font-medium text-ocean-900 hover:bg-ocean-100 transition-colors cursor-pointer"
            >
              <span>MOQ &le; <strong>{filters.moq} kg</strong></span>
              <CloseIcon size={12} className="text-ocean-600" />
            </button>
          )}

          {filters.stok && (
            <button
              type="button"
              onClick={() => updateParam('stok', null)}
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 border border-emerald-200/80 px-2.5 py-1 text-xs font-medium text-emerald-900 hover:bg-emerald-100 transition-colors cursor-pointer"
            >
              <span><strong>{t('inStock')}</strong></span>
              <CloseIcon size={12} className="text-emerald-700" />
            </button>
          )}

          <button
            type="button"
            onClick={handleResetAll}
            className="text-xs font-semibold text-slate-500 hover:text-ocean-700 hover:underline px-1 py-1 transition-colors cursor-pointer"
          >
            {t('reset')}
          </button>
        </div>
      )}
    </div>
  );
}
