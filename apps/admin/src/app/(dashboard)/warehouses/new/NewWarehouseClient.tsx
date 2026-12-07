'use client';

import React, { useMemo, useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle } from '@fisherytrade/ui';
import {
  AlertCircleIcon,
  CheckIcon,
  ChevronLeftIcon,
  FileTextIcon,
  ShieldCheckIcon,
  WarehouseIcon,
} from '@fisherytrade/ui/icons';
import { DEFAULT_STORAGE_TYPES } from '@fisherytrade/api/storage-types';
import { createWarehouseAction, updateWarehouseAction } from '../actions';
import { WarehouseFormFields, type WarehouseFormValues } from '../WarehouseFormFields';
import { inferWarehouseRegion } from '../warehouse-helpers';

export interface InitialWarehouseForEdit {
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
}

interface NewWarehouseClientProps {
  existingCodes?: string[];
  storageTypeOptions?: string[];
  mode?: 'create' | 'edit';
  initialWarehouse?: InitialWarehouseForEdit;
}

export function NewWarehouseClient({
  existingCodes = [],
  storageTypeOptions = [...DEFAULT_STORAGE_TYPES],
  mode = 'create',
  initialWarehouse,
}: NewWarehouseClientProps) {
  const isEdit = mode === 'edit' && Boolean(initialWarehouse);
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [form, setForm] = useState<WarehouseFormValues>(() => {
    if (isEdit && initialWarehouse) {
      const initialImages =
        initialWarehouse.images && initialWarehouse.images.length > 0
          ? initialWarehouse.images
          : initialWarehouse.imageUrl
            ? [initialWarehouse.imageUrl]
            : [];
      return {
        code: initialWarehouse.code,
        name: initialWarehouse.name,
        city: initialWarehouse.city,
        province: initialWarehouse.province,
        address: initialWarehouse.address || '',
        imageUrl: initialImages[0] || '',
        images: initialImages,
        storageTypes:
          initialWarehouse.storageTypes && initialWarehouse.storageTypes.length > 0
            ? initialWarehouse.storageTypes
            : [DEFAULT_STORAGE_TYPES[0]],
        storageCondition: initialWarehouse.storageCondition || '',
        capacityKg:
          initialWarehouse.capacityKg && initialWarehouse.capacityKg > 0
            ? String(initialWarehouse.capacityKg)
            : '',
        isActive: initialWarehouse.isActive,
      };
    }
    return {
      code: '',
      name: '',
      city: '',
      province: '',
      address: '',
      imageUrl: '',
      images: [],
      storageTypes: [storageTypeOptions[0] || DEFAULT_STORAGE_TYPES[0]],
      storageCondition: '',
      capacityKg: '',
      isActive: true,
    };
  });

  const inferredRegion = useMemo(
    () => inferWarehouseRegion(form.city, form.province),
    [form.city, form.province]
  );

  const completeness = useMemo(() => {
    const checks = [
      Boolean(form.code.trim()),
      Boolean(form.name.trim()),
      Boolean(form.province.trim()),
      Boolean(form.city.trim()),
      Boolean(form.address.trim()),
      form.images.length > 0 || Boolean(form.imageUrl.trim()),
    ];
    const score = checks.filter(Boolean).length;
    const percentage = Math.round((score / checks.length) * 100);
    return { score, total: checks.length, percentage };
  }, [form]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!form.code.trim() || !form.name.trim() || !form.city.trim() || !form.province.trim()) {
      setErrorMessage('Mohon lengkapi kode gudang, nama fasilitas, kota, dan provinsi.');
      return;
    }

    if (!form.storageTypes || form.storageTypes.length === 0) {
      setErrorMessage('Mohon pilih minimal satu jenis penyimpanan gudang.');
      return;
    }

    const parsedCapacity = Number(form.capacityKg);
    const capacityKg =
      Number.isFinite(parsedCapacity) && parsedCapacity > 0 ? Math.round(parsedCapacity) : null;

    startTransition(async () => {
      if (isEdit && initialWarehouse) {
        const res = await updateWarehouseAction({
          id: initialWarehouse.id,
          code: form.code,
          name: form.name,
          city: form.city,
          province: form.province,
          address: form.address,
          imageUrl: form.images[0] || form.imageUrl || null,
          images: form.images,
          storageTypes: form.storageTypes,
          storageCondition: form.storageCondition.trim() || null,
          capacityKg,
          isActive: form.isActive,
        });
        if (res.success) {
          router.push('/warehouses');
          router.refresh();
        } else {
          setErrorMessage(res.error || 'Terjadi kesalahan saat memperbarui data gudang.');
        }
        return;
      }

      const res = await createWarehouseAction({
        code: form.code,
        name: form.name,
        city: form.city,
        province: form.province,
        address: form.address,
        imageUrl: form.images[0] || form.imageUrl || null,
        images: form.images,
        storageTypes: form.storageTypes,
        storageCondition: form.storageCondition.trim() || null,
        capacityKg,
        isActive: form.isActive,
      });
      if (res.success) {
        router.push('/warehouses');
      } else {
        setErrorMessage(res.error || 'Terjadi kesalahan saat menyimpan data gudang baru.');
      }
    });
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto w-full pb-12">
      {/* Breadcrumb Navigation */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-slate-500">
        <Link
          href="/warehouses"
          className="hover:text-[var(--ocean-600)] transition-colors flex items-center gap-1 font-medium"
        >
          <ChevronLeftIcon size={14} />
          <span>Data Gudang</span>
        </Link>
        <span className="text-slate-300">/</span>
        <span className="text-slate-900 font-semibold">
          {isEdit ? `Edit Gudang (${initialWarehouse?.code})` : 'Tambah Gudang Baru'}
        </span>
      </nav>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="min-w-0">
          <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            {isEdit ? `Edit Gudang (${initialWarehouse?.code})` : 'Tambah Gudang Baru'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            {isEdit
              ? 'Perbarui identitas fasilitas cold storage, alamat operasional, atau status aktif gudang.'
              : 'Daftarkan titik gudang baru untuk pencatatan stok dan pengiriman.'}
          </p>
        </div>

        <div className="shrink-0">
          <Link href="/warehouses">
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
          className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 flex items-start gap-3 shadow-xs"
        >
          <AlertCircleIcon size={20} className="text-rose-600 shrink-0 mt-0.5" />
          <div className="flex-1 text-xs">
            <span className="font-bold block text-sm text-rose-900 mb-0.5">
              Gagal Menyimpan Data Gudang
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

      {/* Main Grid */}
      <form onSubmit={handleSubmit}>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Form Area */}
          <div className="lg:col-span-7 space-y-6">
            <Card className="border-slate-200 shadow-xs">
              <CardHeader className="p-4 sm:p-5 border-b border-slate-100 bg-slate-50/50">
                <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[var(--ocean-600)] text-white text-xs font-bold">
                    1
                  </span>
                  Identitas Fasilitas &amp; Lokasi Pelabuhan
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 sm:p-5">
                <WarehouseFormFields
                  values={form}
                  onChange={setForm}
                  existingCodes={existingCodes}
                  storageTypeOptions={storageTypeOptions}
                  idPrefix="new-wh"
                />
              </CardContent>
            </Card>

            {/* Bottom Actions */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
              <Link href="/warehouses" className="w-full sm:w-auto">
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
                    <span>Menyimpan Data Gudang...</span>
                  </>
                ) : (
                  <>
                    <CheckIcon size={16} />
                    <span>{isEdit ? 'Simpan Perubahan' : 'Simpan & Daftarkan Gudang'}</span>
                  </>
                )}
              </Button>
            </div>
          </div>

          {/* Right Column: Live Warehouse Preview */}
          <div className="lg:col-span-5 space-y-4 lg:sticky lg:top-4">
            <Card className="border-slate-200 shadow-sm overflow-hidden">
              <div className="bg-gradient-to-r from-[var(--ocean-700)] to-[var(--ocean-900)] p-4 text-white">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--ocean-200)] flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    Pratinjau Kartu Gudang
                  </span>
                  <Badge className="bg-white/15 text-white text-[10px] border-none font-mono">
                    {form.code.trim() || 'KODE-01'}
                  </Badge>
                </div>
                <h3 className="font-display font-bold text-base mt-2 truncate">
                  {form.name.trim() || 'Nama Fasilitas Gudang'}
                </h3>
                <p className="text-xs text-[var(--ocean-200)] truncate mt-0.5">
                  {form.city.trim() || 'Kota'} &bull; {form.province.trim() || 'Provinsi'}
                </p>
              </div>

              <CardContent className="p-4 space-y-4 bg-white">
                {form.images.length > 0 || form.imageUrl ? (
                  <div className="space-y-2">
                    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={form.images[0] || form.imageUrl}
                        alt={form.name || 'Pratinjau foto gudang'}
                        className="h-full w-full object-cover"
                      />
                      {form.images.length > 1 && (
                        <span className="absolute right-2 top-2 rounded-md bg-slate-900/75 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur-xs">
                          {form.images.length} Foto
                        </span>
                      )}
                    </div>
                    {form.images.length > 1 && (
                      <div className="grid grid-cols-4 gap-1.5">
                        {form.images.slice(0, 4).map((thumb, idx) => (
                          <div
                            key={`${thumb}-${idx}`}
                            className={`aspect-[4/3] overflow-hidden rounded border bg-slate-100 ${
                              idx === 0
                                ? 'border-[var(--ocean-600)] ring-1 ring-[var(--ocean-600)]'
                                : 'border-slate-200'
                            }`}
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={thumb}
                              alt={`Pratinjau ${idx + 1}`}
                              className="h-full w-full object-cover"
                            />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed border-slate-200 bg-slate-50 text-slate-400">
                    <WarehouseIcon size={24} />
                    <span className="text-[11px] font-medium">
                      Belum ada foto fasilitas gudang
                    </span>
                  </div>
                )}

                <div className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-slate-50 border border-slate-100 text-xs">
                  <div className="flex items-center gap-2">
                    <ShieldCheckIcon size={16} className="text-[var(--ocean-600)] shrink-0" />
                    <div>
                      <span className="font-bold text-slate-800 block">
                        Wilayah Logistik {inferredRegion}
                      </span>
                      <span className="text-[10px] text-slate-500">
                        Dikelompokkan otomatis di Kendali Stok
                      </span>
                    </div>
                  </div>
                  <Badge variant={form.isActive ? 'success' : 'secondary'}>
                    {form.isActive ? 'Aktif' : 'Nonaktif'}
                  </Badge>
                </div>

                <div className="p-3 rounded-lg border border-slate-100 bg-slate-50/50 text-xs">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block mb-1">
                    Alamat Operasional
                  </span>
                  <p className="text-slate-700 leading-relaxed">
                    {form.address.trim() || 'Belum ada alamat detail yang dimasukkan.'}
                  </p>
                </div>

                <div className="pt-2 border-t border-slate-100">
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-semibold text-slate-700">Kelengkapan Data Gudang</span>
                    <span className="font-bold text-[var(--ocean-600)]">
                      {completeness.score}/{completeness.total} ({completeness.percentage}%)
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 rounded-full ${
                        completeness.percentage === 100
                          ? 'bg-emerald-500'
                          : completeness.percentage >= 60
                          ? 'bg-[var(--ocean-600)]'
                          : 'bg-amber-500'
                      }`}
                      style={{ width: `${completeness.percentage}%` }}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-slate-200 shadow-xs">
              <CardContent className="p-4 space-y-2.5 text-xs text-slate-600">
                <div className="flex items-center gap-2 font-bold text-slate-900">
                  <FileTextIcon size={16} className="text-[var(--ocean-600)]" />
                  <span>Panduan Penamaan Kode Hub</span>
                </div>
                <ul className="space-y-1.5 text-[11px] list-disc list-inside text-slate-600">
                  <li>Gunakan 3 huruf kode bandara/pelabuhan kota + nomor urut, contoh: <strong className="font-mono">SBY-01</strong>, <strong className="font-mono">MKS-01</strong>.</li>
                  <li>Kode bersifat unik dan otomatis dipakai di URL katalog publik (<span className="font-mono">/gudang/kode</span>).</li>
                  <li>Setelah gudang tersimpan, Anda dapat langsung mencatat stok masuk dari menu <strong>Stok Gudang</strong>.</li>
                </ul>
              </CardContent>
            </Card>
          </div>
        </div>
      </form>
    </div>
  );
}
