'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Badge,
  Button,
  Input,
  Label,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@fisherytrade/ui';
import {
  PlusIcon,
  CheckIcon,
  AlertCircleIcon,
  ImageIcon,
  TrashIcon,
  StarIcon,
} from '@fisherytrade/ui/icons';
import type { Banner } from '@fisherytrade/api';
import {
  createBannerAction,
  updateBannerAction,
  deleteBannerAction,
  reorderBannersAction,
  toggleBannerActiveAction,
  type BannerInput,
} from './actions';
import { BannerCropModal } from './BannerCropModal';

interface BannersAdminClientProps {
  initialBanners?: Banner[];
  initialImageUrl?: string;
}

const MAX_BANNERS = 5;

// Clean SVG Icons
function UploadIcon({ size = 16, className = '' }: { size?: number; className?: string }) {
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
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="17 8 12 3 7 8" />
      <line x1="12" x2="12" y1="3" y2="15" />
    </svg>
  );
}

function CropIcon({ size = 15, className = '' }: { size?: number; className?: string }) {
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
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <path d="M6 2v14a2 2 0 0 0 2 2h14" />
      <path d="M18 22V8a2 2 0 0 0-2-2H2" />
    </svg>
  );
}

function ExternalLinkIcon({ size = 14, className = '' }: { size?: number; className?: string }) {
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
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <path d="M15 3h6v6" />
      <path d="M10 14 21 3" />
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
    </svg>
  );
}

function ChevronUpIcon({ size = 14, className = '' }: { size?: number; className?: string }) {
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
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <path d="m18 15-6-6-6 6" />
    </svg>
  );
}

function ChevronDownIcon({ size = 14, className = '' }: { size?: number; className?: string }) {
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
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

function ChevronLeftIcon({ size = 18, className = '' }: { size?: number; className?: string }) {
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
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <path d="m15 18-6-6 6-6" />
    </svg>
  );
}

function ChevronRightIcon({ size = 18, className = '' }: { size?: number; className?: string }) {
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
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <path d="m9 18 6-6-6-6" />
    </svg>
  );
}

export function BannersAdminClient({
  initialBanners = [],
}: BannersAdminClientProps) {
  const [banners, setBanners] = useState<Banner[]>(initialBanners);

  // Toast notification state
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastType, setToastType] = useState<'success' | 'error'>('success');
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((msg: string, type: 'success' | 'error' = 'success') => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToastMessage(msg);
    setToastType(type);
    toastTimerRef.current = setTimeout(() => setToastMessage(null), 4000);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Upload & Crop State
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadingCount, setUploadingCount] = useState(0);

  // Modal Crop State: digunakan untuk crop gambar baru sebelum ditambahkan ATAU re-crop banner yang sudah ada
  const [cropModalState, setCropModalState] = useState<{
    isOpen: boolean;
    imageUrl: string;
    bannerId: string | null; // null jika banner baru
    pendingFile?: File;
  }>({
    isOpen: false,
    imageUrl: '',
    bannerId: null,
  });

  // Modal Hapus State
  const [deletingBannerId, setDeletingBannerId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Inline edit state (draft edits per banner id)
  const [inlineDrafts, setInlineDrafts] = useState<Record<string, { titleId: string; isDirty: boolean }>>({});
  const [savingIds, setSavingIds] = useState<Record<string, boolean>>({});

  // Sync inline drafts whenever banners change
  useEffect(() => {
    setInlineDrafts((prev) => {
      const next = { ...prev };
      banners.forEach((b) => {
        if (!next[b.id]) {
          next[b.id] = {
            titleId: b.titleId,
            isDirty: false,
          };
        }
      });
      return next;
    });
  }, [banners]);

  // Live Preview Slider State
  const activeBanners = banners.filter((b) => b.isActive);
  const [previewIdx, setPreviewIdx] = useState(0);
  const [isPausedPreview, setIsPausedPreview] = useState(false);

  // Auto rotate preview every 5.5s
  useEffect(() => {
    if (activeBanners.length <= 1 || isPausedPreview) return;
    const interval = setInterval(() => {
      setPreviewIdx((prev) => (prev + 1) % activeBanners.length);
    }, 5500);
    return () => clearInterval(interval);
  }, [activeBanners.length, isPausedPreview]);

  // Pastikan previewIdx tidak out of bounds
  useEffect(() => {
    if (previewIdx >= activeBanners.length && activeBanners.length > 0) {
      setPreviewIdx(0);
    }
  }, [activeBanners.length, previewIdx]);

  // ==========================================
  // HANDLERS: UPLOAD & MULTIPLE FILES
  // ==========================================
  const handleFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;

    const files = Array.from(fileList);
    e.target.value = '';

    const availableSlots = MAX_BANNERS - banners.length;
    if (availableSlots <= 0) {
      showToast(`Batas maksimal ${MAX_BANNERS} gambar banner sudah tercapai. Hapus banner yang ada terlebih dahulu jika ingin menambah yang baru.`, 'error');
      return;
    }

    const filesToUpload = files.slice(0, availableSlots);
    if (files.length > availableSlots) {
      showToast(`Hanya ${availableSlots} gambar yang dapat ditambahkan karena batas maksimal adalah ${MAX_BANNERS} banner.`, 'error');
    }

    // Jika user memilih 1 gambar: buka modal crop 16:9 agar potongan rapi presisi
    if (filesToUpload.length === 1) {
      const file = filesToUpload[0];
      const reader = new FileReader();
      reader.onload = (ev) => {
        if (typeof ev.target?.result === 'string') {
          setCropModalState({
            isOpen: true,
            imageUrl: ev.target.result,
            bannerId: null, // Baru
            pendingFile: file,
          });
        }
      };
      reader.readAsDataURL(file);
      return;
    }

    // Jika user memilih banyak gambar sekaligus (> 1): langsung upload semua tanpa menimpa
    setIsUploading(true);
    setUploadingCount(filesToUpload.length);

    try {
      const newBanners: Banner[] = [];
      let currentOrder = banners.length;

      for (let i = 0; i < filesToUpload.length; i++) {
        const file = filesToUpload[i];
        const formData = new FormData();
        formData.append('file', file);

        const res = await fetch('/api/upload-banner', {
          method: 'POST',
          body: formData,
        });
        const data = await res.json();

        if (data.success && data.url) {
          currentOrder += 1;
          const createRes = await createBannerAction({
            titleId: `Banner Promo ${currentOrder}`,
            titleEn: `Promo Banner ${currentOrder}`,
            imageUrl: data.url,
            targetUrl: '',
            isActive: true,
            order: currentOrder,
          });

          if (createRes.success && createRes.banner) {
            newBanners.push(createRes.banner as Banner);
          }
        }
      }

      if (newBanners.length > 0) {
        setBanners((prev) => [...prev, ...newBanners]);
        showToast(`${newBanners.length} gambar banner berhasil diunggah dan ditambahkan.`);
      } else {
        showToast('Gagal mengunggah beberapa gambar banner.', 'error');
      }
    } catch (err: any) {
      showToast(err?.message || 'Terjadi kesalahan saat mengunggah banner.', 'error');
    } finally {
      setIsUploading(false);
      setUploadingCount(0);
    }
  };

  // Drag & drop dropzone handler
  const handleDropFiles = (e: React.DragEvent) => {
    e.preventDefault();
    if (banners.length >= MAX_BANNERS) {
      showToast(`Batas maksimal ${MAX_BANNERS} banner sudah tercapai.`, 'error');
      return;
    }
    const dtFiles = e.dataTransfer.files;
    if (dtFiles && dtFiles.length > 0) {
      const syntheticEvent = {
        target: { files: dtFiles, value: '' },
      } as unknown as React.ChangeEvent<HTMLInputElement>;
      handleFilesSelected(syntheticEvent);
    }
  };

  // ==========================================
  // HANDLERS: CROP & RE-CROP 16:9
  // ==========================================
  const handleOpenRecrop = (banner: Banner) => {
    setCropModalState({
      isOpen: true,
      imageUrl: banner.imageUrl,
      bannerId: banner.id,
    });
  };

  const handleApplyCrop = async ({ blob }: { blob: Blob; previewUrl: string }) => {
    setIsUploading(true);
    try {
      const fileToUpload = new File([blob], `banner-crop-${Date.now().toString(36)}.webp`, {
        type: 'image/webp',
      });
      const formData = new FormData();
      formData.append('file', fileToUpload);

      const res = await fetch('/api/upload-banner', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();

      if (!data.success || !data.url) {
        throw new Error(data.error || 'Gagal menyimpan hasil potongan gambar ke server.');
      }

      const croppedUrl = data.url;

      // Kasus A: Re-crop banner yang sudah ada
      if (cropModalState.bannerId) {
        const bannerId = cropModalState.bannerId;
        const updateRes = await updateBannerAction(bannerId, { imageUrl: croppedUrl });

        if (updateRes.success && updateRes.banner) {
          setBanners((prev) =>
            prev.map((b) => (b.id === bannerId ? (updateRes.banner as Banner) : b))
          );
          showToast('Potongan banner 16:9 berhasil diperbarui.');
        } else {
          showToast(updateRes.error || 'Gagal memperbarui banner.', 'error');
        }
      }
      // Kasus B: Banner baru (hasil upload 1 file)
      else {
        const nextOrder = banners.length + 1;
        const createRes = await createBannerAction({
          titleId: `Banner Promo ${nextOrder}`,
          titleEn: `Promo Banner ${nextOrder}`,
          imageUrl: croppedUrl,
          targetUrl: '',
          isActive: true,
          order: nextOrder,
        });

        if (createRes.success && createRes.banner) {
          setBanners((prev) => [...prev, createRes.banner as Banner]);
          showToast('Banner baru berhasil ditambahkan.');
        } else {
          showToast(createRes.error || 'Gagal menambahkan banner baru.', 'error');
        }
      }

      setCropModalState({ isOpen: false, imageUrl: '', bannerId: null });
    } catch (err: any) {
      showToast(err?.message || 'Terjadi kesalahan saat memproses crop.', 'error');
    } finally {
      setIsUploading(false);
    }
  };

  // ==========================================
  // HANDLERS: REORDER & TOGGLE ACTIVE
  // ==========================================
  const handleMove = async (index: number, direction: 'up' | 'down') => {
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= banners.length) return;

    const nextBanners = [...banners];
    const temp = nextBanners[index];
    nextBanners[index] = nextBanners[targetIdx];
    nextBanners[targetIdx] = temp;

    const reindexed = nextBanners.map((b, idx) => ({ ...b, order: idx + 1 }));
    setBanners(reindexed);

    try {
      const orderedIds = reindexed.map((b) => b.id);
      const res = await reorderBannersAction(orderedIds);
      if (res.success && res.banners) {
        setBanners(res.banners as Banner[]);
        showToast('Urutan tayang banner berhasil diperbarui.');
      }
    } catch {
      showToast('Gagal mengubah urutan banner.', 'error');
    }
  };

  const handleToggleActive = async (id: string) => {
    try {
      const res = await toggleBannerActiveAction(id);
      if (res.success && res.banner) {
        setBanners((prev) =>
          prev.map((b) => (b.id === id ? { ...b, isActive: res.banner!.isActive } : b))
        );
        showToast(`Banner ${res.banner.isActive ? 'diaktifkan' : 'dinonaktifkan'}.`);
      } else {
        showToast(res.error || 'Gagal mengubah status banner.', 'error');
      }
    } catch {
      showToast('Gagal mengubah status banner.', 'error');
    }
  };

  // ==========================================
  // HANDLERS: DELETE BANNER
  // ==========================================
  const handleConfirmDelete = async () => {
    if (!deletingBannerId) return;
    setIsDeleting(true);
    try {
      const res = await deleteBannerAction(deletingBannerId);
      if (res.success) {
        setBanners((prev) => prev.filter((b) => b.id !== deletingBannerId));
        showToast('Banner berhasil dihapus.');
      } else {
        showToast(res.error || 'Gagal menghapus banner.', 'error');
      }
    } catch {
      showToast('Gagal menghapus banner.', 'error');
    } finally {
      setIsDeleting(false);
      setDeletingBannerId(null);
    }
  };

  // ==========================================
  // HANDLERS: INLINE SAVE (TITLE)
  // ==========================================
  const handleDraftChange = (id: string, value: string) => {
    setInlineDrafts((prev) => ({
      ...prev,
      [id]: {
        ...prev[id],
        titleId: value,
        isDirty: true,
      },
    }));
  };

  const handleSaveInline = async (id: string) => {
    const draft = inlineDrafts[id];
    if (!draft) return;

    setSavingIds((prev) => ({ ...prev, [id]: true }));
    try {
      const res = await updateBannerAction(id, {
        titleId: draft.titleId,
        titleEn: draft.titleId,
      });

      if (res.success && res.banner) {
        setBanners((prev) =>
          prev.map((b) => (b.id === id ? (res.banner as Banner) : b))
        );
        setInlineDrafts((prev) => ({
          ...prev,
          [id]: {
            ...prev[id],
            isDirty: false,
          },
        }));
        showToast('Perubahan judul banner berhasil disimpan.');
      } else {
        showToast(res.error || 'Gagal menyimpan perubahan.', 'error');
      }
    } catch {
      showToast('Gagal menyimpan perubahan banner.', 'error');
    } finally {
      setSavingIds((prev) => ({ ...prev, [id]: false }));
    }
  };

  return (
    <div className="w-full space-y-6 pb-12">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-[9999] animate-in fade-in slide-in-from-top-4 duration-200 max-w-[calc(100vw-2.5rem)]">
          <div
            role="status"
            className={`flex items-center gap-2.5 px-4 py-3 rounded-[10px] shadow-lg border text-sm font-medium ${
              toastType === 'success'
                ? 'bg-slate-900 text-white border-[var(--ocean-500)]/50'
                : 'bg-red-950 text-red-100 border-red-800'
            }`}
          >
            {toastType === 'success' ? (
              <CheckIcon size={18} className="text-emerald-400 shrink-0" />
            ) : (
              <AlertCircleIcon size={18} className="text-red-400 shrink-0" />
            )}
            <span>{toastMessage}</span>
          </div>
        </div>
      )}

      {/* Hidden File Input (Mendukung MULTIPLE UPLOAD hingga kapasitas 5) */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="image/webp,image/png,image/jpeg,image/jpg"
        onChange={handleFilesSelected}
        className="hidden"
      />

      {/* Modal Crop 16:9 Terpadu */}
      <BannerCropModal
        isOpen={cropModalState.isOpen}
        imageUrl={cropModalState.imageUrl}
        onClose={() => setCropModalState({ isOpen: false, imageUrl: '', bannerId: null })}
        onApplyCrop={handleApplyCrop}
      />

      {/* Dialog Konfirmasi Hapus */}
      <Dialog open={!!deletingBannerId} onOpenChange={(open) => !open && setDeletingBannerId(null)}>
        <DialogContent className="max-w-md p-6 rounded-[10px]">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-slate-900">
              Hapus Gambar Banner?
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-600 mt-1">
              Banner ini akan dihapus dari daftar dan tidak lagi tayang di carousel beranda web. Tindakan ini tidak dapat dibatalkan.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4 gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isDeleting}
              onClick={() => setDeletingBannerId(null)}
              className="text-xs rounded-[10px]"
            >
              Batal
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={isDeleting}
              onClick={handleConfirmDelete}
              className="bg-red-600 hover:bg-red-700 text-white text-xs rounded-[10px]"
            >
              {isDeleting ? 'Menghapus...' : 'Ya, Hapus Banner'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-2xl sm:text-3xl font-bold font-display text-slate-900 tracking-tight">
              Banner Beranda
            </h1>
            <Badge
              className={`text-xs font-bold ${
                banners.length >= MAX_BANNERS
                  ? 'bg-amber-100 text-amber-800 border-amber-300'
                  : 'bg-emerald-50 text-emerald-800 border-emerald-200'
              }`}
            >
              {banners.length}/{MAX_BANNERS} Terpasang
            </Badge>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            Atur hingga {MAX_BANNERS} gambar banner promo yang tayang di halaman utama.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <a
            href="http://localhost:4001/id"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 text-xs font-semibold rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 shadow-2xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ocean-600)]"
          >
            <span>Lihat Web</span>
            <ExternalLinkIcon size={14} />
          </a>

          <Button
            type="button"
            disabled={banners.length >= MAX_BANNERS || isUploading}
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[44px] px-4 bg-[var(--ocean-600)] hover:bg-[var(--ocean-700)] disabled:opacity-50 text-white rounded-lg text-xs font-bold gap-2"
          >
            <UploadIcon size={15} />
            <span>{isUploading ? `Mengunggah (${uploadingCount})...` : 'Tambah Banner'}</span>
          </Button>
        </div>
      </div>

      {/* Main 2-Column Workspace: Left (Upload & Banner List) + Right (Live Carousel Preview) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* ========================================================
            LEFT COLUMN (7 COLS): UPLOAD ZONE + DAFTAR 1-5 BANNER
           ======================================================== */}
        <div className="lg:col-span-7 space-y-6 min-w-0">
          {/* Card Upload Dropzone Terpadu */}
          <Card className="border-slate-200 shadow-xs overflow-hidden rounded-[10px] bg-white">
            <CardHeader className="bg-slate-50 border-b border-slate-200 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div>
                <CardTitle className="text-sm font-bold text-slate-900">
                  Upload Gambar Banner Baru
                </CardTitle>
                <p className="text-xs text-slate-600 mt-0.5">
                  Bisa pilih hingga {Math.max(0, MAX_BANNERS - banners.length)} gambar sekaligus. Format WebP, PNG, JPG (16:9).
                </p>
              </div>

              <div className="text-[11px] font-mono text-slate-600 bg-white px-2.5 py-1 rounded-[10px] border border-slate-200 shrink-0">
                Sisa Slot: <strong className="text-[var(--ocean-700)]">{Math.max(0, MAX_BANNERS - banners.length)}</strong> dari {MAX_BANNERS}
              </div>
            </CardHeader>

            <CardContent className="p-4 sm:p-5">
              {banners.length >= MAX_BANNERS ? (
                <div className="p-5 text-center border border-dashed border-amber-300 rounded-[10px] bg-amber-50/60 space-y-1.5">
                  <p className="text-xs font-bold text-amber-900">
                    Kapasitas Penuh (5 / 5 Banner)
                  </p>
                  <p className="text-xs text-amber-800">
                    Batas maksimal 5 banner telah tercapai. Hapus salah satu banner di bawah jika ingin menambahkan gambar baru.
                  </p>
                </div>
              ) : (
                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={handleDropFiles}
                  onClick={() => !isUploading && fileInputRef.current?.click()}
                  className="w-full min-h-[120px] border-2 border-dashed border-slate-300 hover:border-[var(--ocean-600)] rounded-[10px] p-5 flex flex-col items-center justify-center gap-2 text-center bg-slate-50/50 hover:bg-[var(--ocean-50)]/40 cursor-pointer transition-colors group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ocean-600)]"
                >
                  <div className="h-10 w-10 rounded-[10px] bg-white border border-slate-200 text-[var(--ocean-700)] flex items-center justify-center shadow-2xs group-hover:border-[var(--ocean-300)]">
                    <UploadIcon size={18} />
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-xs sm:text-sm font-semibold text-slate-800 group-hover:text-[var(--ocean-700)]">
                      {isUploading
                        ? `Sedang memproses ${uploadingCount} gambar...`
                        : 'Klik atau tarik gambar ke sini untuk menambah banner'}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Bisa pilih 1 atau lebih file sekaligus. Gambar baru akan ditambahkan tanpa menimpa banner sebelumnya.
                    </p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Daftar Banner Terpasang (Maks. 5) */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 px-1">
              <div>
                <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <span>Daftar Gambar Banner Terpasang</span>
                  <Badge variant="outline" className="text-[11px] font-mono bg-white text-slate-700">
                    {banners.length} / {MAX_BANNERS}
                  </Badge>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Banner teratas (Slide #1) adalah banner utama yang tampil pertama kali saat web dibuka.
                </p>
              </div>
            </div>

            {banners.length === 0 ? (
              <Card className="border-dashed border-slate-300 rounded-[10px] bg-slate-50/50 p-8 text-center">
                <p className="text-sm font-bold text-slate-700">Belum ada banner yang terpasang.</p>
                <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                  Silakan upload gambar banner di atas untuk menampilkan carousel promosi di beranda web.
                </p>
              </Card>
            ) : (
              banners.map((b, idx) => {
                const isPrimary = idx === 0;
                const draft = inlineDrafts[b.id] || { titleId: b.titleId, isDirty: false };
                const isSaving = savingIds[b.id];
                const isSeaweedStored = b.imageUrl.startsWith('/api/media/');

                return (
                  <Card
                    key={b.id}
                    className={`border rounded-[10px] overflow-hidden transition-all shadow-xs ${
                      b.isActive ? 'border-slate-200 bg-white' : 'border-slate-200 bg-slate-50/75 opacity-80'
                    }`}
                  >
                    {/* Header Item Banner */}
                    <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2">
                        {isPrimary ? (
                          <Badge className="bg-[var(--ocean-600)] text-white text-[10px] font-bold px-2 py-0.5 inline-flex items-center gap-1">
                            <StarIcon size={10} className="fill-current" />
                            <span>Slide #1 (Utama)</span>
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="bg-white border-slate-300 text-slate-700 text-[10px] font-bold px-2 py-0.5">
                            Slide #{idx + 1}
                          </Badge>
                        )}

                        <button
                          type="button"
                          onClick={() => handleToggleActive(b.id)}
                          className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[10px] text-[11px] font-semibold border cursor-pointer transition-colors ${
                            b.isActive
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                              : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
                          }`}
                          title={b.isActive ? 'Klik untuk menonaktifkan slide ini' : 'Klik untuk mengaktifkan slide ini'}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${b.isActive ? 'bg-emerald-600' : 'bg-slate-400'}`} />
                          <span>{b.isActive ? 'Aktif Tayang' : 'Nonaktif'}</span>
                        </button>
                      </div>

                      {/* Controls: Move Up/Down & Delete */}
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => handleMove(idx, 'up')}
                          className="h-7 w-7 flex items-center justify-center rounded-[8px] border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-30 text-slate-600 cursor-pointer shadow-2xs"
                          title="Geser slide ke atas"
                          aria-label="Geser ke atas"
                        >
                          <ChevronUpIcon size={14} />
                        </button>

                        <button
                          type="button"
                          disabled={idx === banners.length - 1}
                          onClick={() => handleMove(idx, 'down')}
                          className="h-7 w-7 flex items-center justify-center rounded-[8px] border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-30 text-slate-600 cursor-pointer shadow-2xs"
                          title="Geser slide ke bawah"
                          aria-label="Geser ke bawah"
                        >
                          <ChevronDownIcon size={14} />
                        </button>

                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setDeletingBannerId(b.id)}
                          className="h-7 px-2 text-xs text-red-600 hover:text-red-700 hover:bg-red-50 rounded-[8px] ml-1"
                          title="Hapus banner ini"
                        >
                          <TrashIcon size={13} className="shrink-0" />
                          <span className="hidden sm:inline ml-1">Hapus</span>
                        </Button>
                      </div>
                    </div>

                    {/* Body Item Banner: Thumbnail + Inline Form */}
                    <CardContent className="p-4 flex flex-col sm:flex-row gap-4 items-start">
                      {/* Thumbnail 16:9 */}
                      <div className="w-full sm:w-44 shrink-0 space-y-2">
                        <div className="relative w-full aspect-[16/9] rounded-[10px] overflow-hidden border border-slate-200 bg-slate-100 shadow-2xs group">
                          <img
                            src={b.imageUrl}
                            alt={b.titleId}
                            className="w-full h-full object-cover transition-transform group-hover:scale-105"
                          />
                          <div className="absolute inset-0 bg-slate-950/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center p-2">
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => handleOpenRecrop(b)}
                              className="h-7 px-2.5 bg-white text-slate-900 hover:bg-slate-100 text-[11px] font-bold rounded-[8px] gap-1 shadow-sm"
                            >
                              <CropIcon size={12} />
                              <span>Re-crop</span>
                            </Button>
                          </div>
                        </div>

                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => handleOpenRecrop(b)}
                          className="w-full h-7 text-[11px] font-semibold border-slate-300 text-slate-700 hover:bg-slate-50 rounded-[8px] gap-1.5"
                        >
                          <CropIcon size={13} />
                          <span>Atur Potongan 16:9</span>
                        </Button>
                      </div>

                      {/* Inline Edit Form */}
                      <div className="flex-1 min-w-0 w-full space-y-3">
                        <div className="space-y-1">
                          <Label className="text-[11px] font-bold text-slate-700">
                            Judul Banner (Opsional)
                          </Label>
                          <Input
                            value={draft.titleId}
                            onChange={(e) => handleDraftChange(b.id, e.target.value)}
                            placeholder="Contoh: Promo Ekspor Hasil Laut"
                            className="h-8 text-xs rounded-[8px] border-slate-300"
                          />
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-1 flex-wrap">
                          <div className="flex items-center gap-2 min-w-0">
                            <Badge
                              variant="outline"
                              className={`text-[10px] font-semibold shrink-0 ${
                                isSeaweedStored
                                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                  : 'border-amber-200 bg-amber-50 text-amber-700'
                              }`}
                            >
                              {isSeaweedStored ? 'SeaweedFS' : 'Lokal'}
                            </Badge>
                            <p className="text-[11px] text-slate-500 truncate font-mono">
                              {b.imageUrl}
                            </p>
                          </div>

                          {draft.isDirty && (
                            <Button
                              type="button"
                              size="sm"
                              disabled={isSaving}
                              onClick={() => handleSaveInline(b.id)}
                              className="h-7 px-3 bg-[var(--ocean-600)] hover:bg-[var(--ocean-700)] text-white text-xs font-bold rounded-[8px] shrink-0"
                            >
                              {isSaving ? 'Menyimpan...' : 'Simpan Judul'}
                            </Button>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })
            )}
          </div>
        </div>

        {/* ========================================================
            RIGHT COLUMN (5 COLS): LIVE CAROUSEL PREVIEW INSPECTOR
           ======================================================== */}
        <div className="lg:col-span-5 space-y-4 lg:sticky lg:top-4 min-w-0">
          <Card className="border-slate-200 shadow-xs rounded-[10px] bg-white p-5 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-base font-bold font-display text-slate-900 flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span>Pratinjau Carousel Beranda</span>
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Simulasi tampilan banner aktif yang bergantian di halaman beranda.
                </p>
              </div>

              <Badge className="bg-slate-100 text-slate-700 border-slate-200 text-[11px] font-mono">
                {activeBanners.length} Slide Aktif
              </Badge>
            </div>

            {/* 16:9 Interactive Carousel Simulation Box */}
            <div
              onMouseEnter={() => setIsPausedPreview(true)}
              onMouseLeave={() => setIsPausedPreview(false)}
              className="relative w-full aspect-[16/9] overflow-hidden rounded-[10px] border border-slate-200 bg-slate-950 shadow-inner group select-none"
            >
              {activeBanners.length === 0 ? (
                <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center text-slate-400">
                  <ImageIcon size={32} className="mb-2 opacity-50" />
                  <p className="text-xs font-semibold">Tidak ada banner aktif untuk ditampilkan.</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">Aktifkan minimal 1 banner di sebelah kiri.</p>
                </div>
              ) : (
                <>
                  {activeBanners.map((banner, idx) => {
                    const isCurrent = idx === previewIdx;
                    return (
                      <div
                        key={banner.id}
                        className={`absolute inset-0 w-full h-full transition-opacity duration-500 ease-in-out ${
                          isCurrent ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
                        }`}
                      >
                        <img
                          src={banner.imageUrl}
                          alt={banner.titleId}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    );
                  })}

                  {/* Top Right Specs Badge */}
                  <div className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-[8px] bg-slate-900/80 backdrop-blur-xs text-[10px] font-mono text-white z-20">
                    1600 × 900 (16:9)
                  </div>

                  {/* Left / Right Arrow Navigators */}
                  {activeBanners.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setPreviewIdx((prev) => (prev - 1 + activeBanners.length) % activeBanners.length);
                        }}
                        className="absolute left-2 top-1/2 -translate-y-1/2 z-20 h-7 w-7 rounded-full bg-slate-900/60 hover:bg-slate-900/90 text-white flex items-center justify-center transition-colors shadow-sm"
                        aria-label="Slide sebelumnya"
                      >
                        <ChevronLeftIcon size={16} />
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setPreviewIdx((prev) => (prev + 1) % activeBanners.length);
                        }}
                        className="absolute right-2 top-1/2 -translate-y-1/2 z-20 h-7 w-7 rounded-full bg-slate-900/60 hover:bg-slate-900/90 text-white flex items-center justify-center transition-colors shadow-sm"
                        aria-label="Slide selanjutnya"
                      >
                        <ChevronRightIcon size={16} />
                      </button>
                    </>
                  )}

                  {/* Bottom Dots Indicator */}
                  {activeBanners.length > 1 && (
                    <div className="absolute bottom-2.5 inset-x-0 flex justify-center items-center gap-1.5 z-20">
                      {activeBanners.map((_, dotIdx) => (
                        <button
                          key={dotIdx}
                          type="button"
                          onClick={() => setPreviewIdx(dotIdx)}
                          className={`h-1.5 rounded-full transition-all duration-300 ${
                            dotIdx === previewIdx ? 'w-5 bg-white shadow-xs' : 'w-1.5 bg-white/50 hover:bg-white/80'
                          }`}
                          aria-label={`Lihat slide ${dotIdx + 1}`}
                        />
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Current Slide Info */}
            {activeBanners[previewIdx] && (
              <div className="p-3 rounded-[10px] bg-slate-50 border border-slate-200 text-xs space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-800">
                    Slide #{previewIdx + 1}: {activeBanners[previewIdx].titleId}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500">
                  Slide ini akan berputar otomatis setiap 5.5 detik di beranda web.
                </p>
              </div>
            )}

            {/* Guidance / Rule Summary */}
            <div className="text-[11px] text-slate-500 space-y-1.5 pt-1">
              <p className="font-semibold text-slate-700">Petunjuk Banner Beranda:</p>
              <ul className="list-disc list-inside space-y-1">
                <li>Maksimal 5 gambar banner promo aktif.</li>
                <li>Gunakan rasio 16:9 agar gambar proporsional di desktop dan mobile.</li>
                <li>Urutan slide nomor 1 akan menjadi banner awal yang langsung dilihat pengunjung.</li>
              </ul>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
