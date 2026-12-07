'use client';

import React, { useTransition, useCallback, useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { ChevronDownIcon, CloseIcon, FilterIcon } from '@fisherytrade/ui/icons';
import type { WarehouseInfo } from '../../server/catalog';
import type { Locale } from '../../lib/site';

export interface CatalogFilterValues {
  q: string;
  komoditas: string;
  bentuk: string;
  grade: string;
  gudang: string;
  penyimpanan: string;
  moq: number | null;
  stok: boolean;
  urut: 'stok' | 'harga' | 'terbaru';
}

interface CatalogFiltersProps {
  idPrefix: string;
  locale: Locale;
  filters: CatalogFilterValues;
  commodities: Array<{ slug: string; name: Record<Locale, string> }>;
  forms: string[];
  grades: string[];
  storageTypes: string[];
  warehouses: WarehouseInfo[];
  activeCount: number;
  hideHeader?: boolean;
}

function FilterSelect({
  id,
  label,
  value,
  onChange,
  children,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
        {label}
      </label>
      <div className="relative">
        <select
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-11 w-full appearance-none rounded-xl border border-slate-200/90 bg-slate-50/60 pl-3.5 pr-10 text-sm font-medium text-slate-800 shadow-2xs hover:border-slate-300 hover:bg-white focus:border-ocean-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-ocean-600/20 transition-all cursor-pointer"
        >
          {children}
        </select>
        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3.5 text-slate-400">
          <ChevronDownIcon size={16} className="text-slate-500" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}

export function CatalogFilters({
  idPrefix,
  locale,
  filters,
  commodities,
  forms,
  grades,
  storageTypes,
  warehouses,
  activeCount,
  hideHeader = false,
}: CatalogFiltersProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [, startTransition] = useTransition();
  const t = useTranslations('Catalog');

  const [moqInput, setMoqInput] = useState<string>(filters.moq ? String(filters.moq) : '');

  // Sinkronisasi input MOQ jika filters.moq diubah dari luar (misal via chip/reset)
  useEffect(() => {
    setMoqInput(filters.moq ? String(filters.moq) : '');
  }, [filters.moq]);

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

  // Debounce otomatis untuk input MOQ (350ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      const parsed = Number(moqInput);
      const currentMoq = filters.moq ? String(filters.moq) : '';
      if (moqInput.trim() !== currentMoq) {
        updateParam('moq', parsed > 0 ? String(parsed) : null);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [moqInput, filters.moq, updateParam]);

  const resetFacetFilters = useCallback(() => {
    const params = new URLSearchParams(searchParams.toString());
    params.delete('komoditas');
    params.delete('bentuk');
    params.delete('grade');
    params.delete('gudang');
    params.delete('penyimpanan');
    params.delete('moq');
    params.delete('stok');
    setMoqInput('');
    const qs = params.toString();
    startTransition(() => {
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    });
  }, [searchParams, pathname, router]);

  return (
    <div className="space-y-4">
      {!hideHeader && (
        <div className="flex items-center justify-between border-b border-slate-100 pb-3.5 mb-4">
          <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <FilterIcon size={16} className="text-ocean-600" aria-hidden="true" />
            {t('filters')}
          </h2>
          {activeCount > 0 && (
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center rounded-full bg-ocean-50 px-2 py-0.5 text-xs font-semibold text-ocean-700">
                {t('filtersActive', { count: activeCount })}
              </span>
              <button
                type="button"
                onClick={resetFacetFilters}
                className="text-xs font-medium text-slate-500 hover:text-rose-600 transition-colors cursor-pointer"
                title={t('reset')}
              >
                Reset
              </button>
            </div>
          )}
        </div>
      )}

      {/* Komoditas */}
      <FilterSelect
        id={`${idPrefix}-komoditas`}
        label={t('commodity')}
        value={filters.komoditas}
        onChange={(val) => updateParam('komoditas', val || null)}
      >
        <option value="">{t('all')}</option>
        {commodities.map((c) => (
          <option key={c.slug} value={c.slug}>
            {c.name[locale]}
          </option>
        ))}
      </FilterSelect>

      {/* Bentuk Olahan */}
      <FilterSelect
        id={`${idPrefix}-bentuk`}
        label={t('form')}
        value={filters.bentuk}
        onChange={(val) => updateParam('bentuk', val || null)}
      >
        <option value="">{t('all')}</option>
        {forms.map((f) => (
          <option key={f} value={f}>
            {f}
          </option>
        ))}
      </FilterSelect>

      {/* Grade */}
      {grades.length > 0 && (
        <FilterSelect
          id={`${idPrefix}-grade`}
          label={t('grade')}
          value={filters.grade}
          onChange={(val) => updateParam('grade', val || null)}
        >
          <option value="">{t('all')}</option>
          {grades.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </FilterSelect>
      )}

      {/* Jenis Penyimpanan */}
      {storageTypes.length > 0 && (
        <FilterSelect
          id={`${idPrefix}-penyimpanan`}
          label={t('storageType')}
          value={filters.penyimpanan}
          onChange={(val) => updateParam('penyimpanan', val || null)}
        >
          <option value="">{t('all')}</option>
          {storageTypes.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </FilterSelect>
      )}

      {/* Gudang */}
      <FilterSelect
        id={`${idPrefix}-gudang`}
        label={t('warehouse')}
        value={filters.gudang}
        onChange={(val) => updateParam('gudang', val || null)}
      >
        <option value="">{t('all')}</option>
        {warehouses.map((w) => (
          <option key={w.code} value={w.code}>
            {w.name} ({w.city})
          </option>
        ))}
      </FilterSelect>

      {/* MOQ Maksimal */}
      <div>
        <label htmlFor={`${idPrefix}-moq`} className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
          {t('maxMoq')}
        </label>
        <div className="relative">
          <input
            id={`${idPrefix}-moq`}
            type="number"
            min={1}
            step={1}
            inputMode="numeric"
            placeholder="500"
            value={moqInput}
            onChange={(e) => setMoqInput(e.target.value)}
            className="h-11 w-full rounded-xl border border-slate-200/90 bg-slate-50/60 pl-3.5 pr-12 text-sm font-medium text-slate-800 shadow-2xs hover:border-slate-300 hover:bg-white focus:border-ocean-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-ocean-600/20 transition-all placeholder:text-slate-500 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
          />
          <span className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3.5 text-xs font-semibold text-slate-500">
            kg
          </span>
        </div>
      </div>

      {/* Hanya yang ada stok */}
      <div>
        <label
          htmlFor={`${idPrefix}-stok`}
          className="flex min-h-11 items-center gap-3 rounded-xl border border-slate-200/90 bg-slate-50/60 px-3.5 py-2.5 shadow-2xs hover:border-slate-300 hover:bg-white transition-all cursor-pointer"
        >
          <input
            id={`${idPrefix}-stok`}
            type="checkbox"
            checked={filters.stok}
            onChange={(e) => updateParam('stok', e.target.checked ? '1' : null)}
            className="h-4 w-4 rounded-sm border-slate-300 text-ocean-600 accent-ocean-600 focus:ring-2 focus:ring-ocean-600/20 cursor-pointer"
          />
          <span className="text-xs font-semibold text-slate-800 select-none">
            {t('inStock')}
          </span>
        </label>
      </div>

      {/* Tombol Reset (Hanya muncul jika ada filter faset yang aktif) */}
      {activeCount > 0 && (
        <div className="pt-2">
          <button
            type="button"
            onClick={resetFacetFilters}
            className="inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50/80 px-4 text-xs font-semibold text-slate-700 shadow-2xs hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900 active:bg-slate-200 transition-all cursor-pointer"
          >
            <CloseIcon size={14} className="text-slate-500" />
            <span>{t('reset')} ({activeCount})</span>
          </button>
        </div>
      )}
    </div>
  );
}
