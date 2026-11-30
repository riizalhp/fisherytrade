'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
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
  CheckIcon,
  AlertCircleIcon,
  FileTextIcon,
  ImageIcon,
  TrashIcon,
  StarIcon,
  CloseIcon,
} from '@fisherytrade/ui/icons';
import type { CompanyHeroAdminData, CompanyHeroDraftSlide } from '@fisherytrade/api';
import {
  saveCompanyHeroDraftAction,
  discardCompanyHeroDraftAction,
  publishCompanyHeroAction,
  translateHeroFieldsAction,
  type AutoTranslateFlags,
  type CompanyHeroSettingsInput,
} from './actions';
import { BannerCropModal } from '../banners/BannerCropModal';

interface Props {
  initialData: CompanyHeroAdminData;
  webBaseUrl: string;
}

function UploadIcon({ size = 16, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 ${className}`} aria-hidden="true">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="17 8 12 3 7 8" />
      <line x1="12" x2="12" y1="3" y2="15" />
    </svg>
  );
}

function CropIcon({ size = 15, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 ${className}`} aria-hidden="true">
      <path d="M6 2v14a2 2 0 0 0 2 2h14" />
      <path d="M18 22V8a2 2 0 0 0-2-2H2" />
    </svg>
  );
}

function EyeIcon({ size = 15, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 ${className}`} aria-hidden="true">
      <path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function ExternalLinkIcon({ size = 14, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 ${className}`} aria-hidden="true">
      <path d="M15 3h6v6" />
      <path d="M10 14 21 3" />
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
    </svg>
  );
}

function ChevronUpIcon({ size = 14, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 ${className}`} aria-hidden="true">
      <path d="m18 15-6-6-6 6" />
    </svg>
  );
}

function ChevronDownIcon({ size = 14, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 ${className}`} aria-hidden="true">
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

function MonitorIcon({ size = 15, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 ${className}`} aria-hidden="true">
      <rect width="20" height="14" x="2" y="3" rx="2" />
      <line x1="8" x2="16" y1="21" y2="21" />
      <line x1="12" x2="12" y1="17" y2="21" />
    </svg>
  );
}

function SmartphoneIcon({ size = 15, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 ${className}`} aria-hidden="true">
      <rect width="14" height="20" x="5" y="2" rx="2" ry="2" />
      <path d="M12 18h.01" />
    </svg>
  );
}

const MAX_COMPRESS_WIDTH = 1920;
const TARGET_MAX_BYTES = 450 * 1024;

async function compressImageToWebp(source: File | Blob, baseName = 'company-hero'): Promise<File> {
  const objectUrl = URL.createObjectURL(source);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Gagal membaca gambar untuk dikompres.'));
      el.src = objectUrl;
    });

    const scale = img.naturalWidth > MAX_COMPRESS_WIDTH ? MAX_COMPRESS_WIDTH / img.naturalWidth : 1;
    const targetW = Math.max(1, Math.round(img.naturalWidth * scale));
    const targetH = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Gagal menginisialisasi canvas kompresi.');

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, targetW, targetH);

    const toBlobAtQuality = (q: number) =>
      new Promise<Blob | null>((resolve) => canvas.toBlob((b) => resolve(b), 'image/webp', q));

    let blob = await toBlobAtQuality(0.82);
    if (blob && blob.size > TARGET_MAX_BYTES) {
      const smaller = await toBlobAtQuality(0.72);
      if (smaller) blob = smaller;
    }

    if (!blob) throw new Error('Gagal mengonversi gambar ke WebP.');

    const cleanBase =
      baseName
        .replace(/\.[^.]+$/, '')
        .toLowerCase()
        .replace(/[^a-z0-9_-]+/g, '-') || 'company-hero';

    return new File([blob], `${cleanBase}-${Date.now().toString(36)}.webp`, {
      type: 'image/webp',
    });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function HeroToggleSwitch({
  id,
  checked,
  onChange,
  activeLabel,
  inactiveLabel,
  compact = false,
  dimmed = false,
}: {
  id: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  activeLabel: string;
  inactiveLabel: string;
  compact?: boolean;
  dimmed?: boolean;
}) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`inline-flex items-center gap-2 rounded-[10px] px-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ocean-600)] cursor-pointer select-none ${
        compact ? 'min-h-[32px]' : 'min-h-[44px]'
      } ${dimmed ? 'opacity-60' : ''}`}
    >
      <span
        className={`relative inline-flex shrink-0 items-center rounded-full border transition-colors duration-150 ${
          compact ? 'h-5 w-9' : 'h-6 w-11'
        } ${
          checked
            ? 'border-[var(--ocean-600)] bg-[var(--ocean-600)]'
            : 'border-slate-300 bg-slate-200'
        }`}
      >
        <span
          className={`inline-block rounded-full bg-white shadow-xs transition-transform duration-150 ${
            compact
              ? `h-3.5 w-3.5 ${checked ? 'translate-x-[17px]' : 'translate-x-[2px]'}`
              : `h-4 w-4 ${checked ? 'translate-x-[22px]' : 'translate-x-[3px]'}`
          }`}
        />
      </span>
      <span className={`text-xs font-semibold ${checked ? 'text-[var(--ocean-700)]' : 'text-slate-500'}`}>
        {checked ? activeLabel : inactiveLabel}
      </span>
    </button>
  );
}

function toSettingsInput(
  s: CompanyHeroAdminData['published']['settings'] | NonNullable<CompanyHeroAdminData['draft']>['settings']
): CompanyHeroSettingsInput {
  return {
    titleId: s.titleId,
    titleEn: s.titleEn,
    subtitleId: s.subtitleId,
    subtitleEn: s.subtitleEn,
    showPrimaryBtn: s.showPrimaryBtn,
    primaryBtnLabelId: s.primaryBtnLabelId,
    primaryBtnLabelEn: s.primaryBtnLabelEn,
    primaryBtnUrl: s.primaryBtnUrl,
    showSecondaryBtn: s.showSecondaryBtn,
    secondaryBtnLabelId: s.secondaryBtnLabelId,
    secondaryBtnLabelEn: s.secondaryBtnLabelEn,
    secondaryBtnUrl: s.secondaryBtnUrl,
    slideIntervalSec: s.slideIntervalSec,
    maxActiveSlides: s.maxActiveSlides,
    whatsappNumber: s.whatsappNumber,
  };
}

function normalizeWhatsappInput(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  return digits;
}

function toDraftSlides(
  list: Array<{ id: string; imageUrl: string; altText?: string; isActive: boolean; order: number }>
): CompanyHeroDraftSlide[] {
  return list.map((s, idx) => ({
    id: s.id,
    imageUrl: s.imageUrl,
    altText: s.altText,
    isActive: s.isActive,
    order: idx + 1,
  }));
}

export function CompanyHeroAdminClient({ initialData, webBaseUrl }: Props) {
  const initialActive = initialData.draft ?? {
    settings: initialData.published.settings,
    slides: initialData.published.slides,
  };

  const [form, setForm] = useState<CompanyHeroSettingsInput>(() => toSettingsInput(initialActive.settings));
  const [slides, setSlides] = useState<CompanyHeroDraftSlide[]>(() => toDraftSlides(initialActive.slides));
  const [hasDbDraft, setHasDbDraft] = useState<boolean>(initialData.hasDraft);
  const [isDirtyLocal, setIsDirtyLocal] = useState<boolean>(false);

  const [isSavingDraft, setIsSavingDraft] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [isDiscarding, setIsDiscarding] = useState(false);

  const [autoTranslate, setAutoTranslate] = useState(true);
  const [showEnglishManual, setShowEnglishManual] = useState(false);
  const [isTranslating, setIsTranslating] = useState(false);

  const savedBaselineRef = useRef({
    titleId: initialActive.settings.titleId,
    subtitleId: initialActive.settings.subtitleId,
    primaryBtnLabelId: initialActive.settings.primaryBtnLabelId,
    secondaryBtnLabelId: initialActive.settings.secondaryBtnLabelId,
  });

  // Preview Modal state
  const [mounted, setMounted] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [previewLocale, setPreviewLocale] = useState<'en' | 'id'>('en');
  const [previewViewport, setPreviewViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [isOpeningPreview, setIsOpeningPreview] = useState(false);
  const previewIframeRef = useRef<HTMLIFrameElement | null>(null);
  const previewSettingsRef = useRef<CompanyHeroSettingsInput>(form);
  previewSettingsRef.current = form;

  useEffect(() => {
    setMounted(true);
  }, []);

  const activeSlidesCount = slides.filter((s) => s.isActive).length;
  const hasPendingChanges = hasDbDraft || isDirtyLocal;

  // Toast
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

  // Upload & crop
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadingCount, setUploadingCount] = useState(0);

  const [cropModalState, setCropModalState] = useState<{
    isOpen: boolean;
    imageUrl: string;
    slideId: string | null;
  }>({
    isOpen: false,
    imageUrl: '',
    slideId: null,
  });

  // Delete modal
  const [deletingSlideId, setDeletingSlideId] = useState<string | null>(null);

  const getAutoTranslateFlags = useCallback((): AutoTranslateFlags | undefined => {
    if (!autoTranslate) return undefined;
    const base = savedBaselineRef.current;
    return {
      title: form.titleId.trim() !== base.titleId.trim() || !form.titleEn.trim(),
      subtitle: form.subtitleId.trim() !== base.subtitleId.trim() || !form.subtitleEn.trim(),
      primaryBtn:
        form.primaryBtnLabelId.trim() !== base.primaryBtnLabelId.trim() ||
        !form.primaryBtnLabelEn.trim(),
      secondaryBtn:
        form.secondaryBtnLabelId.trim() !== base.secondaryBtnLabelId.trim() ||
        !form.secondaryBtnLabelEn.trim(),
    };
  }, [autoTranslate, form]);

  const syncFromAdminData = useCallback((data: CompanyHeroAdminData) => {
    const active = data.draft ?? {
      settings: data.published.settings,
      slides: data.published.slides,
    };
    setForm(toSettingsInput(active.settings));
    setSlides(toDraftSlides(active.slides));
    setHasDbDraft(data.hasDraft);
    setIsDirtyLocal(false);
    savedBaselineRef.current = {
      titleId: active.settings.titleId,
      subtitleId: active.settings.subtitleId,
      primaryBtnLabelId: active.settings.primaryBtnLabelId,
      secondaryBtnLabelId: active.settings.secondaryBtnLabelId,
    };
  }, []);

  // Push live state into preview iframe
  const pushToPreviewIframe = useCallback(
    (overrideSettings?: CompanyHeroSettingsInput) => {
      const targetWin = previewIframeRef.current?.contentWindow;
      if (!targetWin) return;
      targetWin.postMessage(
        {
          type: 'COMPANY_HERO_PREVIEW',
          payload: {
            settings: overrideSettings ?? previewSettingsRef.current,
            slides,
          },
        },
        '*'
      );
    },
    [slides]
  );

  useEffect(() => {
    if (!showPreviewModal) return;
    pushToPreviewIframe();
  }, [showPreviewModal, form, slides, pushToPreviewIframe]);

  useEffect(() => {
    if (!showPreviewModal) return;
    const onMessage = (event: MessageEvent) => {
      if (event.data?.type === 'COMPANY_HERO_PREVIEW_READY') {
        pushToPreviewIframe();
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setShowPreviewModal(false);
      }
    };
    window.addEventListener('message', onMessage);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('message', onMessage);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [showPreviewModal, pushToPreviewIframe]);

  // Helper to update form and mark dirty
  const updateForm = (updater: (prev: CompanyHeroSettingsInput) => CompanyHeroSettingsInput) => {
    setForm(updater);
    setIsDirtyLocal(true);
  };

  // Manual one-click translate ID -> EN
  const handleTranslateNow = async () => {
    setIsTranslating(true);
    try {
      const res = await translateHeroFieldsAction({
        titleId: form.titleId,
        subtitleId: form.subtitleId,
        primaryBtnLabelId: form.primaryBtnLabelId,
        secondaryBtnLabelId: form.secondaryBtnLabelId,
      });
      if (res.success) {
        updateForm((prev) => ({
          ...prev,
          titleEn: res.translated.titleEn || prev.titleEn,
          subtitleEn: res.translated.subtitleEn || prev.subtitleEn,
          primaryBtnLabelEn: res.translated.primaryBtnLabelEn || prev.primaryBtnLabelEn,
          secondaryBtnLabelEn: res.translated.secondaryBtnLabelEn || prev.secondaryBtnLabelEn,
        }));
        setShowEnglishManual(true);
        showToast('Teks bahasa Indonesia diterjemahkan ke English (masih dalam draft).');
      } else {
        showToast(res.error || 'Gagal menerjemahkan teks.', 'error');
      }
    } catch {
      showToast('Terjadi kesalahan saat menerjemahkan teks.', 'error');
    } finally {
      setIsTranslating(false);
    }
  };

  // Open fullscreen identical preview (auto-translates changed Indonesian fields for EN preview without publishing)
  const handleOpenPreview = async () => {
    setIsOpeningPreview(true);
    try {
      const flags = getAutoTranslateFlags();
      const needsTranslate = Boolean(
        flags && (flags.title || flags.subtitle || flags.primaryBtn || flags.secondaryBtn)
      );

      if (needsTranslate) {
        const res = await translateHeroFieldsAction({
          titleId: form.titleId,
          subtitleId: form.subtitleId,
          primaryBtnLabelId: form.primaryBtnLabelId,
          secondaryBtnLabelId: form.secondaryBtnLabelId,
        });
        if (res.success) {
          const translatedForm: CompanyHeroSettingsInput = {
            ...form,
            titleEn: flags?.title ? res.translated.titleEn || form.titleEn : form.titleEn,
            subtitleEn: flags?.subtitle ? res.translated.subtitleEn || form.subtitleEn : form.subtitleEn,
            primaryBtnLabelEn: flags?.primaryBtn
              ? res.translated.primaryBtnLabelEn || form.primaryBtnLabelEn
              : form.primaryBtnLabelEn,
            secondaryBtnLabelEn: flags?.secondaryBtn
              ? res.translated.secondaryBtnLabelEn || form.secondaryBtnLabelEn
              : form.secondaryBtnLabelEn,
          };
          setForm(translatedForm);
          previewSettingsRef.current = translatedForm;
          savedBaselineRef.current = {
            titleId: translatedForm.titleId,
            subtitleId: translatedForm.subtitleId,
            primaryBtnLabelId: translatedForm.primaryBtnLabelId,
            secondaryBtnLabelId: translatedForm.secondaryBtnLabelId,
          };
        }
      }
      setShowPreviewModal(true);
    } finally {
      setIsOpeningPreview(false);
    }
  };

  // Save draft to DB (does NOT change live landing page)
  const handleSaveDraft = async (silent = false) => {
    setIsSavingDraft(true);
    try {
      const res = await saveCompanyHeroDraftAction(
        { settings: form, slides },
        { autoTranslateFields: getAutoTranslateFlags() }
      );
      if (res.success) {
        syncFromAdminData(res.data);
        if (!silent) {
          showToast('Draft tersimpan. Halaman live belum berubah sebelum diterbitkan.');
        }
        return true;
      }
      showToast(res.error || 'Gagal menyimpan draft.', 'error');
      return false;
    } catch {
      showToast('Terjadi kesalahan saat menyimpan draft.', 'error');
      return false;
    } finally {
      setIsSavingDraft(false);
    }
  };

  // Open preview in a real new browser tab using saved draft
  const handleOpenPreviewNewTab = async () => {
    const ok = await handleSaveDraft(true);
    if (ok) {
      window.open(`${webBaseUrl}/${previewLocale}/perusahaan?preview=draft`, '_blank', 'noopener,noreferrer');
    }
  };

  // Publish draft to live landing page
  const handlePublish = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setIsPublishing(true);
    try {
      const res = await publishCompanyHeroAction(
        { settings: form, slides },
        { autoTranslateFields: getAutoTranslateFlags() }
      );
      if (res.success) {
        syncFromAdminData(res.data);
        showToast('Perubahan berhasil diterbitkan ke halaman perusahaan.');
      } else {
        showToast(res.error || 'Gagal menerbitkan perubahan.', 'error');
      }
    } catch {
      showToast('Terjadi kesalahan saat menerbitkan perubahan.', 'error');
    } finally {
      setIsPublishing(false);
    }
  };

  // Discard draft and restore published version
  const handleDiscardDraft = async () => {
    setIsDiscarding(true);
    try {
      const res = await discardCompanyHeroDraftAction();
      if (res.success) {
        syncFromAdminData(res.data);
        showToast('Perubahan draft dibatalkan, kembali ke versi live.');
      } else {
        showToast(res.error || 'Gagal membatalkan draft.', 'error');
      }
    } catch {
      showToast('Terjadi kesalahan saat membatalkan draft.', 'error');
    } finally {
      setIsDiscarding(false);
    }
  };

  // Upload handlers (modify draft slides ONLY — live landing page stays unchanged until published!)
  const handleFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);
    e.target.value = '';

    if (files.length === 1) {
      const file = files[0];
      const reader = new FileReader();
      reader.onload = (ev) => {
        if (typeof ev.target?.result === 'string') {
          setCropModalState({
            isOpen: true,
            imageUrl: ev.target.result,
            slideId: null,
          });
        }
      };
      reader.readAsDataURL(file);
      return;
    }

    setIsUploading(true);
    setUploadingCount(files.length);
    try {
      const created: CompanyHeroDraftSlide[] = [];
      let nextOrder = slides.length;
      let simulatedActive = slides.filter((s) => s.isActive).length;

      for (const file of files) {
        const webpFile = await compressImageToWebp(file, file.name);
        const formData = new FormData();
        formData.append('file', webpFile);
        const uploadRes = await fetch('/api/upload-banner', {
          method: 'POST',
          body: formData,
        });
        const data = await uploadRes.json();

        if (data.success && data.url) {
          nextOrder += 1;
          const shouldBeActive = simulatedActive < form.maxActiveSlides;
          if (shouldBeActive) simulatedActive += 1;
          created.push({
            id: `draft-${Date.now().toString(36)}-${nextOrder}`,
            imageUrl: data.url,
            isActive: shouldBeActive,
            order: nextOrder,
          });
        }
      }

      if (created.length > 0) {
        setSlides((prev) => [...prev, ...created]);
        setIsDirtyLocal(true);
        const inactiveCount = created.filter((s) => !s.isActive).length;
        if (inactiveCount > 0) {
          showToast(
            `${created.length} gambar dikompres ke WebP (draft). ${inactiveCount} masuk Nonaktif karena batas ${form.maxActiveSlides} gambar aktif.`
          );
        } else {
          showToast(`${created.length} gambar dikompres ke WebP dan masuk draft.`);
        }
      } else {
        showToast('Gagal mengunggah gambar hero.', 'error');
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Terjadi kesalahan saat mengunggah gambar.';
      showToast(message, 'error');
    } finally {
      setIsUploading(false);
      setUploadingCount(0);
    }
  };

  const handleDropFiles = (e: React.DragEvent) => {
    e.preventDefault();
    const dtFiles = e.dataTransfer.files;
    if (dtFiles && dtFiles.length > 0) {
      const syntheticEvent = {
        target: { files: dtFiles, value: '' },
      } as unknown as React.ChangeEvent<HTMLInputElement>;
      handleFilesSelected(syntheticEvent);
    }
  };

  const handleOpenRecrop = (slide: CompanyHeroDraftSlide) => {
    setCropModalState({
      isOpen: true,
      imageUrl: slide.imageUrl,
      slideId: slide.id,
    });
  };

  const handleApplyCrop = async ({ blob }: { blob: Blob; previewUrl: string }) => {
    setIsUploading(true);
    try {
      const compressedWebp = await compressImageToWebp(blob, 'company-hero-crop');
      const formData = new FormData();
      formData.append('file', compressedWebp);

      const res = await fetch('/api/upload-banner', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();

      if (!data.success || !data.url) {
        throw new Error(data.error || 'Gagal menyimpan gambar ke server.');
      }

      if (cropModalState.slideId) {
        const slideId = cropModalState.slideId;
        setSlides((prev) => prev.map((s) => (s.id === slideId ? { ...s, imageUrl: data.url } : s)));
        setIsDirtyLocal(true);
        showToast('Potongan gambar diperbarui di draft.');
      } else {
        const hasSlot = slides.filter((s) => s.isActive).length < form.maxActiveSlides;
        const nextOrder = slides.length + 1;
        setSlides((prev) => [
          ...prev,
          {
            id: `draft-${Date.now().toString(36)}-${nextOrder}`,
            imageUrl: data.url,
            isActive: hasSlot,
            order: nextOrder,
          },
        ]);
        setIsDirtyLocal(true);
        showToast(
          hasSlot
            ? 'Gambar dikompres ke WebP dan masuk draft.'
            : `Gambar dikompres ke WebP dan masuk draft sebagai Nonaktif (batas ${form.maxActiveSlides} aktif penuh).`
        );
      }

      setCropModalState({ isOpen: false, imageUrl: '', slideId: null });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Terjadi kesalahan saat memproses gambar.';
      showToast(message, 'error');
    } finally {
      setIsUploading(false);
    }
  };

  const handleMove = (index: number, direction: 'up' | 'down') => {
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= slides.length) return;

    const next = [...slides];
    const temp = next[index];
    next[index] = next[targetIdx];
    next[targetIdx] = temp;
    setSlides(next.map((s, idx) => ({ ...s, order: idx + 1 })));
    setIsDirtyLocal(true);
  };

  const handleToggleActive = (id: string) => {
    const target = slides.find((s) => s.id === id);
    if (!target) return;

    if (!target.isActive && activeSlidesCount >= form.maxActiveSlides) {
      showToast(
        `Maksimal ${form.maxActiveSlides} gambar aktif sudah tercapai. Nonaktifkan gambar lain atau naikkan batasnya.`,
        'error'
      );
      return;
    }

    setSlides((prev) => prev.map((s) => (s.id === id ? { ...s, isActive: !s.isActive } : s)));
    setIsDirtyLocal(true);
  };

  const handleConfirmDelete = () => {
    if (!deletingSlideId) return;
    setSlides((prev) =>
      prev
        .filter((s) => s.id !== deletingSlideId)
        .map((s, idx) => ({ ...s, order: idx + 1 }))
    );
    setIsDirtyLocal(true);
    setDeletingSlideId(null);
    showToast('Gambar dihapus dari draft.');
  };

  const handleMaxActiveChange = (nextMax: number) => {
    const clamped = Math.max(1, Math.min(50, nextMax));
    updateForm((p) => ({ ...p, maxActiveSlides: clamped }));
    // Jika batas diturunkan di bawah jumlah aktif saat ini, sesuaikan toggle aktif pada draft
    setSlides((prev) => {
      let activeUsed = 0;
      return prev.map((s) => {
        if (!s.isActive) return s;
        if (activeUsed < clamped) {
          activeUsed += 1;
          return s;
        }
        return { ...s, isActive: false };
      });
    });
  };

  return (
    <div className="w-full space-y-5 pb-12 -mt-2 sm:-mt-3 md:-mt-4">
      {/* Toast */}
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

      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="image/webp,image/png,image/jpeg,image/jpg"
        onChange={handleFilesSelected}
        className="hidden"
      />

      {/* Crop Modal */}
      <BannerCropModal
        isOpen={cropModalState.isOpen}
        imageUrl={cropModalState.imageUrl}
        onClose={() => setCropModalState({ isOpen: false, imageUrl: '', slideId: null })}
        onApplyCrop={handleApplyCrop}
      />

      {/* Delete Confirmation Dialog */}
      <Dialog open={!!deletingSlideId} onOpenChange={(open) => !open && setDeletingSlideId(null)}>
        <DialogContent className="max-w-md p-6 rounded-[10px]">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-slate-900">Hapus Gambar dari Draft?</DialogTitle>
            <DialogDescription className="text-xs text-slate-600 mt-1">
              Gambar ini akan dihapus dari daftar draft. Halaman live tidak berubah sampai Anda menerbitkannya.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4 gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setDeletingSlideId(null)}
              className="text-xs rounded-[10px]"
            >
              Batal
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleConfirmDelete}
              className="bg-red-600 hover:bg-red-700 text-white text-xs rounded-[10px]"
            >
              Ya, Hapus
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ================================================================
          FULLSCREEN IDENTICAL PAGE PREVIEW MODAL (Portal ke document.body)
          Menampilkan halaman asli /perusahaan lewat iframe tanpa mengubah versi live
         ================================================================ */}
      {showPreviewModal &&
        mounted &&
        createPortal(
          <div
            className="fixed inset-0 z-[9999] flex flex-col bg-slate-950"
            role="dialog"
            aria-modal="true"
            aria-label="Preview Halaman Perusahaan"
          >
            {/* Preview Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-2.5 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] bg-[var(--ocean-50)] text-[var(--ocean-600)] shrink-0">
                  <EyeIcon size={16} />
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-bold text-slate-900 truncate">Preview Halaman Perusahaan</p>
                    {hasPendingChanges ? (
                      <Badge className="bg-amber-50 text-amber-800 border-amber-200 text-[11px] font-semibold">
                        Draft (Belum Terbit)
                      </Badge>
                    ) : (
                      <Badge className="bg-emerald-50 text-emerald-800 border-emerald-200 text-[11px] font-semibold">
                        Sesuai Versi Live
                      </Badge>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500 hidden sm:block">
                    Tampilan ini identik dengan halaman asli dan tidak mengubah halaman live sebelum diterbitkan.
                  </p>
                </div>
              </div>

              {/* Viewport & Locale Switches */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex rounded-[10px] border border-slate-200 bg-slate-50 p-0.5">
                  <button
                    type="button"
                    onClick={() => setPreviewViewport('desktop')}
                    className={`inline-flex items-center gap-1.5 rounded-[8px] px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      previewViewport === 'desktop'
                        ? 'bg-white text-slate-900 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <MonitorIcon size={14} />
                    <span>Desktop</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewViewport('mobile')}
                    className={`inline-flex items-center gap-1.5 rounded-[8px] px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      previewViewport === 'mobile'
                        ? 'bg-white text-slate-900 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <SmartphoneIcon size={14} />
                    <span>Mobile</span>
                  </button>
                </div>

                <div className="inline-flex rounded-[10px] border border-slate-200 bg-slate-50 p-0.5">
                  <button
                    type="button"
                    onClick={() => setPreviewLocale('en')}
                    className={`rounded-[8px] px-2.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                      previewLocale === 'en' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500'
                    }`}
                  >
                    EN
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewLocale('id')}
                    className={`rounded-[8px] px-2.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                      previewLocale === 'id' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500'
                    }`}
                  >
                    ID
                  </button>
                </div>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isSavingDraft}
                  onClick={handleOpenPreviewNewTab}
                  className="h-9 px-3 text-xs font-semibold border-slate-300 text-slate-700 hover:bg-slate-50 rounded-[10px] gap-1.5"
                >
                  <ExternalLinkIcon size={13} />
                  <span className="hidden md:inline">Buka di Tab Baru</span>
                </Button>

                <Button
                  type="button"
                  size="sm"
                  disabled={isPublishing}
                  onClick={() => handlePublish()}
                  className="h-9 px-4 bg-[var(--ocean-600)] hover:bg-[var(--ocean-700)] text-white text-xs font-semibold rounded-[10px]"
                >
                  {isPublishing ? 'Menerbitkan...' : 'Terbitkan ke Web'}
                </Button>

                <button
                  type="button"
                  onClick={() => setShowPreviewModal(false)}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] border border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                  aria-label="Tutup preview"
                >
                  <CloseIcon size={16} />
                </button>
              </div>
            </div>

            {/* Preview Iframe Canvas */}
            <div
              className={`flex-1 overflow-auto flex items-center justify-center bg-slate-950 ${
                previewViewport === 'mobile' ? 'p-4' : 'p-0'
              }`}
            >
              <div
                className={`bg-white transition-all duration-200 overflow-hidden ${
                  previewViewport === 'mobile'
                    ? 'w-[390px] h-[min(844px,100%)] rounded-[24px] border-4 border-slate-800 shadow-2xl'
                    : 'w-full h-full rounded-none border-0'
                }`}
              >
                <iframe
                  ref={previewIframeRef}
                  key={previewLocale}
                  src={`${webBaseUrl}/${previewLocale}/perusahaan?preview=1`}
                  title={`Preview Halaman Perusahaan (${previewLocale.toUpperCase()})`}
                  onLoad={() => pushToPreviewIframe()}
                  className="h-full w-full border-0 bg-white"
                />
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Top Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-200 pb-3.5">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-2xl sm:text-3xl font-bold font-display text-slate-900 tracking-tight">
              Hero Perusahaan
            </h1>
            {hasPendingChanges && (
              <Badge className="bg-amber-50 text-amber-800 border-amber-200 text-xs font-semibold">
                Perubahan belum terbit
              </Badge>
            )}
          </div>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            Ubah tulisan, tombol, dan foto latar yang tampil di halaman profil perusahaan.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <a
            href={`${webBaseUrl}/en/perusahaan`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 text-xs font-semibold rounded-[10px] border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 shadow-2xs transition-colors"
          >
            <span>Lihat Live</span>
            <ExternalLinkIcon size={14} />
          </a>

          {hasPendingChanges && (
            <Button
              type="button"
              variant="outline"
              disabled={isDiscarding}
              onClick={handleDiscardDraft}
              className="min-h-[44px] px-3.5 text-xs font-semibold border-slate-200 text-slate-600 hover:text-rose-700 hover:border-rose-200 hover:bg-rose-50 rounded-[10px]"
            >
              {isDiscarding ? 'Mereset...' : 'Reset ke Live'}
            </Button>
          )}

          <Button
            type="button"
            variant="outline"
            disabled={isSavingDraft}
            onClick={() => handleSaveDraft(false)}
            className="min-h-[44px] px-4 text-xs font-semibold border-slate-300 bg-white text-slate-800 hover:bg-slate-50 rounded-[10px]"
          >
            {isSavingDraft ? 'Menyimpan...' : 'Simpan Draft'}
          </Button>

          <Button
            type="button"
            variant="outline"
            disabled={isOpeningPreview}
            onClick={handleOpenPreview}
            className="min-h-[44px] px-4 text-xs font-semibold border-[var(--ocean-600)] text-[var(--ocean-700)] bg-[var(--ocean-50)]/60 hover:bg-[var(--ocean-50)] rounded-[10px] gap-2"
          >
            <EyeIcon size={15} />
            <span>{isOpeningPreview ? 'Menyiapkan...' : 'Preview Halaman'}</span>
          </Button>

          <Button
            type="button"
            disabled={isPublishing}
            onClick={() => handlePublish()}
            className="min-h-[44px] px-5 bg-[var(--ocean-600)] hover:bg-[var(--ocean-700)] text-white rounded-[10px] text-xs font-bold"
          >
            {isPublishing ? 'Menerbitkan...' : 'Terbitkan ke Web'}
          </Button>
        </div>
      </div>

      {/* Main Content */}
      <div className="space-y-6">
        {/* 1. Form Teks & Tombol */}
        <form onSubmit={handlePublish}>
          <Card className="border-slate-200 shadow-xs overflow-hidden bg-white">
            <CardHeader className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <CardTitle className="text-base font-bold text-slate-900 flex items-center gap-2.5">
                  <div className="h-7 w-7 rounded-[10px] bg-[var(--ocean-50)] text-[var(--ocean-600)] flex items-center justify-center shrink-0">
                    <FileTextIcon size={16} />
                  </div>
                  <span>Teks dan Tombol</span>
                </CardTitle>
                <p className="text-xs text-slate-500 mt-0.5">
                  Isi teks bahasa Indonesia, versi Inggris diterjemahkan otomatis saat pratinjau atau terbit.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <HeroToggleSwitch
                  id="toggle-auto-translate"
                  checked={autoTranslate}
                  onChange={(next) => {
                    setAutoTranslate(next);
                    if (!next) setShowEnglishManual(true);
                  }}
                  activeLabel="Auto-translate ke English"
                  inactiveLabel="Edit manual 2 bahasa"
                />
              </div>
            </CardHeader>

            <CardContent className="p-5 space-y-5">
              {/* Judul Utama */}
              <div className={showEnglishManual || !autoTranslate ? 'grid gap-4 sm:grid-cols-2' : ''}>
                <div>
                  <Label htmlFor="hero-title-id" className="text-xs font-semibold text-slate-700">
                    Judul Utama <span className="text-rose-500">*</span>
                  </Label>
                  <Input
                    id="hero-title-id"
                    value={form.titleId}
                    onChange={(e) => updateForm((p) => ({ ...p, titleId: e.target.value }))}
                    placeholder="Hasil laut beku Indonesia..."
                    required
                    className="mt-1.5 h-10 text-sm bg-white"
                  />
                </div>
                {(showEnglishManual || !autoTranslate) && (
                  <div>
                    <Label htmlFor="hero-title-en" className="text-xs font-semibold text-slate-700">
                      Judul Utama (English) <span className="text-rose-500">*</span>
                    </Label>
                    <Input
                      id="hero-title-en"
                      value={form.titleEn}
                      onChange={(e) => updateForm((p) => ({ ...p, titleEn: e.target.value }))}
                      placeholder="Frozen Indonesian seafood..."
                      required
                      className="mt-1.5 h-10 text-sm bg-white"
                    />
                  </div>
                )}
              </div>

              {/* Deskripsi / Subjudul */}
              <div className={showEnglishManual || !autoTranslate ? 'grid gap-4 sm:grid-cols-2' : ''}>
                <div>
                  <Label htmlFor="hero-sub-id" className="text-xs font-semibold text-slate-700">
                    Deskripsi Hero <span className="text-rose-500">*</span>
                  </Label>
                  <textarea
                    id="hero-sub-id"
                    rows={3}
                    value={form.subtitleId}
                    onChange={(e) => updateForm((p) => ({ ...p, subtitleId: e.target.value }))}
                    required
                    className="mt-1.5 flex w-full resize-none rounded-[10px] border border-slate-300 bg-white px-3 py-2.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ocean-600)] focus-visible:border-transparent transition-colors"
                  />
                </div>
                {(showEnglishManual || !autoTranslate) && (
                  <div>
                    <Label htmlFor="hero-sub-en" className="text-xs font-semibold text-slate-700">
                      Deskripsi Hero (English) <span className="text-rose-500">*</span>
                    </Label>
                    <textarea
                      id="hero-sub-en"
                      rows={3}
                      value={form.subtitleEn}
                      onChange={(e) => updateForm((p) => ({ ...p, subtitleEn: e.target.value }))}
                      required
                      className="mt-1.5 flex w-full resize-none rounded-[10px] border border-slate-300 bg-white px-3 py-2.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ocean-600)] focus-visible:border-transparent transition-colors"
                    />
                  </div>
                )}
              </div>

              {/* Kontrol pratinjau / terjemah manual ke English */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-slate-200 bg-slate-50/70 px-4 py-2.5">
                <p className="text-xs text-slate-600">
                  {autoTranslate
                    ? 'Versi English otomatis mengikuti perubahan teks Indonesia saat pratinjau dibuka atau diterbitkan.'
                    : 'Mode manual aktif: isi atau ubah versi English secara langsung.'}
                </p>
                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isTranslating}
                    onClick={handleTranslateNow}
                    className="h-8 px-3 text-xs font-semibold border-slate-300 text-slate-700 hover:bg-white rounded-[10px]"
                  >
                    {isTranslating ? 'Menerjemahkan...' : 'Terjemahkan Sekarang'}
                  </Button>
                  {autoTranslate && (
                    <button
                      type="button"
                      onClick={() => setShowEnglishManual((v) => !v)}
                      className="text-xs font-semibold text-[var(--ocean-600)] hover:text-[var(--ocean-700)] px-2 py-1 cursor-pointer"
                    >
                      {showEnglishManual ? 'Sembunyikan English' : 'Lihat / Edit English'}
                    </button>
                  )}
                </div>
              </div>

              {/* Pengaturan Tombol 1 */}
              <div className="rounded-[10px] border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">Tombol 1 (Utama)</p>
                    <p className="text-xs text-slate-500">Bawaan: Lihat katalog / Browse the catalog</p>
                  </div>
                  <HeroToggleSwitch
                    id="toggle-primary-btn"
                    checked={form.showPrimaryBtn}
                    onChange={(next) => updateForm((p) => ({ ...p, showPrimaryBtn: next }))}
                    activeLabel="Dipakai"
                    inactiveLabel="Tidak dipakai"
                  />
                </div>

                {form.showPrimaryBtn && (
                  <div className={`grid gap-4 pt-1 ${showEnglishManual || !autoTranslate ? 'sm:grid-cols-3' : 'sm:grid-cols-2'}`}>
                    <div>
                      <Label htmlFor="primary-label-id" className="text-xs font-semibold text-slate-700">
                        Label Tombol
                      </Label>
                      <Input
                        id="primary-label-id"
                        value={form.primaryBtnLabelId}
                        onChange={(e) => updateForm((p) => ({ ...p, primaryBtnLabelId: e.target.value }))}
                        className="mt-1.5 h-10 text-sm bg-white"
                        required
                      />
                    </div>
                    {(showEnglishManual || !autoTranslate) && (
                      <div>
                        <Label htmlFor="primary-label-en" className="text-xs font-semibold text-slate-700">
                          Label English
                        </Label>
                        <Input
                          id="primary-label-en"
                          value={form.primaryBtnLabelEn}
                          onChange={(e) => updateForm((p) => ({ ...p, primaryBtnLabelEn: e.target.value }))}
                          className="mt-1.5 h-10 text-sm bg-white"
                          required
                        />
                      </div>
                    )}
                    <div>
                      <Label htmlFor="primary-url" className="text-xs font-semibold text-slate-700">
                        Link Tujuan
                      </Label>
                      <Input
                        id="primary-url"
                        value={form.primaryBtnUrl}
                        onChange={(e) => updateForm((p) => ({ ...p, primaryBtnUrl: e.target.value }))}
                        className="mt-1.5 h-10 text-sm bg-white font-mono"
                        placeholder="/produk"
                        required
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Pengaturan Tombol 2 */}
              <div className="rounded-[10px] border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">Tombol 2 (Sekunder)</p>
                    <p className="text-xs text-slate-500">Bawaan: Daftar sebagai buyer / Register as a buyer</p>
                  </div>
                  <HeroToggleSwitch
                    id="toggle-secondary-btn"
                    checked={form.showSecondaryBtn}
                    onChange={(next) => updateForm((p) => ({ ...p, showSecondaryBtn: next }))}
                    activeLabel="Dipakai"
                    inactiveLabel="Tidak dipakai"
                  />
                </div>

                {form.showSecondaryBtn && (
                  <div className={`grid gap-4 pt-1 ${showEnglishManual || !autoTranslate ? 'sm:grid-cols-3' : 'sm:grid-cols-2'}`}>
                    <div>
                      <Label htmlFor="secondary-label-id" className="text-xs font-semibold text-slate-700">
                        Label Tombol
                      </Label>
                      <Input
                        id="secondary-label-id"
                        value={form.secondaryBtnLabelId}
                        onChange={(e) => updateForm((p) => ({ ...p, secondaryBtnLabelId: e.target.value }))}
                        className="mt-1.5 h-10 text-sm bg-white"
                        required
                      />
                    </div>
                    {(showEnglishManual || !autoTranslate) && (
                      <div>
                        <Label htmlFor="secondary-label-en" className="text-xs font-semibold text-slate-700">
                          Label English
                        </Label>
                        <Input
                          id="secondary-label-en"
                          value={form.secondaryBtnLabelEn}
                          onChange={(e) => updateForm((p) => ({ ...p, secondaryBtnLabelEn: e.target.value }))}
                          className="mt-1.5 h-10 text-sm bg-white"
                          required
                        />
                      </div>
                    )}
                    <div>
                      <Label htmlFor="secondary-url" className="text-xs font-semibold text-slate-700">
                        Link Tujuan
                      </Label>
                      <Input
                        id="secondary-url"
                        value={form.secondaryBtnUrl}
                        onChange={(e) => updateForm((p) => ({ ...p, secondaryBtnUrl: e.target.value }))}
                        className="mt-1.5 h-10 text-sm bg-white font-mono"
                        placeholder="/daftar"
                        required
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Pengaturan Nomor WhatsApp (wa.me) */}
              <div className="rounded-[10px] border border-slate-200 bg-slate-50/70 p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <Label htmlFor="whatsapp-number" className="text-sm font-semibold text-slate-900">
                      Nomor WhatsApp (<code className="text-xs font-mono text-[var(--ocean-700)]">wa.me</code>)
                    </Label>
                    <p className="text-xs text-slate-500">
                      Dipakai pada tombol WhatsApp di halaman perusahaan, bantuan login, dan kirim penawaran.
                    </p>
                  </div>
                  {normalizeWhatsappInput(form.whatsappNumber) && (
                    <a
                      href={`https://wa.me/${normalizeWhatsappInput(form.whatsappNumber)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-[10px] border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-mono font-semibold text-emerald-800 hover:bg-emerald-100"
                    >
                      <span>wa.me/{normalizeWhatsappInput(form.whatsappNumber)}</span>
                      <ExternalLinkIcon size={12} />
                    </a>
                  )}
                </div>

                <div className="flex items-center overflow-hidden rounded-[10px] border border-slate-300 bg-white focus-within:ring-2 focus-within:ring-[var(--ocean-600)] focus-within:border-transparent">
                  <span className="flex h-10 items-center border-r border-slate-200 bg-slate-50 px-3 text-xs font-mono font-semibold text-slate-500 select-none">
                    https://wa.me/
                  </span>
                  <input
                    id="whatsapp-number"
                    type="tel"
                    inputMode="numeric"
                    value={form.whatsappNumber}
                    onChange={(e) =>
                      updateForm((p) => ({
                        ...p,
                        whatsappNumber: e.target.value.replace(/[^\d+\s-]/g, ''),
                      }))
                    }
                    onBlur={() => {
                      const normalized = normalizeWhatsappInput(form.whatsappNumber);
                      if (normalized && normalized !== form.whatsappNumber) {
                        updateForm((p) => ({ ...p, whatsappNumber: normalized }));
                      }
                    }}
                    placeholder="6282241114959"
                    required
                    className="h-10 w-full bg-transparent px-3 text-sm font-mono text-slate-900 placeholder:text-slate-400 focus:outline-none"
                  />
                </div>
              </div>

              {/* Durasi Ganti Gambar, Batas Gambar Aktif & Tombol Aksi */}
              <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 pt-4 border-t border-slate-100">
                <div className="flex flex-wrap items-center gap-6">
                  <div className="flex items-center gap-3">
                    <Label htmlFor="slide-interval" className="text-xs font-semibold text-slate-700 whitespace-nowrap">
                      Durasi Ganti Gambar
                    </Label>
                    <div className="inline-flex h-10 items-center overflow-hidden rounded-[10px] border border-slate-300 bg-white">
                      <button
                        type="button"
                        onClick={() =>
                          updateForm((p) => ({ ...p, slideIntervalSec: Math.max(2, (p.slideIntervalSec || 6) - 1) }))
                        }
                        className="flex h-full w-9 items-center justify-center border-r border-slate-200 text-sm font-semibold text-slate-600 hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
                        aria-label="Kurangi durasi"
                      >
                        −
                      </button>
                      <input
                        id="slide-interval"
                        type="number"
                        min={2}
                        max={30}
                        value={form.slideIntervalSec}
                        onChange={(e) =>
                          updateForm((p) => ({
                            ...p,
                            slideIntervalSec: Math.max(2, Math.min(30, Number(e.target.value) || 6)),
                          }))
                        }
                        className="h-full w-12 bg-transparent text-center text-sm font-semibold tabular-nums text-slate-900 focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updateForm((p) => ({ ...p, slideIntervalSec: Math.min(30, (p.slideIntervalSec || 6) + 1) }))
                        }
                        className="flex h-full w-9 items-center justify-center border-l border-slate-200 text-sm font-semibold text-slate-600 hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
                        aria-label="Tambah durasi"
                      >
                        +
                      </button>
                    </div>
                    <span className="text-xs text-slate-500">detik</span>
                  </div>

                  <div className="flex items-center gap-3">
                    <Label htmlFor="max-active-slides" className="text-xs font-semibold text-slate-700 whitespace-nowrap">
                      Batas Gambar Aktif
                    </Label>
                    <div className="inline-flex h-10 items-center overflow-hidden rounded-[10px] border border-slate-300 bg-white">
                      <button
                        type="button"
                        onClick={() => handleMaxActiveChange((form.maxActiveSlides || 5) - 1)}
                        className="flex h-full w-9 items-center justify-center border-r border-slate-200 text-sm font-semibold text-slate-600 hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
                        aria-label="Kurangi batas gambar aktif"
                      >
                        −
                      </button>
                      <input
                        id="max-active-slides"
                        type="number"
                        min={1}
                        max={50}
                        value={form.maxActiveSlides}
                        onChange={(e) => handleMaxActiveChange(Number(e.target.value) || 5)}
                        className="h-full w-12 bg-transparent text-center text-sm font-semibold tabular-nums text-slate-900 focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                      />
                      <button
                        type="button"
                        onClick={() => handleMaxActiveChange((form.maxActiveSlides || 5) + 1)}
                        className="flex h-full w-9 items-center justify-center border-l border-slate-200 text-sm font-semibold text-slate-600 hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
                        aria-label="Tambah batas gambar aktif"
                      >
                        +
                      </button>
                    </div>
                    <span className="text-xs text-slate-500">gambar</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={isOpeningPreview}
                    onClick={handleOpenPreview}
                    className="min-h-[44px] px-4 border-[var(--ocean-600)] text-[var(--ocean-700)] bg-[var(--ocean-50)]/60 hover:bg-[var(--ocean-50)] text-sm font-semibold rounded-[10px] gap-2"
                  >
                    <EyeIcon size={15} />
                    <span>Preview Halaman</span>
                  </Button>
                  <Button
                    type="submit"
                    disabled={isPublishing}
                    className="min-h-[44px] px-6 bg-[var(--ocean-600)] hover:bg-[var(--ocean-700)] text-white text-sm font-semibold rounded-[10px]"
                  >
                    {isPublishing ? 'Menerbitkan...' : 'Terbitkan ke Web'}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </form>

        {/* 2. Upload Dropzone Gambar Hero (Multi-Image Unlimited, Draft-Isolated) */}
        <Card className="border-slate-200 shadow-xs overflow-hidden bg-white">
          <CardHeader className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <CardTitle className="text-base font-bold text-slate-900 flex items-center gap-2.5">
                <div className="h-7 w-7 rounded-[10px] bg-[var(--ocean-50)] text-[var(--ocean-600)] flex items-center justify-center shrink-0">
                  <ImageIcon size={16} />
                </div>
                <span>Foto Latar</span>
              </CardTitle>
              <p className="text-xs text-slate-500 mt-0.5">
                Unggah gambar sebanyak yang diperlukan. Semua foto otomatis dikompres ke WebP, dan maksimal {form.maxActiveSlides} gambar bisa diaktifkan sekaligus.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <Badge
                variant="outline"
                className={`text-xs font-mono shrink-0 ${
                  activeSlidesCount >= form.maxActiveSlides
                    ? 'border-amber-300 bg-amber-50 text-amber-800'
                    : 'border-emerald-200 bg-emerald-50 text-emerald-800'
                }`}
              >
                {activeSlidesCount}/{form.maxActiveSlides} Aktif
              </Badge>
              <Badge variant="outline" className="text-xs font-mono bg-white text-slate-700 shrink-0">
                {slides.length} Total
              </Badge>
              <Button
                type="button"
                disabled={isUploading}
                onClick={() => fileInputRef.current?.click()}
                className="h-9 px-3.5 bg-[var(--ocean-600)] hover:bg-[var(--ocean-700)] disabled:opacity-50 text-white rounded-[10px] text-xs font-semibold gap-1.5"
              >
                <UploadIcon size={14} />
                <span>{isUploading ? `Mengunggah (${uploadingCount})...` : 'Tambah Gambar'}</span>
              </Button>
            </div>
          </CardHeader>

          <CardContent className="p-4 sm:p-5 space-y-4">
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={handleDropFiles}
              onClick={() => !isUploading && fileInputRef.current?.click()}
              className="w-full min-h-[110px] border-2 border-dashed border-slate-300 hover:border-[var(--ocean-600)] rounded-[10px] p-5 flex flex-col items-center justify-center gap-2 text-center bg-slate-50/50 hover:bg-[var(--ocean-50)]/40 cursor-pointer transition-colors group"
            >
              <div className="h-10 w-10 rounded-[10px] bg-white border border-slate-200 text-[var(--ocean-700)] flex items-center justify-center shadow-2xs">
                <UploadIcon size={18} />
              </div>
              <div className="space-y-0.5">
                <p className="text-xs sm:text-sm font-semibold text-slate-800 group-hover:text-[var(--ocean-700)]">
                  {isUploading
                    ? `Sedang mengompres & mengunggah ${uploadingCount} gambar ke WebP...`
                    : 'Klik atau tarik gambar ke sini untuk menambah foto latar'}
                </p>
                <p className="text-[11px] text-slate-500">
                  Bisa pilih 1 file (crop 16:9) atau banyak file sekaligus tanpa batas. Otomatis dikompres &amp; diubah ke WebP.
                </p>
              </div>
            </div>

            {/* Daftar Gambar Draft */}
            {slides.length === 0 ? (
              <div className="rounded-[10px] border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-xs text-slate-500">
                Belum ada gambar hero di daftar. Saat ini halaman menggunakan gambar bawaan (<code className="font-mono">/videos/hero-poster.jpg</code>).
              </div>
            ) : (
              <div className="space-y-3">
                {slides.map((slide, idx) => {
                  const isPrimary = idx === 0;
                  const isSeaweedStored = slide.imageUrl.startsWith('/api/media/');

                  return (
                    <div
                      key={slide.id}
                      className={`border rounded-[10px] overflow-hidden transition-all ${
                        slide.isActive ? 'border-slate-200 bg-white' : 'border-slate-200 bg-slate-50/75 opacity-80'
                      }`}
                    >
                      <div className="px-4 py-2 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-2">
                          {isPrimary ? (
                            <Badge className="bg-[var(--ocean-600)] text-white text-[10px] font-bold px-2 py-0.5 inline-flex items-center gap-1">
                              <StarIcon size={10} className="fill-current" />
                              <span>Gambar #1 (Utama)</span>
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="bg-white border-slate-300 text-slate-700 text-[10px] font-bold px-2 py-0.5">
                              Gambar #{idx + 1}
                            </Badge>
                          )}

                          <HeroToggleSwitch
                            id={`toggle-slide-${slide.id}`}
                            checked={slide.isActive}
                            onChange={() => handleToggleActive(slide.id)}
                            activeLabel="Aktif"
                            inactiveLabel="Nonaktif"
                            compact
                            dimmed={!slide.isActive && activeSlidesCount >= form.maxActiveSlides}
                          />
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => handleMove(idx, 'up')}
                            className="h-7 w-7 flex items-center justify-center rounded-[8px] border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-30 text-slate-600 cursor-pointer"
                            aria-label="Geser ke atas"
                          >
                            <ChevronUpIcon size={14} />
                          </button>
                          <button
                            type="button"
                            disabled={idx === slides.length - 1}
                            onClick={() => handleMove(idx, 'down')}
                            className="h-7 w-7 flex items-center justify-center rounded-[8px] border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-30 text-slate-600 cursor-pointer"
                            aria-label="Geser ke bawah"
                          >
                            <ChevronDownIcon size={14} />
                          </button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => setDeletingSlideId(slide.id)}
                            className="h-7 px-2 text-xs text-red-600 hover:text-red-700 hover:bg-red-50 rounded-[8px] ml-1"
                          >
                            <TrashIcon size={13} className="shrink-0" />
                            <span className="hidden sm:inline ml-1">Hapus</span>
                          </Button>
                        </div>
                      </div>

                      <div className="p-3.5 flex flex-col sm:flex-row gap-3.5 items-center">
                        <div className="relative w-full sm:w-44 aspect-[16/9] shrink-0 rounded-[8px] overflow-hidden border border-slate-200 bg-slate-100">
                          <img
                            src={slide.imageUrl}
                            alt={slide.altText || `Gambar Hero ${idx + 1}`}
                            className="w-full h-full object-cover"
                          />
                        </div>

                        <div className="flex-1 min-w-0 w-full space-y-2">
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
                            <p className="text-[11px] text-slate-500 truncate font-mono">{slide.imageUrl}</p>
                          </div>

                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => handleOpenRecrop(slide)}
                            className="h-7 text-[11px] font-semibold border-slate-300 text-slate-700 hover:bg-slate-50 rounded-[8px] gap-1.5"
                          >
                            <CropIcon size={13} />
                            <span>Atur Potongan 16:9</span>
                          </Button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
