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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@fisherytrade/ui';
import {
  DEFAULT_STORAGE_TYPES,
  STORAGE_CONDITION_PRESETS,
  classifyStorageTone,
} from '@fisherytrade/api/storage-types';
import {
  PackageIcon,
  ChevronLeftIcon,
  CheckIcon,
  AlertCircleIcon,
  ShieldCheckIcon,
  FileTextIcon,
  WarehouseIcon,
  ImageIcon,
  TrashIcon,
  PlusIcon,
  CloseIcon,
  StarIcon,
} from '@fisherytrade/ui/icons';
import { createProductOptionAction } from '../../settings/actions';
import {
  createProductAction,
  CreateProductInput,
  updateProductAction,
} from '../actions';
import { ImageCropModal } from './ImageCropModal';
import { ExportPackagingInput } from '../ExportPackagingInput';

// Clean SVG Icons for Crop & Refresh
function CropIcon({ size = 14, className = '' }: { size?: number; className?: string }) {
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
      <path d="M6 2v14a2 2 0 0 0 2 2h14" />
      <path d="M18 22V8a2 2 0 0 0-2-2H2" />
    </svg>
  );
}

function RefreshCwIcon({ size = 12, className = '' }: { size?: number; className?: string }) {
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
      <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
      <path d="M3 3v5h5" />
      <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
      <path d="M16 16h5v5" />
    </svg>
  );
}

// Generate guaranteed unique collision-resistant SKU
function generateUniqueSku(nameOrSpecies?: string, formType?: string): string {
  const clean = (str?: string) =>
    (str || '')
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 4);

  const prefix = clean(nameOrSpecies) || 'FISH';
  const formCode = clean(formType) || 'WR';
  // Monotonic time token in base36 (last 4 chars) + random 4-char token (36^4 = 1.6M permutations per ms)
  const timeToken = Date.now().toString(36).toUpperCase().slice(-4);
  const randToken = Math.random().toString(36).toUpperCase().slice(2, 6);

  return `SKU-${prefix}-${formCode}-${timeToken}${randToken}`;
}

const PACKAGING_PRESETS = [
  'IQF 10kg master carton (10x1kg polybag)',
  'Block Frozen 2x10kg carton',
  'IVP (Individually Vacuum Packed) 5kg master carton',
  'Interleaved 10kg master carton',
];

export interface InitialProductForEdit {
  id: string;
  sku: string;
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
  images?: string[];
  descriptionId?: string | null;
  descriptionEn?: string | null;
  storageType?: string | null;
  storageRequirement?: string | null;
  isActive: boolean;
}

export function NewProductClient({
  formOptions,
  gradeOptions,
  initialInnerOptions = [],
  initialMasterOptions = [],
  storageTypeOptions = [...DEFAULT_STORAGE_TYPES],
  mode = 'create',
  initialProduct,
}: {
  formOptions: string[];
  gradeOptions: string[];
  initialInnerOptions?: string[];
  initialMasterOptions?: string[];
  storageTypeOptions?: string[];
  mode?: 'create' | 'edit';
  initialProduct?: InitialProductForEdit;
}) {
  const isEdit = mode === 'edit' && Boolean(initialProduct);
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isActive, setIsActive] = useState<boolean>(initialProduct?.isActive ?? true);

  // Crop Modal state
  const [cropModal, setCropModal] = useState<{
    isOpen: boolean;
    index: number;
    url: string;
  }>({
    isOpen: false,
    index: 0,
    url: '',
  });

  // Local state for options to enable dynamic quick-add without page reload
  const [localFormOptions, setLocalFormOptions] = useState<string[]>(() => {
    const list = [...formOptions];
    if (initialProduct?.form && !list.includes(initialProduct.form)) {
      list.unshift(initialProduct.form);
    }
    return list;
  });
  const [localGradeOptions, setLocalGradeOptions] = useState<string[]>(() => {
    const list = [...gradeOptions];
    if (initialProduct?.grade && !list.includes(initialProduct.grade)) {
      list.unshift(initialProduct.grade);
    }
    return list;
  });
  const [localStorageTypeOptions, setLocalStorageTypeOptions] = useState<string[]>(() => {
    const list = [...storageTypeOptions];
    if (initialProduct?.storageType && !list.includes(initialProduct.storageType)) {
      list.unshift(initialProduct.storageType);
    }
    return list.length > 0 ? list : [...DEFAULT_STORAGE_TYPES];
  });

  // Quick Add state for Bentuk Olahan
  const [showAddFormInline, setShowAddFormInline] = useState(false);
  const [newFormDraft, setNewFormDraft] = useState('');
  const [isSavingForm, setIsSavingForm] = useState(false);
  const [formQuickError, setFormQuickError] = useState<string | null>(null);

  // Quick Add state for Mutu / Grade
  const [showAddGradeInline, setShowAddGradeInline] = useState(false);
  const [newGradeDraft, setNewGradeDraft] = useState('');
  const [isSavingGrade, setIsSavingGrade] = useState(false);
  const [gradeQuickError, setGradeQuickError] = useState<string | null>(null);

  // Quick Add state for Jenis Penyimpanan
  const [showAddStorageInline, setShowAddStorageInline] = useState(false);
  const [newStorageDraft, setNewStorageDraft] = useState('');
  const [isSavingStorage, setIsSavingStorage] = useState(false);
  const [storageQuickError, setStorageQuickError] = useState<string | null>(null);

  // Form State - SKU auto-filled with unique code on create, prefilled on edit
  const [form, setForm] = useState<CreateProductInput>(() => {
    if (isEdit && initialProduct) {
      return {
        sku: initialProduct.sku,
        nameId: initialProduct.nameId,
        nameEn: initialProduct.nameEn || '',
        species: initialProduct.species,
        scientificName: initialProduct.scientificName || '',
        form: initialProduct.form || formOptions[0] || '',
        grade: initialProduct.grade || '',
        packaging: initialProduct.packaging || 'IQF 10kg master carton (10x1kg polybag)',
        minOrderKg: initialProduct.minOrderKg ?? 100,
        refPriceIdr: initialProduct.refPriceIdr ?? 75000,
        refPriceUsd: initialProduct.refPriceUsd ?? undefined,
        images: initialProduct.images ?? [],
        descriptionId: initialProduct.descriptionId || '',
        descriptionEn: initialProduct.descriptionEn || '',
        storageType: initialProduct.storageType || DEFAULT_STORAGE_TYPES[0],
        storageRequirement: initialProduct.storageRequirement || '',
      };
    }
    return {
      sku: generateUniqueSku('FISH', formOptions[0]),
      nameId: '',
      nameEn: '',
      species: '',
      scientificName: '',
      form: formOptions[0] ?? '',
      grade: gradeOptions[0] ?? '',
      packaging: 'IQF 10kg master carton (10x1kg polybag)',
      minOrderKg: 100,
      refPriceIdr: 75000,
      refPriceUsd: 4.8,
      images: [],
      descriptionId: '',
      storageType: storageTypeOptions[0] || DEFAULT_STORAGE_TYPES[0],
      storageRequirement: '',
    };
  });

  // Calculate completeness progress
  const completeness = useMemo(() => {
    const checks = [
      Boolean(form.sku.trim()),
      Boolean(form.nameId.trim()),
      Boolean(form.species.trim()),
      Boolean(form.form.trim()),
      Boolean(form.grade?.trim()),
      Boolean(form.packaging.trim()),
      Boolean(form.minOrderKg > 0),
      Boolean(form.refPriceIdr > 0),
      Boolean(form.images && form.images.length > 0),
    ];
    const score = checks.filter(Boolean).length;
    const percentage = Math.round((score / checks.length) * 100);
    return { score, total: checks.length, percentage };
  }, [form]);

  // Quick-Add action handlers
  const handleQuickAddForm = async () => {
    const trimmed = newFormDraft.trim();
    if (trimmed.length < 2) {
      setFormQuickError('Nama bentuk olahan minimal 2 karakter.');
      return;
    }
    if (localFormOptions.some((o) => o.toLowerCase() === trimmed.toLowerCase())) {
      setFormQuickError('Pilihan bentuk olahan ini sudah ada.');
      return;
    }

    setFormQuickError(null);
    setIsSavingForm(true);

    try {
      const res = await createProductOptionAction('form', trimmed);
      if (!res.success) {
        setFormQuickError(res.error);
        return;
      }
      setLocalFormOptions((prev) => [...prev, trimmed]);
      setForm((prev) => ({
        ...prev,
        form: trimmed,
        sku: prev.sku || generateUniqueSku('FISH', trimmed),
      }));
      setNewFormDraft('');
      setShowAddFormInline(false);
    } catch (err: any) {
      setFormQuickError(err?.message || 'Gagal menyimpan pilihan.');
    } finally {
      setIsSavingForm(false);
    }
  };

  const handleQuickAddGrade = async () => {
    const trimmed = newGradeDraft.trim();
    if (trimmed.length < 2) {
      setGradeQuickError('Nama mutu/grade minimal 2 karakter.');
      return;
    }
    if (localGradeOptions.some((o) => o.toLowerCase() === trimmed.toLowerCase())) {
      setGradeQuickError('Pilihan mutu/grade ini sudah ada.');
      return;
    }

    setGradeQuickError(null);
    setIsSavingGrade(true);

    try {
      const res = await createProductOptionAction('grade', trimmed);
      if (!res.success) {
        setGradeQuickError(res.error);
        return;
      }
      setLocalGradeOptions((prev) => [...prev, trimmed]);
      setForm((prev) => ({
        ...prev,
        grade: trimmed,
      }));
      setNewGradeDraft('');
      setShowAddGradeInline(false);
    } catch (err: any) {
      setGradeQuickError(err?.message || 'Gagal menyimpan pilihan.');
    } finally {
      setIsSavingGrade(false);
    }
  };

  const handleQuickAddStorageType = async () => {
    const trimmed = newStorageDraft.trim();
    if (trimmed.length < 2) {
      setStorageQuickError('Nama jenis penyimpanan minimal 2 karakter.');
      return;
    }
    if (localStorageTypeOptions.some((o) => o.toLowerCase() === trimmed.toLowerCase())) {
      setStorageQuickError('Jenis penyimpanan ini sudah ada.');
      return;
    }

    setStorageQuickError(null);
    setIsSavingStorage(true);

    try {
      const res = await createProductOptionAction('storage_type', trimmed);
      if (!res.success) {
        setStorageQuickError(res.error);
        return;
      }
      setLocalStorageTypeOptions((prev) => [...prev, trimmed]);
      setForm((prev) => ({
        ...prev,
        storageType: trimmed,
      }));
      setNewStorageDraft('');
      setShowAddStorageInline(false);
    } catch (err: any) {
      setStorageQuickError(err?.message || 'Gagal menyimpan pilihan.');
    } finally {
      setIsSavingStorage(false);
    }
  };

  // Upload handler for product images
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setIsUploading(true);
    setUploadError(null);

    const uploadedUrls: string[] = [];

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const formData = new FormData();
        formData.append('file', file);

        const res = await fetch('/api/upload-product', {
          method: 'POST',
          body: formData,
        });

        const data = await res.json();
        if (data.success && data.url) {
          uploadedUrls.push(data.url);
        } else {
          throw new Error(data.error || 'Gagal mengunggah foto');
        }
      }

      const currentLength = (form.images || []).length;
      setForm((prev) => ({
        ...prev,
        images: [...(prev.images || []), ...uploadedUrls],
      }));

      // Langsung buka modal crop begitu foto selesai diunggah
      if (uploadedUrls.length > 0) {
        setCropModal({
          isOpen: true,
          index: currentLength,
          url: uploadedUrls[0],
        });
      }
    } catch (err: any) {
      setUploadError(err.message || 'Terjadi kesalahan saat mengunggah foto.');
    } finally {
      setIsUploading(false);
      e.target.value = '';
    }
  };

  const handleRemoveImage = (indexToRemove: number) => {
    setForm((prev) => ({
      ...prev,
      images: (prev.images || []).filter((_, idx) => idx !== indexToRemove),
    }));
  };

  const handleSetPrimaryImage = (indexToPrimary: number) => {
    setForm((prev) => {
      const current = [...(prev.images || [])];
      if (indexToPrimary <= 0 || indexToPrimary >= current.length) return prev;
      const [item] = current.splice(indexToPrimary, 1);
      current.unshift(item);
      return {
        ...prev,
        images: current,
      };
    });
  };

  // Auto calculate USD estimation when IDR changes (assume rate approx 15,800 IDR/USD)
  const handlePriceIdrChange = (val: number) => {
    const usd = Number((val / 15800).toFixed(2));
    setForm((prev) => ({
      ...prev,
      refPriceIdr: val,
      refPriceUsd: usd,
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!form.sku.trim() || !form.nameId.trim() || !form.species.trim()) {
      setErrorMessage('Mohon lengkapi field wajib: Kode SKU, Nama Produk, dan Spesies Latin.');
      return;
    }

    startTransition(async () => {
      if (isEdit && initialProduct) {
        const res = await updateProductAction({
          id: initialProduct.id,
          sku: form.sku,
          nameId: form.nameId,
          nameEn: form.nameEn,
          species: form.species,
          scientificName: form.scientificName?.trim() || null,
          form: form.form,
          grade: form.grade?.trim() || null,
          packaging: form.packaging,
          minOrderKg: form.minOrderKg,
          refPriceIdr: form.refPriceIdr,
          refPriceUsd: form.refPriceUsd ?? null,
          images: form.images,
          descriptionId: form.descriptionId?.trim() || null,
          descriptionEn: form.descriptionEn?.trim() || null,
          storageType: form.storageType?.trim() || DEFAULT_STORAGE_TYPES[0],
          storageRequirement: form.storageRequirement?.trim() || null,
          isActive,
        });
        if (res.success) {
          router.push('/products');
          router.refresh();
        } else {
          setErrorMessage(res.error || 'Terjadi kesalahan saat memperbarui komoditas.');
        }
        return;
      }

      const res = await createProductAction(form);
      if (res.success) {
        router.push('/products');
      } else {
        setErrorMessage(res.error || 'Terjadi kesalahan saat menyimpan komoditas.');
      }
    });
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto w-full pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="min-w-0">
          <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            {isEdit ? `Edit Komoditas (${initialProduct?.sku})` : 'Tambah Komoditas Baru'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            {isEdit
              ? 'Perbarui detail produk, foto, kemasan, harga acuan, atau status tayang katalog.'
              : 'Lengkapi detail produk, kemasan, dan harga acuan untuk katalog.'}
          </p>
        </div>

        <div className="shrink-0">
          <Link href="/products">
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
              Gagal Menyimpan Komoditas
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
            {/* Card 1: Identitas Komoditas */}
            <Card className="border-slate-200 shadow-xs">
              <CardHeader className="p-4 sm:p-5 border-b border-slate-100 bg-slate-50/50">
                <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[var(--ocean-600)] text-white text-xs font-bold">
                    1
                  </span>
                  Identitas & Kode Komoditas
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 sm:p-5 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between h-6">
                      <Label htmlFor="sku" className="text-xs font-semibold text-slate-700">
                        Kode SKU Master *
                      </Label>
                      <button
                        type="button"
                        onClick={() => {
                          const newSku = generateUniqueSku(form.nameId || form.species, form.form);
                          setForm((prev) => ({ ...prev, sku: newSku }));
                        }}
                        className="text-[11px] font-semibold text-[var(--ocean-600)] hover:text-[var(--ocean-700)] flex items-center gap-1 transition-colors"
                        title="Generate kode SKU unik baru"
                      >
                        <RefreshCwIcon size={12} />
                        <span>Acak Ulang</span>
                      </button>
                    </div>
                    <Input
                      id="sku"
                      required
                      placeholder="SKU-FISH-WR-XXXX"
                      value={form.sku}
                      onChange={(e) => setForm({ ...form, sku: e.target.value.toUpperCase() })}
                      className="text-xs font-mono uppercase bg-slate-50/40 focus:bg-white"
                    />
                    <p className="text-[11px] text-slate-500">
                      Auto-generate unik (dapat disesuaikan manual).
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between h-6">
                      <Label htmlFor="species" className="text-xs font-semibold text-slate-700">
                        Spesies Latin / Ilmiah *
                      </Label>
                    </div>
                    <Input
                      id="species"
                      required
                      placeholder="Contoh: Epinephelus coioides"
                      value={form.species}
                      onChange={(e) => setForm({ ...form, species: e.target.value })}
                      className="text-xs italic"
                    />
                    <p className="text-[11px] text-slate-500">
                      Nama taksonomi ilmiah resmi untuk sertifikasi HC.
                    </p>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="nameId" className="text-xs font-semibold text-slate-700">
                    Nama Komoditas *
                  </Label>
                  <Input
                    id="nameId"
                    required
                    placeholder="Kerapu lumpur beku utuh"
                    value={form.nameId}
                    onChange={(e) => setForm({ ...form, nameId: e.target.value })}
                    className="text-xs font-medium"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="nameEn" className="text-xs font-semibold text-slate-700">
                    Product Name (English)
                  </Label>
                  <Input
                    id="nameEn"
                    placeholder="e.g. Frozen Mud Grouper Whole Round"
                    value={form.nameEn || ''}
                    onChange={(e) => setForm({ ...form, nameEn: e.target.value })}
                    className="text-xs"
                  />
                  <p className="text-[11px] text-slate-500">
                    Used for commercial export invoices, packing lists, and international buyer catalog.
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Card 2: Spesifikasi Olahan & Kemasan */}
            <Card className="border-slate-200 shadow-xs">
              <CardHeader className="p-4 sm:p-5 border-b border-slate-100 bg-slate-50/50">
                <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[var(--ocean-600)] text-white text-xs font-bold">
                    2
                  </span>
                  Spesifikasi Olahan, Mutu & Kemasan
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 sm:p-5 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Bentuk Olahan */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between h-6">
                      <Label htmlFor="formSelect" className="text-xs font-semibold text-slate-700">
                        Bentuk Olahan *
                      </Label>
                      <button
                        type="button"
                        onClick={() => {
                          setShowAddFormInline((prev) => !prev);
                          setFormQuickError(null);
                        }}
                        className="text-[11px] font-semibold text-[var(--ocean-600)] hover:text-[var(--ocean-700)] inline-flex items-center gap-1 transition-colors"
                      >
                        <PlusIcon className="w-3 h-3" />
                        {showAddFormInline ? 'Batal' : 'Tambah Baru'}
                      </button>
                    </div>

                    {showAddFormInline ? (
                      <div className="p-3 rounded-lg border border-[var(--ocean-200)] bg-[var(--ocean-50)]/40 space-y-2 animate-in fade-in-50 duration-150">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-bold text-slate-800">
                            Tambah Bentuk Olahan Baru
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setShowAddFormInline(false);
                              setNewFormDraft('');
                              setFormQuickError(null);
                            }}
                            aria-label="Tutup form tambah bentuk olahan"
                            className="text-slate-400 hover:text-slate-600 p-1 inline-flex items-center justify-center"
                          >
                            <CloseIcon size={14} />
                          </button>
                        </div>
                        <div className="flex gap-1.5">
                          <Input
                            autoFocus
                            placeholder="Contoh: Smoked Vacuum"
                            value={newFormDraft}
                            onChange={(e) => setNewFormDraft(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleQuickAddForm();
                              }
                            }}
                            className="text-xs h-8 bg-white flex-1"
                          />
                          <Button
                            type="button"
                            size="sm"
                            onClick={handleQuickAddForm}
                            disabled={isSavingForm || !newFormDraft.trim()}
                            className="h-8 px-3 text-xs bg-[var(--ocean-600)] hover:bg-[var(--ocean-700)] text-white font-medium shrink-0"
                          >
                            {isSavingForm ? 'Menyimpan...' : 'Simpan'}
                          </Button>
                        </div>
                        {formQuickError && (
                          <p className="text-[11px] text-red-600 font-medium">{formQuickError}</p>
                        )}
                      </div>
                    ) : (
                      <select
                        id="formSelect"
                        value={form.form}
                        onChange={(e) => {
                          if (e.target.value === '__ADD_NEW__') {
                            setShowAddFormInline(true);
                          } else {
                            setForm({ ...form, form: e.target.value });
                          }
                        }}
                        className="w-full text-xs h-10 px-3 rounded-lg border border-slate-200 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-[var(--ocean-600)]/20 focus:border-[var(--ocean-600)]"
                      >
                        {localFormOptions.length === 0 && (
                          <option value="">Belum ada pilihan — tambah baru</option>
                        )}
                        {localFormOptions.map((f) => (
                          <option key={f} value={f}>
                            {f}
                          </option>
                        ))}
                        <option value="__ADD_NEW__" className="font-semibold text-[var(--ocean-600)]">
                          + Tambah Bentuk Olahan Baru...
                        </option>
                      </select>
                    )}
                  </div>

                  {/* Mutu / Grade Standar */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between h-6">
                      <Label htmlFor="gradeSelect" className="text-xs font-semibold text-slate-700">
                        Mutu / Grade Standar
                      </Label>
                      <button
                        type="button"
                        onClick={() => {
                          setShowAddGradeInline((prev) => !prev);
                          setGradeQuickError(null);
                        }}
                        className="text-[11px] font-semibold text-[var(--ocean-600)] hover:text-[var(--ocean-700)] inline-flex items-center gap-1 transition-colors"
                      >
                        <PlusIcon className="w-3 h-3" />
                        {showAddGradeInline ? 'Batal' : 'Tambah Baru'}
                      </button>
                    </div>

                    {showAddGradeInline ? (
                      <div className="p-3 rounded-lg border border-[var(--ocean-200)] bg-[var(--ocean-50)]/40 space-y-2 animate-in fade-in-50 duration-150">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-bold text-slate-800">
                            Tambah Mutu / Grade Baru
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setShowAddGradeInline(false);
                              setNewGradeDraft('');
                              setGradeQuickError(null);
                            }}
                            aria-label="Tutup form tambah mutu"
                            className="text-slate-400 hover:text-slate-600 p-1 inline-flex items-center justify-center"
                          >
                            <CloseIcon size={14} />
                          </button>
                        </div>
                        <div className="flex gap-1.5">
                          <Input
                            autoFocus
                            placeholder="Contoh: Grade A+ (Premium Frozen)"
                            value={newGradeDraft}
                            onChange={(e) => setNewGradeDraft(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleQuickAddGrade();
                              }
                            }}
                            className="text-xs h-8 bg-white flex-1"
                          />
                          <Button
                            type="button"
                            size="sm"
                            onClick={handleQuickAddGrade}
                            disabled={isSavingGrade || !newGradeDraft.trim()}
                            className="h-8 px-3 text-xs bg-[var(--ocean-600)] hover:bg-[var(--ocean-700)] text-white font-medium shrink-0"
                          >
                            {isSavingGrade ? 'Menyimpan...' : 'Simpan'}
                          </Button>
                        </div>
                        {gradeQuickError && (
                          <p className="text-[11px] text-red-600 font-medium">{gradeQuickError}</p>
                        )}
                      </div>
                    ) : (
                      <select
                        id="gradeSelect"
                        value={form.grade || ''}
                        onChange={(e) => {
                          if (e.target.value === '__ADD_NEW__') {
                            setShowAddGradeInline(true);
                          } else {
                            setForm({ ...form, grade: e.target.value });
                          }
                        }}
                        className="w-full text-xs h-10 px-3 rounded-lg border border-slate-200 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-[var(--ocean-600)]/20 focus:border-[var(--ocean-600)]"
                      >
                        {localGradeOptions.length === 0 && (
                          <option value="">Belum ada pilihan — tambah baru</option>
                        )}
                        {localGradeOptions.map((g) => (
                          <option key={g} value={g}>
                            {g}
                          </option>
                        ))}
                        <option value="__ADD_NEW__" className="font-semibold text-[var(--ocean-600)]">
                          + Tambah Mutu / Grade Baru...
                        </option>
                      </select>
                    )}
                  </div>
                </div>

                {/* Kemasan Ekspor Standar with Database Options & Inline Add */}
                <ExportPackagingInput
                  id="packaging"
                  value={form.packaging}
                  onChange={(val) => setForm({ ...form, packaging: val })}
                  initialInnerOptions={initialInnerOptions}
                  initialMasterOptions={initialMasterOptions}
                />

                {/* Jenis Penyimpanan & Kondisi Simpan (Customable) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between h-6">
                      <Label htmlFor="storageTypeSelect" className="text-xs font-semibold text-slate-700">
                        Jenis Penyimpanan (Storage) *
                      </Label>
                      <button
                        type="button"
                        onClick={() => {
                          setShowAddStorageInline((prev) => !prev);
                          setStorageQuickError(null);
                        }}
                        className="text-[11px] font-semibold text-[var(--ocean-600)] hover:text-[var(--ocean-700)] inline-flex items-center gap-1 transition-colors"
                      >
                        <PlusIcon className="w-3 h-3" />
                        {showAddStorageInline ? 'Batal' : 'Tambah Custom'}
                      </button>
                    </div>

                    {showAddStorageInline ? (
                      <div className="p-3 rounded-lg border border-[var(--ocean-200)] bg-[var(--ocean-50)]/40 space-y-2 animate-in fade-in-50 duration-150">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-bold text-slate-800">
                            Tambah Jenis Penyimpanan Baru
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setShowAddStorageInline(false);
                              setNewStorageDraft('');
                              setStorageQuickError(null);
                            }}
                            aria-label="Tutup form tambah jenis penyimpanan"
                            className="text-slate-400 hover:text-slate-600 p-1 inline-flex items-center justify-center"
                          >
                            <CloseIcon size={14} />
                          </button>
                        </div>
                        <div className="flex gap-1.5">
                          <Input
                            autoFocus
                            placeholder="Contoh: Chilled Storage"
                            value={newStorageDraft}
                            onChange={(e) => setNewStorageDraft(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleQuickAddStorageType();
                              }
                            }}
                            className="text-xs h-8 bg-white flex-1"
                          />
                          <Button
                            type="button"
                            size="sm"
                            onClick={handleQuickAddStorageType}
                            disabled={isSavingStorage || !newStorageDraft.trim()}
                            className="h-8 px-3 text-xs bg-[var(--ocean-600)] hover:bg-[var(--ocean-700)] text-white font-medium shrink-0"
                          >
                            {isSavingStorage ? 'Menyimpan...' : 'Simpan'}
                          </Button>
                        </div>
                        {storageQuickError && (
                          <p className="text-[11px] text-red-600 font-medium">{storageQuickError}</p>
                        )}
                      </div>
                    ) : (
                      <Select
                        value={form.storageType || DEFAULT_STORAGE_TYPES[0]}
                        onValueChange={(val) => setForm({ ...form, storageType: val })}
                      >
                        <SelectTrigger id="storageTypeSelect" className="h-10 text-xs">
                          <SelectValue placeholder="Pilih jenis penyimpanan" />
                        </SelectTrigger>
                        <SelectContent>
                          {localStorageTypeOptions.map((st) => (
                            <SelectItem key={st} value={st} className="text-xs">
                              {st}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="storageRequirement" className="text-xs font-semibold text-slate-700 flex items-center h-6">
                      Kebutuhan Suhu / Kondisi Simpan
                    </Label>
                    <Input
                      id="storageRequirement"
                      placeholder="Contoh: -25°C s.d. -40°C atau Ambient / Dry"
                      value={form.storageRequirement || ''}
                      onChange={(e) => setForm({ ...form, storageRequirement: e.target.value })}
                      className="text-xs h-10 bg-white"
                    />
                    <div className="flex flex-wrap gap-1 pt-0.5">
                      {STORAGE_CONDITION_PRESETS[
                        classifyStorageTone(form.storageType || DEFAULT_STORAGE_TYPES[0])
                      ].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setForm({ ...form, storageRequirement: preset })}
                          className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-medium text-slate-600 hover:border-[var(--ocean-300)] hover:bg-[var(--ocean-50)] hover:text-[var(--ocean-800)] transition-colors"
                        >
                          {preset}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Card 3: Foto & Dokumentasi Visual Komoditas */}
            <Card className="border-slate-200 shadow-xs">
              <CardHeader className="p-4 sm:p-5 border-b border-slate-100 bg-slate-50/50">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[var(--ocean-600)] text-white text-xs font-bold">
                      3
                    </span>
                    Foto & Dokumentasi Visual Komoditas
                  </CardTitle>
                  <Badge variant="outline" className="text-[11px] text-slate-600 bg-white">
                    {form.images?.length || 0} Foto Terpasang
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="p-4 sm:p-5 space-y-4">
                {/* Upload Error Banner */}
                {uploadError && (
                  <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-lg text-xs flex items-center justify-between">
                    <span>{uploadError}</span>
                    <button
                      type="button"
                      onClick={() => setUploadError(null)}
                      className="font-bold text-rose-900 ml-2"
                    >
                      &times;
                    </button>
                  </div>
                )}

                {/* Dropzone Upload Area */}
                <div className="relative border-2 border-dashed border-slate-300 hover:border-[var(--ocean-600)] rounded-xl p-5 text-center transition-colors bg-slate-50/60 hover:bg-[var(--ocean-50)]/30 group">
                  <input
                    type="file"
                    id="productImageInput"
                    accept="image/png,image/jpeg,image/webp,image/avif"
                    multiple
                    disabled={isUploading}
                    onChange={handleFileUpload}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed z-10"
                  />
                  <div className="flex flex-col items-center justify-center space-y-2 pointer-events-none">
                    <div className="w-12 h-12 rounded-full bg-white shadow-xs border border-slate-200 flex items-center justify-center text-[var(--ocean-600)] group-hover:scale-105 transition-transform">
                      {isUploading ? (
                        <span className="w-5 h-5 border-2 border-[var(--ocean-600)]/30 border-t-[var(--ocean-600)] rounded-full animate-spin" />
                      ) : (
                        <ImageIcon size={24} />
                      )}
                    </div>
                    <div>
                      <span className="text-xs font-bold text-slate-800 block">
                        {isUploading
                          ? 'Sedang Mengunggah Foto...'
                          : 'Klik untuk Unggah Foto Komoditas atau Drag & Drop ke sini'}
                      </span>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Mendukung WebP, PNG, JPG (Maks. 10MB). Pemotongan (crop) otomatis terbuka segera setelah foto diunggah.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Uploaded Images Thumbnails */}
                {form.images && form.images.length > 0 && (
                  <div className="space-y-2 pt-1">
                    <div className="text-[11px] font-semibold text-slate-700 uppercase tracking-wider flex items-center justify-between">
                      <span>Daftar Foto Terpasang ({form.images.length})</span>
                      <span className="text-slate-400 font-normal">Klik "Crop Ulang" untuk atur posisi lagi</span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                      {form.images.map((imgUrl, idx) => {
                        const isPrimary = idx === 0;
                        return (
                          <div
                            key={`${imgUrl}-${idx}`}
                            className={`group relative aspect-[4/3] rounded-lg overflow-hidden border bg-slate-100 ${
                              isPrimary
                                ? 'border-[var(--ocean-600)] ring-2 ring-[var(--ocean-600)]/30 shadow-xs'
                                : 'border-slate-200 hover:border-slate-300'
                            }`}
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={imgUrl}
                              alt={`Foto komoditas ${idx + 1}`}
                              className="w-full h-full object-cover"
                            />

                            {/* Badge Primary */}
                            {isPrimary && (
                              <div className="absolute top-1.5 left-1.5 bg-emerald-600 text-white text-[10px] font-bold px-1.5 py-0.5 rounded shadow-xs inline-flex items-center gap-1">
                                <StarIcon size={10} className="fill-current" />
                                <span>Utama</span>
                              </div>
                            )}

                            {/* Hover Overlay Actions */}
                            <div className="absolute inset-0 bg-slate-900/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-between p-2">
                              <div className="flex items-center justify-between gap-1">
                                <button
                                  type="button"
                                  onClick={() => setCropModal({ isOpen: true, index: idx, url: imgUrl })}
                                  className="h-7 px-2.5 rounded-md bg-[var(--ocean-600)] text-white text-[11px] font-semibold flex items-center gap-1 hover:bg-[var(--ocean-700)] transition-colors shadow-xs"
                                  title="Crop ulang / atur posisi foto"
                                >
                                  <CropIcon size={12} />
                                  <span>Crop Ulang</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveImage(idx)}
                                  className="w-7 h-7 rounded-md bg-rose-600/90 text-white flex items-center justify-center hover:bg-rose-700 transition-colors shadow-xs"
                                  title="Hapus foto ini"
                                >
                                  <TrashIcon size={13} />
                                </button>
                              </div>

                              {!isPrimary && (
                                <button
                                  type="button"
                                  onClick={() => handleSetPrimaryImage(idx)}
                                  className="w-full bg-white/95 text-slate-900 hover:bg-white text-[10px] font-bold py-1 px-2 rounded shadow-xs transition-colors"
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
              </CardContent>
            </Card>

            {/* Card 4: Parameter Komersial */}
            <Card className="border-slate-200 shadow-xs">
              <CardHeader className="p-4 sm:p-5 border-b border-slate-100 bg-slate-50/50">
                <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[var(--ocean-600)] text-white text-xs font-bold">
                    4
                  </span>
                  Parameter Komersial & Harga Acuan
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 sm:p-5 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="minOrderKg" className="text-xs font-semibold text-slate-700">
                      MOQ Minimum (kg) *
                    </Label>
                    <Input
                      id="minOrderKg"
                      type="number"
                      min={1}
                      required
                      value={form.minOrderKg}
                      onChange={(e) => setForm({ ...form, minOrderKg: Number(e.target.value) })}
                      className="text-xs font-mono tabular-nums"
                    />
                    <p className="text-[11px] text-slate-500">Minimum pesanan per order.</p>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="refPriceIdr" className="text-xs font-semibold text-slate-700">
                      Harga Acuan (Rp/kg) *
                    </Label>
                    <Input
                      id="refPriceIdr"
                      type="number"
                      min={1000}
                      step={500}
                      required
                      value={form.refPriceIdr}
                      onChange={(e) => handlePriceIdrChange(Number(e.target.value))}
                      className="text-xs font-mono tabular-nums"
                    />
                    <p className="text-[11px] text-slate-500">Harga dasar FOB per kilogram.</p>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="refPriceUsd" className="text-xs font-semibold text-slate-700">
                      Estimasi Harga Acuan (USD/kg)
                    </Label>
                    <Input
                      id="refPriceUsd"
                      type="number"
                      step={0.01}
                      min={0}
                      value={form.refPriceUsd || ''}
                      onChange={(e) => setForm({ ...form, refPriceUsd: Number(e.target.value) })}
                      className="text-xs font-mono tabular-nums"
                    />
                    <p className="text-[11px] text-slate-500">Kurs acuan ~Rp15.800/USD.</p>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="descriptionId" className="text-xs font-semibold text-slate-700">
                    Catatan Deskripsi Tambahan
                  </Label>
                  <textarea
                    id="descriptionId"
                    rows={3}
                    placeholder="Catatan penanganan mutu, musim panen, atau karakteristik khusus produk..."
                    value={form.descriptionId || ''}
                    onChange={(e) => setForm({ ...form, descriptionId: e.target.value })}
                    className="w-full text-xs p-3 rounded-lg border border-slate-200 bg-white text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[var(--ocean-600)]/20 focus:border-[var(--ocean-600)]"
                  />
                </div>
              </CardContent>
            </Card>

            {isEdit && (
              <Card className="border-slate-200 shadow-xs">
                <CardContent className="p-4 sm:p-5 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-xs font-bold text-slate-900">Status Tayang Katalog</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      Komoditas nonaktif disembunyikan dari katalog publik dan pembuatan order baru.
                    </div>
                  </div>
                  <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-semibold shrink-0">
                    <input
                      type="checkbox"
                      checked={isActive}
                      onChange={(e) => setIsActive(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 text-[var(--ocean-600)] focus:ring-[var(--ocean-600)]"
                    />
                    <span className={isActive ? 'text-emerald-700' : 'text-slate-500'}>
                      {isActive ? 'Aktif (Tayang)' : 'Nonaktif'}
                    </span>
                  </label>
                </CardContent>
              </Card>
            )}

            {/* Bottom Actions Bar */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
              <Link href="/products" className="w-full sm:w-auto">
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
                    <span>{isEdit ? 'Menyimpan Perubahan...' : 'Menyimpan ke Master Data...'}</span>
                  </>
                ) : (
                  <>
                    <CheckIcon size={16} />
                    <span>{isEdit ? 'Simpan Perubahan' : 'Daftarkan Komoditas Sekarang'}</span>
                  </>
                )}
              </Button>
            </div>
          </div>

          {/* Right Column: Live Catalog Card Inspector (5 Cols) */}
          <div className="lg:col-span-5 space-y-4 lg:sticky lg:top-4">
            {/* Live Card Inspector */}
            <Card className="border-slate-200 shadow-sm overflow-hidden">
              <div className="bg-gradient-to-r from-[var(--ocean-700)] to-[var(--ocean-900)] p-4 text-white">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--ocean-200)] flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    Live Catalog Card Inspector
                  </span>
                  <Badge className="bg-white/10 text-white text-[10px] border-none">
                    Preview Katalog
                  </Badge>
                </div>
                <h3 id="inspectorProductName" className="font-display font-bold text-base mt-2 truncate">
                  {form.nameId.trim() || 'Nama Komoditas Baru'}
                </h3>
                <p className="text-xs text-[var(--ocean-200)] truncate mt-0.5">
                  {form.nameEn?.trim() || 'English name will appear here'}
                </p>
              </div>

              {/* Product Image Preview in Inspector (Rasio Katalog 4:3) */}
              <div className="relative aspect-[4/3] w-full bg-slate-100 overflow-hidden border-b border-slate-200">
                {form.images && form.images.length > 0 ? (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={form.images[0]}
                      alt={form.nameId || 'Preview Foto Komoditas'}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute top-2 left-2">
                      <Badge className="bg-emerald-600 text-white text-[10px] font-bold shadow-xs inline-flex items-center gap-1">
                        <StarIcon size={10} className="fill-current" />
                        <span>Cover Utama ({form.images.length} Foto)</span>
                      </Badge>
                    </div>
                  </>
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 p-4 text-center bg-slate-50/80">
                    <ImageIcon size={28} className="text-slate-300 mb-1" />
                    <span className="text-xs font-semibold text-slate-600">Belum Ada Foto Komoditas</span>
                    <span className="text-[10px] text-slate-400 mt-0.5">
                      Unggah foto di Card 3 untuk tampil di katalog
                    </span>
                  </div>
                )}
              </div>

              <CardContent className="p-4 space-y-4 bg-white">
                {/* SKU & Species Pill */}
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-1.5 font-mono text-xs font-bold bg-slate-100 text-slate-800 px-2.5 py-1 rounded-md border border-slate-200">
                    <PackageIcon size={14} className="text-slate-500" />
                    <span>{form.sku.trim() || 'SKU-PENDING'}</span>
                  </div>
                  <Badge variant="outline" className="text-[11px] text-[var(--ocean-700)] border-[var(--ocean-200)] bg-[var(--ocean-50)]">
                    {form.grade}
                  </Badge>
                </div>

                {/* Species Latin */}
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100 text-xs">
                  <span className="text-slate-400 block text-[10px] uppercase font-bold tracking-wider">
                    Spesies Taksonomi
                  </span>
                  <span className="font-semibold text-slate-800 italic">
                    {form.species.trim() || 'Belum diisi'}
                  </span>
                </div>

                {/* Specifications Grid */}
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="p-2.5 rounded-lg border border-slate-100 bg-slate-50/50">
                    <span className="text-slate-400 block text-[10px] font-semibold">Penyimpanan</span>
                    <span className="font-bold text-slate-800 mt-0.5 block truncate">
                      {form.storageType || DEFAULT_STORAGE_TYPES[0]}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-lg border border-slate-100 bg-slate-50/50">
                    <span className="text-slate-400 block text-[10px] font-semibold">MOQ Minimum</span>
                    <span className="font-bold text-slate-800 mt-0.5 block">
                      {form.minOrderKg.toLocaleString('id-ID')} kg
                    </span>
                  </div>
                </div>

                {/* Packaging preview */}
                <div className="p-2.5 rounded-lg border border-slate-100 bg-slate-50/50 text-xs">
                  <span className="text-slate-400 block text-[10px] font-semibold">Kemasan Ekspor</span>
                  <span className="font-medium text-slate-800 mt-0.5 block truncate">
                    {form.packaging}
                  </span>
                </div>

                {/* Pricing Banner */}
                <div className="p-3 rounded-xl bg-emerald-50/80 border border-emerald-200 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] uppercase tracking-wider text-emerald-800 font-bold block">
                      Harga Acuan FOB
                    </span>
                    <span className="font-display font-bold text-emerald-900 text-base">
                      Rp {form.refPriceIdr.toLocaleString('id-ID')}
                      <span className="text-xs font-normal text-emerald-700 ml-1">/kg</span>
                    </span>
                  </div>
                  {form.refPriceUsd && (
                    <div className="text-right">
                      <span className="text-[10px] uppercase tracking-wider text-emerald-700 font-medium block">
                        Valuta USD
                      </span>
                      <span className="font-mono font-bold text-emerald-900 text-xs">
                        ${form.refPriceUsd.toFixed(2)} /kg
                      </span>
                    </div>
                  )}
                </div>

                {/* Completeness Bar */}
                <div className="pt-2 border-t border-slate-100">
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-semibold text-slate-700">Kelengkapan Data</span>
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

            {/* Quick Export Tips */}
            <Card className="border-slate-200 shadow-xs">
              <CardContent className="p-4 space-y-2.5 text-xs text-slate-600">
                <div className="flex items-center gap-2 font-bold text-slate-900">
                  <FileTextIcon size={16} className="text-[var(--ocean-600)]" />
                  <span>Pedoman Ekspor Perikanan</span>
                </div>
                <ul className="space-y-1.5 text-[11px] list-disc list-inside text-slate-600">
                  <li>Pastikan penulisan nama ilmiah sesuai standar FAO/FishBase.</li>
                  <li>Grade AAA diperuntukkan bagi komoditas fresh/frozen sashimi grade.</li>
                  <li>Suhu penyimpanan gudang wajib dipantau realtime &le; -18&deg;C.</li>
                </ul>
              </CardContent>
            </Card>
          </div>
        </div>
      </form>

      {/* Image Crop & Re-crop Modal */}
      <ImageCropModal
        isOpen={cropModal.isOpen}
        imageUrl={cropModal.url}
        onClose={() => setCropModal({ isOpen: false, index: 0, url: '' })}
        onApplyCrop={(newCroppedUrl) => {
          setForm((prev) => {
            const nextImages = [...(prev.images || [])];
            nextImages[cropModal.index] = newCroppedUrl;
            return {
              ...prev,
              images: nextImages,
            };
          });
        }}
      />
    </div>
  );
}
