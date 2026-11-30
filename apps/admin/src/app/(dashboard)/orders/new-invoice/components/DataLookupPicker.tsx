'use client';

import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  Input,
  Button,
  Badge,
} from '@fisherytrade/ui';
import { SearchIcon, CheckIcon, ChevronDownIcon, CloseIcon } from '@fisherytrade/ui/icons';

export interface LookupFilterChip {
  value: string;
  label: string;
}

export interface LookupItem<T> {
  id: string;
  title: string;
  subtitle?: string;
  metaRight?: string;
  badgeText?: string;
  badgeTone?: 'default' | 'success' | 'warning' | 'muted';
  searchText: string;
  filterKey?: string;
  raw: T;
}

interface DataLookupPickerProps<T> {
  id?: string;
  label?: string;
  dialogTitle: string;
  dialogDescription?: string;
  placeholder: string;
  searchPlaceholder: string;
  items: LookupItem<T>[];
  selectedId?: string | null;
  displayValue?: string;
  displaySubvalue?: string;
  filterChips?: LookupFilterChip[];
  emptyMessage?: string;
  allowClear?: boolean;
  clearLabel?: string;
  disabled?: boolean;
  compact?: boolean;
  onSelect: (item: LookupItem<T>) => void;
  onClear?: () => void;
}

const PAGE_STEP = 30;

export function DataLookupPicker<T>({
  id,
  dialogTitle,
  dialogDescription,
  placeholder,
  searchPlaceholder,
  items,
  selectedId,
  displayValue,
  displaySubvalue,
  filterChips,
  emptyMessage = 'Tidak ada data yang cocok dengan pencarian Anda.',
  allowClear = false,
  clearLabel = 'Reset Pilihan',
  disabled = false,
  compact = false,
  onSelect,
  onClear,
}: DataLookupPickerProps<T>) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<string>('ALL');
  const [visibleLimit, setVisibleLimit] = useState<number>(PAGE_STEP);
  const [highlightedIdx, setHighlightedIdx] = useState<number>(0);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveFilter('ALL');
      setVisibleLimit(PAGE_STEP);
      setHighlightedIdx(0);
      const timer = setTimeout(() => {
        searchInputRef.current?.focus();
      }, 40);
      return () => clearTimeout(timer);
    }
  }, [open]);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (activeFilter !== 'ALL' && item.filterKey !== activeFilter) {
        return false;
      }
      if (!q) return true;
      const tokens = q.split(/\s+/).filter(Boolean);
      const haystack = item.searchText.toLowerCase();
      return tokens.every((t) => haystack.includes(t));
    });
  }, [items, query, activeFilter]);

  const visibleItems = useMemo(() => {
    return filteredItems.slice(0, visibleLimit);
  }, [filteredItems, visibleLimit]);

  useEffect(() => {
    setHighlightedIdx(0);
  }, [query, activeFilter]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (visibleItems.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIdx((prev) => Math.min(prev + 1, visibleItems.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIdx((prev) => Math.max(prev - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target = visibleItems[highlightedIdx];
      if (target) {
        onSelect(target);
        setOpen(false);
      }
    }
  };

  const hasSelection = Boolean(displayValue);

  return (
    <>
      <div className="flex items-stretch gap-1.5 w-full min-w-0">
        <button
          id={id}
          type="button"
          disabled={disabled}
          onClick={() => setOpen(true)}
          className={`group flex-1 min-w-0 flex items-center justify-between gap-2 text-left rounded-lg border border-slate-200 bg-white px-3 transition-colors hover:border-[var(--ocean-500)] hover:bg-slate-50/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ocean-600)] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer ${
            compact ? 'min-h-[44px] md:min-h-[38px] py-1.5' : 'min-h-[44px] py-2'
          }`}
        >
          <div className="min-w-0 flex-1">
            {hasSelection ? (
              <>
                <div className="text-xs font-semibold text-slate-900 truncate leading-snug">
                  {displayValue}
                </div>
                {displaySubvalue && (
                  <div className="text-xs text-slate-500 truncate leading-snug">
                    {displaySubvalue}
                  </div>
                )}
              </>
            ) : (
              <span className="text-xs text-slate-500 truncate block">{placeholder}</span>
            )}
          </div>
          <div className="flex items-center gap-1.5 shrink-0 text-slate-400 group-hover:text-[var(--ocean-600)]">
            <SearchIcon size={14} aria-hidden="true" />
            <ChevronDownIcon size={14} aria-hidden="true" />
          </div>
        </button>

        {allowClear && hasSelection && onClear && (
          <button
            type="button"
            onClick={onClear}
            title={clearLabel}
            aria-label={clearLabel}
            className="min-h-[44px] min-w-[44px] md:min-h-[38px] md:min-w-[38px] shrink-0 flex items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:text-red-600 hover:border-red-200 hover:bg-red-50 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ocean-600)]"
          >
            <CloseIcon size={15} aria-hidden="true" />
          </button>
        )}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          className="max-w-2xl w-[95vw] p-0 gap-0 overflow-hidden rounded-xl"
          closeLabel="Tutup pencarian"
          onKeyDown={handleKeyDown}
        >
          <DialogHeader className="px-5 pt-5 pb-3 border-b border-slate-100 bg-slate-50/70 text-left">
            <DialogTitle className="text-base font-bold text-slate-900 pr-8">
              {dialogTitle}
            </DialogTitle>
            {dialogDescription && (
              <DialogDescription className="text-xs text-slate-600 mt-0.5">
                {dialogDescription}
              </DialogDescription>
            )}
          </DialogHeader>

          <div className="p-4 border-b border-slate-100 space-y-3 bg-white">
            <div className="relative">
              <SearchIcon
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                aria-hidden="true"
              />
              <Input
                ref={searchInputRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={searchPlaceholder}
                className="pl-9 min-h-[44px] text-sm"
              />
            </div>

            {filterChips && filterChips.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                {filterChips.map((chip) => {
                  const isActive = activeFilter === chip.value;
                  return (
                    <button
                      key={chip.value}
                      type="button"
                      onClick={() => setActiveFilter(chip.value)}
                      className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-[var(--ocean-600)] text-white border-[var(--ocean-600)]'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {chip.label}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>
                Menampilkan <strong className="text-slate-800 tabular-nums">{visibleItems.length}</strong> dari{' '}
                <strong className="text-slate-800 tabular-nums">{filteredItems.length}</strong> data cocok
                {items.length !== filteredItems.length ? ` (total ${items.length})` : ''}
              </span>
              <span className="hidden sm:inline text-slate-400">
                Gunakan ↑ ↓ dan Enter untuk memilih
              </span>
            </div>
          </div>

          <div className="max-h-[55vh] overflow-y-auto divide-y divide-slate-100 bg-white">
            {visibleItems.length === 0 ? (
              <div className="py-12 px-6 text-center space-y-3">
                <p className="text-sm font-medium text-slate-700">{emptyMessage}</p>
                {(query || activeFilter !== 'ALL') && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setQuery('');
                      setActiveFilter('ALL');
                    }}
                    className="min-h-[44px] text-xs"
                  >
                    Hapus Filter Pencarian
                  </Button>
                )}
              </div>
            ) : (
              visibleItems.map((item, idx) => {
                const isSelected = selectedId === item.id;
                const isHighlighted = idx === highlightedIdx;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onMouseEnter={() => setHighlightedIdx(idx)}
                    onClick={() => {
                      onSelect(item);
                      setOpen(false);
                    }}
                    className={`w-full px-5 py-3 text-left flex items-start justify-between gap-3 transition-colors cursor-pointer min-h-[52px] ${
                      isSelected
                        ? 'bg-[var(--ocean-50)]'
                        : isHighlighted
                        ? 'bg-slate-50'
                        : 'bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-slate-900 break-words">
                          {item.title}
                        </span>
                        {item.badgeText && (
                          <Badge
                            variant="secondary"
                            className={`text-[11px] font-semibold ${
                              item.badgeTone === 'success'
                                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                : item.badgeTone === 'warning'
                                ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {item.badgeText}
                          </Badge>
                        )}
                      </div>
                      {item.subtitle && (
                        <p className="text-xs text-slate-600 leading-relaxed break-words">
                          {item.subtitle}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0 pt-0.5">
                      {item.metaRight && (
                        <span className="text-xs font-mono font-semibold text-slate-800 tabular-nums text-right">
                          {item.metaRight}
                        </span>
                      )}
                      {isSelected && (
                        <span className="h-6 w-6 rounded-full bg-[var(--ocean-600)] text-white flex items-center justify-center shrink-0">
                          <CheckIcon size={14} aria-hidden="true" />
                        </span>
                      )}
                    </div>
                  </button>
                );
              })
            )}

            {filteredItems.length > visibleLimit && (
              <div className="p-3 bg-slate-50 flex justify-center">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setVisibleLimit((prev) => prev + PAGE_STEP)}
                  className="min-h-[44px] text-xs font-semibold"
                >
                  Muat {Math.min(PAGE_STEP, filteredItems.length - visibleLimit)} Data Berikutnya
                </Button>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
