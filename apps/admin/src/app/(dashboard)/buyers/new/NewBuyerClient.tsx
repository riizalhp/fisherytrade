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
  Input,
  Label,
} from '@fisherytrade/ui';
import {
  UserIcon,
  CheckIcon,
  AlertCircleIcon,
  ShieldCheckIcon,
  FileTextIcon,
  WarehouseIcon,
} from '@fisherytrade/ui/icons';
import { createBuyerAction, CreateBuyerInput } from '../actions';

interface CountryOption {
  code: string;
  name: string;
  flag: string;
  region: string;
}

const COUNTRY_OPTIONS: CountryOption[] = [
  { code: 'ID', name: 'Indonesia', flag: 'ID', region: 'Asia Tenggara' },
  { code: 'JP', name: 'Jepang', flag: 'JP', region: 'Asia Timur' },
  { code: 'US', name: 'Amerika Serikat', flag: 'US', region: 'Amerika Utara' },
  { code: 'CN', name: 'Tiongkok', flag: 'CN', region: 'Asia Timur' },
  { code: 'SG', name: 'Singapura', flag: 'SG', region: 'Asia Tenggara' },
  { code: 'MY', name: 'Malaysia', flag: 'MY', region: 'Asia Tenggara' },
  { code: 'AU', name: 'Australia', flag: 'AU', region: 'Oseania' },
  { code: 'KR', name: 'Korea Selatan', flag: 'KR', region: 'Asia Timur' },
  { code: 'TH', name: 'Thailand', flag: 'TH', region: 'Asia Tenggara' },
  { code: 'VN', name: 'Vietnam', flag: 'VN', region: 'Asia Tenggara' },
  { code: 'TW', name: 'Taiwan', flag: 'TW', region: 'Asia Timur' },
  { code: 'EU', name: 'Uni Eropa', flag: 'EU', region: 'Eropa' },
];

const BUSINESS_TYPE_OPTIONS = [
  'Importer & Seafood Distributor',
  'Wholesaler',
  'Seafood Processor / Caning',
  'Restaurant / Hotel Chain',
  'Supermarket / Retailer',
  'Trading Company',
  'Importir',
];

export function NewBuyerClient() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Form State
  const [form, setForm] = useState<CreateBuyerInput>({
    name: '',
    country: 'ID',
    businessType: 'Importer & Seafood Distributor',
    address: '',
    phone: '',
    contactName: '',
    contactEmail: '',
  });

  // Calculate completeness progress
  const completeness = useMemo(() => {
    let score = 0;
    const checks = [
      Boolean(form.name.trim()),
      Boolean(form.country.trim()),
      Boolean(form.businessType?.trim()),
      Boolean(form.address?.trim()),
      Boolean(form.phone?.trim()),
      Boolean(form.contactName?.trim()),
      Boolean(form.contactEmail?.trim()),
    ];
    score = checks.filter(Boolean).length;
    const percentage = Math.round((score / checks.length) * 100);
    return { score, total: checks.length, percentage };
  }, [form]);

  // Selected Country Info
  const selectedCountryInfo = useMemo(() => {
    return (
      COUNTRY_OPTIONS.find((c) => c.code === form.country) || {
        code: form.country,
        name: form.country,
        flag: 'INT',
        region: 'Internasional',
      }
    );
  }, [form.country]);

  // Inisial avatar perusahaan
  const companyInitials = useMemo(() => {
    if (!form.name.trim()) return 'BY';
    const words = form.name.trim().split(/\s+/);
    if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
    return (words[0][0] + words[1][0]).toUpperCase();
  }, [form.name]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setErrorMessage('Nama resmi perusahaan wajib diisi.');
      return;
    }

    setErrorMessage(null);
    startTransition(async () => {
      const res = await createBuyerAction(form);
      if (res.success) {
        router.push('/buyers');
      } else {
        setErrorMessage(res.error || 'Terjadi kendala saat mendaftarkan data buyer.');
      }
    });
  };

  return (
    <div className="w-full space-y-6 pb-12">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div className="min-w-0">
          <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            Daftarkan Buyer Baru
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            Lengkapi profil perusahaan, alamat pengiriman, dan kontak PIC buyer.
          </p>
        </div>

        <div className="shrink-0">
          <Link href="/buyers">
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

      {/* Error Alert */}
      {errorMessage && (
        <div
          role="alert"
          className="flex items-center gap-3 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs shadow-xs"
        >
          <AlertCircleIcon size={18} className="text-rose-600 shrink-0" />
          <div className="flex-1 font-medium">{errorMessage}</div>
        </div>
      )}

      {/* Main 12-Column Responsive Layout */}
      <form onSubmit={handleSubmit}>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT COLUMN: Data Entry Form Sections (8 Cols) */}
          <div className="lg:col-span-8 space-y-6">
            {/* SECTION 1: Identitas Legal Perusahaan */}
            <Card className="border-slate-200 shadow-xs">
              <CardHeader className="p-5 border-b border-slate-100">
                <CardTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <div className="h-7 w-7 rounded-lg bg-[var(--ocean-50)] text-[var(--ocean-600)] flex items-center justify-center">
                    <UserIcon size={16} />
                  </div>
                  <span>1. Identitas & Legalitas Perusahaan</span>
                </CardTitle>
                <p className="text-xs text-slate-500 mt-0.5">
                  Informasi badan hukum, domisili negara, dan klasifikasi kegiatan usaha pembeli.
                </p>
              </CardHeader>

              <CardContent className="p-5 space-y-4">
                {/* Nama Perusahaan */}
                <div>
                  <Label htmlFor="companyName" className="text-xs font-semibold text-slate-700">
                    Nama Resmi Perusahaan <span className="text-rose-500">*</span>
                  </Label>
                  <Input
                    id="companyName"
                    required
                    placeholder="Contoh: Tokyo Marine Trading Co., Ltd."
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="mt-1.5 text-xs h-10 bg-white"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">
                    Gunakan nama badan usaha resmi yang tercantum pada dokumen purchase order (PO) atau kontrak ekspor.
                  </p>
                </div>

                {/* Grid: Negara & Jenis Bisnis */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="countryCode" className="text-xs font-semibold text-slate-700">
                      Negara Tujuan Ekspor <span className="text-rose-500">*</span>
                    </Label>
                    <select
                      id="countryCode"
                      value={form.country}
                      onChange={(e) => setForm({ ...form, country: e.target.value })}
                      className="mt-1.5 flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-[var(--ocean-600)] cursor-pointer"
                    >
                      {COUNTRY_OPTIONS.map((c) => (
                        <option key={c.code} value={c.code}>
                          [{c.code}] {c.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <Label htmlFor="businessType" className="text-xs font-semibold text-slate-700">
                      Kategori Bisnis
                    </Label>
                    <select
                      id="businessType"
                      value={form.businessType}
                      onChange={(e) => setForm({ ...form, businessType: e.target.value })}
                      className="mt-1.5 flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-[var(--ocean-600)] cursor-pointer"
                    >
                      {BUSINESS_TYPE_OPTIONS.map((bt) => (
                        <option key={bt} value={bt}>
                          {bt}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* SECTION 2: Alamat & Logistik Penerimaan */}
            <Card className="border-slate-200 shadow-xs">
              <CardHeader className="p-5 border-b border-slate-100">
                <CardTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <div className="h-7 w-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                    <WarehouseIcon size={16} />
                  </div>
                  <span>2. Alamat Logistik & Kontak Kantor</span>
                </CardTitle>
                <p className="text-xs text-slate-500 mt-0.5">
                  Tujuan pengiriman reefer container, alamat gudang pendingin, dan saluran telepon resmi.
                </p>
              </CardHeader>

              <CardContent className="p-5 space-y-4">
                {/* Alamat Lengkap */}
                <div>
                  <Label htmlFor="companyAddress" className="text-xs font-semibold text-slate-700">
                    Alamat Lengkap Kantor / Gudang Logistik
                  </Label>
                  <Input
                    id="companyAddress"
                    placeholder="Contoh: Chuo City, Tsukiji 4-chome, Tokyo 104-0045"
                    value={form.address || ''}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    className="mt-1.5 text-xs h-10 bg-white"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">
                    Alamat ini akan digunakan sebagai alamat tujuan pada Bill of Lading (B/L) dan Commercial Invoice.
                  </p>
                </div>

                {/* Kontak Telepon */}
                <div>
                  <Label htmlFor="companyPhone" className="text-xs font-semibold text-slate-700">
                    Nomor Telepon Kantor / Fax
                  </Label>
                  <Input
                    id="companyPhone"
                    placeholder="Contoh: +81-3-5555-0199 atau +62-21-555-1234"
                    value={form.phone || ''}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="mt-1.5 text-xs h-10 bg-white"
                  />
                </div>
              </CardContent>
            </Card>

            {/* SECTION 3: Akun Perwakilan Resmi (PIC) */}
            <Card className="border-slate-200 shadow-xs">
              <CardHeader className="p-5 border-b border-slate-100">
                <CardTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <div className="h-7 w-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                    <ShieldCheckIcon size={16} />
                  </div>
                  <span>3. Akun Perwakilan Resmi (PIC Buyer)</span>
                </CardTitle>
                <p className="text-xs text-slate-500 mt-0.5">
                  Kredensial perwakilan yang memiliki kewenangan menerbitkan penawaran harga dan menyetujui transaksi.
                </p>
              </CardHeader>

              <CardContent className="p-5 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Nama PIC */}
                  <div>
                    <Label htmlFor="contactName" className="text-xs font-semibold text-slate-700">
                      Nama Lengkap PIC
                    </Label>
                    <Input
                      id="contactName"
                      placeholder="Contoh: Kenji Takahashi"
                      value={form.contactName || ''}
                      onChange={(e) => setForm({ ...form, contactName: e.target.value })}
                      className="mt-1.5 text-xs h-10 bg-white"
                    />
                  </div>

                  {/* Email PIC */}
                  <div>
                    <Label htmlFor="contactEmail" className="text-xs font-semibold text-slate-700">
                      Email Akun PIC Resmi
                    </Label>
                    <Input
                      id="contactEmail"
                      type="email"
                      placeholder="buyer.tokyo@marinetrading.jp"
                      value={form.contactEmail || ''}
                      onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
                      className="mt-1.5 text-xs h-10 bg-white"
                    />
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 text-[11px] text-slate-600 flex items-start gap-2.5">
                  <FileTextIcon size={16} className="text-[var(--ocean-600)] shrink-0 mt-0.5" />
                  <span>
                    Jika email perwakilan diisi, sistem otomatis menautkan akun pengguna dengan hak akses <strong>BUYER</strong>. Akun ini dapat menerima notifikasi surat penawaran (*offer card*) serta bukti verifikasi invoice.
                  </span>
                </div>
              </CardContent>
            </Card>

            {/* Bottom Action Footer */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
              <div className="text-xs text-slate-500">
                Pastikan seluruh data legalitas sudah divalidasi sebelum menyimpan ke sistem.
              </div>

              <div className="flex items-center gap-2.5 w-full sm:w-auto">
                <Link href="/buyers" className="w-full sm:w-auto">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={isPending}
                    className="w-full sm:w-auto text-xs min-h-[44px] sm:min-h-[40px] px-4"
                  >
                    Batal
                  </Button>
                </Link>

                <Button
                  type="submit"
                  disabled={isPending}
                  className="w-full sm:w-auto bg-[var(--ocean-600)] hover:bg-[var(--ocean-700)] text-white text-xs min-h-[44px] sm:min-h-[40px] px-6 font-semibold shadow-xs"
                >
                  {isPending ? 'Menyimpan ke Sistem...' : 'Simpan & Daftarkan Buyer'}
                </Button>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Live Card Inspector & Compliance Guide (4 Cols) */}
          <div className="lg:col-span-4 space-y-6 sticky top-6">
            {/* LIVE CARD INSPECTOR */}
            <Card className="border-slate-200 shadow-sm overflow-hidden bg-white">
              <CardHeader className="p-4 bg-[var(--ocean-900)] text-white">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--ocean-300)]">
                    Live Card Inspector
                  </span>
                  <Badge variant="secondary" className="text-[10px] bg-white/10 text-white border-white/20">
                    Pratinjau Nyata
                  </Badge>
                </div>
                <CardTitle className="text-sm font-bold text-white mt-1">
                  Kartu Profil Calon Buyer
                </CardTitle>
              </CardHeader>

              <CardContent className="p-4 space-y-4">
                {/* Header inisial & Nama */}
                <div className="flex items-start gap-3">
                  <div className="h-12 w-12 rounded-xl bg-[var(--ocean-50)] text-[var(--ocean-700)] border border-[var(--ocean-200)] flex items-center justify-center font-bold text-base shrink-0 shadow-xs">
                    {companyInitials}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-bold text-slate-900 text-sm truncate">
                      {form.name.trim() || 'Nama Perusahaan Buyer'}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5 truncate">
                      {form.businessType || 'Kategori Usaha'}
                    </p>
                    <div className="flex items-center gap-2 mt-1.5">
                      <Badge variant="secondary" className="text-[10px] font-mono">
                        {selectedCountryInfo.code} · {selectedCountryInfo.region}
                      </Badge>
                      <Badge variant="success" className="text-[10px]">
                        Calon Terverifikasi
                      </Badge>
                    </div>
                  </div>
                </div>

                {/* Lokasi & PIC Box */}
                <div className="space-y-2 pt-2 border-t border-slate-100 text-xs">
                  <div>
                    <span className="text-[11px] text-slate-400 font-medium block">
                      Tujuan Wilayah:
                    </span>
                    <span className="text-slate-700 font-semibold">
                      {selectedCountryInfo.name} ({selectedCountryInfo.region})
                    </span>
                  </div>

                  <div>
                    <span className="text-[11px] text-slate-400 font-medium block">
                      Alamat Gudang:
                    </span>
                    <span className="text-slate-700 block truncate">
                      {form.address || 'Belum diisi'}
                    </span>
                  </div>

                  <div>
                    <span className="text-[11px] text-slate-400 font-medium block">
                      Kontak PIC:
                    </span>
                    <span className="text-slate-800 font-semibold block">
                      {form.contactName || 'PIC belum didaftarkan'}
                    </span>
                    <span className="text-slate-500 text-[11px] font-mono block truncate">
                      {form.contactEmail || 'email@buyer.com'}
                    </span>
                  </div>
                </div>

                {/* Progress Bar Kelengkapan Form */}
                <div className="pt-3 border-t border-slate-100">
                  <div className="flex justify-between items-center text-[11px] mb-1.5">
                    <span className="font-medium text-slate-600">Kelengkapan Data</span>
                    <span className="font-bold text-[var(--ocean-600)]">
                      {completeness.percentage}% ({completeness.score}/{completeness.total})
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full bg-[var(--ocean-600)] transition-all duration-300 rounded-full"
                      style={{ width: `${completeness.percentage}%` }}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* PEDOMAN KEPATUHAN EKSPOR */}
            <Card className="border-slate-200 shadow-xs bg-slate-50/60">
              <CardContent className="p-4 space-y-3">
                <div className="flex items-center gap-2 text-slate-900 font-bold text-xs">
                  <ShieldCheckIcon size={16} className="text-emerald-600 shrink-0" />
                  <span>Standar Kepatuhan Ekspor</span>
                </div>
                <ul className="space-y-2 text-[11px] text-slate-600">
                  <li className="flex items-start gap-2">
                    <CheckIcon size={14} className="text-emerald-600 shrink-0 mt-0.5" />
                    <span>Periksa kesesuaian izin impor di negara tujuan ({selectedCountryInfo.name}).</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckIcon size={14} className="text-emerald-600 shrink-0 mt-0.5" />
                    <span>Pastikan cold storage tujuan memenuhi standar rantai dingin -18°C.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckIcon size={14} className="text-emerald-600 shrink-0 mt-0.5" />
                    <span>Sertifikat kesehatan ikan (Health Certificate) diterbitkan oleh BKIPM.</span>
                  </li>
                </ul>
              </CardContent>
            </Card>
          </div>
        </div>
      </form>
    </div>
  );
}
