'use client';

import React, { useRef } from 'react';
import { Button, Input, Label } from '@fisherytrade/ui';
import { ImageIcon } from '@fisherytrade/ui/icons';
import type { LandingIconName } from '@fisherytrade/api';

export type EditorLocale = 'id' | 'en';

export interface CropRequest {
  imageUrl: string;
  aspectRatio: number;
  outputWidth: number;
  outputHeight: number;
  ratioLabel: string;
  title: string;
  onDone: (uploadedUrl: string) => void;
}

const MAX_COMPRESS_WIDTH = 1920;
const TARGET_MAX_BYTES = 450 * 1024;

export async function compressImageToWebp(
  source: File | Blob,
  baseName = 'landing-asset'
): Promise<File> {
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

    let blob = await toBlobAtQuality(0.84);
    if (blob && blob.size > TARGET_MAX_BYTES) {
      const smaller = await toBlobAtQuality(0.72);
      if (smaller) blob = smaller;
    }

    if (!blob) throw new Error('Gagal mengonversi gambar ke WebP.');

    const cleanBase =
      baseName
        .replace(/\.[^.]+$/, '')
        .toLowerCase()
        .replace(/[^a-z0-9_-]+/g, '-') || 'landing-asset';

    return new File([blob], `${cleanBase}-${Date.now().toString(36)}.webp`, {
      type: 'image/webp',
    });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function uploadWebpAsset(file: File | Blob, baseName: string): Promise<string> {
  const webpFile = await compressImageToWebp(file, baseName);
  const formData = new FormData();
  formData.append('file', webpFile);

  const res = await fetch('/api/upload-banner', {
    method: 'POST',
    body: formData,
  });
  const data = (await res.json()) as { success?: boolean; url?: string; error?: string };
  if (!res.ok || !data.success || !data.url) {
    throw new Error(data.error || 'Gagal mengunggah gambar ke server.');
  }
  return data.url;
}

export function ArrowUpIcon({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m18 15-6-6-6 6" />
    </svg>
  );
}

export function ArrowDownIcon({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

export function SegmentedControl<T extends string>({
  ariaLabel,
  value,
  options,
  onChange,
  size = 'md',
}: {
  ariaLabel: string;
  value: T;
  options: Array<{ value: T; label: React.ReactNode }>;
  onChange: (next: T) => void;
  size?: 'sm' | 'md';
}) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className="inline-flex items-center rounded-[8px] border border-slate-200 bg-slate-100 p-0.5"
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(opt.value)}
            className={`inline-flex items-center justify-center gap-1.5 rounded-[6px] font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ocean-600)] ${
              size === 'sm' ? 'h-7 px-2.5 text-xs' : 'h-8 px-3 text-xs'
            } ${
              active
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

export function ToggleSwitch({
  id,
  checked,
  onChange,
  activeLabel = 'Aktif',
  inactiveLabel = 'Nonaktif',
  ariaLabel,
  hideLabel = false,
  compact = false,
  dimmed = false,
}: {
  id: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  activeLabel?: string;
  inactiveLabel?: string;
  ariaLabel?: string;
  hideLabel?: boolean;
  compact?: boolean;
  dimmed?: boolean;
}) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel || (checked ? activeLabel : inactiveLabel)}
      onClick={() => onChange(!checked)}
      className={`inline-flex items-center gap-2 rounded-[8px] px-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ocean-600)] cursor-pointer select-none ${
        compact ? 'min-h-[36px]' : 'min-h-[44px]'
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
          className={`inline-block rounded-full bg-white shadow-sm transition-transform duration-150 ${
            compact
              ? `h-3.5 w-3.5 ${checked ? 'translate-x-[17px]' : 'translate-x-[2px]'}`
              : `h-4 w-4 ${checked ? 'translate-x-[22px]' : 'translate-x-[3px]'}`
          }`}
        />
      </span>
      {!hideLabel && (
        <span className={`text-xs font-semibold ${checked ? 'text-[var(--ocean-700)]' : 'text-slate-600'}`}>
          {checked ? activeLabel : inactiveLabel}
        </span>
      )}
    </button>
  );
}

export function LocalizedField({
  id,
  label,
  value,
  locale,
  onChange,
  multiline = false,
  rows = 3,
  maxLength = 300,
  placeholder,
  hint,
  required = false,
}: {
  id: string;
  label: string;
  value: { id: string; en: string };
  locale: EditorLocale;
  onChange: (next: { id: string; en: string }) => void;
  multiline?: boolean;
  rows?: number;
  maxLength?: number;
  placeholder?: string;
  hint?: string;
  required?: boolean;
}) {
  const current = locale === 'en' ? value.en : value.id;
  const otherPreview = locale === 'en' ? value.id : value.en;
  const isOver = current.length > maxLength;

  const handleValueChange = (val: string) => {
    if (locale === 'en') {
      onChange({ ...value, en: val });
    } else {
      onChange({ ...value, id: val });
    }
  };

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <Label htmlFor={id} className="text-xs font-semibold text-slate-800">
          {label} ({locale.toUpperCase()}) {required && <span className="text-rose-600">*</span>}
        </Label>
        <span
          className={`text-xs tabular-nums ${
            isOver ? 'text-rose-700 font-bold' : 'text-slate-600'
          }`}
        >
          {current.length}/{maxLength}
        </span>
      </div>

      {multiline ? (
        <textarea
          id={id}
          rows={rows}
          maxLength={maxLength}
          value={current}
          onChange={(e) => handleValueChange(e.target.value)}
          placeholder={placeholder}
          className="flex w-full resize-y rounded-[8px] border border-slate-300 bg-white px-3 py-2 text-sm leading-relaxed text-slate-900 placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ocean-600)] focus-visible:border-transparent"
        />
      ) : (
        <Input
          id={id}
          maxLength={maxLength}
          value={current}
          onChange={(e) => handleValueChange(e.target.value)}
          placeholder={placeholder}
          className="h-10 rounded-[8px] text-sm bg-white border-slate-300"
        />
      )}

      {hint && <p className="text-xs text-slate-600">{hint}</p>}
      {otherPreview && (
        <p className="text-xs text-slate-600 truncate" title={otherPreview}>
          <span className="font-semibold uppercase text-slate-700">{locale === 'en' ? 'ID' : 'EN'}:</span> {otherPreview}
        </p>
      )}
    </div>
  );
}

const PRESET_ROUTES = [
  { label: 'Katalog Produk (/produk)', value: '/produk' },
  { label: 'Daftar Buyer (/daftar)', value: '/daftar' },
  { label: 'Jaringan Gudang (/gudang)', value: '/gudang' },
  { label: 'Mutu & Sertifikasi (/mutu)', value: '/mutu' },
  { label: 'Cara Membeli (/cara-membeli)', value: '/cara-membeli' },
  { label: 'Halaman Kontak (/kontak)', value: '/kontak' },
  { label: 'Bagian Formulir Inquiry (#contact-cta)', value: '#contact-cta' },
  { label: 'Bagian Alur Operasional (#our-journey)', value: '#our-journey' },
  { label: 'Bagian Visi & Misi (#vision-mission)', value: '#vision-mission' },
];

export function HrefPickerInput({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (next: string) => void;
}) {
  const isPreset = PRESET_ROUTES.some((r) => r.value === value);

  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-xs font-semibold text-slate-800">
        {label}
      </Label>
      <div className="flex flex-col gap-2">
        <select
          aria-label={`${label} preset`}
          value={isPreset ? value : '__custom__'}
          onChange={(e) => {
            if (e.target.value !== '__custom__') {
              onChange(e.target.value);
            }
          }}
          className="h-10 w-full rounded-[8px] border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ocean-600)]"
        >
          {PRESET_ROUTES.map((route) => (
            <option key={route.value} value={route.value}>
              {route.label}
            </option>
          ))}
          <option value="__custom__">URL Kustom...</option>
        </select>
        <Input
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="/produk atau https://..."
          className="h-10 rounded-[8px] text-xs font-mono bg-white border-slate-300"
        />
      </div>
    </div>
  );
}

const ICON_LABELS: Record<LandingIconName, string> = {
  handshake: 'Kemitraan (Handshake)',
  warehouse: 'Gudang (Warehouse)',
  snowflake: 'Rantai Dingin (Snowflake)',
  messages: 'Negosiasi / Chat',
  package: 'Produk / Paket',
  shield: 'Mutu / Sertifikat',
  truck: 'Logistik / Truk',
  check: 'Terverifikasi (Check)',
};

export function IconPickerSelect({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: LandingIconName;
  onChange: (next: LandingIconName) => void;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-xs font-semibold text-slate-800">
        {label}
      </Label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value as LandingIconName)}
        className="h-10 w-full rounded-[8px] border border-slate-300 bg-white px-3 text-xs font-medium text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ocean-600)]"
      >
        {(Object.keys(ICON_LABELS) as LandingIconName[]).map((key) => (
          <option key={key} value={key}>
            {ICON_LABELS[key]}
          </option>
        ))}
      </select>
    </div>
  );
}

export function ImageSlotUploader({
  label,
  imageUrl,
  aspectRatio,
  outputWidth,
  outputHeight,
  ratioLabel,
  onChangeUrl,
  onRequestCrop,
}: {
  label: string;
  imageUrl: string;
  aspectRatio: number;
  outputWidth: number;
  outputHeight: number;
  ratioLabel: string;
  onChangeUrl: (nextUrl: string) => void;
  onRequestCrop: (req: CropRequest) => void;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      if (typeof ev.target?.result === 'string') {
        onRequestCrop({
          imageUrl: ev.target.result,
          aspectRatio,
          outputWidth,
          outputHeight,
          ratioLabel,
          title: `Crop ${label}`,
          onDone: onChangeUrl,
        });
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="rounded-[12px] border border-slate-200 bg-slate-50/60 p-3.5 space-y-2.5">
      <input
        ref={inputRef}
        type="file"
        accept="image/webp,image/png,image/jpeg,image/jpg"
        onChange={handleFileChange}
        className="hidden"
      />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-800">
          {label} <span className="text-xs font-medium text-slate-600 tabular-nums">({ratioLabel})</span>
        </span>
        <div className="flex items-center gap-1.5">
          {imageUrl && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                onRequestCrop({
                  imageUrl,
                  aspectRatio,
                  outputWidth,
                  outputHeight,
                  ratioLabel,
                  title: `Crop Ulang ${label}`,
                  onDone: onChangeUrl,
                })
              }
              className="h-9 px-3 text-xs rounded-[8px]"
            >
              Crop Ulang
            </Button>
          )}
          <Button
            type="button"
            size="sm"
            onClick={() => inputRef.current?.click()}
            className="h-9 px-3 bg-[var(--ocean-600)] hover:bg-[var(--ocean-700)] text-white text-xs rounded-[8px] gap-1.5"
          >
            <ImageIcon size={14} />
            <span>Ganti Foto</span>
          </Button>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="h-16 w-24 shrink-0 overflow-hidden rounded-[8px] border border-slate-200 bg-slate-200">
          {imageUrl ? (
            <img src={imageUrl} alt={label} className="h-full w-full object-cover" />
          ) : null}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-mono text-slate-600 truncate">{imageUrl || '-'}</p>
          <p className="text-xs text-slate-600 mt-0.5 tabular-nums">
            Otomatis dikompres ke WebP ({outputWidth}×{outputHeight}px).
          </p>
        </div>
      </div>
    </div>
  );
}
