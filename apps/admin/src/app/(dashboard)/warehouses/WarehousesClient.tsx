'use client';

import React, { useMemo, useState, useTransition } from 'react';
import Link from 'next/link';
import {
  Badge,
  Button,
  Card,
  CardContent,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Toast,
} from '@fisherytrade/ui';
import {
  AlertCircleIcon,
  CheckIcon,
  CloseIcon,
  EditIcon,
  FilterIcon,
  PackageIcon,
  PlusIcon,
  SearchIcon,
  ShieldCheckIcon,
  TrashIcon,
  WarehouseIcon,
} from '@fisherytrade/ui/icons';
import {
  DEFAULT_STORAGE_TYPES,
  classifyStorageTone,
  matchesStorageFilter,
} from '@fisherytrade/api';
import {
  deleteWarehouseAction,
  toggleWarehouseStatusAction,
  updateWarehouseAction,
} from './actions';
import { WarehouseFormFields, type WarehouseFormValues } from './WarehouseFormFields';
import { inferWarehouseRegion, type WarehouseRegion } from './warehouse-helpers';

export interface WarehouseStockSummary {
  id: string;
  productId: string;
  availableStockKg: number;
  reservedStockKg: number;
}

export interface WarehouseAdminItem {
  id: string;
  code: string;
  name: string;
  city: string;
  province: string;
  address: string | null;
  imageUrl?: string | null;
  images?: string[];
  storageTypes?: string[];
  storageCondition?: string | null;
  capacityKg?: number | null;
  isActive: boolean;
  createdAt: Date | string;
  updatedAt: Date | string;
  stocks?: WarehouseStockSummary[];
  _count?: {
    orderItems: number;
    stockMutations: number;
  };
}

interface WarehousesClientProps {
  initialWarehouses: WarehouseAdminItem[];
  storageTypeOptions?: string[];
}

const EMPTY_FORM: WarehouseFormValues = {
  code: '',
  name: '',
  city: '',
  province: '',
  address: '',
  imageUrl: '',
  images: [],
  storageTypes: [DEFAULT_STORAGE_TYPES[0]],
  storageCondition: '',
  capacityKg: '',
  isActive: true,
};

function getWarehouseTotals(wh: WarehouseAdminItem) {
  const stocks = wh.stocks || [];
  const availableKg = stocks.reduce((sum, s) => sum + (s.availableStockKg || 0), 0);
  const reservedKg = stocks.reduce((sum, s) => sum + (s.reservedStockKg || 0), 0);
  const skuCount = stocks.filter((s) => s.availableStockKg > 0 || s.reservedStockKg > 0).length;
  return { availableKg, reservedKg, skuCount };
}

export function WarehousesClient({
  initialWarehouses,
  storageTypeOptions = [...DEFAULT_STORAGE_TYPES],
}: WarehousesClientProps) {
  const [warehouses, setWarehouses] = useState<WarehouseAdminItem[]>(initialWarehouses);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  const [regionFilter, setRegionFilter] = useState<'ALL' | WarehouseRegion>('ALL');
  const [storageFilter, setStorageFilter] = useState<string>('ALL');

  // Modals & action states
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [selectedWarehouse, setSelectedWarehouse] = useState<WarehouseAdminItem | null>(null);

  const [editForm, setEditForm] = useState<WarehouseFormValues>(EMPTY_FORM);

  const [formError, setFormError] = useState<string | null>(null);
  const [toastState, setToastState] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const existingCodes = useMemo(() => warehouses.map((w) => w.code), [warehouses]);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToastState({ type, message });
    setTimeout(() => setToastState(null), 5500);
  };

  // KPI metrics
  const kpi = useMemo(() => {
    const total = warehouses.length;
    const active = warehouses.filter((w) => w.isActive).length;
    const inactive = total - active;
    const totalAvailableKg = warehouses.reduce(
      (sum, w) => sum + getWarehouseTotals(w).availableKg,
      0
    );
    return { total, active, inactive, totalAvailableKg };
  }, [warehouses]);

  const availableStorageFilters = useMemo(() => {
    const set = new Set<string>([...DEFAULT_STORAGE_TYPES, ...storageTypeOptions]);
    warehouses.forEach((wh) => {
      (wh.storageTypes ?? []).forEach((st) => {
        if (st.trim()) set.add(st.trim());
      });
    });
    return Array.from(set);
  }, [storageTypeOptions, warehouses]);

  // Filtered warehouses
  const filteredWarehouses = useMemo(() => {
    return warehouses.filter((wh) => {
      if (statusFilter === 'ACTIVE' && !wh.isActive) return false;
      if (statusFilter === 'INACTIVE' && wh.isActive) return false;

      if (regionFilter !== 'ALL') {
        const region = inferWarehouseRegion(wh.city, wh.province);
        if (region !== regionFilter) return false;
      }

      if (!matchesStorageFilter(wh.storageTypes, storageFilter)) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matches =
          wh.code.toLowerCase().includes(q) ||
          wh.name.toLowerCase().includes(q) ||
          wh.city.toLowerCase().includes(q) ||
          wh.province.toLowerCase().includes(q) ||
          (wh.address || '').toLowerCase().includes(q);
        if (!matches) return false;
      }

      return true;
    });
  }, [warehouses, statusFilter, regionFilter, storageFilter, searchQuery]);

  const handleOpenEdit = (wh: WarehouseAdminItem) => {
    setSelectedWarehouse(wh);
    setFormError(null);
    const whImages =
      wh.images && wh.images.length > 0
        ? wh.images
        : wh.imageUrl
          ? [wh.imageUrl]
          : [];
    setEditForm({
      code: wh.code,
      name: wh.name,
      city: wh.city,
      province: wh.province,
      address: wh.address || '',
      imageUrl: whImages[0] || '',
      images: whImages,
      storageTypes:
        wh.storageTypes && wh.storageTypes.length > 0
          ? wh.storageTypes
          : [DEFAULT_STORAGE_TYPES[0]],
      storageCondition: wh.storageCondition || '',
      capacityKg: wh.capacityKg && wh.capacityKg > 0 ? String(wh.capacityKg) : '',
      isActive: wh.isActive,
    });
    setIsEditOpen(true);
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedWarehouse) return;
    if (!editForm.code.trim() || !editForm.name.trim() || !editForm.city.trim() || !editForm.province.trim()) {
      setFormError('Kode gudang, nama fasilitas, kota, dan provinsi wajib diisi.');
      return;
    }

    const parsedCap = Number(editForm.capacityKg);
    const capacityKg =
      Number.isFinite(parsedCap) && parsedCap > 0 ? Math.round(parsedCap) : null;

    setFormError(null);
    startTransition(async () => {
      const res = await updateWarehouseAction({
        id: selectedWarehouse.id,
        code: editForm.code,
        name: editForm.name,
        city: editForm.city,
        province: editForm.province,
        address: editForm.address,
        imageUrl: editForm.imageUrl,
        images: editForm.images,
        storageTypes: editForm.storageTypes,
        storageCondition: editForm.storageCondition.trim() || null,
        capacityKg,
        isActive: editForm.isActive,
      });

      if (res.success && res.warehouse) {
        setWarehouses((prev) =>
          prev.map((w) => (w.id === res.warehouse!.id ? (res.warehouse as WarehouseAdminItem) : w))
        );
        setIsEditOpen(false);
        showToast(`Data gudang "${res.warehouse.name}" (${res.warehouse.code}) diperbarui.`);
      } else {
        setFormError(res.error || 'Gagal memperbarui data gudang.');
      }
    });
  };

  const handleToggleStatus = (wh: WarehouseAdminItem) => {
    const nextStatus = !wh.isActive;
    setTogglingId(wh.id);
    startTransition(async () => {
      const res = await toggleWarehouseStatusAction(wh.id, nextStatus);
      setTogglingId(null);
      if (res.success && res.warehouse) {
        setWarehouses((prev) =>
          prev.map((w) => (w.id === res.warehouse!.id ? (res.warehouse as WarehouseAdminItem) : w))
        );
        showToast(
          `Gudang "${wh.name}" (${wh.code}) kini berstatus ${nextStatus ? 'Aktif' : 'Nonaktif'}.`
        );
      } else {
        showToast(res.error || 'Gagal mengubah status gudang.', 'error');
      }
    });
  };

  const handleOpenDelete = (wh: WarehouseAdminItem) => {
    setSelectedWarehouse(wh);
    setFormError(null);
    setIsDeleteOpen(true);
  };

  const handleDeleteConfirm = () => {
    if (!selectedWarehouse) return;
    setFormError(null);
    startTransition(async () => {
      const res = await deleteWarehouseAction(selectedWarehouse.id);
      if (res.success) {
        setWarehouses((prev) => prev.filter((w) => w.id !== selectedWarehouse.id));
        setIsDeleteOpen(false);
        showToast(`Gudang "${selectedWarehouse.name}" (${selectedWarehouse.code}) berhasil dihapus.`);
      } else {
        setFormError(res.error || 'Gagal menghapus data gudang.');
      }
    });
  };

  return (
    <div className="space-y-6 w-full max-w-full">
      {/* Floating Toast Notification */}
      <Toast
        open={!!toastState}
        type={toastState?.type || 'success'}
        title={toastState?.type === 'error' ? 'Operasi Gagal' : 'Manajemen Gudang'}
        message={toastState?.message}
        onClose={() => setToastState(null)}
      />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div className="min-w-0">
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Manajemen Data Gudang
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            Kelola fasilitas gudang, kode hub, dan status operasionalnya.
          </p>
        </div>

        <div className="shrink-0">
          <Link href="/warehouses/new">
            <Button className="bg-[var(--ocean-600)] hover:bg-[var(--ocean-700)] text-white text-xs font-bold min-h-[44px] px-4 rounded-lg shadow-sm gap-1.5">
              <PlusIcon size={16} />
              <span>Tambah Gudang</span>
            </Button>
          </Link>
        </div>
      </div>

      {/* Bento KPI Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <Card className="border-slate-200 shadow-xs">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600">Total Fasilitas Gudang</span>
              <WarehouseIcon size={18} className="text-[var(--ocean-600)]" />
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="font-display text-2xl font-bold text-slate-900 font-mono tabular-nums">
                {kpi.total}
              </span>
              <span className="text-xs font-semibold text-slate-500">hub</span>
            </div>
            <p className="text-[11px] text-slate-500 mt-1">Titik jaringan logistik &amp; penyimpanan</p>
          </CardContent>
        </Card>

        <Card className="border-slate-200 shadow-xs">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600">Gudang Aktif</span>
              <CheckIcon size={18} className="text-emerald-600" />
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="font-display text-2xl font-bold text-emerald-700 font-mono tabular-nums">
                {kpi.active}
              </span>
              <span className="text-xs font-semibold text-slate-500">beroperasi</span>
            </div>
            <p className="text-[11px] text-emerald-700 font-medium mt-1">Siap terima stok &amp; tampil di web</p>
          </CardContent>
        </Card>

        <Card className="border-slate-200 shadow-xs">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600">Gudang Nonaktif</span>
              <ShieldCheckIcon size={18} className="text-slate-400" />
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="font-display text-2xl font-bold text-slate-800 font-mono tabular-nums">
                {kpi.inactive}
              </span>
              <span className="text-xs font-semibold text-slate-500">arsip</span>
            </div>
            <p className="text-[11px] text-slate-500 mt-1">Maintenance / non-operasional</p>
          </CardContent>
        </Card>

        <Card className="border-slate-200 shadow-xs">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600">Total Stok Tersimpan</span>
              <PackageIcon size={18} className="text-[var(--ocean-600)]" />
            </div>
            <div className="mt-2 flex items-baseline gap-1">
              <span className="font-display text-2xl font-bold text-slate-900 font-mono tabular-nums">
                {kpi.totalAvailableKg.toLocaleString('id-ID')}
              </span>
              <span className="text-xs font-semibold text-slate-500">kg</span>
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              ≈ {(kpi.totalAvailableKg / 1000).toLocaleString('id-ID', { maximumFractionDigits: 1 })} Ton siap jual
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Filter & Search Bar */}
      <Card className="border-slate-200 shadow-xs">
        <div className="p-4 sm:p-5 space-y-3">
          <div className="flex flex-col md:flex-row md:items-center gap-3">
            <div className="relative flex-1">
              <SearchIcon
                size={16}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
              />
              <Input
                type="text"
                placeholder="Cari kode gudang, nama fasilitas, kota, provinsi, atau alamat..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 pr-9 text-xs h-10 w-full"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Bersihkan pencarian"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                >
                  <CloseIcon size={14} />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-slate-500 font-semibold flex items-center gap-1">
                <FilterIcon size={14} /> Filter:
              </span>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'ALL' | 'ACTIVE' | 'INACTIVE')}
                aria-label="Filter status gudang"
                className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2 text-slate-700 min-h-[38px]"
              >
                <option value="ALL">Semua Status</option>
                <option value="ACTIVE">Aktif</option>
                <option value="INACTIVE">Nonaktif</option>
              </select>

              <select
                value={regionFilter}
                onChange={(e) => setRegionFilter(e.target.value as 'ALL' | WarehouseRegion)}
                aria-label="Filter wilayah gudang"
                className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2 text-slate-700 min-h-[38px]"
              >
                <option value="ALL">Semua Wilayah</option>
                <option value="BARAT">Wilayah Barat (Sumatera/Jawa)</option>
                <option value="TENGAH">Wilayah Tengah (Bali/Kalimantan/Sulawesi)</option>
                <option value="TIMUR">Wilayah Timur (Maluku/Papua)</option>
              </select>

              {(searchQuery || statusFilter !== 'ALL' || regionFilter !== 'ALL' || storageFilter !== 'ALL') && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setSearchQuery('');
                    setStatusFilter('ALL');
                    setRegionFilter('ALL');
                    setStorageFilter('ALL');
                  }}
                  className="text-xs text-rose-600 hover:text-rose-800 hover:bg-rose-50 h-9 px-2.5"
                >
                  Reset
                </Button>
              )}
            </div>
          </div>

          {/* Storage Type Segmented Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100 text-xs">
            <span className="text-[11px] font-semibold text-slate-500 mr-1">
              Jenis Penyimpanan:
            </span>
            <button
              type="button"
              onClick={() => setStorageFilter('ALL')}
              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                storageFilter === 'ALL'
                  ? 'bg-[var(--ocean-700)] text-white shadow-2xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Semua
            </button>
            {availableStorageFilters.map((st) => {
              const active = storageFilter.toLowerCase() === st.toLowerCase();
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStorageFilter(st)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                    active
                      ? 'bg-[var(--ocean-700)] text-white shadow-2xs'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {st}
                </button>
              );
            })}
          </div>
        </div>
      </Card>

      {/* Warehouse Directory Table */}
      <Card className="border-slate-200 shadow-xs overflow-hidden">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-slate-50/80">
                <TableRow>
                  <TableHead className="w-[115px] text-xs">Kode Hub</TableHead>
                  <TableHead className="text-xs">Nama Fasilitas &amp; Alamat</TableHead>
                  <TableHead className="text-xs">Lokasi &amp; Wilayah</TableHead>
                  <TableHead className="text-right text-xs">SKU &amp; Saldo Stok</TableHead>
                  <TableHead className="text-center text-xs">Status</TableHead>
                  <TableHead className="text-right text-xs w-[250px]">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredWarehouses.length > 0 ? (
                  filteredWarehouses.map((wh) => {
                    const totals = getWarehouseTotals(wh);
                    const region = inferWarehouseRegion(wh.city, wh.province);
                    const hasHistory =
                      totals.availableKg > 0 ||
                      totals.reservedKg > 0 ||
                      (wh._count?.orderItems || 0) > 0 ||
                      (wh._count?.stockMutations || 0) > 0;

                    return (
                      <TableRow key={wh.id} className="hover:bg-slate-50/70">
                        <TableCell className="align-top">
                          <span className="inline-block font-mono font-bold text-xs px-2.5 py-1 rounded bg-[var(--ocean-900)] text-white">
                            {wh.code}
                          </span>
                        </TableCell>

                        <TableCell className="align-top">
                          <div className="flex items-start gap-3">
                            {(wh.images?.[0] || wh.imageUrl) ? (
                              <div className="relative h-10 w-14 shrink-0 overflow-hidden rounded-md border border-slate-200 bg-slate-100">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={wh.images?.[0] || wh.imageUrl || ''}
                                  alt={wh.name}
                                  className="h-full w-full object-cover"
                                />
                                {wh.images && wh.images.length > 1 && (
                                  <span className="absolute bottom-0.5 right-0.5 rounded bg-slate-900/75 px-1 text-[9px] font-bold text-white">
                                    +{wh.images.length - 1}
                                  </span>
                                )}
                              </div>
                            ) : (
                              <div className="flex h-10 w-14 shrink-0 items-center justify-center rounded-md border border-slate-200 bg-slate-50 text-slate-400">
                                <WarehouseIcon size={16} />
                              </div>
                            )}
                            <div className="min-w-0">
                              <div className="text-xs sm:text-sm font-bold text-slate-900">
                                {wh.name}
                              </div>
                              <div className="flex flex-wrap items-center gap-1 mt-1">
                                {(wh.storageTypes && wh.storageTypes.length > 0
                                  ? wh.storageTypes
                                  : [DEFAULT_STORAGE_TYPES[0]]
                                ).map((st) => {
                                  const tone = classifyStorageTone(st);
                                  return (
                                    <span
                                      key={st}
                                      className={`inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-semibold border ${
                                        tone === 'dry'
                                          ? 'bg-amber-50 text-amber-800 border-amber-200'
                                          : tone === 'cold'
                                            ? 'bg-cyan-50 text-cyan-800 border-cyan-200'
                                            : 'bg-slate-100 text-slate-700 border-slate-200'
                                      }`}
                                    >
                                      {st}
                                    </span>
                                  );
                                })}
                                {wh.storageCondition && (
                                  <span className="text-[10px] font-mono text-slate-500">
                                    · {wh.storageCondition}
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-slate-500 mt-1 max-w-md line-clamp-2">
                                {wh.address || 'Alamat detail belum diisi'}
                              </p>
                            </div>
                          </div>
                        </TableCell>

                        <TableCell className="align-top text-xs">
                          <div className="font-semibold text-slate-800">{wh.city}</div>
                          <div className="text-[11px] text-slate-500">{wh.province}</div>
                          <Badge variant="outline" className="mt-1 text-[10px] text-slate-600">
                            Wilayah {region}
                          </Badge>
                        </TableCell>

                        <TableCell className="align-top text-right">
                          <div className="font-mono font-bold text-xs sm:text-sm text-slate-900 tabular-nums">
                            {totals.availableKg.toLocaleString('id-ID')} kg
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            {totals.skuCount} SKU aktif
                            {totals.reservedKg > 0 && (
                              <span className="text-amber-700 font-medium">
                                {' '}
                                · {totals.reservedKg.toLocaleString('id-ID')} kg hold
                              </span>
                            )}
                          </div>
                        </TableCell>

                        <TableCell className="align-top text-center">
                          <Badge variant={wh.isActive ? 'success' : 'secondary'}>
                            {wh.isActive ? 'Aktif' : 'Nonaktif'}
                          </Badge>
                        </TableCell>

                        <TableCell className="align-top text-right">
                          <div className="flex items-center justify-end gap-1.5 flex-wrap">
                            <Link href={`/stocks/new?warehouseId=${wh.id}`}>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="h-8 text-[11px] font-semibold border-slate-200 text-[var(--ocean-700)] hover:bg-[var(--ocean-50)]"
                                title="Catat stok masuk ke gudang ini"
                              >
                                + Stok
                              </Button>
                            </Link>

                            <Link href={`/warehouses/${wh.id}/edit`}>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="h-8 text-[11px] font-semibold border-slate-200 text-slate-700 hover:bg-slate-100 gap-1"
                                title="Edit data gudang"
                              >
                                <EditIcon size={13} />
                                <span>Edit</span>
                              </Button>
                            </Link>

                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              disabled={isPending && togglingId === wh.id}
                              onClick={() => handleToggleStatus(wh)}
                              className={`h-8 text-[11px] font-semibold border-slate-200 ${
                                wh.isActive
                                  ? 'text-amber-700 hover:bg-amber-50'
                                  : 'text-emerald-700 hover:bg-emerald-50'
                              }`}
                            >
                              {wh.isActive ? 'Nonaktifkan' : 'Aktifkan'}
                            </Button>

                            <button
                              type="button"
                              onClick={() => handleOpenDelete(wh)}
                              aria-label={`Hapus gudang ${wh.name}`}
                              title={
                                hasHistory
                                  ? 'Gudang dengan stok atau riwayat transaksi disarankan dinonaktifkan'
                                  : 'Hapus gudang'
                              }
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-400 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 transition-colors"
                            >
                              <TrashIcon size={14} />
                            </button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })
                ) : (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-12 px-4">
                      <AlertCircleIcon size={34} className="mx-auto text-slate-400 mb-2" />
                      <h3 className="text-sm font-bold text-slate-800">
                        {warehouses.length === 0
                          ? 'Belum ada data gudang terdaftar'
                          : 'Tidak ada gudang yang cocok dengan filter'}
                      </h3>
                      <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                        {warehouses.length === 0
                          ? 'Tambahkan fasilitas cold storage pertama Anda agar stok ikan dan lokasi pengiriman dapat dikelola.'
                          : 'Sesuaikan kata kunci pencarian atau reset filter untuk melihat semua gudang.'}
                      </p>
                      {warehouses.length === 0 && (
                        <div className="mt-4">
                          <Link href="/warehouses/new">
                            <Button className="bg-[var(--ocean-600)] hover:bg-[var(--ocean-700)] text-white text-xs font-bold gap-1.5">
                              <PlusIcon size={15} />
                              <span>Tambah Gudang Pertama</span>
                            </Button>
                          </Link>
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Edit Warehouse Modal */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-slate-900">
              <EditIcon size={18} className="text-[var(--ocean-600)]" />
              <span>Edit Data Gudang ({selectedWarehouse?.code})</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-600">
              Perbarui identitas fasilitas, alamat pelabuhan, atau status aktif gudang.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleEditSubmit} className="space-y-4 pt-2">
            {formError && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                {formError}
              </div>
            )}

            <WarehouseFormFields
              values={editForm}
              onChange={setEditForm}
              existingCodes={existingCodes.filter((c) => c !== selectedWarehouse?.code)}
              storageTypeOptions={storageTypeOptions}
              idPrefix="edit-wh"
            />

            <DialogFooter className="gap-2 sm:gap-0 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsEditOpen(false)}
                className="text-xs min-h-[42px]"
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={isPending}
                className="bg-[var(--ocean-600)] hover:bg-[var(--ocean-700)] text-white text-xs font-bold min-h-[42px] gap-1.5"
              >
                <CheckIcon size={15} />
                <span>{isPending ? 'Menyimpan...' : 'Simpan Perubahan'}</span>
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Modal */}
      <Dialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-rose-700">
              <TrashIcon size={18} />
              <span>Hapus Gudang Permanen</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-600">
              Anda yakin ingin menghapus fasilitas{' '}
              <strong className="text-slate-900">
                {selectedWarehouse?.name} ({selectedWarehouse?.code})
              </strong>
              ? Tindakan ini tidak dapat dibatalkan.
            </DialogDescription>
          </DialogHeader>

          {formError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
              {formError}
            </div>
          )}

          <DialogFooter className="gap-2 sm:gap-0 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsDeleteOpen(false)}
              className="text-xs min-h-[42px]"
            >
              Batal
            </Button>
            <Button
              type="button"
              disabled={isPending}
              onClick={handleDeleteConfirm}
              className="bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold min-h-[42px]"
            >
              {isPending ? 'Menghapus...' : 'Ya, Hapus Gudang'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
