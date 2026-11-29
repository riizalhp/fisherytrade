'use client';

import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { ChevronDown, Search, Check, X } from 'lucide-react';
import { getCountryAlpha2, COUNTRY_ALIASES, type Country } from '../../lib/countries';

export interface CountrySelectProps {
  id?: string;
  name?: string;
  countries: Array<Country>;
  defaultValue?: string;
  required?: boolean;
  invalid?: boolean;
  placeholder?: string;
  describedBy?: string;
  locale?: string;
  className?: string;
  onChange?: (countryCode: string) => void;
}

export function CountryFlag({
  code,
  alpha2,
  className = 'w-4 h-4 sm:w-5 sm:h-5',
}: {
  code?: string;
  alpha2?: string;
  className?: string;
}) {
  const a2 = (alpha2 || getCountryAlpha2(code)).toUpperCase();
  return (
    <span
      className={`relative inline-flex items-center justify-center rounded-full overflow-hidden shrink-0 shadow-2xs border border-slate-200/80 bg-slate-100 ${className}`}
      aria-hidden="true"
    >
      <img
        src={`/flags/${a2}.svg`}
        alt=""
        className="w-full h-full object-cover rounded-full"
        loading="lazy"
      />
    </span>
  );
}

export function CountrySelect({
  id: propId,
  name = 'country',
  countries,
  defaultValue = '',
  required = false,
  invalid = false,
  placeholder,
  describedBy,
  locale = 'id',
  className = '',
  onChange,
}: CountrySelectProps) {
  const generatedId = useId();
  const id = propId || generatedId;
  const isEn = locale === 'en';
  const defaultPlaceholder = isEn ? 'Choose country' : 'Pilih negara';
  const actualPlaceholder = placeholder || defaultPlaceholder;

  const [selectedValue, setSelectedValue] = useState<string>(defaultValue);
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  // Sinkronisasi bila defaultValue dari props berubah (misal response form action)
  useEffect(() => {
    setSelectedValue(defaultValue);
  }, [defaultValue]);

  // Cari objek negara yang sedang terpilih
  const selectedCountry = useMemo(() => {
    if (!selectedValue) return null;
    const upper = selectedValue.toUpperCase();
    return (
      countries.find(
        (c) => c.code.toUpperCase() === upper || c.alpha2?.toUpperCase() === upper
      ) ?? null
    );
  }, [countries, selectedValue]);

  // Filter daftar negara sesuai pencarian
  const filteredCountries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return countries;
    return countries.filter((c) => {
      if (c.name.toLowerCase().includes(q)) return true;
      if (c.code.toLowerCase().includes(q)) return true;
      if (c.alpha2?.toLowerCase().includes(q)) return true;
      const aliases = COUNTRY_ALIASES[c.code.toUpperCase()];
      if (aliases?.some((a) => a.toLowerCase().includes(q))) return true;
      return false;
    });
  }, [countries, searchQuery]);

  // Tutup dropdown saat klik di luar
  useEffect(() => {
    if (!isOpen) return;
    const handleOutsideClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        setSearchQuery('');
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
        setSearchQuery('');
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  // Otomatis fokus ke input pencarian saat dropdown terbuka
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 50);
    }
  }, [isOpen]);

  const handleSelect = (code: string) => {
    setSelectedValue(code);
    setIsOpen(false);
    setSearchQuery('');
    onChange?.(code);
    triggerRef.current?.focus();
  };

  return (
    <div ref={containerRef} className={`relative w-full ${className}`}>
      {/* Hidden input untuk mendukung native form submit & Next.js Server Actions */}
      <input
        type="hidden"
        name={name}
        value={selectedValue}
        required={required}
      />

      {/* Trigger Button */}
      <button
        ref={triggerRef}
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        onClick={() => setIsOpen((prev) => !prev)}
        className={`h-11 w-full rounded-[10px] border bg-white px-3.5 text-base sm:text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-ocean-600/20 transition-all flex items-center justify-between text-left cursor-pointer ${
          invalid
            ? 'border-red-500 focus:border-red-600'
            : 'border-slate-300 focus:border-ocean-600'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0 flex-1 mr-2">
          {selectedCountry ? (
            <>
              <CountryFlag
                code={selectedCountry.code}
                alpha2={selectedCountry.alpha2}
                className="w-4 h-4"
              />
              <span className="truncate font-medium text-slate-900 text-xs">
                {selectedCountry.name}
              </span>
            </>
          ) : (
            <span className="text-slate-400 text-xs select-none">
              {actualPlaceholder}
            </span>
          )}
        </div>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-150 ${
            isOpen ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div
          role="listbox"
          aria-label={isEn ? 'Country list' : 'Daftar negara'}
          className="absolute left-0 right-0 top-full z-50 mt-1.5 max-h-72 w-full rounded-xl border border-slate-200 bg-white shadow-xl flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-100"
        >
          {/* Kolom Pencarian */}
          <div className="p-2 border-b border-slate-100 bg-slate-50/80 sticky top-0 z-10">
            <div className="relative">
              <Search
                className="h-3.5 w-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={isEn ? 'Search country...' : 'Cari negara...'}
                className="w-full rounded-lg border border-slate-200 bg-white pl-8 pr-7 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-ocean-600 transition-colors"
                onClick={(e) => e.stopPropagation()}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 text-slate-400 hover:text-slate-600 rounded-full"
                  aria-label={isEn ? 'Clear search' : 'Hapus pencarian'}
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Daftar Negara dengan Logo Bendera Circular */}
          <div ref={listRef} className="overflow-y-auto max-h-56 p-1.5 space-y-0.5">
            {filteredCountries.length > 0 ? (
              filteredCountries.map((c) => {
                const isSelected =
                  selectedCountry?.code.toUpperCase() === c.code.toUpperCase();
                return (
                  <button
                    key={c.code}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => handleSelect(c.code)}
                    className={`w-full flex items-center justify-between gap-2.5 rounded-lg px-2.5 py-2 text-xs sm:text-sm text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-ocean-50 text-ocean-900 font-bold'
                        : 'text-slate-700 hover:bg-slate-50 font-medium'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <CountryFlag
                        code={c.code}
                        alpha2={c.alpha2}
                        className="w-4 h-4 sm:w-5 sm:h-5"
                      />
                      <span className="truncate">{c.name}</span>
                    </div>
                    {isSelected && (
                      <Check
                        className="h-4 w-4 shrink-0 text-ocean-600"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })
            ) : (
              <div className="py-6 text-center text-xs text-slate-400">
                {isEn ? 'Country not found' : 'Negara tidak ditemukan'}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
