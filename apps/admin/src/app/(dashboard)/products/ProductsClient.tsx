'use client';

import React, { useState, useMemo, useEffect, useTransition } from 'react';
import Link from 'next/link';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Badge,
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  Toast,
} from '@fisherytrade/ui';
import {
  PlusIcon,
  SearchIcon,
  FilterIcon,
  CheckIcon,
  ChevronRightIcon,
  AlertCircleIcon,
  CloseIcon,
  EditIcon,
  FileTextIcon,
  TrashIcon,
  WarehouseIcon,
  ShieldCheckIcon,
} from '@fisherytrade/ui/icons';
import {
  ManageProductOptionsModal,
  type ProductOptionItem,
} from './ManageProductOptionsModal';
import { EditProductModal } from './EditProductModal';
import { deleteProductAction, toggleProductStatusAction } from './actions';

function SettingsIcon({ size = 15, className = '' }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

export interface ProductItem {
  id: string;
  sku: string;
  slug?: string;
  nameId: string;
  nameEn: string;
  species: string;
  scientificName?: string | null;
  form: string;
  grade?: string | null;
  packaging: string;
  minOrderKg: number;
  refPriceIdr: number;
  refPriceUsd?: number | null;
  descriptionId?: string | null;
  descriptionEn?: string | null;
  isActive: boolean;
  stocks?: any[];
  images?: string[];
  _count?: {
    orderItems: number;
    stockMutations: number;
  };
}

export function ProductsClient({
  initialProducts,
  initialOptions = [],
}: {
  initialProducts: ProductItem[];
  initialOptions?: ProductOptionItem[];
}) {
  const [products, setProducts] = useState<ProductItem[]>(initialProducts);
  const [options, setOptions] = useState<ProductOptionItem[]>(initialOptions);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [speciesFilter, setSpeciesFilter] = useState<string>('all');

  // Toggle inspector visibility on desktop for ultra-wide view
  const [showInspector, setShowInspector] = useState(true);

  // Selected product for Live Spec Inspector (Default to first product)
  const [selectedProduct, setSelectedProduct] = useState<ProductItem | null>(() => {
    return initialProducts && initialProducts.length > 0 ? initialProducts[0] : null;
  });

  // Modal & action states
  const [isManageOptionsOpen, setIsManageOptionsOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductItem | null>(null);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [deletingProduct, setDeletingProduct] = useState<ProductItem | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const [toastState, setToastState] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToastState({ type, message });
    setTimeout(() => setToastState(null), 4500);
  };

  // Unique species list for dropdown
  const speciesList = useMemo(() => {
    const set = new Set(products.map((p) => p.species).filter(Boolean));
    return Array.from(set);
  }, [products]);

  // Filtered products
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      // Search text
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchSku = p.sku.toLowerCase().includes(q);
        const matchNameId = p.nameId.toLowerCase().includes(q);
        const matchNameEn = p.nameEn.toLowerCase().includes(q);
        const matchSpecies = p.species.toLowerCase().includes(q);
        if (!matchSku && !matchNameId && !matchNameEn && !matchSpecies) {
          return false;
        }
      }

      // Status
      if (statusFilter === 'active' && !p.isActive) return false;
      if (statusFilter === 'inactive' && p.isActive) return false;

      // Species
      if (speciesFilter !== 'all' && p.species !== speciesFilter) return false;

      return true;
    });
  }, [products, searchQuery, statusFilter, speciesFilter]);

  // Keep selectedProduct in sync or fallback to first filtered item
  useEffect(() => {
    if (selectedProduct) {
      const exists = products.find((p) => p.id === selectedProduct.id);
      if (exists) {
        setSelectedProduct(exists);
        return;
      }
    }
    if (filteredProducts.length > 0) {
      setSelectedProduct(filteredProducts[0]);
    } else {
      setSelectedProduct(null);
    }
  }, [products, filteredProducts]);

  // Consolidated Telemetry
  const totalCount = products.length;

  const handleToggleStatus = (product: ProductItem) => {
    const nextState = !product.isActive;
    setTogglingId(product.id);
    startTransition(async () => {
      const res = await toggleProductStatusAction(product.id, nextState);
      setTogglingId(null);
      if (!res.success) {
        showToast(res.error, 'error');
        return;
      }
      const updated = res.product as ProductItem;
      setProducts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      if (selectedProduct?.id === updated.id) {
        setSelectedProduct(updated);
      }
      showToast(
        `Komoditas "${updated.nameId}" ${updated.isActive ? 'diaktifkan' : 'dinonaktifkan'}.`
      );
    });
  };

  const handleOpenEdit = (product: ProductItem) => {
    setEditingProduct(product);
    setIsEditOpen(true);
  };

  const handleEditSuccess = (updated: ProductItem) => {
    setProducts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    if (selectedProduct?.id === updated.id) {
      setSelectedProduct(updated);
    }
    showToast(`Data produk "${updated.nameId}" berhasil diperbarui.`);
  };

  const handleOpenDelete = (product: ProductItem) => {
    setDeletingProduct(product);
    setDeleteError(null);
    setIsDeleteOpen(true);
  };

  const handleDeleteConfirm = () => {
    if (!deletingProduct) return;
    setDeleteError(null);
    startTransition(async () => {
      const res = await deleteProductAction(deletingProduct.id);
      if (!res.success) {
        setDeleteError(res.error);
        return;
      }
      const deletedName = deletingProduct.nameId;
      setProducts((prev) => prev.filter((p) => p.id !== deletingProduct.id));
      setIsDeleteOpen(false);
      setDeletingProduct(null);
      showToast(`Produk "${deletedName}" telah dihapus permanen.`);
    });
  };

  const handleCopySpec = (product: ProductItem) => {
    const text = `[SPESIFIKASI EKSPOR]
SKU: ${product.sku}
Komoditas: ${product.nameId} (${product.species})
Olahan: ${product.form} (${product.grade || 'Grade A'})
Kemasan: ${product.packaging}
MOQ: ${product.minOrderKg.toLocaleString('id-ID')} kg
Harga FOB: Rp ${product.refPriceIdr.toLocaleString('id-ID')} / kg
Rantai Dingin: -18°C s/d -22°C`;
    navigator.clipboard?.writeText(text);
    showToast(`Spesifikasi "${product.sku}" berhasil disalin.`);
  };

  return (
    <div className="space-y-4 w-full max-w-full">
      {/* Floating Toast Notification (Zero Layout Shift) */}
      <Toast
        open={!!toastState}
        type={toastState?.type || 'success'}
        message={toastState?.message || null}
        onClose={() => setToastState(null)}
      />

      {/* Header & Primary CTA */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div className="min-w-0">
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Katalog Produk
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            Kelola spesifikasi komoditas, harga acuan, dan status tayang produk.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Link href="/products/new">
            <Button className="bg-[var(--ocean-600)] hover:bg-[var(--ocean-700)] text-white text-xs font-bold min-h-[44px] px-4 rounded-lg shadow-xs flex items-center justify-center gap-1.5 shrink-0 transition-transform active:scale-[0.98]">
              <PlusIcon size={16} />
              <span>Tambah Produk</span>
            </Button>
          </Link>
          <Button
            type="button"
            variant="outline"
            onClick={() => setIsManageOptionsOpen(true)}
            className="text-xs min-h-[44px] px-3.5 border-slate-200 text-slate-700 hover:bg-slate-50 flex items-center gap-1.5 shrink-0 font-semibold"
            title="Kelola Pilihan Bentuk Olahan & Mutu/Grade Standar"
          >
            <SettingsIcon size={14} />
            <span>Olahan &amp; Grade</span>
          </Button>
        </div>

        {/* Modal Kelola Opsi Olahan & Grade (Co-located in Products) */}
        <ManageProductOptionsModal
          open={isManageOptionsOpen}
          onOpenChange={setIsManageOptionsOpen}
          initialOptions={options}
          onOptionsChange={setOptions}
        />
      </div>

      {/* Spacious Workstation: Master Table (flex-1) + Live Inspector (compact 350px) */}
      <div className="flex flex-col xl:flex-row items-start gap-5 w-full">
        {/* Left Column: Master Table (Gets maximum width and space) */}
        <div className="flex-1 min-w-0 w-full space-y-3">
          <Card className="border-slate-200 bg-white shadow-xs rounded-xl overflow-hidden">
            {/* Table Toolbar (Spacious & Clean like Image 2) */}
            <div className="p-3.5 sm:p-4 border-b border-slate-200 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md min-w-[220px]">
                <SearchIcon size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                <Input
                  type="text"
                  placeholder="Cari nama komoditas, SKU, atau spesies..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-8 text-xs h-9 w-full bg-white"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                    aria-label="Hapus pencarian"
                  >
                    <CloseIcon size={12} />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2.5">
                <span className="text-xs text-slate-500 hidden sm:inline">
                  Menampilkan <strong className="text-slate-900">{filteredProducts.length} dari {totalCount}</strong> komoditas aktif
                </span>

                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as any)}
                  className="h-9 px-2.5 py-1 text-xs border border-slate-200 rounded-md bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-[var(--ocean-600)]"
                  aria-label="Filter status komoditas"
                >
                  <option value="all">Semua Status</option>
                  <option value="active">Aktif Saja</option>
                  <option value="inactive">Non-Aktif Saja</option>
                </select>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowInspector(!showInspector)}
                  className="h-9 px-3 text-xs hidden xl:flex items-center gap-1.5 text-slate-700 hover:text-slate-900"
                >
                  <span>{showInspector ? 'Sembunyikan Panel' : 'Buka Panel'}</span>
                </Button>
              </div>
            </div>

            {/* Table (5 Natural Columns, Zero Cramping, Full Width) */}
            <CardContent className="p-0">
              <div className="overflow-x-auto w-full">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-slate-50/80">
                      <TableHead className="font-semibold text-slate-700 text-xs py-3 px-4 w-[130px]">
                        SKU
                      </TableHead>
                      <TableHead className="font-semibold text-slate-700 text-xs py-3 px-4 min-w-[200px]">
                        Komoditas (ID / Latin)
                      </TableHead>
                      <TableHead className="font-semibold text-slate-700 text-xs py-3 px-4 min-w-[160px]">
                        Bentuk Olahan
                      </TableHead>
                      <TableHead className="font-semibold text-slate-700 text-xs py-3 px-4 text-right w-[100px]">
                        MOQ
                      </TableHead>
                      <TableHead className="font-semibold text-slate-700 text-xs py-3 px-4 text-right min-w-[120px]">
                        Harga Acuan
                      </TableHead>
                      <TableHead className="font-semibold text-slate-700 text-xs py-3 px-4 text-right w-[100px]">
                        Aksi
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredProducts.length > 0 ? (
                      filteredProducts.map((p) => {
                        const isSelected = selectedProduct?.id === p.id;
                        return (
                          <TableRow
                            key={p.id}
                            onClick={() => {
                              setSelectedProduct(p);
                              if (!showInspector) setShowInspector(true);
                            }}
                            className={`cursor-pointer transition-colors ${
                              isSelected
                                ? 'bg-teal-50/50 hover:bg-teal-50/70 border-l-4 border-l-[var(--ocean-600)]'
                                : 'hover:bg-slate-50/80'
                            } ${!p.isActive ? 'opacity-65' : ''}`}
                          >
                            <TableCell className="font-mono font-bold text-[var(--ocean-900)] text-xs px-4 py-3.5 whitespace-nowrap">
                              {p.sku}
                            </TableCell>
                            <TableCell className="px-4 py-3.5">
                              <div className="flex items-center gap-1.5">
                                <span className="font-semibold text-slate-900 text-xs leading-snug">
                                  {p.nameId}
                                </span>
                                {!p.isActive && (
                                  <Badge variant="outline" className="text-[10px] text-slate-500">
                                    Nonaktif
                                  </Badge>
                                )}
                              </div>
                              <span className="block text-[11px] text-slate-600 font-normal italic mt-0.5">
                                {p.species}
                              </span>
                            </TableCell>
                            <TableCell className="text-xs text-slate-700 px-4 py-3.5">
                              <span>{p.form}</span>
                              {p.grade && (
                                <Badge variant="secondary" className="text-[10px] ml-1.5 font-medium whitespace-nowrap">
                                  {p.grade}
                                </Badge>
                              )}
                            </TableCell>
                            <TableCell className="text-right text-xs font-semibold tabular-nums text-slate-800 px-4 py-3.5 whitespace-nowrap">
                              {p.minOrderKg.toLocaleString('id-ID')} kg
                            </TableCell>
                            <TableCell className="text-right font-bold tabular-nums text-[var(--ocean-600)] text-xs px-4 py-3.5 whitespace-nowrap">
                              Rp {p.refPriceIdr.toLocaleString('id-ID')}
                            </TableCell>
                            <TableCell
                              className="px-4 py-3.5 text-right whitespace-nowrap"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <div className="inline-flex items-center justify-end gap-1.5">
                                <Link
                                  href={`/products/${p.id}/edit`}
                                  aria-label={`Edit produk ${p.nameId}`}
                                  title="Edit produk"
                                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-[var(--ocean-700)] transition-colors"
                                >
                                  <EditIcon size={14} />
                                </Link>
                                <button
                                  type="button"
                                  onClick={() => handleOpenDelete(p)}
                                  aria-label={`Hapus produk ${p.nameId}`}
                                  title="Hapus produk"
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
                        <TableCell colSpan={6} className="text-center py-12 text-slate-500">
                          <div className="flex flex-col items-center justify-center space-y-2">
                            <AlertCircleIcon size={32} className="text-slate-300" />
                            <span className="text-xs font-semibold text-slate-700">
                              Tidak ada komoditas yang cocok dengan kriteria pencarian.
                            </span>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setSearchQuery('');
                                setStatusFilter('all');
                                setSpeciesFilter('all');
                              }}
                              className="mt-1 text-xs"
                            >
                              Reset Filter
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>

              {/* Mobile Table Scroll Helper Hint */}
              <div className="xl:hidden px-4 py-2.5 bg-slate-50 border-t border-slate-100 text-[11px] text-slate-500 flex items-center justify-between">
                <span>Klik baris untuk membuka rincian spesifikasi teknis</span>
                <span className="font-bold text-slate-700">↓</span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Live Spec Inspector (Fixed Optimal Width 350px, Collapsible) */}
        {showInspector && (
          <div className="w-full xl:w-[350px] 2xl:w-[380px] shrink-0 xl:sticky xl:top-4 space-y-3">
            {selectedProduct ? (
              <Card className="border-slate-300 bg-white shadow-xs rounded-xl overflow-hidden">
                {selectedProduct.images && selectedProduct.images.length > 0 && (
                  <div className="relative aspect-[4/3] w-full bg-slate-100 overflow-hidden border-b border-slate-200">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={selectedProduct.images[0]}
                      alt={selectedProduct.nameId}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute top-2 left-2">
                      <Badge className="bg-emerald-600 text-white text-[10px] font-bold shadow-xs">
                        {selectedProduct.images.length} Foto
                      </Badge>
                    </div>
                  </div>
                )}
                <CardHeader className="p-4 sm:p-5 pb-3 border-b border-slate-100">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-[var(--ocean-700)] bg-[var(--ocean-50)] px-2 py-0.5 rounded">
                      {selectedProduct.sku}
                    </span>
                    <Badge
                      variant={selectedProduct.isActive ? 'success' : 'outline'}
                      className="text-[10px]"
                    >
                      {selectedProduct.isActive ? '● Siap Ekspor' : '● Non-Aktif'}
                    </Badge>
                  </div>
                  <div className="mt-2">
                    <h2 className="text-base font-bold text-slate-900 leading-snug">
                      {selectedProduct.nameId}
                    </h2>
                    <p className="text-xs text-slate-600 italic mt-0.5">
                      {selectedProduct.nameEn} ({selectedProduct.species})
                    </p>
                  </div>
                </CardHeader>

                <CardContent className="p-4 sm:p-5 space-y-3.5 text-xs">
                  {/* Block 1: Mutu & Olahan */}
                  <div className="p-3 bg-slate-50 rounded-lg border border-slate-200/70 space-y-2">
                    <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                      Spesifikasi Mutu Organoleptik
                    </div>
                    <div className="space-y-1.5 text-xs">
                      <div className="flex justify-between">
                        <span className="text-slate-500">Bentuk Olahan:</span>
                        <span className="font-semibold text-slate-800 text-right">{selectedProduct.form}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Grade Mutu:</span>
                        <span className="font-semibold text-slate-800">{selectedProduct.grade || 'Grade A'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Glazing Rate:</span>
                        <span className="font-semibold text-slate-800 font-mono">10% Net Weight</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Kalibrasi Ukuran:</span>
                        <span className="font-semibold text-slate-800 font-mono">Standar Ekspor</span>
                      </div>
                    </div>
                  </div>

                  {/* Block 2: Cold Chain & Packing */}
                  <div className="p-3 bg-slate-50 rounded-lg border border-slate-200/70 space-y-2">
                    <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                      Cold-Chain & Standar Kemasan
                    </div>
                    <div className="space-y-1.5 text-xs">
                      <div className="flex justify-between items-center">
                        <span className="text-slate-500">Suhu Cold Storage:</span>
                        <span className="font-bold font-mono text-slate-800">-18°C s/d -22°C</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-slate-500">Tipe Pembekuan:</span>
                        <span className="font-medium text-slate-800">Air Blast Frozen (ABF)</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-slate-500">Kemasan Master:</span>
                        <span className="font-medium text-slate-800 text-right">{selectedProduct.packaging}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-slate-500">Harmonized Code:</span>
                        <span className="font-mono font-semibold text-slate-700">HS 0307.52.00</span>
                      </div>
                    </div>
                  </div>

                  {/* Block 3: Container Commercial Calculation */}
                  <div className="p-3.5 bg-teal-50/60 rounded-lg border border-teal-200 space-y-1.5">
                    <div className="flex justify-between items-center text-[10px] font-bold text-teal-800 uppercase tracking-wider">
                      <span>Simulasi 1x20' FCL Reefer</span>
                      <span>14.000 kg</span>
                    </div>
                    <div className="flex justify-between items-baseline pt-0.5">
                      <span className="text-xs text-teal-900 font-medium">Nilai Muatan Kontainer:</span>
                      <span className="text-sm font-bold font-mono text-[var(--ocean-700)]">
                        Rp {(selectedProduct.refPriceIdr * 14000).toLocaleString('id-ID')}
                      </span>
                    </div>
                    <div className="text-[10px] text-teal-700 font-mono">
                      Estimasi Ekspor: ~${Math.round((selectedProduct.refPriceIdr * 14000) / 15800).toLocaleString('en-US')} USD (FOB)
                    </div>
                  </div>

                  {/* Inspector Actions */}
                  <div className="pt-2 space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      <Link href={`/products/${selectedProduct.id}/edit`} className="w-full">
                        <Button
                          type="button"
                          variant="outline"
                          className="w-full text-xs min-h-[38px] flex items-center justify-center gap-1.5 font-semibold"
                        >
                          <EditIcon size={13} />
                          <span>Edit Produk</span>
                        </Button>
                      </Link>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => handleCopySpec(selectedProduct)}
                        className="text-xs min-h-[38px] flex items-center justify-center gap-1.5"
                      >
                        <FileTextIcon size={13} />
                        <span>Salin Spec</span>
                      </Button>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <Button
                        type="button"
                        variant={selectedProduct.isActive ? 'outline' : 'default'}
                        disabled={isPending && togglingId === selectedProduct.id}
                        onClick={() => handleToggleStatus(selectedProduct)}
                        className={`text-xs min-h-[38px] font-semibold ${
                          selectedProduct.isActive
                            ? 'border-amber-300 text-amber-700 hover:bg-amber-50'
                            : 'bg-emerald-600 text-white hover:bg-emerald-700'
                        }`}
                      >
                        {isPending && togglingId === selectedProduct.id
                          ? 'Menyimpan...'
                          : selectedProduct.isActive
                            ? 'Non-aktifkan'
                            : 'Aktifkan'}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => handleOpenDelete(selectedProduct)}
                        className="text-xs min-h-[38px] border-rose-200 text-rose-600 hover:bg-rose-50 font-semibold flex items-center justify-center gap-1.5"
                      >
                        <TrashIcon size={13} />
                        <span>Hapus</span>
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card className="border-slate-200 bg-white shadow-xs rounded-xl p-8 text-center text-slate-500">
                <AlertCircleIcon size={32} className="mx-auto text-slate-300 mb-2" />
                <p className="text-xs font-semibold text-slate-700">Pilih komoditas untuk inspeksi</p>
                <p className="text-[11px] text-slate-500 mt-1">
                  Klik salah satu baris di tabel sebelah kiri untuk menampilkan rincian teknis.
                </p>
              </Card>
            )}
          </div>
        )}
      </div>

      {/* Edit Product Modal */}
      <EditProductModal
        open={isEditOpen}
        onOpenChange={setIsEditOpen}
        product={editingProduct}
        options={options}
        onSuccess={handleEditSuccess}
      />

      {/* Delete Confirmation Modal */}
      <Dialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-rose-700">
              <TrashIcon size={18} />
              <span>Hapus Produk Permanen</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-600">
              Anda yakin ingin menghapus komoditas{' '}
              <strong className="text-slate-900">
                {deletingProduct?.nameId} ({deletingProduct?.sku})
              </strong>
              ? Tindakan ini tidak dapat dibatalkan.
            </DialogDescription>
          </DialogHeader>

          {deleteError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
              {deleteError}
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
              {isPending ? 'Menghapus...' : 'Ya, Hapus Produk'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
