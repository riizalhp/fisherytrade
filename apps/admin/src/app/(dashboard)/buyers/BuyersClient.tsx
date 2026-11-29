'use client';

import React, { useState, useMemo, useTransition } from 'react';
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
  Input,
  Label,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  Toast,
} from '@fisherytrade/ui';
import {
  UserIcon,
  PlusIcon,
  EditIcon,
  TrashIcon,
  EyeIcon,
  SearchIcon,
  FilterIcon,
  CheckIcon,
  CloseIcon,
  AlertCircleIcon,
  ShieldCheckIcon,
  FileTextIcon,
} from '@fisherytrade/ui/icons';
import {
  updateBuyerAction,
  deleteBuyerAction,
  UpdateBuyerInput,
} from './actions';

export interface BuyerOrder {
  id: string;
  orderNumber?: string;
  totalAmount: number;
  status: string;
  createdAt?: Date | string;
}

export interface BuyerUser {
  id: string;
  name?: string | null;
  email: string;
  role?: string;
  orders?: BuyerOrder[];
}

export interface BuyerItem {
  id: string;
  name: string;
  country: string;
  address?: string | null;
  phone?: string | null;
  businessType?: string | null;
  createdAt?: Date | string;
  updatedAt?: Date | string;
  users?: BuyerUser[];
}

interface BuyersClientProps {
  initialBuyers: BuyerItem[];
}

const COMMON_COUNTRIES = [
  { code: 'ID', label: 'Indonesia (ID)' },
  { code: 'JP', label: 'Jepang (JP)' },
  { code: 'US', label: 'Amerika Serikat (US)' },
  { code: 'CN', label: 'Tiongkok (CN)' },
  { code: 'SG', label: 'Singapura (SG)' },
  { code: 'MY', label: 'Malaysia (MY)' },
  { code: 'AU', label: 'Australia (AU)' },
  { code: 'KR', label: 'Korea Selatan (KR)' },
  { code: 'TH', label: 'Thailand (TH)' },
  { code: 'VN', label: 'Vietnam (VN)' },
  { code: 'TW', label: 'Taiwan (TW)' },
  { code: 'EU', label: 'Uni Eropa (EU)' },
];

const COMMON_BUSINESS_TYPES = [
  'Importer & Seafood Distributor',
  'Wholesaler',
  'Seafood Processor / Caning',
  'Restaurant / Hotel Chain',
  'Supermarket / Retailer',
  'Trading Company',
  'Importir',
];

export function BuyersClient({ initialBuyers }: BuyersClientProps) {
  const [buyers, setBuyers] = useState<BuyerItem[]>(initialBuyers);
  const [searchQuery, setSearchQuery] = useState('');
  const [countryFilter, setCountryFilter] = useState('ALL');
  const [businessTypeFilter, setBusinessTypeFilter] = useState('ALL');

  // Modals state
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  // Active item for modal interactions
  const [selectedBuyer, setSelectedBuyer] = useState<BuyerItem | null>(null);

  // Form states
  const [editForm, setEditForm] = useState<UpdateBuyerInput>({
    id: '',
    name: '',
    country: 'ID',
    businessType: '',
    address: '',
    phone: '',
    contactName: '',
    contactEmail: '',
  });

  // Action / Feedback states
  const [isPending, startTransition] = useTransition();
  const [formError, setFormError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => {
      setToastMessage(null);
    }, 4500);
  };

  // Filtered Buyers list
  const filteredBuyers = useMemo(() => {
    return buyers.filter((buyer) => {
      // Filter country
      if (countryFilter !== 'ALL' && buyer.country.toUpperCase() !== countryFilter) {
        return false;
      }

      // Filter business type
      if (
        businessTypeFilter !== 'ALL' &&
        buyer.businessType?.toLowerCase() !== businessTypeFilter.toLowerCase()
      ) {
        return false;
      }

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const rep = buyer.users?.[0];
        const matchName = buyer.name.toLowerCase().includes(q);
        const matchCountry = buyer.country.toLowerCase().includes(q);
        const matchBusiness = buyer.businessType?.toLowerCase().includes(q);
        const matchPhone = buyer.phone?.toLowerCase().includes(q);
        const matchAddress = buyer.address?.toLowerCase().includes(q);
        const matchRepName = rep?.name?.toLowerCase().includes(q);
        const matchRepEmail = rep?.email?.toLowerCase().includes(q);

        return (
          matchName ||
          matchCountry ||
          matchBusiness ||
          matchPhone ||
          matchAddress ||
          matchRepName ||
          matchRepEmail
        );
      }

      return true;
    });
  }, [buyers, countryFilter, businessTypeFilter, searchQuery]);

  // Telemetry Aggregates
  const totalBuyers = buyers.length;
  const uniqueCountries = useMemo(
    () => new Set(buyers.map((b) => b.country.toUpperCase())).size,
    [buyers]
  );
  const totalOrdersCount = useMemo(() => {
    return buyers.reduce((acc, b) => {
      const orders = b.users?.reduce((uAcc, u) => uAcc + (u.orders?.length || 0), 0) || 0;
      return acc + orders;
    }, 0);
  }, [buyers]);
  const totalRevenueIdr = useMemo(() => {
    return buyers.reduce((acc, b) => {
      const buyerSum =
        b.users?.reduce((uAcc, u) => {
          return uAcc + (u.orders?.reduce((oAcc, o) => oAcc + (o.totalAmount || 0), 0) || 0);
        }, 0) || 0;
      return acc + buyerSum;
    }, 0);
  }, [buyers]);

  // Country Options from present data
  const availableCountries = useMemo(() => {
    const set = new Set(buyers.map((b) => b.country.toUpperCase()));
    return Array.from(set);
  }, [buyers]);

  // Business Type Options from present data
  const availableBusinessTypes = useMemo(() => {
    const set = new Set(buyers.map((b) => b.businessType).filter(Boolean) as string[]);
    return Array.from(set);
  }, [buyers]);

  // Handlers
  const handleOpenEdit = (buyer: BuyerItem) => {
    setSelectedBuyer(buyer);
    setFormError(null);
    const rep = buyer.users?.[0];
    setEditForm({
      id: buyer.id,
      name: buyer.name,
      country: buyer.country,
      businessType: buyer.businessType || '',
      address: buyer.address || '',
      phone: buyer.phone || '',
      contactName: rep?.name || '',
      contactEmail: rep?.email || '',
    });
    setIsEditOpen(true);
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editForm.name?.trim()) {
      setFormError('Nama perusahaan wajib diisi.');
      return;
    }

    setFormError(null);
    startTransition(async () => {
      const res = await updateBuyerAction(editForm);
      if (res.success && res.buyer) {
        setBuyers((prev) =>
          prev.map((b) => (b.id === res.buyer!.id ? (res.buyer as BuyerItem) : b))
        );
        setIsEditOpen(false);
        showToast(`Data buyer "${res.buyer.name}" berhasil diperbarui.`);
      } else {
        setFormError(res.error || 'Gagal memperbarui data buyer.');
      }
    });
  };

  const handleOpenDetail = (buyer: BuyerItem) => {
    setSelectedBuyer(buyer);
    setIsDetailOpen(true);
  };

  const handleOpenDelete = (buyer: BuyerItem) => {
    setSelectedBuyer(buyer);
    setIsDeleteOpen(true);
  };

  const handleDeleteConfirm = () => {
    if (!selectedBuyer) return;

    startTransition(async () => {
      const res = await deleteBuyerAction(selectedBuyer.id);
      if (res.success) {
        setBuyers((prev) => prev.filter((b) => b.id !== selectedBuyer.id));
        setIsDeleteOpen(false);
        showToast(`Perusahaan "${selectedBuyer.name}" berhasil dihapus dari sistem.`);
        setSelectedBuyer(null);
      } else {
        showToast(res.error || 'Gagal menghapus data buyer.', 'error');
      }
    });
  };

  return (
    <div className="space-y-6">
      {/* Floating Toast Notification (Zero Layout Shift) */}
      <Toast
        open={!!toastMessage}
        type={toastMessage?.type || 'success'}
        message={toastMessage?.text}
        onClose={() => setToastMessage(null)}
      />

      {/* Top Header & Primary Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div className="min-w-0">
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Direktori Buyer
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            Kelola data perusahaan buyer, kontak PIC, dan riwayat order.
          </p>
        </div>

        <div className="shrink-0">
          <Link href="/buyers/new">
            <Button
              className="bg-[var(--ocean-600)] hover:bg-[var(--ocean-700)] text-white font-bold text-xs min-h-[44px] px-4 rounded-lg shadow-sm gap-1.5"
            >
              <PlusIcon size={16} />
              <span>Tambah Buyer</span>
            </Button>
          </Link>
        </div>
      </div>

      {/* Metric Telemetry Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="border-slate-200 shadow-xs">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                Total Perusahaan
              </span>
              <div className="p-2 bg-[var(--ocean-50)] rounded-lg text-[var(--ocean-600)]">
                <UserIcon size={18} />
              </div>
            </div>
            <div className="mt-2 text-2xl font-bold text-slate-900 font-display">
              {totalBuyers}
            </div>
            <p className="text-[11px] text-slate-500 mt-1">Perusahaan buyer aktif</p>
          </CardContent>
        </Card>

        <Card className="border-slate-200 shadow-xs">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                Negara Mitra
              </span>
              <div className="p-2 bg-emerald-50 rounded-lg text-emerald-600">
                <ShieldCheckIcon size={18} />
              </div>
            </div>
            <div className="mt-2 text-2xl font-bold text-slate-900 font-display">
              {uniqueCountries}
            </div>
            <p className="text-[11px] text-slate-500 mt-1">Negara tujuan ekspor</p>
          </CardContent>
        </Card>

        <Card className="border-slate-200 shadow-xs">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                Total Pesanan
              </span>
              <div className="p-2 bg-blue-50 rounded-lg text-blue-600">
                <FileTextIcon size={18} />
              </div>
            </div>
            <div className="mt-2 text-2xl font-bold text-slate-900 font-display">
              {totalOrdersCount}
            </div>
            <p className="text-[11px] text-slate-500 mt-1">Akumulasi seluruh PO</p>
          </CardContent>
        </Card>

        <Card className="border-slate-200 shadow-xs">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                Nilai Transaksi
              </span>
              <div className="p-2 bg-amber-50 rounded-lg text-amber-600">
                <ShieldCheckIcon size={18} />
              </div>
            </div>
            <div className="mt-2 text-xl font-bold text-slate-900 font-display truncate">
              Rp {totalRevenueIdr.toLocaleString('id-ID')}
            </div>
            <p className="text-[11px] text-slate-500 mt-1">Total volume IDR</p>
          </CardContent>
        </Card>
      </div>

      {/* Main Table Card */}
      <Card className="border-slate-200 shadow-xs">
        <CardHeader className="p-4 border-b border-slate-100 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <CardTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
            <UserIcon size={18} className="text-[var(--ocean-600)]" />
            <span>Daftar Perusahaan Buyer Terdaftar</span>
            <Badge variant="secondary" className="ml-1 text-[11px]">
              {filteredBuyers.length} Perusahaan
            </Badge>
          </CardTitle>

          {/* Filters & Search */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Search */}
            <div className="relative min-w-[200px] flex-1 sm:flex-initial">
              <SearchIcon
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <Input
                type="text"
                placeholder="Cari perusahaan, email, nama..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 text-xs h-9 bg-slate-50 border-slate-200 w-full"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs"
                >
                  <CloseIcon size={14} />
                </button>
              )}
            </div>

            {/* Country Filter */}
            <div className="flex items-center gap-1.5">
              <FilterIcon size={14} className="text-slate-400" />
              <select
                aria-label="Filter Negara"
                value={countryFilter}
                onChange={(e) => setCountryFilter(e.target.value)}
                className="text-xs h-9 px-2.5 rounded-md border border-slate-200 bg-white text-slate-700 focus:outline-none focus:ring-1 focus:ring-[var(--ocean-600)] cursor-pointer"
              >
                <option value="ALL">Semua Negara</option>
                {availableCountries.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            {/* Business Type Filter */}
            {availableBusinessTypes.length > 0 && (
              <select
                aria-label="Filter Jenis Bisnis"
                value={businessTypeFilter}
                onChange={(e) => setBusinessTypeFilter(e.target.value)}
                className="text-xs h-9 px-2.5 rounded-md border border-slate-200 bg-white text-slate-700 focus:outline-none focus:ring-1 focus:ring-[var(--ocean-600)] cursor-pointer"
              >
                <option value="ALL">Semua Jenis Bisnis</option>
                {availableBusinessTypes.map((bt) => (
                  <option key={bt} value={bt}>
                    {bt}
                  </option>
                ))}
              </select>
            )}

            {(searchQuery || countryFilter !== 'ALL' || businessTypeFilter !== 'ALL') && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSearchQuery('');
                  setCountryFilter('ALL');
                  setBusinessTypeFilter('ALL');
                }}
                className="text-xs text-slate-500 hover:text-slate-800 h-9 px-2"
              >
                Reset
              </Button>
            )}
          </div>
        </CardHeader>

        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table className="min-w-[850px]">
              <TableHeader>
                <TableRow className="bg-slate-50/70">
                  <TableHead className="font-semibold text-slate-700">Nama Perusahaan</TableHead>
                  <TableHead className="font-semibold text-slate-700">Negara</TableHead>
                  <TableHead className="font-semibold text-slate-700">Jenis Bisnis</TableHead>
                  <TableHead className="font-semibold text-slate-700">Perwakilan Akun</TableHead>
                  <TableHead className="font-semibold text-slate-700">Kontak Telepon</TableHead>
                  <TableHead className="font-semibold text-slate-700 text-right">
                    Transaksi
                  </TableHead>
                  <TableHead className="font-semibold text-slate-700 text-center">Status</TableHead>
                  <TableHead className="font-semibold text-slate-700 text-right pr-4">
                    Aksi
                  </TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {filteredBuyers.length > 0 ? (
                  filteredBuyers.map((comp) => {
                    const rep = comp.users?.[0];
                    const ordersCount =
                      comp.users?.reduce((acc, u) => acc + (u.orders?.length || 0), 0) || 0;

                    return (
                      <TableRow key={comp.id} className="hover:bg-slate-50/80 transition-colors">
                        {/* Company Name & Address */}
                        <TableCell className="align-middle py-3.5">
                          <span className="block font-bold text-[var(--ocean-900)] text-xs">
                            {comp.name}
                          </span>
                          {comp.address && (
                            <span className="block text-[11px] text-slate-500 truncate max-w-[220px]">
                              {comp.address}
                            </span>
                          )}
                        </TableCell>

                        {/* Country */}
                        <TableCell className="align-middle">
                          <Badge variant="secondary" className="text-[10px] font-mono">
                            {comp.country}
                          </Badge>
                        </TableCell>

                        {/* Business Type */}
                        <TableCell className="align-middle text-xs text-slate-600">
                          {comp.businessType || 'Importir'}
                        </TableCell>

                        {/* Representative Contact */}
                        <TableCell className="align-middle">
                          <span className="block font-semibold text-slate-900 text-xs">
                            {rep?.name || 'Belum terikat'}
                          </span>
                          <span className="block text-[11px] text-slate-500 font-medium font-mono">
                            {rep?.email || '-'}
                          </span>
                        </TableCell>

                        {/* Phone */}
                        <TableCell className="align-middle text-xs text-slate-600">
                          {comp.phone || '-'}
                        </TableCell>

                        {/* Orders count */}
                        <TableCell className="align-middle text-right font-semibold text-xs text-slate-800">
                          {ordersCount} Pesanan
                        </TableCell>

                        {/* Status badge */}
                        <TableCell className="align-middle text-center">
                          <Badge variant="success" className="text-[10px]">
                            Terverifikasi
                          </Badge>
                        </TableCell>

                        {/* Actions: View, Edit, Delete */}
                        <TableCell className="align-middle text-right pr-4">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleOpenDetail(comp)}
                              title="Lihat Detail Buyer"
                              className="h-8 w-8 p-0 text-slate-500 hover:text-[var(--ocean-600)] hover:bg-[var(--ocean-50)]"
                            >
                              <EyeIcon size={15} />
                              <span className="sr-only">Detail</span>
                            </Button>

                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleOpenEdit(comp)}
                              title="Edit Data Buyer"
                              className="h-8 w-8 p-0 text-slate-500 hover:text-amber-600 hover:bg-amber-50"
                            >
                              <EditIcon size={15} />
                              <span className="sr-only">Edit</span>
                            </Button>

                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleOpenDelete(comp)}
                              title="Hapus Buyer"
                              className="h-8 w-8 p-0 text-slate-500 hover:text-rose-600 hover:bg-rose-50"
                            >
                              <TrashIcon size={15} />
                              <span className="sr-only">Hapus</span>
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })
                ) : (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-12 text-slate-500 text-xs">
                      {searchQuery || countryFilter !== 'ALL' || businessTypeFilter !== 'ALL'
                        ? 'Tidak ada data buyer yang cocok dengan filter pencarian.'
                        : 'Belum ada data perusahaan buyer.'}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* MODAL 2: EDIT BUYER */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <EditIcon size={18} className="text-amber-600" />
              <span>Edit Data Buyer</span>
            </DialogTitle>
            <DialogDescription className="text-xs">
              Perbarui rincian profil perusahaan atau kontak perwakilan buyer.
            </DialogDescription>
          </DialogHeader>

          {formError && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
              <AlertCircleIcon size={16} className="shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <form onSubmit={handleEditSubmit} className="space-y-4 py-2">
            <div>
              <Label className="text-xs font-semibold text-slate-700">
                Nama Perusahaan <span className="text-rose-500">*</span>
              </Label>
              <Input
                required
                value={editForm.name}
                onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                className="mt-1 text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs font-semibold text-slate-700">Kode Negara</Label>
                <select
                  value={editForm.country}
                  onChange={(e) => setEditForm({ ...editForm, country: e.target.value })}
                  className="mt-1 flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[var(--ocean-600)] cursor-pointer"
                >
                  {COMMON_COUNTRIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <Label className="text-xs font-semibold text-slate-700">Jenis Bisnis</Label>
                <Input
                  value={editForm.businessType || ''}
                  onChange={(e) => setEditForm({ ...editForm, businessType: e.target.value })}
                  placeholder="Jenis bisnis"
                  className="mt-1 text-xs"
                />
              </div>
            </div>

            <div>
              <Label className="text-xs font-semibold text-slate-700">Alamat Perusahaan</Label>
              <Input
                value={editForm.address || ''}
                onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
                className="mt-1 text-xs"
              />
            </div>

            <div>
              <Label className="text-xs font-semibold text-slate-700">No. Telepon</Label>
              <Input
                value={editForm.phone || ''}
                onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                className="mt-1 text-xs"
              />
            </div>

            <div className="border-t border-slate-100 pt-3">
              <span className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2">
                Kontak Perwakilan (PIC)
              </span>

              <div className="space-y-3">
                <div>
                  <Label className="text-xs font-semibold text-slate-700">Nama PIC</Label>
                  <Input
                    value={editForm.contactName || ''}
                    onChange={(e) => setEditForm({ ...editForm, contactName: e.target.value })}
                    className="mt-1 text-xs"
                  />
                </div>

                <div>
                  <Label className="text-xs font-semibold text-slate-700">Email Akun PIC</Label>
                  <Input
                    type="email"
                    value={editForm.contactEmail || ''}
                    onChange={(e) => setEditForm({ ...editForm, contactEmail: e.target.value })}
                    className="mt-1 text-xs"
                  />
                </div>
              </div>
            </div>

            <DialogFooter className="gap-2 sm:gap-0 pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsEditOpen(false)}
                disabled={isPending}
              >
                Batal
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={isPending}
                className="bg-[var(--ocean-600)] hover:bg-[var(--ocean-700)] text-white"
              >
                {isPending ? 'Menyimpan...' : 'Simpan Perubahan'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* MODAL 3: DETAIL BUYER */}
      <Dialog open={isDetailOpen} onOpenChange={setIsDetailOpen}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          {selectedBuyer && (
            <>
              <DialogHeader>
                <div className="flex items-center gap-2">
                  <Badge variant="secondary" className="font-mono text-xs">
                    {selectedBuyer.country}
                  </Badge>
                  <DialogTitle className="text-base font-bold text-slate-900 truncate">
                    {selectedBuyer.name}
                  </DialogTitle>
                </div>
                <DialogDescription className="text-xs">
                  Informasi profil lengkap perusahaan buyer dan aktivitas pesanan.
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 py-2 text-xs">
                {/* Company Info Box */}
                <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200/80 space-y-2">
                  <div className="flex justify-between items-center py-1 border-b border-slate-200/50">
                    <span className="text-slate-500 font-medium">Jenis Bisnis:</span>
                    <span className="font-semibold text-slate-900">
                      {selectedBuyer.businessType || 'Importir'}
                    </span>
                  </div>

                  <div className="flex justify-between items-center py-1 border-b border-slate-200/50">
                    <span className="text-slate-500 font-medium">Kontak Telepon:</span>
                    <span className="font-semibold text-slate-900">
                      {selectedBuyer.phone || '-'}
                    </span>
                  </div>

                  <div className="py-1">
                    <span className="text-slate-500 font-medium block mb-0.5">Alamat Lengkap:</span>
                    <span className="text-slate-800 block">
                      {selectedBuyer.address || 'Alamat belum dilengkapi.'}
                    </span>
                  </div>
                </div>

                {/* Representative Users */}
                <div>
                  <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <UserIcon size={14} className="text-[var(--ocean-600)]" />
                    <span>Akun Perwakilan Terdaftar</span>
                  </h4>

                  {selectedBuyer.users && selectedBuyer.users.length > 0 ? (
                    <div className="space-y-2">
                      {selectedBuyer.users.map((u) => (
                        <div
                          key={u.id}
                          className="flex items-center justify-between p-2.5 rounded-lg border border-slate-200 bg-white"
                        >
                          <div>
                            <span className="block font-semibold text-slate-900">
                              {u.name || 'Tanpa Nama'}
                            </span>
                            <span className="block text-[11px] text-slate-500 font-mono">
                              {u.email}
                            </span>
                          </div>
                          <Badge variant="outline" className="text-[10px]">
                            {u.orders?.length || 0} PO
                          </Badge>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-slate-500 italic py-2">Belum ada akun perwakilan terikat.</p>
                  )}
                </div>

                {/* Recent Orders List */}
                <div>
                  <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <FileTextIcon size={14} className="text-[var(--ocean-600)]" />
                    <span>Riwayat Pesanan</span>
                  </h4>

                  {selectedBuyer.users?.some((u) => u.orders && u.orders.length > 0) ? (
                    <div className="space-y-2 max-h-[160px] overflow-y-auto">
                      {selectedBuyer.users.flatMap((u) =>
                        (u.orders || []).map((ord) => (
                          <div
                            key={ord.id}
                            className="flex items-center justify-between p-2.5 rounded-lg border border-slate-200 bg-white"
                          >
                            <div>
                              <span className="font-bold text-[var(--ocean-900)] block">
                                {ord.orderNumber || ord.id.slice(0, 8)}
                              </span>
                              <span className="text-[11px] text-slate-500">
                                {ord.status || 'DRAFT'}
                              </span>
                            </div>
                            <span className="font-bold text-slate-900 text-right">
                              Rp {ord.totalAmount.toLocaleString('id-ID')}
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  ) : (
                    <p className="text-slate-500 italic py-2">Belum memiliki riwayat transaksi.</p>
                  )}
                </div>
              </div>

              <DialogFooter>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIsDetailOpen(false)}
                  className="w-full sm:w-auto"
                >
                  Tutup
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* MODAL 4: KONFIRMASI HAPUS BUYER */}
      <Dialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-rose-600">
              <TrashIcon size={18} />
              <span>Hapus Data Buyer?</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-600">
              Apakah Anda yakin ingin menghapus perusahaan{' '}
              <strong className="text-slate-900 font-bold">{selectedBuyer?.name}</strong> dari
              sistem?
            </DialogDescription>
          </DialogHeader>

          <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-[11px]">
            Tindakan ini akan melepaskan ikatan akun PIC dari perusahaan ini. Data riwayat transaksi
            tetap tersimpan demi integritas audit log sistem.
          </div>

          <DialogFooter className="gap-2 sm:gap-0 pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsDeleteOpen(false)}
              disabled={isPending}
            >
              Batal
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={handleDeleteConfirm}
              disabled={isPending}
            >
              {isPending ? 'Menghapus...' : 'Ya, Hapus Perusahaan'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
