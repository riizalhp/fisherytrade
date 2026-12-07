'use client';

import React, { useState, useMemo, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Badge,
  Button,
  Checkbox,
  Input,
  Label,
} from '@fisherytrade/ui';
import {
  STORAGE_CONDITION_PRESETS,
  classifyStorageTone,
  isStorageCompatible,
  normalizeStorageTypes,
} from '@fisherytrade/api/storage-types';
import {
  WarehouseIcon,
  PackageIcon,
  ChevronLeftIcon,
  CheckIcon,
  AlertCircleIcon,
  ShieldCheckIcon,
  FileTextIcon,
  PlusIcon,
} from '@fisherytrade/ui/icons';
import { inboundStockAction, InboundStockInput } from '../actions';

export interface ProductOption {
  id: string;
  sku: string;
  nameId: string;
  nameEn?: string;
  species: string;
  form: string;
  grade?: string | null;
  packaging?: string;
  storageType?: string | null;
  storageRequirement?: string | null;
}

export interface WarehouseOption {
  id: string;
  code: string;
  name: string;
  city: string;
  province?: string;
  storageTypes?: string[];
  storageCondition?: string | null;
}

export interface ExistingStockItem {
  id: string;
  productId: string;
  warehouseId: string;
  availableStockKg: number;
  reservedStockKg: number;
}

interface NewStockClientProps {
  initialProducts: ProductOption[];
  initialWarehouses: WarehouseOption[];
  initialStocks: ExistingStockItem[];
  defaultWarehouseId?: string;
}

const QUICK_QUANTITIES = [500, 1000, 2500, 5000, 10000];

export function NewStockClient({
  initialProducts,
  initialWarehouses,
  initialStocks,
  defaultWarehouseId,
}: NewStockClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const resolvedDefaultWarehouseId =
    (defaultWarehouseId && initialWarehouses.some((w) => w.id === defaultWarehouseId)
      ? defaultWarehouseId
      : initialWarehouses[0]?.id) || '';

  // Form State
  const [form, setForm] = useState<InboundStockInput>({
    productId: initialProducts[0]?.id || '',
    warehouseId: resolvedDefaultWarehouseId,
    quantityKg: 1000,
    referenceNumber: '',
    batchNumber: '',
    storageTemp: '-20°C (Standar Blast Freezing)',
    allowMismatch: false,
    notes: 'Penerimaan pasokan komoditas lolos uji organoleptik dan standar penyimpanan.',
  });

  // Selected Product Details
  const selectedProduct = useMemo(() => {
    return initialProducts.find((p) => p.id === form.productId) || initialProducts[0];
  }, [initialProducts, form.productId]);

  // Selected Warehouse Details
  const selectedWarehouse = useMemo(() => {
    return initialWarehouses.find((w) => w.id === form.warehouseId) || initialWarehouses[0];
  }, [initialWarehouses, form.warehouseId]);

  const productStorageType = selectedProduct?.storageType?.trim() || 'Cold Storage';
  const warehouseStorageTypes = useMemo(
    () => normalizeStorageTypes(selectedWarehouse?.storageTypes),
    [selectedWarehouse?.storageTypes]
  );
  const storageCompatible = useMemo(
    () => isStorageCompatible(warehouseStorageTypes, productStorageType),
    [warehouseStorageTypes, productStorageType]
  );
  const conditionPresets = useMemo(() => {
    const tone = classifyStorageTone(productStorageType);
    const list = [...STORAGE_CONDITION_PRESETS[tone]];
    if (selectedWarehouse?.storageCondition && !list.includes(selectedWarehouse.storageCondition)) {
      list.unshift(selectedWarehouse.storageCondition);
    }
    return list;
  }, [productStorageType, selectedWarehouse?.storageCondition]);

  // Current stock balance in selected warehouse
  const currentStock = useMemo(() => {
    if (!form.productId || !form.warehouseId) return 0;
    const match = initialStocks.find(
      (s) => s.productId === form.productId && s.warehouseId === form.warehouseId
    );
    return match ? match.availableStockKg : 0;
  }, [initialStocks, form.productId, form.warehouseId]);

  // Projected stock balance
  const projectedBalance = useMemo(() => {
    const qty = Number(form.quantityKg) || 0;
    return currentStock + qty;
  }, [currentStock, form.quantityKg]);

  // Completeness progress
  const completeness = useMemo(() => {
    const checks = [
      Boolean(form.productId),
      Boolean(form.warehouseId),
      Boolean(form.quantityKg > 0),
      Boolean(form.referenceNumber?.trim()),
      Boolean(form.batchNumber?.trim()),
      Boolean(form.storageTemp?.trim()),
      Boolean(form.notes?.trim()),
    ];
    const score = checks.filter(Boolean).length;
    const percentage = Math.round((score / checks.length) * 100);
    return { score, total: checks.length, percentage };
  }, [form]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!form.productId || !form.warehouseId) {
      setErrorMessage('Mohon pilih komoditas produk dan fasilitas gudang tujuan.');
      return;
    }

    if (!storageCompatible && !form.allowMismatch) {
      setErrorMessage(
        `Jenis penyimpanan produk (${productStorageType}) tidak cocok dengan gudang ${selectedWarehouse?.name} (${warehouseStorageTypes.join(', ')}). Centang konfirmasi override atau pilih gudang lain.`
      );
      return;
    }

    if (!form.quantityKg || form.quantityKg <= 0) {
      setErrorMessage('Kuantitas masuk harus bernilai positif lebih dari 0 kg.');
      return;
    }

    startTransition(async () => {
      const res = await inboundStockAction(form);
      if (res.success) {
        router.push('/stocks');
      } else {
        setErrorMessage(res.error || 'Terjadi kesalahan saat mencatat stok masuk.');
      }
    });
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto w-full pb-12">
      {/* Breadcrumb Navigation */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-slate-500">
        <Link
          href="/stocks"
          className="hover:text-[var(--ocean-600)] transition-colors flex items-center gap-1 font-medium"
        >
          <ChevronLeftIcon size={14} />
          <span>Stok Gudang</span>
        </Link>
        <span className="text-slate-300">/</span>
        <span className="text-slate-900 font-semibold">Catat Stok Masuk Baru</span>
      </nav>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="min-w-0">
          <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            Catat Stok Masuk
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            Catat penerimaan stok baru beserta surat jalan dan nomor lot.
          </p>
        </div>

        <div className="shrink-0">
          <Link href="/stocks">
            <Button
              type="button"
              variant="outline"
              className="text-xs min-h-[44px] px-4 border-slate-200 text-slate-700 hover:bg-slate-50"
            >
              Kembali
            </Button>
          </Link>
        </div>
      </div>

      {/* Error Alert Banner */}
      {errorMessage && (
        <div
          role="alert"
          className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 flex items-start gap-3 shadow-xs animate-in fade-in duration-200"
        >
          <AlertCircleIcon size={20} className="text-rose-600 shrink-0 mt-0.5" />
          <div className="flex-1 text-xs">
            <span className="font-bold block text-sm text-rose-900 mb-0.5">
              Gagal Mencatat Penerimaan Stok
            </span>
            <p>{errorMessage}</p>
          </div>
          <button
            type="button"
            onClick={() => setErrorMessage(null)}
            className="text-rose-700 hover:text-rose-900 text-xs font-semibold p-1"
          >
            Tutup
          </button>
        </div>
      )}

      {/* Main Grid: Form Left, Inspector Right */}
      <form onSubmit={handleSubmit}>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Form Area (7 Cols) */}
          <div className="lg:col-span-7 space-y-6">
            {/* Card 1: Komoditas & Fasilitas Gudang Tujuan */}
            <Card className="border-slate-200 shadow-xs">
              <CardHeader className="p-4 sm:p-5 border-b border-slate-100 bg-slate-50/50">
                <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[var(--ocean-600)] text-white text-xs font-bold">
                    1
                  </span>
                  Komoditas &amp; Fasilitas Gudang Tujuan
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 sm:p-5 space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="productId" className="text-xs font-semibold text-slate-700">
                    Pilih Komoditas Perikanan *
                  </Label>
                  <select
                    id="productId"
                    required
                    value={form.productId}
                    onChange={(e) => {
                      const nextProd = initialProducts.find((p) => p.id === e.target.value);
                      const nextTone = classifyStorageTone(nextProd?.storageType || 'Cold Storage');
                      setForm((prev) => ({
                        ...prev,
                        productId: e.target.value,
                        allowMismatch: false,
                        storageTemp:
                          nextProd?.storageRequirement ||
                          STORAGE_CONDITION_PRESETS[nextTone][0] ||
                          prev.storageTemp,
                      }));
                    }}
                    className="w-full text-xs h-10 px-3 rounded-lg border border-slate-200 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-[var(--ocean-600)]/20 focus:border-[var(--ocean-600)] font-medium"
                  >
                    {initialProducts.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.nameId} ({p.sku}) &bull; {p.storageType || 'Cold Storage'}
                      </option>
                    ))}
                  </select>
                  <p className="text-[11px] text-slate-500">
                    Komoditas master data yang akan ditambahkan saldo fisiknya ke WMS.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor="warehouseId" className="text-xs font-semibold text-slate-700">
                      Fasilitas Gudang Penerima *
                    </Label>
                    <Link
                      href="/warehouses/new"
                      className="text-[11px] font-semibold text-[var(--ocean-600)] hover:text-[var(--ocean-700)] hover:underline"
                    >
                      + Tambah Gudang Baru
                    </Link>
                  </div>
                  <select
                    id="warehouseId"
                    required
                    value={form.warehouseId}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        warehouseId: e.target.value,
                        allowMismatch: false,
                      }))
                    }
                    className="w-full text-xs h-10 px-3 rounded-lg border border-slate-200 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-[var(--ocean-600)]/20 focus:border-[var(--ocean-600)] font-medium"
                  >
                    {initialWarehouses.length === 0 ? (
                      <option value="">Belum ada gudang aktif — silakan tambah gudang baru</option>
                    ) : (
                      initialWarehouses.map((w) => (
                        <option key={w.id} value={w.id}>
                          {w.name} ({w.code}) &mdash; {normalizeStorageTypes(w.storageTypes).join(' + ')}
                        </option>
                      ))
                    )}
                  </select>
                  <p className="text-[11px] text-slate-500">
                    Lokasi fisik gudang tempat barang diturunkan dan disimpan.
                  </p>
                </div>

                {/* Compatibility Indicator & Override */}
                <div
                  className={`rounded-xl border p-3 text-xs space-y-2 ${
                    storageCompatible
                      ? 'border-emerald-200 bg-emerald-50/70 text-emerald-900'
                      : 'border-amber-300 bg-amber-50 text-amber-950'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold">
                      {storageCompatible
                        ? `Kompatibel: Produk ${productStorageType} sesuai dengan gudang`
                        : `Peringatan: Produk "${productStorageType}" berbeda dengan zona gudang (${warehouseStorageTypes.join(', ')})`}
                    </span>
                    <Badge
                      variant={storageCompatible ? 'success' : 'warning'}
                      className="text-[10px]"
                    >
                      {productStorageType}
                    </Badge>
                  </div>
                  {!storageCompatible && (
                    <label
                      htmlFor="allowMismatch"
                      className="flex items-center gap-2 pt-1 cursor-pointer select-none font-medium"
                    >
                      <Checkbox
                        id="allowMismatch"
                        checked={Boolean(form.allowMismatch)}
                        onCheckedChange={(checked) =>
                          setForm((prev) => ({ ...prev, allowMismatch: checked === true }))
                        }
                      />
                      <span>Tetap catat stok masuk meski jenis penyimpanan berbeda (override admin)</span>
                    </label>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Card 2: Kuantitas Masuk & Mutasi Saldo */}
            <Card className="border-slate-200 shadow-xs">
              <CardHeader className="p-4 sm:p-5 border-b border-slate-100 bg-slate-50/50">
                <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[var(--ocean-600)] text-white text-xs font-bold">
                    2
                  </span>
                  Kuantitas Masuk & Mutasi Fisik
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 sm:p-5 space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="quantityKg" className="text-xs font-semibold text-slate-700">
                    Kuantitas Masuk (kg) *
                  </Label>
                  <div className="relative">
                    <Input
                      id="quantityKg"
                      type="number"
                      min={1}
                      step={1}
                      required
                      placeholder="Contoh: 1500"
                      value={form.quantityKg}
                      onChange={(e) => setForm({ ...form, quantityKg: Number(e.target.value) })}
                      className="text-sm font-mono font-bold tabular-nums pr-12"
                    />
                    <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none text-xs font-semibold text-slate-500">
                      kg
                    </div>
                  </div>
                  {/* Quick Preset Buttons */}
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <span className="text-[11px] text-slate-400 mr-1">Preset Cepat:</span>
                    {QUICK_QUANTITIES.map((qty) => (
                      <button
                        key={qty}
                        type="button"
                        onClick={() => setForm({ ...form, quantityKg: qty })}
                        className="text-[11px] px-2.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium transition-colors"
                      >
                        +{qty.toLocaleString('id-ID')} kg
                      </button>
                    ))}
                  </div>
                </div>

                {/* Stock Projection Alert Box */}
                <div className="p-3.5 bg-emerald-50/80 border border-emerald-200 rounded-xl flex items-center justify-between text-xs">
                  <div>
                    <span className="text-emerald-800 font-medium block">
                      Saldo Saat Ini di {selectedWarehouse?.code || 'Gudang'}
                    </span>
                    <span className="font-mono font-bold text-emerald-950 text-base">
                      {currentStock.toLocaleString('id-ID')} kg
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-emerald-800 font-medium block">
                      Estimasi Saldo Setelah Inbound
                    </span>
                    <span className="font-mono font-bold text-emerald-950 text-base">
                      {projectedBalance.toLocaleString('id-ID')} kg
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Card 3: Dokumen Legalitas, Batch & Cold Chain */}
            <Card className="border-slate-200 shadow-xs">
              <CardHeader className="p-4 sm:p-5 border-b border-slate-100 bg-slate-50/50">
                <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[var(--ocean-600)] text-white text-xs font-bold">
                    3
                  </span>
                  Dokumen Legalitas, Batch &amp; Kondisi Penyimpanan
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 sm:p-5 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="referenceNumber" className="text-xs font-semibold text-slate-700">
                      Nomor Surat Jalan / Delivery Note *
                    </Label>
                    <Input
                      id="referenceNumber"
                      required
                      placeholder="Contoh: SJ-CS/2026/XI/102"
                      value={form.referenceNumber || ''}
                      onChange={(e) => setForm({ ...form, referenceNumber: e.target.value })}
                      className="text-xs font-mono uppercase"
                    />
                    <p className="text-[11px] text-slate-500">
                      Nomor fisik surat jalan pengantar dari supplier/kapal.
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="batchNumber" className="text-xs font-semibold text-slate-700">
                      Nomor Batch / Kode Lot Produksi *
                    </Label>
                    <Input
                      id="batchNumber"
                      required
                      placeholder="Contoh: LOT-TN-20261124-A"
                      value={form.batchNumber || ''}
                      onChange={(e) => setForm({ ...form, batchNumber: e.target.value })}
                      className="text-xs font-mono uppercase"
                    />
                    <p className="text-[11px] text-slate-500">
                      Kode lot ketertelusuran (traceability) ekspor.
                    </p>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="storageTemp" className="text-xs font-semibold text-slate-700">
                    Kondisi / Suhu Penyimpanan (Storage Condition) *
                  </Label>
                  <Input
                    id="storageTemp"
                    required
                    placeholder="Contoh: -25°C Beku atau Ambient / Dry (<65% RH)"
                    value={form.storageTemp || ''}
                    onChange={(e) => setForm({ ...form, storageTemp: e.target.value })}
                    className="text-xs bg-white"
                  />
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {conditionPresets.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setForm({ ...form, storageTemp: preset })}
                        className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-medium text-slate-600 hover:border-[var(--ocean-300)] hover:bg-[var(--ocean-50)] hover:text-[var(--ocean-800)]"
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="notes" className="text-xs font-semibold text-slate-700">
                    Catatan Penerimaan & Hasil Verifikasi QC *
                  </Label>
                  <textarea
                    id="notes"
                    rows={3}
                    required
                    placeholder="Contoh: Barang diterima dari armada berpendingin suhu -19°C. Hasil uji organoleptik: Lolos uji kesegaran, insang merah segar, glazing rata 10%..."
                    value={form.notes}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                    className="w-full text-xs p-3 rounded-lg border border-slate-200 bg-white text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[var(--ocean-600)]/20 focus:border-[var(--ocean-600)]"
                  />
                </div>
              </CardContent>
            </Card>

            {/* Bottom Actions Bar */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
              <Link href="/stocks" className="w-full sm:w-auto">
                <Button
                  type="button"
                  variant="outline"
                  className="w-full sm:w-auto text-xs h-11 min-h-[44px] px-5 border-slate-200 text-slate-700 hover:bg-slate-50"
                >
                  Batal
                </Button>
              </Link>
              <Button
                type="submit"
                disabled={isPending}
                className="w-full sm:w-auto bg-[var(--ocean-600)] hover:bg-[var(--ocean-700)] text-white text-xs font-bold h-11 min-h-[44px] px-6 shadow-sm gap-2"
              >
                {isPending ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Mencatat Inbound ke WMS...</span>
                  </>
                ) : (
                  <>
                    <CheckIcon size={16} />
                    <span>Catat Penerimaan Stok (Inbound)</span>
                  </>
                )}
              </Button>
            </div>
          </div>

          {/* Right Column: Live WMS Inbound Inspector (5 Cols) */}
          <div className="lg:col-span-5 space-y-4 lg:sticky lg:top-4">
            {/* Live Inspector Card */}
            <Card className="border-slate-200 shadow-sm overflow-hidden">
              <div className="bg-gradient-to-r from-[var(--ocean-700)] to-[var(--ocean-900)] p-4 text-white">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--ocean-200)] flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    Live WMS Inbound Inspector
                  </span>
                  <Badge className="bg-white/10 text-white text-[10px] border-none">
                    Mutasi INBOUND
                  </Badge>
                </div>
                <h3 id="inspectorStockProductName" className="font-display font-bold text-base mt-2 truncate">
                  {selectedProduct?.nameId || 'Pilih Komoditas'}
                </h3>
                <p className="text-xs text-[var(--ocean-200)] truncate mt-0.5">
                  Fasilitas: {selectedWarehouse?.name || 'Pilih Gudang'} ({selectedWarehouse?.code})
                </p>
              </div>

              <CardContent className="p-4 space-y-4 bg-white">
                {/* Warehouse & Location Badge */}
                <div className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-slate-50 border border-slate-100 text-xs">
                  <div className="flex items-center gap-2">
                    <WarehouseIcon size={16} className="text-[var(--ocean-600)]" />
                    <div>
                      <span className="font-bold text-slate-800 block">
                        {selectedWarehouse?.code} &bull; {selectedWarehouse?.city}
                      </span>
                      <span className="text-[10px] text-slate-500">
                        {selectedWarehouse?.name}
                      </span>
                    </div>
                  </div>
                  <Badge variant="outline" className="text-[10px] bg-white text-slate-700">
                    Aktif
                  </Badge>
                </div>

                {/* Product Specification Chip */}
                {selectedProduct && (
                  <div className="space-y-1.5 text-xs p-2.5 rounded-lg border border-slate-100 bg-slate-50/50">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[11px] font-bold text-slate-700 bg-white px-2 py-0.5 rounded border border-slate-200">
                        {selectedProduct.sku}
                      </span>
                      <span className="text-[11px] text-[var(--ocean-700)] font-semibold">
                        {selectedProduct.grade || 'Grade A'}
                      </span>
                    </div>
                    <div className="text-slate-600 text-[11px] pt-1">
                      Spesies: <span className="italic font-medium">{selectedProduct.species}</span> | Olahan: <strong>{selectedProduct.form}</strong>
                    </div>
                  </div>
                )}

                {/* Saldo Calculation Visualization */}
                <div className="space-y-2 p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-xs">
                  <div className="flex items-center justify-between text-slate-600">
                    <span>Saldo Awal di Gudang</span>
                    <span className="font-mono font-bold text-slate-900">
                      {currentStock.toLocaleString('id-ID')} kg
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-emerald-700 font-medium">
                    <span>+ Penambahan Stok Masuk</span>
                    <span className="font-mono font-bold">
                      +{Number(form.quantityKg || 0).toLocaleString('id-ID')} kg
                    </span>
                  </div>
                  <div className="border-t border-slate-200 pt-2 flex items-center justify-between text-slate-900 font-bold text-sm">
                    <span>Estimasi Saldo Akhir</span>
                    <span className="font-mono text-emerald-800 text-base">
                      {projectedBalance.toLocaleString('id-ID')} kg
                    </span>
                  </div>
                </div>

                {/* Document Tags */}
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="p-2 rounded-lg border border-slate-100 bg-slate-50/50">
                    <span className="text-slate-400 block text-[10px] font-semibold">Surat Jalan</span>
                    <span id="inspectorReferenceNumber" className="font-mono font-bold text-slate-800 truncate block mt-0.5">
                      {form.referenceNumber?.trim() || '-'}
                    </span>
                  </div>
                  <div className="p-2 rounded-lg border border-slate-100 bg-slate-50/50">
                    <span className="text-slate-400 block text-[10px] font-semibold">Lot Batch</span>
                    <span className="font-mono font-bold text-slate-800 truncate block mt-0.5">
                      {form.batchNumber?.trim() || '-'}
                    </span>
                  </div>
                </div>

                {/* Storage Temp Pill */}
                <div className="p-2.5 rounded-lg bg-blue-50/80 border border-blue-100 flex items-center gap-2 text-xs text-blue-900">
                  <ShieldCheckIcon size={16} className="text-blue-600 shrink-0" />
                  <span className="font-semibold text-[11px] truncate">
                    {form.storageTemp}
                  </span>
                </div>

                {/* Completeness Bar */}
                <div className="pt-2 border-t border-slate-100">
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-semibold text-slate-700">Kelengkapan Data Inbound</span>
                    <span className="font-bold text-[var(--ocean-600)]">
                      {completeness.score}/{completeness.total} ({completeness.percentage}%)
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 rounded-full ${
                        completeness.percentage === 100
                          ? 'bg-emerald-500'
                          : completeness.percentage > 60
                          ? 'bg-[var(--ocean-600)]'
                          : 'bg-amber-500'
                      }`}
                      style={{ width: `${completeness.percentage}%` }}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* SOP Penerimaan Gudang */}
            <Card className="border-slate-200 shadow-xs">
              <CardContent className="p-4 space-y-2.5 text-xs text-slate-600">
                <div className="flex items-center gap-2 font-bold text-slate-900">
                  <FileTextIcon size={16} className="text-[var(--ocean-600)]" />
                  <span>SOP Verifikasi Inbound Gudang</span>
                </div>
                <ul className="space-y-1.5 text-[11px] list-disc list-inside text-slate-600">
                  <li>Timbang ulang sampel 10% kemasan untuk cross-check berat bersih.</li>
                  <li>Pastikan suhu beku (-18°C s.d. -40°C) atau kelembapan dry storage (&lt;65% RH) sesuai spesifikasi SKU.</li>
                  <li>Pastikan Surat Jalan fisik diverifikasi dan ditandatangani surveyor.</li>
                </ul>
              </CardContent>
            </Card>
          </div>
        </div>
      </form>
    </div>
  );
}
