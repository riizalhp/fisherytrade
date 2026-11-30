'use client';

import React, { useState, useMemo, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  Input,
  Button,
  Checkbox,
  Label,
  Badge,
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@fisherytrade/ui';
import { SearchIcon, PlusIcon, PackageIcon } from '@fisherytrade/ui/icons';
import type {
  InvoiceCommodityCatalogItem,
  InvoiceLineItem,
  InvoiceStockMapItem,
  InvoiceWarehouseItem,
} from '../types';

interface BulkAddCommoditiesModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  commodities: InvoiceCommodityCatalogItem[];
  warehouses: InvoiceWarehouseItem[];
  stocks: InvoiceStockMapItem[];
  existingSkus: string[];
  onAddBatch: (items: InvoiceLineItem[]) => void;
}

export function BulkAddCommoditiesModal({
  open,
  onOpenChange,
  commodities,
  warehouses,
  stocks,
  existingSkus,
  onAddBatch,
}: BulkAddCommoditiesModalProps) {
  const [query, setQuery] = useState('');
  const [speciesFilter, setSpeciesFilter] = useState('ALL');
  const [selectedSkus, setSelectedSkus] = useState<string[]>([]);
  const [defaultQtyKg, setDefaultQtyKg] = useState<number>(1000);
  const [overrideWarehouse, setOverrideWarehouse] = useState<string>('AUTO');
  const [visibleCount, setVisibleCount] = useState<number>(30);

  useEffect(() => {
    if (open) {
      setQuery('');
      setSpeciesFilter('ALL');
      setSelectedSkus([]);
      setDefaultQtyKg(1000);
      setOverrideWarehouse('AUTO');
      setVisibleCount(30);
    }
  }, [open]);

  const speciesOptions = useMemo(() => {
    const uniq = Array.from(new Set(commodities.map((c) => c.species).filter(Boolean)));
    return uniq.slice(0, 8);
  }, [commodities]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return commodities.filter((c) => {
      if (speciesFilter !== 'ALL' && c.species !== speciesFilter) return false;
      if (!q) return true;
      const hay = `${c.sku} ${c.nameId} ${c.nameEn} ${c.species} ${c.form} ${c.grade}`.toLowerCase();
      return q.split(/\s+/).every((t) => hay.includes(t));
    });
  }, [commodities, query, speciesFilter]);

  const visible = useMemo(() => filtered.slice(0, visibleCount), [filtered, visibleCount]);

  const getStockForWarehouse = (sku: string, warehouseCode: string) => {
    const found = stocks.find((s) => s.sku === sku && s.warehouseCode === warehouseCode);
    return found ? found.availableStockKg : null;
  };

  const toggleSku = (sku: string) => {
    setSelectedSkus((prev) =>
      prev.includes(sku) ? prev.filter((item) => item !== sku) : [...prev, sku]
    );
  };

  const handleToggleAllVisible = () => {
    const visibleSkus = visible.map((v) => v.sku);
    const allChecked = visibleSkus.length > 0 && visibleSkus.every((s) => selectedSkus.includes(s));
    if (allChecked) {
      setSelectedSkus((prev) => prev.filter((s) => !visibleSkus.includes(s)));
    } else {
      setSelectedSkus((prev) => Array.from(new Set([...prev, ...visibleSkus])));
    }
  };

  const handleConfirm = () => {
    const chosen = commodities.filter((c) => selectedSkus.includes(c.sku));
    if (chosen.length === 0) return;

    const batch: InvoiceLineItem[] = chosen.map((comm, idx) => ({
      id: `item-batch-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      sku: comm.sku,
      nameId: comm.nameId,
      nameEn: comm.nameEn,
      species: comm.species,
      form: comm.form,
      grade: comm.grade,
      packaging: comm.packaging,
      hsCode: comm.hsCode,
      warehouseCode:
        overrideWarehouse === 'AUTO'
          ? comm.defaultWarehouseCode || warehouses[0]?.code || 'JKT-01'
          : overrideWarehouse,
      quantityKg: Math.max(1, Number(defaultQtyKg) || comm.minOrderKg || 1000),
      pricePerKg: comm.refPriceIdr,
    }));

    onAddBatch(batch);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-w-3xl w-[95vw] p-0 gap-0 overflow-hidden rounded-xl"
        closeLabel="Tutup pilih banyak komoditas"
      >
        <DialogHeader className="px-5 pt-5 pb-3 border-b border-slate-100 bg-slate-50/70 text-left">
          <DialogTitle className="text-base font-bold text-slate-900 flex items-center gap-2 pr-8">
            <PackageIcon size={18} className="text-[var(--ocean-600)]" />
            <span>Pilih Banyak Komoditas Sekaligus</span>
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-600 mt-0.5">
            Centang beberapa SKU dari katalog ({commodities.length} komoditas) untuk ditambahkan sekaligus ke daftar tagihan.
          </DialogDescription>
        </DialogHeader>

        <div className="p-4 border-b border-slate-100 space-y-3 bg-white">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-6 relative">
              <SearchIcon
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                aria-hidden="true"
              />
              <Input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari SKU, nama komoditas, spesies, grade..."
                className="pl-9 min-h-[44px] text-sm"
              />
            </div>

            <div className="sm:col-span-3 space-y-1">
              <Label htmlFor="bulkQty" className="sr-only">Volume Default (kg)</Label>
              <div className="relative flex items-center">
                <Input
                  id="bulkQty"
                  type="number"
                  min={1}
                  value={defaultQtyKg}
                  onChange={(e) => setDefaultQtyKg(Number(e.target.value) || 0)}
                  className="min-h-[44px] pr-10 text-sm font-mono tabular-nums"
                  title="Volume awal (kg) untuk item yang ditambahkan"
                />
                <span className="absolute right-3 text-xs font-semibold text-slate-500 pointer-events-none">
                  kg
                </span>
              </div>
            </div>

            <div className="sm:col-span-3">
              <Select value={overrideWarehouse} onValueChange={setOverrideWarehouse}>
                <SelectTrigger aria-label="Gudang Tujuan Batch" className="min-h-[44px] text-xs">
                  <SelectValue placeholder="Gudang Default SKU" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="AUTO">Gudang Default SKU</SelectItem>
                  {warehouses.map((w) => (
                    <SelectItem key={w.code} value={w.code}>
                      {w.code} — {w.city}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {speciesOptions.length > 1 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSpeciesFilter('ALL')}
                className={`min-h-[34px] px-2.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                  speciesFilter === 'ALL'
                    ? 'bg-[var(--ocean-600)] text-white border-[var(--ocean-600)]'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                Semua Spesies ({commodities.length})
              </button>
              {speciesOptions.map((sp) => (
                <button
                  key={sp}
                  type="button"
                  onClick={() => setSpeciesFilter(sp)}
                  className={`min-h-[34px] px-2.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                    speciesFilter === sp
                      ? 'bg-[var(--ocean-600)] text-white border-[var(--ocean-600)]'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {sp}
                </button>
              ))}
            </div>
          )}

          <div className="flex items-center justify-between text-xs text-slate-600 pt-1">
            <button
              type="button"
              onClick={handleToggleAllVisible}
              className="text-xs font-semibold text-[var(--ocean-600)] hover:underline cursor-pointer min-h-[32px]"
            >
              {visible.length > 0 && visible.every((v) => selectedSkus.includes(v.sku))
                ? 'Batal Pilih Semua yang Tampil'
                : `Pilih Semua yang Tampil (${visible.length})`}
            </button>
            <span className="tabular-nums">
              Dipilih: <strong className="text-slate-900">{selectedSkus.length}</strong> komoditas
            </span>
          </div>
        </div>

        <div className="max-h-[45vh] overflow-y-auto divide-y divide-slate-100 bg-white">
          {visible.length === 0 ? (
            <div className="py-10 px-6 text-center text-sm text-slate-600">
              Tidak ada komoditas yang cocok dengan filter pencarian.
            </div>
          ) : (
            visible.map((c) => {
              const checked = selectedSkus.includes(c.sku);
              const alreadyInInvoice = existingSkus.includes(c.sku);
              const targetWh =
                overrideWarehouse === 'AUTO' ? c.defaultWarehouseCode : overrideWarehouse;
              const whStock = getStockForWarehouse(c.sku, targetWh);

              return (
                <label
                  key={c.sku}
                  className={`flex items-start gap-3 px-4 py-3 cursor-pointer transition-colors ${
                    checked ? 'bg-[var(--ocean-50)]/70' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="pt-0.5 shrink-0">
                    <Checkbox
                      checked={checked}
                      onCheckedChange={() => toggleSku(c.sku)}
                      aria-label={`Pilih ${c.nameId}`}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-slate-900">{c.nameId}</span>
                      <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                        {c.sku}
                      </span>
                      {alreadyInInvoice && (
                        <Badge variant="secondary" className="text-[11px]">
                          Sudah ada di invoice
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5">
                      {c.species} • {c.form} • {c.grade}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-xs font-mono font-bold text-slate-900 tabular-nums">
                      Rp {c.refPriceIdr.toLocaleString('id-ID')}/kg
                    </div>
                    <div className="text-[11px] text-slate-500 font-mono tabular-nums mt-0.5">
                      {targetWh}
                      {whStock !== null ? ` · Stok ${whStock.toLocaleString('id-ID')} kg` : ''}
                    </div>
                  </div>
                </label>
              );
            })
          )}

          {filtered.length > visibleCount && (
            <div className="p-3 bg-slate-50 flex justify-center">
              <Button
                type="button"
                variant="outline"
                onClick={() => setVisibleCount((prev) => prev + 30)}
                className="min-h-[44px] text-xs"
              >
                Muat Lebih Banyak ({filtered.length - visibleCount} tersisa)
              </Button>
            </div>
          )}
        </div>

        <DialogFooter className="p-4 border-t border-slate-100 bg-slate-50 gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="min-h-[44px] text-xs"
          >
            Batal
          </Button>
          <Button
            type="button"
            disabled={selectedSkus.length === 0}
            onClick={handleConfirm}
            className="min-h-[44px] text-xs font-bold bg-[var(--ocean-600)] hover:bg-[var(--ocean-700)] text-white flex items-center gap-1.5"
          >
            <PlusIcon size={15} />
            <span>Tambahkan {selectedSkus.length} Komoditas ke Invoice</span>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
