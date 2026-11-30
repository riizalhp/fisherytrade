'use client';

import React, { useState, useMemo } from 'react';
import {
  Button,
  Input,
  Checkbox,
  Badge,
} from '@fisherytrade/ui';
import {
  PlusIcon,
  TrashIcon,
  SearchIcon,
  FileTextIcon,
  PackageIcon,
  AlertCircleIcon,
} from '@fisherytrade/ui/icons';
import { DataLookupPicker, type LookupItem } from './DataLookupPicker';
import { BulkAddCommoditiesModal } from './BulkAddCommoditiesModal';
import { BulkPasteItemsModal } from './BulkPasteItemsModal';
import type {
  InvoiceCommodityCatalogItem,
  InvoiceLineItem,
  InvoiceStockMapItem,
  InvoiceWarehouseItem,
} from '../types';

interface InvoiceLineItemsGridProps {
  lineItems: InvoiceLineItem[];
  commodities: InvoiceCommodityCatalogItem[];
  warehouses: InvoiceWarehouseItem[];
  stocks: InvoiceStockMapItem[];
  onAddSingle: () => void;
  onAddBatch: (items: InvoiceLineItem[]) => void;
  onDuplicateItem: (index: number) => void;
  onRemoveItem: (index: number) => void;
  onRemoveBatch: (ids: string[]) => void;
  onUpdateItem: (index: number, field: keyof InvoiceLineItem, val: any) => void;
  onBulkSetWarehouse: (ids: string[], warehouseCode: string) => void;
}

export function InvoiceLineItemsGrid({
  lineItems,
  commodities,
  warehouses,
  stocks,
  onAddSingle,
  onAddBatch,
  onDuplicateItem,
  onRemoveItem,
  onRemoveBatch,
  onUpdateItem,
  onBulkSetWarehouse,
}: InvoiceLineItemsGridProps) {
  const [itemSearch, setItemSearch] = useState('');
  const [warehouseFilter, setWarehouseFilter] = useState('ALL');
  const [selectedRowIds, setSelectedRowIds] = useState<string[]>([]);
  const [pageSize, setPageSize] = useState<number>(15);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [isBulkCatalogOpen, setIsBulkCatalogOpen] = useState(false);
  const [isBulkPasteOpen, setIsBulkPasteOpen] = useState(false);

  // Lookup Items for Commodity Picker
  const commodityLookupItems: LookupItem<InvoiceCommodityCatalogItem>[] = useMemo(() => {
    return commodities.map((c) => {
      const stockInfo =
        typeof c.totalAvailableKg === 'number'
          ? `Stok: ${c.totalAvailableKg.toLocaleString('id-ID')} kg`
          : c.defaultWarehouseCode;
      return {
        id: c.sku,
        title: c.nameId,
        subtitle: `${c.sku} • ${c.species} • ${c.form} • ${c.grade}`,
        metaRight: `Rp ${c.refPriceIdr.toLocaleString('id-ID')}/kg`,
        badgeText: stockInfo,
        badgeTone: c.totalAvailableKg && c.totalAvailableKg > 0 ? 'success' : 'muted',
        searchText: `${c.sku} ${c.nameId} ${c.nameEn} ${c.species} ${c.form} ${c.grade} ${c.hsCode}`,
        filterKey: c.species,
        raw: c,
      };
    });
  }, [commodities]);

  const speciesFilterChips = useMemo(() => {
    const uniq = Array.from(new Set(commodities.map((c) => c.species).filter(Boolean))).slice(0, 6);
    if (uniq.length <= 1) return undefined;
    return [
      { value: 'ALL', label: `Semua (${commodities.length})` },
      ...uniq.map((s) => ({ value: s, label: s })),
    ];
  }, [commodities]);

  const buildWarehouseLookupItems = (sku: string): LookupItem<InvoiceWarehouseItem>[] => {
    return warehouses.map((w) => {
      const stock = stocks.find((s) => s.sku === sku && s.warehouseCode === w.code);
      const avail = stock ? stock.availableStockKg : null;
      return {
        id: w.code,
        title: `${w.code} — ${w.name}`,
        subtitle: `${w.city}, ${w.province}`,
        metaRight: avail !== null ? `${avail.toLocaleString('id-ID')} kg` : 'Master Gudang',
        badgeText: avail !== null ? (avail > 0 ? 'Tersedia' : 'Stok 0') : undefined,
        badgeTone: avail !== null ? (avail > 0 ? 'success' : 'warning') : 'muted',
        searchText: `${w.code} ${w.name} ${w.city} ${w.province}`,
        filterKey: w.province,
        raw: w,
      };
    });
  };

  // Indexed rows so updates always target exact index in lineItems
  const indexedFilteredItems = useMemo(() => {
    const q = itemSearch.trim().toLowerCase();
    return lineItems
      .map((item, originalIndex) => ({ item, originalIndex }))
      .filter(({ item }) => {
        if (warehouseFilter !== 'ALL' && item.warehouseCode !== warehouseFilter) {
          return false;
        }
        if (!q) return true;
        const hay = `${item.sku} ${item.nameId} ${item.species} ${item.warehouseCode} ${item.grade}`.toLowerCase();
        return q.split(/\s+/).every((t) => hay.includes(t));
      });
  }, [lineItems, itemSearch, warehouseFilter]);

  const totalPages = Math.max(1, Math.ceil(indexedFilteredItems.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedRows = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return indexedFilteredItems.slice(start, start + pageSize);
  }, [indexedFilteredItems, safePage, pageSize]);

  const toggleSelectRow = (id: string) => {
    setSelectedRowIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleSelectAllVisible = () => {
    const visibleIds = paginatedRows.map((r) => r.item.id);
    const allChecked = visibleIds.length > 0 && visibleIds.every((id) => selectedRowIds.includes(id));
    if (allChecked) {
      setSelectedRowIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setSelectedRowIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  };

  const totalKg = useMemo(
    () => lineItems.reduce((sum, it) => sum + (Number(it.quantityKg) || 0), 0),
    [lineItems]
  );
  const totalSubtotal = useMemo(
    () =>
      lineItems.reduce(
        (sum, it) => sum + (Number(it.quantityKg) || 0) * (Number(it.pricePerKg) || 0),
        0
      ),
    [lineItems]
  );

  const uniqueActiveWarehouses = useMemo(() => {
    const codes = Array.from(new Set(lineItems.map((l) => l.warehouseCode).filter(Boolean)));
    return codes;
  }, [lineItems]);

  return (
    <div className="space-y-4">
      {/* Top Action & Bulk Entry Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => setIsBulkCatalogOpen(true)}
            className="min-h-[44px] sm:min-h-[38px] text-xs font-semibold text-[var(--ocean-700)] border-[var(--ocean-300)] hover:bg-[var(--ocean-50)] flex items-center gap-1.5"
          >
            <PackageIcon size={14} aria-hidden="true" />
            <span>Pilih Banyak SKU</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => setIsBulkPasteOpen(true)}
            className="min-h-[44px] sm:min-h-[38px] text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-1.5"
          >
            <FileTextIcon size={14} aria-hidden="true" />
            <span>Impor Excel / CSV</span>
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={onAddSingle}
            className="min-h-[44px] sm:min-h-[38px] text-xs font-bold flex items-center gap-1.5"
          >
            <PlusIcon size={14} aria-hidden="true" />
            <span>Tambah 1 Baris</span>
          </Button>
        </div>

        {/* Summary Quick Pill */}
        <div className="flex items-center gap-2 text-xs text-slate-600 tabular-nums">
          <Badge variant="secondary" className="font-mono text-xs px-2.5 py-1">
            {lineItems.length} baris • {totalKg.toLocaleString('id-ID')} kg
          </Badge>
        </div>
      </div>

      {/* In-Invoice Search & Filter Bar (Muncul selalu agar mudah mencari saat data banyak) */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200/80">
        <div className="relative flex-1 min-w-0">
          <SearchIcon
            size={15}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={itemSearch}
            onChange={(e) => {
              setItemSearch(e.target.value);
              setCurrentPage(1);
            }}
            placeholder={`Saring di antara ${lineItems.length} baris (cari SKU, nama ikan, gudang)...`}
            className="pl-9 min-h-[44px] sm:min-h-[38px] text-xs bg-white"
          />
        </div>

        {uniqueActiveWarehouses.length > 1 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setWarehouseFilter('ALL');
                setCurrentPage(1);
              }}
              className={`min-h-[44px] sm:min-h-[36px] px-3 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                warehouseFilter === 'ALL'
                  ? 'bg-[var(--ocean-600)] text-white border-[var(--ocean-600)]'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              Semua Gudang
            </button>
            {uniqueActiveWarehouses.map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => {
                  setWarehouseFilter(code);
                  setCurrentPage(1);
                }}
                className={`min-h-[44px] sm:min-h-[36px] px-2.5 rounded-lg text-xs font-mono font-semibold border transition-colors cursor-pointer ${
                  warehouseFilter === code
                    ? 'bg-[var(--ocean-600)] text-white border-[var(--ocean-600)]'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {code}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Batch Action Bar when rows are selected */}
      {selectedRowIds.length > 0 && (
        <div className="p-3 rounded-xl bg-[var(--ocean-50)] border border-[var(--ocean-200)] flex flex-wrap items-center justify-between gap-2.5">
          <div className="text-xs font-semibold text-[var(--ocean-900)]">
            <span className="font-mono">{selectedRowIds.length}</span> baris dipilih
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="w-56">
              <DataLookupPicker
                compact
                dialogTitle="Set Gudang untuk Baris Terpilih"
                dialogDescription={`Terapkan fasilitas cold storage ke ${selectedRowIds.length} baris yang dicentang.`}
                placeholder="Set Gudang Massal..."
                searchPlaceholder="Cari kode atau kota gudang..."
                items={warehouses.map((w) => ({
                  id: w.code,
                  title: `${w.code} — ${w.name}`,
                  subtitle: `${w.city}, ${w.province}`,
                  searchText: `${w.code} ${w.name} ${w.city} ${w.province}`,
                  raw: w,
                }))}
                onSelect={(picked) => {
                  onBulkSetWarehouse(selectedRowIds, picked.raw.code);
                }}
              />
            </div>
            <Button
              type="button"
              variant="outline"
              disabled={lineItems.length - selectedRowIds.length < 1}
              onClick={() => {
                onRemoveBatch(selectedRowIds);
                setSelectedRowIds([]);
              }}
              className="min-h-[44px] sm:min-h-[38px] text-xs font-semibold text-red-700 border-red-200 hover:bg-red-50"
            >
              <TrashIcon size={14} className="mr-1" />
              Hapus Terpilih
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => setSelectedRowIds([])}
              className="min-h-[44px] sm:min-h-[38px] text-xs"
            >
              Batal Pilih
            </Button>
          </div>
        </div>
      )}

      {/* Desktop High-Density Editable Table (>= md) */}
      <div className="hidden md:block border border-slate-200 rounded-xl overflow-x-auto bg-white">
        <table className="w-full text-xs border-collapse">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-700 font-semibold">
            <tr>
              <th className="py-2.5 px-2 w-9 text-center">
                <Checkbox
                  checked={
                    paginatedRows.length > 0 &&
                    paginatedRows.every((r) => selectedRowIds.includes(r.item.id))
                  }
                  onCheckedChange={toggleSelectAllVisible}
                  aria-label="Pilih semua baris pada halaman ini"
                />
              </th>
              <th className="py-2.5 px-1.5 w-8 text-center font-mono">#</th>
              <th className="py-2.5 px-2 text-left min-w-[195px]">Komoditas (SKU)</th>
              <th className="py-2.5 px-2 text-left min-w-[155px]">Gudang Cold Storage</th>
              <th className="py-2.5 px-2 text-right w-[100px]">Volume (kg)</th>
              <th className="py-2.5 px-2 text-right w-[118px]">Harga (Rp/kg)</th>
              <th className="py-2.5 px-2 text-right w-[115px]">Subtotal</th>
              <th className="py-2.5 px-1.5 text-center w-[72px]">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {paginatedRows.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-8 text-center text-sm text-slate-600">
                  Tidak ada baris item yang cocok dengan filter pencarian.
                </td>
              </tr>
            ) : (
              paginatedRows.map(({ item, originalIndex }) => {
                const rowSubtotal = (Number(item.quantityKg) || 0) * (Number(item.pricePerKg) || 0);
                const stockMatch = stocks.find(
                  (s) => s.sku === item.sku && s.warehouseCode === item.warehouseCode
                );
                const isOverStock =
                  stockMatch && (Number(item.quantityKg) || 0) > stockMatch.availableStockKg;
                const currentWh = warehouses.find((w) => w.code === item.warehouseCode);

                return (
                  <tr
                    key={item.id}
                    className={`transition-colors ${
                      selectedRowIds.includes(item.id) ? 'bg-[var(--ocean-50)]/50' : 'hover:bg-slate-50/70'
                    }`}
                  >
                    <td className="py-2.5 px-2 text-center align-top pt-3.5">
                      <Checkbox
                        checked={selectedRowIds.includes(item.id)}
                        onCheckedChange={() => toggleSelectRow(item.id)}
                        aria-label={`Pilih baris ${originalIndex + 1}`}
                      />
                    </td>
                    <td className="py-2.5 px-1.5 text-center font-mono text-slate-500 align-top pt-3.5 tabular-nums">
                      {originalIndex + 1}
                    </td>
                    <td className="py-2 px-2 align-top">
                      <div className="w-[195px] 2xl:w-[240px]">
                        <DataLookupPicker
                          compact
                          dialogTitle={`Pilih Komoditas — Baris #${originalIndex + 1}`}
                          dialogDescription={`Cari dari ${commodities.length} komoditas master berdasarkan SKU, nama ikan, atau spesies.`}
                          placeholder="Cari & pilih komoditas..."
                          searchPlaceholder="Ketik SKU, nama (mis. Tuna, Vaname), atau spesies..."
                          items={commodityLookupItems}
                          selectedId={item.sku}
                          displayValue={item.nameId}
                          displaySubvalue={`${item.sku} • ${item.grade || item.form}`}
                          filterChips={speciesFilterChips}
                          onSelect={(picked) => onUpdateItem(originalIndex, 'sku', picked.raw.sku)}
                        />
                      </div>
                    </td>
                    <td className="py-2 px-2 align-top">
                      <div className="w-[155px] 2xl:w-[190px]">
                        <DataLookupPicker
                          compact
                          dialogTitle={`Pilih Cold Storage — ${item.sku}`}
                          dialogDescription={`Tersedia ${warehouses.length} fasilitas cold storage terdaftar.`}
                          placeholder="Pilih gudang..."
                          searchPlaceholder="Cari kode gudang, nama fasilitas, kota..."
                          items={buildWarehouseLookupItems(item.sku)}
                          selectedId={item.warehouseCode}
                          displayValue={
                            currentWh ? `${currentWh.code} · ${currentWh.city}` : item.warehouseCode
                          }
                          displaySubvalue={
                            stockMatch
                              ? `Stok: ${stockMatch.availableStockKg.toLocaleString('id-ID')} kg`
                              : currentWh?.name
                          }
                          onSelect={(picked) =>
                            onUpdateItem(originalIndex, 'warehouseCode', picked.raw.code)
                          }
                        />
                      </div>
                      {isOverStock && (
                        <div className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-amber-800">
                          <AlertCircleIcon size={12} className="shrink-0" />
                          <span>Melebihi stok tersedia</span>
                        </div>
                      )}
                    </td>
                    <td className="py-2 px-2 align-top w-[108px]">
                      <Input
                        type="number"
                        min={1}
                        aria-label={`Volume kg baris ${originalIndex + 1}`}
                        value={item.quantityKg}
                        onChange={(e) => onUpdateItem(originalIndex, 'quantityKg', e.target.value)}
                        className="h-[38px] min-w-[88px] px-2 text-xs text-right font-mono tabular-nums font-semibold"
                      />
                    </td>
                    <td className="py-2 px-2 align-top w-[128px]">
                      <Input
                        type="number"
                        min={1000}
                        step={500}
                        aria-label={`Harga per kg baris ${originalIndex + 1}`}
                        value={item.pricePerKg}
                        onChange={(e) => onUpdateItem(originalIndex, 'pricePerKg', e.target.value)}
                        className="h-[38px] min-w-[108px] px-2 text-xs text-right font-mono tabular-nums font-semibold"
                      />
                    </td>
                    <td className="py-2 px-2.5 text-right align-top pt-3.5 font-mono font-bold text-slate-900 tabular-nums whitespace-nowrap">
                      Rp {rowSubtotal.toLocaleString('id-ID')}
                    </td>
                    <td className="py-2 px-1.5 align-top">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          type="button"
                          onClick={() => onDuplicateItem(originalIndex)}
                          title="Duplikasi baris ini"
                          aria-label={`Duplikasi baris ${originalIndex + 1}`}
                          className="h-9 w-9 rounded-md flex items-center justify-center text-slate-500 hover:text-[var(--ocean-700)] hover:bg-[var(--ocean-50)] transition-colors cursor-pointer"
                        >
                          <PlusIcon size={14} />
                        </button>
                        <button
                          type="button"
                          disabled={lineItems.length <= 1}
                          onClick={() => onRemoveItem(originalIndex)}
                          title="Hapus baris ini"
                          aria-label={`Hapus baris ${originalIndex + 1}`}
                          className="h-9 w-9 rounded-md flex items-center justify-center text-slate-500 hover:text-red-600 hover:bg-red-50 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
                        >
                          <TrashIcon size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Mobile Compact Cards (< md) with >=44px Touch Targets */}
      <div className="md:hidden space-y-3">
        {paginatedRows.length === 0 ? (
          <div className="p-6 text-center text-sm text-slate-600 border border-slate-200 rounded-xl bg-slate-50">
            Tidak ada baris item yang cocok dengan pencarian.
          </div>
        ) : (
          paginatedRows.map(({ item, originalIndex }) => {
            const rowSubtotal = (Number(item.quantityKg) || 0) * (Number(item.pricePerKg) || 0);
            const currentWh = warehouses.find((w) => w.code === item.warehouseCode);
            const stockMatch = stocks.find(
              (s) => s.sku === item.sku && s.warehouseCode === item.warehouseCode
            );

            return (
              <div
                key={item.id}
                className="p-3.5 border border-slate-200 rounded-xl bg-slate-50/70 space-y-3"
              >
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200">
                  <div className="flex items-center gap-2">
                    <Checkbox
                      checked={selectedRowIds.includes(item.id)}
                      onCheckedChange={() => toggleSelectRow(item.id)}
                      aria-label={`Pilih item ${originalIndex + 1}`}
                    />
                    <span className="text-xs font-bold text-slate-800 font-mono">
                      Baris #{originalIndex + 1}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onDuplicateItem(originalIndex)}
                      className="min-h-[44px] min-w-[44px] rounded-lg flex items-center justify-center text-slate-600 hover:text-[var(--ocean-700)] hover:bg-white border border-transparent hover:border-slate-200 cursor-pointer"
                      aria-label="Duplikasi item"
                    >
                      <PlusIcon size={16} />
                    </button>
                    <button
                      type="button"
                      disabled={lineItems.length <= 1}
                      onClick={() => onRemoveItem(originalIndex)}
                      className="min-h-[44px] min-w-[44px] rounded-lg flex items-center justify-center text-slate-600 hover:text-red-600 hover:bg-red-50 disabled:opacity-30 cursor-pointer"
                      aria-label="Hapus item"
                    >
                      <TrashIcon size={16} />
                    </button>
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="text-xs font-semibold text-slate-700 block">Komoditas (SKU)</span>
                  <DataLookupPicker
                    dialogTitle={`Pilih Komoditas — Baris #${originalIndex + 1}`}
                    placeholder="Cari komoditas..."
                    searchPlaceholder="Ketik SKU, nama komoditas, spesies..."
                    items={commodityLookupItems}
                    selectedId={item.sku}
                    displayValue={item.nameId}
                    displaySubvalue={`${item.sku} • ${item.grade || item.form}`}
                    filterChips={speciesFilterChips}
                    onSelect={(picked) => onUpdateItem(originalIndex, 'sku', picked.raw.sku)}
                  />
                </div>

                <div className="space-y-1">
                  <span className="text-xs font-semibold text-slate-700 block">Gudang Cold Storage</span>
                  <DataLookupPicker
                    dialogTitle={`Pilih Cold Storage — ${item.sku}`}
                    placeholder="Pilih gudang..."
                    searchPlaceholder="Cari kode atau kota gudang..."
                    items={buildWarehouseLookupItems(item.sku)}
                    selectedId={item.warehouseCode}
                    displayValue={
                      currentWh ? `${currentWh.code} — ${currentWh.name}` : item.warehouseCode
                    }
                    displaySubvalue={
                      stockMatch
                        ? `Stok tersedia: ${stockMatch.availableStockKg.toLocaleString('id-ID')} kg`
                        : currentWh?.city
                    }
                    onSelect={(picked) =>
                      onUpdateItem(originalIndex, 'warehouseCode', picked.raw.code)
                    }
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700 block">Volume (kg)</label>
                    <Input
                      type="number"
                      min={1}
                      value={item.quantityKg}
                      onChange={(e) => onUpdateItem(originalIndex, 'quantityKg', e.target.value)}
                      className="min-h-[44px] text-sm font-mono tabular-nums font-semibold"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700 block">Harga (Rp/kg)</label>
                    <Input
                      type="number"
                      min={1000}
                      step={500}
                      value={item.pricePerKg}
                      onChange={(e) => onUpdateItem(originalIndex, 'pricePerKg', e.target.value)}
                      className="min-h-[44px] text-sm font-mono tabular-nums font-semibold"
                    />
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-xs">
                  <span className="text-slate-600 font-medium">Subtotal Baris:</span>
                  <span className="font-mono font-bold text-sm text-slate-900 tabular-nums">
                    Rp {rowSubtotal.toLocaleString('id-ID')}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Pagination & Totals Footer */}
      <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
          <span>Baris per halaman:</span>
          {[15, 30, 50, 100].map((size) => (
            <button
              key={size}
              type="button"
              onClick={() => {
                setPageSize(size);
                setCurrentPage(1);
              }}
              className={`min-h-[36px] min-w-[36px] px-2 rounded-md font-mono text-xs font-semibold border cursor-pointer ${
                pageSize === size
                  ? 'bg-[var(--ocean-600)] text-white border-[var(--ocean-600)]'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {size}
            </button>
          ))}
          {totalPages > 1 && (
            <div className="flex items-center gap-1.5 ml-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={safePage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="min-h-[36px]"
              >
                Prev
              </Button>
              <span className="font-mono tabular-nums px-1">
                {safePage}/{totalPages}
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={safePage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="min-h-[36px]"
              >
                Next
              </Button>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-4 text-xs">
          <span className="text-slate-600 font-medium">
            Subtotal ({lineItems.length} baris · {(totalKg / 1000).toFixed(2)} ton):
          </span>
          <span className="font-mono font-bold text-base text-slate-900 tabular-nums">
            Rp {totalSubtotal.toLocaleString('id-ID')}
          </span>
        </div>
      </div>

      {/* Modals for Bulk Operations */}
      <BulkAddCommoditiesModal
        open={isBulkCatalogOpen}
        onOpenChange={setIsBulkCatalogOpen}
        commodities={commodities}
        warehouses={warehouses}
        stocks={stocks}
        existingSkus={lineItems.map((i) => i.sku)}
        onAddBatch={onAddBatch}
      />

      <BulkPasteItemsModal
        open={isBulkPasteOpen}
        onOpenChange={setIsBulkPasteOpen}
        commodities={commodities}
        warehouses={warehouses}
        onImportRows={onAddBatch}
      />
    </div>
  );
}
