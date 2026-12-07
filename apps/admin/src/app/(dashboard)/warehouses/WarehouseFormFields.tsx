'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  Button,
  Checkbox,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
} from '@fisherytrade/ui';
import {
  AlertCircleIcon,
  CloseIcon,
  CropIcon,
  ImageIcon,
  PlusIcon,
  StarIcon,
  TrashIcon,
} from '@fisherytrade/ui/icons';
import {
  DEFAULT_STORAGE_TYPES,
  STORAGE_CONDITION_PRESETS,
  classifyStorageTone,
  normalizeStorageTypes,
} from '@fisherytrade/api/storage-types';
import { createProductOptionAction } from '../settings/actions';
import { ImageCropModal } from '../products/new/ImageCropModal';
import {
  INDONESIA_PROVINCES,
  getRegenciesByProvince,
  suggestWarehouseCode,
} from './warehouse-helpers';

export interface WarehouseFormValues {
  code: string;
  name: string;
  city: string;
  province: string;
  address: string;
  imageUrl: string;
  images: string[];
  storageTypes: string[];
  storageCondition: string;
  capacityKg: string;
  isActive: boolean;
}

interface WarehouseFormFieldsProps {
  values: WarehouseFormValues;
  onChange: (next: WarehouseFormValues) => void;
  existingCodes?: string[];
  storageTypeOptions?: string[];
  idPrefix?: string;
  showStatusToggle?: boolean;
}

const IMAGE_SLOT_OPTIONS = [1, 2, 3, 4, 5, 6, 8, 10] as const;

export function WarehouseFormFields({
  values,
  onChange,
  existingCodes = [],
  storageTypeOptions = [...DEFAULT_STORAGE_TYPES],
  idPrefix = 'wh',
  showStatusToggle = true,
}: WarehouseFormFieldsProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [localStorageOptions, setLocalStorageOptions] = useState<string[]>(() =>
    normalizeStorageTypes([...storageTypeOptions, ...(values.storageTypes ?? []), ...DEFAULT_STORAGE_TYPES])
  );
  const [showCustomStorageInput, setShowCustomStorageInput] = useState(false);
  const [customStorageDraft, setCustomStorageDraft] = useState('');
  const [isSavingStorageOpt, setIsSavingStorageOpt] = useState(false);
  const [storageOptError, setStorageOptError] = useState<string | null>(null);
  const [maxImages, setMaxImages] = useState<number>(() =>
    Math.max(4, values.images?.length || (values.imageUrl ? 1 : 0))
  );
  const [cropModal, setCropModal] = useState<{
    isOpen: boolean;
    index: number;
    url: string;
  }>({ isOpen: false, index: -1, url: '' });

  const currentImages = useMemo(() => {
    if (values.images && values.images.length > 0) return values.images;
    return values.imageUrl ? [values.imageUrl] : [];
  }, [values.images, values.imageUrl]);

  const updateImages = (nextImages: string[]) => {
    const cleaned = Array.from(new Set(nextImages.map((u) => u.trim()).filter(Boolean)));
    onChange({
      ...values,
      images: cleaned,
      imageUrl: cleaned[0] || '',
    });
  };

  const regencies = useMemo(
    () => getRegenciesByProvince(values.province),
    [values.province]
  );

  const hasLegacyProvince =
    Boolean(values.province.trim()) &&
    !INDONESIA_PROVINCES.some(
      (prov) => prov.toLowerCase() === values.province.trim().toLowerCase()
    );

  const hasLegacyCity =
    Boolean(values.city.trim()) &&
    !regencies.some((reg) => reg.toLowerCase() === values.city.trim().toLowerCase());

  const handleAutoSuggestCode = () => {
    const suggested = suggestWarehouseCode(values.city || values.name, existingCodes);
    onChange({ ...values, code: suggested });
  };

  const toggleStorageType = (typeName: string, checked: boolean) => {
    const current = values.storageTypes ?? [];
    const next = checked
      ? normalizeStorageTypes([...current, typeName])
      : current.filter((item) => item.toLowerCase() !== typeName.toLowerCase());
    if (next.length === 0) return;
    onChange({ ...values, storageTypes: next });
  };

  const handleAddCustomStorageType = async () => {
    const trimmed = customStorageDraft.trim();
    if (trimmed.length < 2) {
      setStorageOptError('Nama jenis penyimpanan minimal 2 karakter.');
      return;
    }
    setStorageOptError(null);
    setIsSavingStorageOpt(true);
    try {
      const existsInLocal = localStorageOptions.some(
        (opt) => opt.toLowerCase() === trimmed.toLowerCase()
      );
      if (!existsInLocal) {
        const res = await createProductOptionAction('storage_type', trimmed);
        if (!res.success) {
          setStorageOptError(res.error);
          return;
        }
        setLocalStorageOptions((prev) => [...prev, trimmed]);
      }
      onChange({
        ...values,
        storageTypes: normalizeStorageTypes([...(values.storageTypes ?? []), trimmed]),
      });
      setCustomStorageDraft('');
      setShowCustomStorageInput(false);
    } catch (err) {
      setStorageOptError(err instanceof Error ? err.message : 'Gagal menambah jenis penyimpanan.');
    } finally {
      setIsSavingStorageOpt(false);
    }
  };

  const storagePresets = useMemo(() => {
    const tones = new Set(
      (values.storageTypes ?? [DEFAULT_STORAGE_TYPES[0]]).map((st) => classifyStorageTone(st))
    );
    const merged: string[] = [];
    tones.forEach((tone) => {
      STORAGE_CONDITION_PRESETS[tone].forEach((p) => {
        if (!merged.includes(p)) merged.push(p);
      });
    });
    return merged;
  }, [values.storageTypes]);

  const handleProvinceChange = (nextProvince: string) => {
    onChange({
      ...values,
      province: nextProvince,
      city: nextProvince === values.province ? values.city : '',
    });
  };

  const handleMaxImagesChange = (rawValue: string) => {
    const nextLimit = Number(rawValue) || 4;
    setMaxImages(nextLimit);
    setUploadError(null);
    if (currentImages.length > nextLimit) {
      updateImages(currentImages.slice(0, nextLimit));
    }
  };

  const uploadWarehouseFiles = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList);
    if (files.length === 0) return;

    const remainingSlots = maxImages - currentImages.length;
    if (remainingSlots <= 0) {
      setUploadError(
        `Batas total ${maxImages} foto sudah tercapai. Naikkan total foto atau hapus foto lama terlebih dahulu.`
      );
      return;
    }

    const filesToUpload = files.slice(0, remainingSlots);
    const skippedCount = files.length - filesToUpload.length;

    setUploadError(null);
    setIsUploading(true);

    const uploadedUrls: string[] = [];

    try {
      for (const file of filesToUpload) {
        const formData = new FormData();
        formData.append('file', file);

        const res = await fetch('/api/upload-warehouse', {
          method: 'POST',
          body: formData,
        });
        const data = await res.json();

        if (!res.ok || !data?.success || !data?.url) {
          throw new Error(data?.error || 'Gagal mengunggah foto fasilitas gudang.');
        }

        uploadedUrls.push(data.url);
      }

      if (uploadedUrls.length > 0) {
        const startIndex = currentImages.length;
        updateImages([...currentImages, ...uploadedUrls]);

        // Langsung buka modal crop otomatis segera setelah foto diunggah (sama seperti halaman produk)
        setCropModal({
          isOpen: true,
          index: startIndex,
          url: uploadedUrls[0],
        });
      }

      if (skippedCount > 0) {
        setUploadError(
          `${skippedCount} file tidak diunggah karena batas total diatur maksimal ${maxImages} foto.`
        );
      }
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Terjadi kesalahan saat mengunggah foto.';
      setUploadError(msg);
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    await uploadWarehouseFiles(e.target.files);
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (isUploading) return;
    if (!e.dataTransfer.files || e.dataTransfer.files.length === 0) return;
    await uploadWarehouseFiles(e.dataTransfer.files);
  };

  const handleRemoveImage = (indexToRemove: number) => {
    setUploadError(null);
    updateImages(currentImages.filter((_, idx) => idx !== indexToRemove));
  };

  const handleSetPrimaryImage = (indexToPrimary: number) => {
    if (indexToPrimary <= 0 || indexToPrimary >= currentImages.length) return;
    const next = [...currentImages];
    const [picked] = next.splice(indexToPrimary, 1);
    next.unshift(picked);
    updateImages(next);
  };

  const isLimitReached = currentImages.length >= maxImages;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2 h-5">
            <Label htmlFor={`${idPrefix}-code`} className="text-xs font-semibold text-slate-700">
              Kode Gudang *
            </Label>
            <button
              type="button"
              onClick={handleAutoSuggestCode}
              className="text-[11px] font-semibold text-[var(--ocean-600)] hover:text-[var(--ocean-700)] hover:underline leading-none cursor-pointer"
            >
              Saran Otomatis
            </button>
          </div>
          <Input
            id={`${idPrefix}-code`}
            required
            maxLength={20}
            placeholder="Contoh: SBY-01"
            value={values.code}
            onChange={(e) =>
              onChange({
                ...values,
                code: e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, ''),
              })
            }
            className="text-xs font-mono font-bold uppercase tracking-wider"
          />
          <p className="text-[11px] leading-snug text-slate-500">
            Huruf kapital, angka, dan strip (mis. SBY-01).
          </p>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2 h-5">
            <Label htmlFor={`${idPrefix}-name`} className="text-xs font-semibold text-slate-700">
              Nama Fasilitas Gudang *
            </Label>
          </div>
          <Input
            id={`${idPrefix}-name`}
            required
            maxLength={120}
            placeholder="Contoh: Cold & Dry Storage Tanjung Perak"
            value={values.name}
            onChange={(e) => onChange({ ...values, name: e.target.value })}
            className="text-xs"
          />
          <p className="text-[11px] leading-snug text-slate-500">
            Ditampilkan di katalog publik dan dokumen invoice B2B.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2 h-5">
            <Label htmlFor={`${idPrefix}-province`} className="text-xs font-semibold text-slate-700">
              Provinsi *
            </Label>
          </div>
          <Select value={values.province} onValueChange={handleProvinceChange} required>
            <SelectTrigger id={`${idPrefix}-province`} aria-label="Provinsi">
              <SelectValue placeholder="Pilih provinsi..." />
            </SelectTrigger>
            <SelectContent>
              {hasLegacyProvince && (
                <SelectItem value={values.province}>{values.province}</SelectItem>
              )}
              {INDONESIA_PROVINCES.map((prov) => (
                <SelectItem key={prov} value={prov}>
                  {prov}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-[11px] leading-snug text-slate-500">
            Pilih provinsi untuk memfilter kota / kabupaten.
          </p>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2 h-5">
            <Label htmlFor={`${idPrefix}-city`} className="text-xs font-semibold text-slate-700">
              Kota / Kabupaten *
            </Label>
          </div>
          <Select
            value={values.city}
            onValueChange={(nextCity) => onChange({ ...values, city: nextCity })}
            disabled={!values.province}
            required
          >
            <SelectTrigger id={`${idPrefix}-city`} aria-label="Kota atau Kabupaten">
              <SelectValue
                placeholder={
                  values.province
                    ? 'Pilih kota / kabupaten...'
                    : 'Pilih provinsi terlebih dahulu...'
                }
              />
            </SelectTrigger>
            <SelectContent>
              {hasLegacyCity && (
                <SelectItem value={values.city}>{values.city}</SelectItem>
              )}
              {regencies.map((regency) => (
                <SelectItem key={regency} value={regency}>
                  {regency}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-[11px] leading-snug text-slate-500">
            {values.province
              ? `Tersedia ${regencies.length} kota / kabupaten di ${values.province}.`
              : 'Muncul otomatis setelah provinsi dipilih.'}
          </p>
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2 h-5">
          <Label htmlFor={`${idPrefix}-address`} className="text-xs font-semibold text-slate-700">
            Alamat Lengkap / Kawasan Pelabuhan
          </Label>
        </div>
        <Textarea
          id={`${idPrefix}-address`}
          rows={3}
          maxLength={500}
          placeholder="Contoh: Kawasan Pelabuhan Perikanan Nusantara Brondong, Jl. Pelabuhan Raya No. 12"
          value={values.address}
          onChange={(e) => onChange({ ...values, address: e.target.value })}
        />
      </div>

      {/* Jenis Penyimpanan & Kondisi Operasional (Customable, Bisa >1 Zona) */}
      <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <Label className="text-xs font-bold text-slate-800 block">
              Jenis Penyimpanan Gudang *
            </Label>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Pilih satu atau beberapa zona sekaligus (misal Cold + Dry), atau tambah jenis custom.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setShowCustomStorageInput((prev) => !prev);
              setStorageOptError(null);
            }}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--ocean-600)] hover:text-[var(--ocean-700)] shrink-0"
          >
            <PlusIcon size={12} />
            <span>{showCustomStorageInput ? 'Tutup' : 'Tambah Jenis Custom'}</span>
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {localStorageOptions.map((st) => {
            const isChecked = (values.storageTypes ?? []).some(
              (s) => s.toLowerCase() === st.toLowerCase()
            );
            const checkboxId = `${idPrefix}-st-${st.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
            return (
              <label
                key={st}
                htmlFor={checkboxId}
                className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold cursor-pointer transition-colors ${
                  isChecked
                    ? 'border-[var(--ocean-600)] bg-[var(--ocean-50)] text-[var(--ocean-900)]'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Checkbox
                  id={checkboxId}
                  checked={isChecked}
                  onCheckedChange={(checked) => toggleStorageType(st, checked === true)}
                />
                <span>{st}</span>
              </label>
            );
          })}
        </div>

        {showCustomStorageInput && (
          <div className="rounded-lg border border-[var(--ocean-200)] bg-white p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-800">
                Tambah Jenis Penyimpanan Custom
              </span>
              <button
                type="button"
                onClick={() => {
                  setShowCustomStorageInput(false);
                  setCustomStorageDraft('');
                  setStorageOptError(null);
                }}
                aria-label="Tutup form jenis penyimpanan custom"
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <CloseIcon size={13} />
              </button>
            </div>
            <div className="flex gap-2">
              <Input
                value={customStorageDraft}
                onChange={(e) => setCustomStorageDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    void handleAddCustomStorageType();
                  }
                }}
                placeholder="Contoh: Chilled Storage (0°C - 4°C)"
                className="text-xs h-9 flex-1"
              />
              <Button
                type="button"
                size="sm"
                disabled={isSavingStorageOpt || !customStorageDraft.trim()}
                onClick={() => void handleAddCustomStorageType()}
                className="h-9 px-3 text-xs bg-[var(--ocean-600)] hover:bg-[var(--ocean-700)] text-white font-semibold shrink-0"
              >
                {isSavingStorageOpt ? 'Menyimpan...' : 'Simpan'}
              </Button>
            </div>
            {storageOptError && (
              <p className="text-[11px] text-rose-600 font-medium">{storageOptError}</p>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
          <div className="space-y-1.5">
            <Label htmlFor={`${idPrefix}-condition`} className="text-xs font-semibold text-slate-700">
              Kondisi / Suhu Operasional
            </Label>
            <Input
              id={`${idPrefix}-condition`}
              maxLength={120}
              placeholder="Contoh: -25°C Beku / Ambient Dry (<65% RH)"
              value={values.storageCondition}
              onChange={(e) => onChange({ ...values, storageCondition: e.target.value })}
              className="text-xs bg-white"
            />
            <div className="flex flex-wrap gap-1 pt-0.5">
              {storagePresets.slice(0, 4).map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => onChange({ ...values, storageCondition: preset })}
                  className="rounded border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-medium text-slate-600 hover:border-[var(--ocean-300)] hover:bg-[var(--ocean-50)] hover:text-[var(--ocean-800)]"
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor={`${idPrefix}-capacity`} className="text-xs font-semibold text-slate-700">
              Kapasitas Total (kg) — Opsional
            </Label>
            <Input
              id={`${idPrefix}-capacity`}
              type="number"
              min={100}
              step={500}
              placeholder="Contoh: 500000"
              value={values.capacityKg}
              onChange={(e) => onChange({ ...values, capacityKg: e.target.value })}
              className="text-xs font-mono bg-white"
            />
            <p className="text-[11px] text-slate-500">
              Dipakai untuk menghitung persentase utilisasi di Kendali Stok.
            </p>
          </div>
        </div>
      </div>

      {/* Foto Fasilitas Gudang (Multi-Image + Crop / Re-Crop + Configurable Limit) */}
      <div className="space-y-3 pt-1">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <Label htmlFor={`${idPrefix}-image`} className="text-xs font-semibold text-slate-700 block">
              Foto Fasilitas Gudang ({currentImages.length}/{maxImages})
            </Label>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Unggah lebih dari 1 foto untuk menampilkan galeri thumbnail di halaman detail gudang.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="text-[11px] font-medium text-slate-600 whitespace-nowrap">
              Total Gambar:
            </span>
            <div className="w-28">
              <Select value={String(maxImages)} onValueChange={handleMaxImagesChange}>
                <SelectTrigger
                  id={`${idPrefix}-max-images`}
                  aria-label="Atur total gambar maksimal"
                  className="h-8 text-xs"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {IMAGE_SLOT_OPTIONS.map((count) => (
                    <SelectItem key={count} value={String(count)}>
                      {count} Foto
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        {uploadError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800"
          >
            <AlertCircleIcon size={15} className="mt-0.5 shrink-0 text-rose-600" />
            <span className="flex-1">{uploadError}</span>
          </div>
        )}

        {/* Dropzone Upload Area */}
        <div
          role="button"
          tabIndex={isLimitReached || isUploading ? -1 : 0}
          aria-disabled={isLimitReached || isUploading}
          onClick={() => {
            if (!isLimitReached && !isUploading) fileInputRef.current?.click();
          }}
          onKeyDown={(e) => {
            if ((e.key === 'Enter' || e.key === ' ') && !isLimitReached && !isUploading) {
              e.preventDefault();
              fileInputRef.current?.click();
            }
          }}
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
          className={`relative rounded-xl border-2 border-dashed p-5 text-center transition-colors ${
            isLimitReached
              ? 'border-slate-200 bg-slate-50/70 opacity-75 cursor-not-allowed'
              : 'border-slate-200 bg-slate-50/60 hover:border-[var(--ocean-500)] hover:bg-[var(--ocean-50)]/30 focus-visible:outline-none focus-visible:border-[var(--ocean-600)] focus-visible:ring-2 focus-visible:ring-[var(--ocean-600)]/20 cursor-pointer group'
          }`}
        >
          <div className="flex flex-col items-center justify-center space-y-2 pointer-events-none">
            <div className="flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-white text-[var(--ocean-600)] shadow-2xs transition-transform group-hover:scale-105">
              {isUploading ? (
                <span className="h-5 w-5 rounded-full border-2 border-[var(--ocean-600)]/30 border-t-[var(--ocean-600)] animate-spin" />
              ) : (
                <ImageIcon size={22} />
              )}
            </div>
            <div>
              <span className="block text-xs font-bold text-slate-800">
                {isUploading
                  ? 'Sedang Mengunggah Foto Gudang...'
                  : isLimitReached
                    ? `Total ${maxImages} Foto Sudah Terpenuhi`
                    : 'Klik untuk Unggah Foto Gudang atau Drag & Drop ke sini'}
              </span>
              <p className="mt-0.5 text-[11px] text-slate-500">
                {isLimitReached
                  ? 'Ubah pilihan Total Gambar di kanan atas atau hapus salah satu foto untuk mengganti.'
                  : 'Mendukung WebP, PNG, JPG, AVIF (Maks. 10MB). Pemotongan (crop) otomatis terbuka segera setelah foto diunggah.'}
              </p>
            </div>
          </div>
        </div>

        <input
          ref={fileInputRef}
          id={`${idPrefix}-image`}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/avif"
          multiple
          disabled={isUploading || isLimitReached}
          onChange={handleFileUpload}
          className="hidden"
        />

        {/* Daftar Thumbnail Terpasang (dengan Crop Ulang, Jadikan Utama, Hapus) */}
        {currentImages.length > 0 && (
          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-700">
              <span>
                Daftar Foto Terpasang ({currentImages.length} dari {maxImages})
              </span>
              <span className="font-normal normal-case text-slate-400">
                Klik &quot;Crop Ulang&quot; untuk atur posisi lagi
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {currentImages.map((imgUrl, idx) => {
                const isPrimary = idx === 0;
                return (
                  <div
                    key={`${imgUrl}-${idx}`}
                    className={`group relative aspect-[4/3] overflow-hidden rounded-lg border bg-slate-100 ${
                      isPrimary
                        ? 'border-[var(--ocean-600)] ring-2 ring-[var(--ocean-600)]/30 shadow-xs'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={imgUrl}
                      alt={`Foto gudang ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />

                    {isPrimary && (
                      <div className="absolute left-1.5 top-1.5 inline-flex items-center gap-1 rounded bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold text-white shadow-xs">
                        <StarIcon size={10} className="fill-current" />
                        <span>Utama</span>
                      </div>
                    )}

                    {/* Hover Overlay Actions */}
                    <div className="absolute inset-0 flex flex-col justify-between bg-slate-900/60 p-2 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
                      <div className="flex items-center justify-between gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            setCropModal({ isOpen: true, index: idx, url: imgUrl })
                          }
                          className="flex h-7 items-center gap-1 rounded-md bg-[var(--ocean-600)] px-2 text-[11px] font-semibold text-white shadow-xs transition-colors hover:bg-[var(--ocean-700)] cursor-pointer"
                          title="Crop ulang / atur posisi foto"
                        >
                          <CropIcon size={12} />
                          <span>Crop Ulang</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveImage(idx)}
                          className="flex h-7 w-7 items-center justify-center rounded-md bg-rose-600/90 text-white shadow-xs transition-colors hover:bg-rose-700 cursor-pointer"
                          title="Hapus foto ini"
                          aria-label={`Hapus foto gudang ${idx + 1}`}
                        >
                          <TrashIcon size={13} />
                        </button>
                      </div>

                      {!isPrimary && (
                        <button
                          type="button"
                          onClick={() => handleSetPrimaryImage(idx)}
                          className="w-full rounded bg-white/95 px-2 py-1 text-[10px] font-bold text-slate-900 shadow-xs transition-colors hover:bg-white cursor-pointer"
                        >
                          Jadikan Utama
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {showStatusToggle && (
        <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
          <div>
            <span className="text-xs font-semibold text-slate-800 block">
              Status Operasional Gudang
            </span>
            <span className="text-[11px] text-slate-500">
              Gudang aktif dapat menerima stok inbound dan tampil di etalase publik.
            </span>
          </div>
          <label
            htmlFor={`${idPrefix}-is-active`}
            className="inline-flex items-center gap-2 cursor-pointer select-none"
          >
            <Checkbox
              id={`${idPrefix}-is-active`}
              checked={values.isActive}
              onCheckedChange={(checked) =>
                onChange({ ...values, isActive: checked === true })
              }
            />
            <span
              className={`text-xs font-bold ${
                values.isActive ? 'text-emerald-700' : 'text-slate-500'
              }`}
            >
              {values.isActive ? 'Aktif' : 'Nonaktif'}
            </span>
          </label>
        </div>
      )}

      {/* Modal Crop & Re-Crop Foto Gudang */}
      <ImageCropModal
        isOpen={cropModal.isOpen}
        imageUrl={cropModal.url}
        uploadEndpoint="/api/upload-warehouse"
        title="Sesuaikan Potongan Foto Gudang"
        onClose={() => setCropModal({ isOpen: false, index: -1, url: '' })}
        onApplyCrop={(newCroppedUrl) => {
          if (cropModal.index < 0 || cropModal.index >= currentImages.length) return;
          const next = [...currentImages];
          next[cropModal.index] = newCroppedUrl;
          updateImages(next);
        }}
      />
    </div>
  );
}
