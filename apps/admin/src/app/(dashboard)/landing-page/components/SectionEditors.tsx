'use client';

import React, { useRef } from 'react';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Input, Label } from '@fisherytrade/ui';
import { ImageIcon, PlusIcon, StarIcon, TrashIcon } from '@fisherytrade/ui/icons';
import type {
  LandingPageDocument,
  LandingSectionKey,
  UpdateSiteProfileInput,
} from '@fisherytrade/api';
import {
  ArrowDownIcon,
  ArrowUpIcon,
  HrefPickerInput,
  IconPickerSelect,
  ImageSlotUploader,
  LocalizedField,
  SegmentedControl,
  ToggleSwitch,
  type CropRequest,
  type EditorLocale,
} from './FieldControls';

export type StudioTabKey = LandingSectionKey | 'seoAnnouncement' | 'siteProfile';

interface EditorBaseProps {
  doc: LandingPageDocument;
  locale: EditorLocale;
  onChangeDoc: (updater: (prev: LandingPageDocument) => LandingPageDocument) => void;
  onRequestCrop: (req: CropRequest) => void;
}

function HeroEditor({
  doc,
  locale,
  onChangeDoc,
  onRequestCrop,
  onUploadMultipleSlides,
  isUploadingSlides,
}: EditorBaseProps & {
  onUploadMultipleSlides: (files: FileList) => void;
  isUploadingSlides: boolean;
}) {
  const hero = doc.hero;
  const multiInputRef = useRef<HTMLInputElement | null>(null);

  const updateHero = (updater: (h: LandingPageDocument['hero']) => LandingPageDocument['hero']) => {
    onChangeDoc((prev) => ({ ...prev, hero: updater(prev.hero) }));
  };

  const activeCount = hero.slides.filter((s) => s.isActive).length;

  const moveSlide = (idx: number, dir: 'up' | 'down') => {
    const target = dir === 'up' ? idx - 1 : idx + 1;
    if (target < 0 || target >= hero.slides.length) return;
    const next = [...hero.slides];
    const tmp = next[idx];
    next[idx] = next[target];
    next[target] = tmp;
    updateHero((h) => ({ ...h, slides: next.map((s, i) => ({ ...s, order: i + 1 })) }));
  };

  return (
    <div className="space-y-4">
      <Card className="rounded-[12px] border-slate-200 bg-white shadow-xs">
        <CardHeader className="p-4 sm:p-5 border-b border-slate-200 flex flex-row items-center justify-between gap-3">
          <div>
            <CardTitle className="text-sm font-bold text-slate-900">Hero Perusahaan</CardTitle>
            <p className="text-xs text-slate-600 mt-0.5">
              Bagian pembuka di paling atas halaman perusahaan.
            </p>
          </div>
          <ToggleSwitch
            id="hero-enabled"
            checked={hero.enabled}
            onChange={(enabled) => updateHero((h) => ({ ...h, enabled }))}
          />
        </CardHeader>
        <CardContent className="p-4 sm:p-5 space-y-5">
          <div className="space-y-4">
            <LocalizedField
              id="hero-title"
              label="Judul Utama"
              value={hero.title}
              locale={locale}
              multiline
              rows={2}
              maxLength={200}
              required
              hint="Pisahkan dengan Enter (baris baru) untuk mengatur pemenggalan baris judul."
              onChange={(title) => updateHero((h) => ({ ...h, title }))}
            />
            <LocalizedField
              id="hero-subtitle"
              label="Deskripsi Hero"
              value={hero.subtitle}
              locale={locale}
              multiline
              rows={3}
              maxLength={600}
              required
              onChange={(subtitle) => updateHero((h) => ({ ...h, subtitle }))}
            />
          </div>

          <div className="border-t border-slate-200 pt-4 grid gap-6 sm:grid-cols-2">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900">Tombol 1 (Utama)</span>
                <ToggleSwitch
                  id="hero-btn-1"
                  compact
                  checked={hero.showPrimaryBtn}
                  onChange={(showPrimaryBtn) => updateHero((h) => ({ ...h, showPrimaryBtn }))}
                />
              </div>
              {hero.showPrimaryBtn && (
                <div className="space-y-3">
                  <LocalizedField
                    id="hero-btn1-label"
                    label="Label Tombol 1"
                    value={hero.primaryBtnLabel}
                    locale={locale}
                    maxLength={80}
                    required
                    onChange={(primaryBtnLabel) => updateHero((h) => ({ ...h, primaryBtnLabel }))}
                  />
                  <HrefPickerInput
                    id="hero-btn1-url"
                    label="Tujuan Tombol 1"
                    value={hero.primaryBtnUrl}
                    onChange={(primaryBtnUrl) => updateHero((h) => ({ ...h, primaryBtnUrl }))}
                  />
                </div>
              )}
            </div>

            <div className="space-y-3 sm:border-l sm:border-slate-200 sm:pl-6">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900">Tombol 2 (Sekunder)</span>
                <ToggleSwitch
                  id="hero-btn-2"
                  compact
                  checked={hero.showSecondaryBtn}
                  onChange={(showSecondaryBtn) => updateHero((h) => ({ ...h, showSecondaryBtn }))}
                />
              </div>
              {hero.showSecondaryBtn && (
                <div className="space-y-3">
                  <LocalizedField
                    id="hero-btn2-label"
                    label="Label Tombol 2"
                    value={hero.secondaryBtnLabel}
                    locale={locale}
                    maxLength={80}
                    required
                    onChange={(secondaryBtnLabel) => updateHero((h) => ({ ...h, secondaryBtnLabel }))}
                  />
                  <HrefPickerInput
                    id="hero-btn2-url"
                    label="Tujuan Tombol 2"
                    value={hero.secondaryBtnUrl}
                    onChange={(secondaryBtnUrl) => updateHero((h) => ({ ...h, secondaryBtnUrl }))}
                  />
                </div>
              )}
            </div>
          </div>

          <div className="border-t border-slate-200 pt-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-900">Kartu Statistik Ringkas di Hero</span>
              <ToggleSwitch
                id="hero-stats-toggle"
                compact
                checked={hero.showStats}
                onChange={(showStats) => updateHero((h) => ({ ...h, showStats }))}
              />
            </div>
            {hero.showStats && (
              <div className="grid gap-3 sm:grid-cols-2">
                <LocalizedField
                  id="hero-stat-wh"
                  label="Label Gudang"
                  value={hero.statWarehousesLabel}
                  locale={locale}
                  maxLength={80}
                  onChange={(statWarehousesLabel) => updateHero((h) => ({ ...h, statWarehousesLabel }))}
                />
                <LocalizedField
                  id="hero-stat-prod"
                  label="Label Produk"
                  value={hero.statProductsLabel}
                  locale={locale}
                  maxLength={80}
                  onChange={(statProductsLabel) => updateHero((h) => ({ ...h, statProductsLabel }))}
                />
                <LocalizedField
                  id="hero-stat-model-lbl"
                  label="Label Model Transaksi"
                  value={hero.statModelLabel}
                  locale={locale}
                  maxLength={80}
                  onChange={(statModelLabel) => updateHero((h) => ({ ...h, statModelLabel }))}
                />
                <LocalizedField
                  id="hero-stat-model-val"
                  label="Nilai Model Transaksi"
                  value={hero.statModelValue}
                  locale={locale}
                  maxLength={80}
                  onChange={(statModelValue) => updateHero((h) => ({ ...h, statModelValue }))}
                />
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <Card className="rounded-[12px] border-slate-200 bg-white shadow-xs">
        <CardHeader className="p-4 sm:p-5 border-b border-slate-200 flex flex-row flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle className="text-sm font-bold text-slate-900">Media Latar Hero</CardTitle>
            <p className="text-xs text-slate-600 mt-0.5">
              Pilih mode slideshow foto (16:9) atau video loop latar.
            </p>
          </div>
          <SegmentedControl
            ariaLabel="Mode media latar hero"
            value={hero.mediaMode}
            onChange={(mediaMode) => updateHero((h) => ({ ...h, mediaMode }))}
            options={[
              { value: 'slideshow', label: 'Slideshow Foto' },
              { value: 'video', label: 'Video Loop' },
            ]}
          />
        </CardHeader>

        <CardContent className="p-4 sm:p-5 space-y-4">
          {hero.mediaMode === 'video' ? (
            <div className="space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="hero-video-url" className="text-xs font-semibold text-slate-800">
                  Path / URL Video (.webm / .mp4)
                </Label>
                <Input
                  id="hero-video-url"
                  value={hero.videoUrl}
                  onChange={(e) => updateHero((h) => ({ ...h, videoUrl: e.target.value }))}
                  className="h-10 rounded-[8px] text-xs font-mono bg-white border-slate-300"
                />
              </div>
              <ImageSlotUploader
                label="Poster Video (Fallback)"
                imageUrl={hero.posterUrl}
                aspectRatio={16 / 9}
                outputWidth={1600}
                outputHeight={900}
                ratioLabel="16:9"
                onChangeUrl={(posterUrl) => updateHero((h) => ({ ...h, posterUrl }))}
                onRequestCrop={onRequestCrop}
              />
            </div>
          ) : (
            <div className="space-y-3">
              <input
                ref={multiInputRef}
                type="file"
                multiple
                accept="image/webp,image/png,image/jpeg,image/jpg"
                onChange={(e) => {
                  if (e.target.files && e.target.files.length > 0) {
                    onUploadMultipleSlides(e.target.files);
                  }
                  e.target.value = '';
                }}
                className="hidden"
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <Badge variant="outline" className="rounded-[4px] text-xs font-semibold tabular-nums">
                    {activeCount}/{hero.maxActiveSlides} Aktif
                  </Badge>
                  <div className="flex items-center gap-1.5 text-xs text-slate-700">
                    <span>Durasi:</span>
                    <Input
                      type="number"
                      min={2}
                      max={30}
                      value={hero.slideIntervalSec}
                      onChange={(e) =>
                        updateHero((h) => ({
                          ...h,
                          slideIntervalSec: Math.max(2, Math.min(30, Number(e.target.value) || 6)),
                        }))
                      }
                      className="h-9 w-16 rounded-[8px] text-center text-xs tabular-nums border-slate-300"
                    />
                    <span>detik</span>
                  </div>
                </div>
                <Button
                  type="button"
                  size="sm"
                  disabled={isUploadingSlides}
                  onClick={() => multiInputRef.current?.click()}
                  className="h-9 px-3 bg-[var(--ocean-600)] hover:bg-[var(--ocean-700)] text-white text-xs rounded-[8px] gap-1.5"
                >
                  <ImageIcon size={14} />
                  <span>{isUploadingSlides ? 'Mengunggah...' : 'Tambah Slide (16:9)'}</span>
                </Button>
              </div>

              {hero.slides.length === 0 ? (
                <div className="rounded-[12px] border border-dashed border-slate-300 bg-slate-50 p-5 text-center text-xs text-slate-600">
                  Belum ada foto slide. Halaman memakai video/poster bawaan sampai slide ditambahkan.
                </div>
              ) : (
                <div className="divide-y divide-slate-200 rounded-[12px] border border-slate-200 bg-white">
                  {hero.slides.map((slide, idx) => (
                    <div
                      key={slide.id}
                      className="flex flex-col sm:flex-row sm:items-center gap-3 p-3.5"
                    >
                      <div className="h-16 w-28 shrink-0 overflow-hidden rounded-[8px] border border-slate-200 bg-slate-200">
                        <img src={slide.imageUrl} alt={slide.altText || ''} className="h-full w-full object-cover" />
                      </div>
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          {idx === 0 ? (
                            <Badge className="rounded-[4px] bg-[var(--ocean-600)] text-white text-[11px] gap-1">
                              <StarIcon size={10} className="fill-current" /> Utama
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="rounded-[4px] text-[11px]">Slide #{idx + 1}</Badge>
                          )}
                          <ToggleSwitch
                            id={`slide-active-${slide.id}`}
                            compact
                            checked={slide.isActive}
                            onChange={(nextActive) =>
                              updateHero((h) => ({
                                ...h,
                                slides: h.slides.map((s) => (s.id === slide.id ? { ...s, isActive: nextActive } : s)),
                              }))
                            }
                          />
                        </div>
                        <Input
                          value={slide.altText ?? ''}
                          onChange={(e) =>
                            updateHero((h) => ({
                              ...h,
                              slides: h.slides.map((s) =>
                                s.id === slide.id ? { ...s, altText: e.target.value } : s
                              ),
                            }))
                          }
                          placeholder="Alt text gambar (membantu SEO & aksesibilitas)"
                          className="h-9 rounded-[8px] text-xs bg-white border-slate-300"
                        />
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={idx === 0}
                          onClick={() => moveSlide(idx, 'up')}
                          aria-label={`Naikkan slide ${idx + 1}`}
                          className="h-9 w-9 p-0 rounded-[8px]"
                        >
                          <ArrowUpIcon />
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={idx === hero.slides.length - 1}
                          onClick={() => moveSlide(idx, 'down')}
                          aria-label={`Turunkan slide ${idx + 1}`}
                          className="h-9 w-9 p-0 rounded-[8px]"
                        >
                          <ArrowDownIcon />
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            onRequestCrop({
                              imageUrl: slide.imageUrl,
                              aspectRatio: 16 / 9,
                              outputWidth: 1600,
                              outputHeight: 900,
                              ratioLabel: '16:9',
                              title: `Crop Slide #${idx + 1}`,
                              onDone: (nextUrl) =>
                                updateHero((h) => ({
                                  ...h,
                                  slides: h.slides.map((s) =>
                                    s.id === slide.id ? { ...s, imageUrl: nextUrl } : s
                                  ),
                                })),
                            })
                          }
                          className="h-9 px-2.5 text-xs rounded-[8px]"
                        >
                          Crop
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            updateHero((h) => ({
                              ...h,
                              slides: h.slides
                                .filter((s) => s.id !== slide.id)
                                .map((s, i) => ({ ...s, order: i + 1 })),
                            }))
                          }
                          className="h-9 w-9 p-0 rounded-[8px] text-rose-600 hover:bg-rose-50"
                          aria-label="Hapus slide"
                        >
                          <TrashIcon size={14} />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function WhoWeAreEditor({ doc, locale, onChangeDoc, onRequestCrop }: EditorBaseProps) {
  const sec = doc.whoWeAre;
  const update = (updater: (s: LandingPageDocument['whoWeAre']) => LandingPageDocument['whoWeAre']) => {
    onChangeDoc((prev) => ({ ...prev, whoWeAre: updater(prev.whoWeAre) }));
  };

  return (
    <Card className="border-slate-200 bg-white shadow-sm">
      <CardHeader className="p-4 border-b border-slate-100 flex flex-row items-center justify-between gap-3">
        <div>
          <CardTitle className="text-sm font-bold text-slate-900">Tentang Kami (Who We Are)</CardTitle>
          <p className="text-xs text-slate-500 mt-0.5">Blok editorial profil perusahaan beserta foto fasilitas 4:5.</p>
        </div>
        <ToggleSwitch
          id="who-enabled"
          checked={sec.enabled}
          onChange={(enabled) => update((s) => ({ ...s, enabled }))}
        />
      </CardHeader>
      <CardContent className="p-4 space-y-4">
        <LocalizedField
          id="who-eyebrow"
          label="Eyebrow"
          value={sec.eyebrow}
          locale={locale}
          maxLength={80}
          onChange={(eyebrow) => update((s) => ({ ...s, eyebrow }))}
        />
        <LocalizedField
          id="who-title"
          label="Judul Section"
          value={sec.title}
          locale={locale}
          maxLength={160}
          required
          onChange={(title) => update((s) => ({ ...s, title }))}
        />

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <Label className="text-xs font-semibold text-slate-700">Paragraf Cerita ({sec.paragraphs.length}/5)</Label>
            {sec.paragraphs.length < 5 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  update((s) => ({
                    ...s,
                    paragraphs: [...s.paragraphs, { id: 'Paragraf baru...', en: 'New paragraph...' }],
                  }))
                }
                className="h-8 px-2.5 text-xs gap-1"
              >
                <PlusIcon size={12} /> Tambah Paragraf
              </Button>
            )}
          </div>
          {sec.paragraphs.map((p, idx) => (
            <div key={idx} className="rounded-[10px] border border-slate-200 bg-slate-50/70 p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500">
                  Paragraf #{idx + 1} {idx === sec.paragraphs.length - 1 && sec.paragraphs.length > 1 ? '(Highlight Garis Tepi)' : ''}
                </span>
                {sec.paragraphs.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      update((s) => ({ ...s, paragraphs: s.paragraphs.filter((_, i) => i !== idx) }))
                    }
                    className="text-xs text-rose-600 hover:underline cursor-pointer"
                  >
                    Hapus
                  </button>
                )}
              </div>
              <LocalizedField
                id={`who-p-${idx}`}
                label="Isi Paragraf"
                value={p}
                locale={locale}
                multiline
                rows={2}
                maxLength={500}
                required
                onChange={(nextP) =>
                  update((s) => ({
                    ...s,
                    paragraphs: s.paragraphs.map((item, i) => (i === idx ? nextP : item)),
                  }))
                }
              />
            </div>
          ))}
        </div>

        <ImageSlotUploader
          label="Foto Fasilitas"
          imageUrl={sec.imageUrl}
          aspectRatio={4 / 5}
          outputWidth={1000}
          outputHeight={1250}
          ratioLabel="4:5"
          onChangeUrl={(imageUrl) => update((s) => ({ ...s, imageUrl }))}
          onRequestCrop={onRequestCrop}
        />

        <div className="grid gap-3 sm:grid-cols-2">
          <LocalizedField
            id="who-img-alt"
            label="Alt Text Foto"
            value={sec.imageAlt}
            locale={locale}
            maxLength={240}
            onChange={(imageAlt) => update((s) => ({ ...s, imageAlt }))}
          />
          <LocalizedField
            id="who-img-cap"
            label="Caption Foto"
            value={sec.imageCaption}
            locale={locale}
            maxLength={240}
            onChange={(imageCaption) => update((s) => ({ ...s, imageCaption }))}
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-2 rounded-[10px] border border-slate-200 p-3">
            <LocalizedField
              id="who-btn1-lbl"
              label="Label Tombol Utama"
              value={sec.primaryBtnLabel}
              locale={locale}
              maxLength={80}
              onChange={(primaryBtnLabel) => update((s) => ({ ...s, primaryBtnLabel }))}
            />
            <HrefPickerInput
              id="who-btn1-url"
              label="Tujuan Tombol Utama"
              value={sec.primaryBtnUrl}
              onChange={(primaryBtnUrl) => update((s) => ({ ...s, primaryBtnUrl }))}
            />
          </div>
          <div className="space-y-2 rounded-[10px] border border-slate-200 p-3">
            <LocalizedField
              id="who-btn2-lbl"
              label="Label Tombol Sekunder"
              value={sec.secondaryBtnLabel}
              locale={locale}
              maxLength={80}
              onChange={(secondaryBtnLabel) => update((s) => ({ ...s, secondaryBtnLabel }))}
            />
            <HrefPickerInput
              id="who-btn2-url"
              label="Tujuan Tombol Sekunder"
              value={sec.secondaryBtnUrl}
              onChange={(secondaryBtnUrl) => update((s) => ({ ...s, secondaryBtnUrl }))}
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function PillarCardsEditor({
  title,
  subtitle,
  enabled,
  onToggleEnabled,
  eyebrow,
  onChangeEyebrow,
  heading,
  onChangeHeading,
  introNode,
  items,
  onChangeItems,
  locale,
  prefix,
}: {
  title: string;
  subtitle: string;
  enabled: boolean;
  onToggleEnabled: (next: boolean) => void;
  eyebrow: { id: string; en: string };
  onChangeEyebrow: (next: { id: string; en: string }) => void;
  heading: { id: string; en: string };
  onChangeHeading: (next: { id: string; en: string }) => void;
  introNode: React.ReactNode;
  items: LandingPageDocument['ourDifference']['items'];
  onChangeItems: (next: LandingPageDocument['ourDifference']['items']) => void;
  locale: EditorLocale;
  prefix: string;
}) {
  return (
    <Card className="border-slate-200 bg-white shadow-sm">
      <CardHeader className="p-4 border-b border-slate-100 flex flex-row items-center justify-between gap-3">
        <div>
          <CardTitle className="text-sm font-bold text-slate-900">{title}</CardTitle>
          <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
        </div>
        <ToggleSwitch id={`${prefix}-enabled`} checked={enabled} onChange={onToggleEnabled} />
      </CardHeader>
      <CardContent className="p-4 space-y-4">
        <LocalizedField
          id={`${prefix}-eyebrow`}
          label="Eyebrow"
          value={eyebrow}
          locale={locale}
          maxLength={80}
          onChange={onChangeEyebrow}
        />
        <LocalizedField
          id={`${prefix}-title`}
          label="Judul Section"
          value={heading}
          locale={locale}
          maxLength={160}
          required
          onChange={onChangeHeading}
        />
        {introNode}

        <div className="space-y-3 pt-2 border-t border-slate-100">
          <div className="flex items-center justify-between">
            <Label className="text-xs font-semibold text-slate-700">Daftar Kartu ({items.length}/6)</Label>
            {items.length < 6 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  onChangeItems([
                    ...items,
                    {
                      id: `${prefix}-${Date.now().toString(36)}`,
                      icon: 'package',
                      title: { id: 'Poin Baru', en: 'New Point' },
                      desc: { id: 'Deskripsi singkat keunggulan...', en: 'Short description...' },
                    },
                  ])
                }
                className="h-8 px-2.5 text-xs gap-1"
              >
                <PlusIcon size={12} /> Tambah Kartu
              </Button>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {items.map((item, idx) => (
              <div key={item.id} className="rounded-[10px] border border-slate-200 bg-slate-50/70 p-3 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800">Kartu #{idx + 1}</span>
                  {items.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onChangeItems(items.filter((x) => x.id !== item.id))}
                      className="text-xs text-rose-600 hover:underline cursor-pointer"
                    >
                      Hapus
                    </button>
                  )}
                </div>
                <IconPickerSelect
                  id={`${prefix}-icon-${item.id}`}
                  label="Ikon"
                  value={item.icon}
                  onChange={(icon) =>
                    onChangeItems(items.map((x) => (x.id === item.id ? { ...x, icon } : x)))
                  }
                />
                <LocalizedField
                  id={`${prefix}-it-title-${item.id}`}
                  label="Judul Kartu"
                  value={item.title}
                  locale={locale}
                  maxLength={120}
                  required
                  onChange={(t) =>
                    onChangeItems(items.map((x) => (x.id === item.id ? { ...x, title: t } : x)))
                  }
                />
                <LocalizedField
                  id={`${prefix}-it-desc-${item.id}`}
                  label="Deskripsi"
                  value={item.desc}
                  locale={locale}
                  multiline
                  rows={2}
                  maxLength={400}
                  required
                  onChange={(d) =>
                    onChangeItems(items.map((x) => (x.id === item.id ? { ...x, desc: d } : x)))
                  }
                />
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function FeaturedCatalogEditor({ doc, locale, onChangeDoc }: Omit<EditorBaseProps, 'onRequestCrop'>) {
  const sec = doc.featuredCatalog;
  const update = (
    updater: (s: LandingPageDocument['featuredCatalog']) => LandingPageDocument['featuredCatalog']
  ) => {
    onChangeDoc((prev) => ({ ...prev, featuredCatalog: updater(prev.featuredCatalog) }));
  };

  return (
    <Card className="border-slate-200 bg-white shadow-sm">
      <CardHeader className="p-4 border-b border-slate-100 flex flex-row items-center justify-between gap-3">
        <div>
          <CardTitle className="text-sm font-bold text-slate-900">Cuplikan Katalog & Gudang</CardTitle>
          <p className="text-xs text-slate-500 mt-0.5">
            Menarik produk stok terbanyak & titik cold storage secara otomatis dari inventori database.
          </p>
        </div>
        <ToggleSwitch
          id="featured-enabled"
          checked={sec.enabled}
          onChange={(enabled) => update((s) => ({ ...s, enabled }))}
        />
      </CardHeader>
      <CardContent className="p-4 space-y-4">
        <LocalizedField
          id="feat-eyebrow"
          label="Eyebrow"
          value={sec.eyebrow}
          locale={locale}
          maxLength={80}
          onChange={(eyebrow) => update((s) => ({ ...s, eyebrow }))}
        />
        <LocalizedField
          id="feat-title"
          label="Judul Section"
          value={sec.title}
          locale={locale}
          maxLength={160}
          required
          onChange={(title) => update((s) => ({ ...s, title }))}
        />
        <LocalizedField
          id="feat-intro"
          label="Deskripsi Pengantar"
          value={sec.intro}
          locale={locale}
          multiline
          rows={2}
          maxLength={400}
          onChange={(intro) => update((s) => ({ ...s, intro }))}
        />

        <div className="grid gap-4 sm:grid-cols-2 rounded-[10px] border border-slate-200 bg-slate-50/70 p-3">
          <div className="space-y-1.5">
            <Label htmlFor="feat-max" className="text-xs font-semibold text-slate-700">
              Jumlah Produk Ditampilkan (2–8)
            </Label>
            <Input
              id="feat-max"
              type="number"
              min={2}
              max={8}
              value={sec.maxItems}
              onChange={(e) =>
                update((s) => ({
                  ...s,
                  maxItems: Math.max(2, Math.min(8, Number(e.target.value) || 4)),
                }))
              }
              className="h-10 w-24 font-mono text-sm bg-white"
            />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-700">Tampilkan Grid Cold Storage</span>
            <ToggleSwitch
              id="feat-warehouses"
              compact
              checked={sec.showWarehouses}
              onChange={(showWarehouses) => update((s) => ({ ...s, showWarehouses }))}
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function JourneyEditor({ doc, locale, onChangeDoc, onRequestCrop }: EditorBaseProps) {
  const sec = doc.ourJourney;
  const update = (updater: (s: LandingPageDocument['ourJourney']) => LandingPageDocument['ourJourney']) => {
    onChangeDoc((prev) => ({ ...prev, ourJourney: updater(prev.ourJourney) }));
  };

  return (
    <Card className="border-slate-200 bg-white shadow-sm">
      <CardHeader className="p-4 border-b border-slate-100 flex flex-row items-center justify-between gap-3">
        <div>
          <CardTitle className="text-sm font-bold text-slate-900">Alur Operasional (Our Journey)</CardTitle>
          <p className="text-xs text-slate-500 mt-0.5">Urutan proses dari penangkapan hingga pengiriman ekspor (16:10).</p>
        </div>
        <ToggleSwitch
          id="journey-enabled"
          checked={sec.enabled}
          onChange={(enabled) => update((s) => ({ ...s, enabled }))}
        />
      </CardHeader>
      <CardContent className="p-4 space-y-4">
        <LocalizedField
          id="j-eyebrow"
          label="Eyebrow"
          value={sec.eyebrow}
          locale={locale}
          maxLength={80}
          onChange={(eyebrow) => update((s) => ({ ...s, eyebrow }))}
        />
        <LocalizedField
          id="j-title"
          label="Judul Section"
          value={sec.title}
          locale={locale}
          maxLength={160}
          required
          onChange={(title) => update((s) => ({ ...s, title }))}
        />
        <LocalizedField
          id="j-intro"
          label="Deskripsi Pengantar"
          value={sec.intro}
          locale={locale}
          multiline
          rows={2}
          maxLength={400}
          onChange={(intro) => update((s) => ({ ...s, intro }))}
        />

        <div className="space-y-3 pt-2 border-t border-slate-100">
          <div className="flex items-center justify-between">
            <Label className="text-xs font-semibold text-slate-700">Tahapan Operasional ({sec.steps.length}/8)</Label>
            {sec.steps.length < 8 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  update((s) => ({
                    ...s,
                    steps: [
                      ...s.steps,
                      {
                        id: `step-${Date.now().toString(36)}`,
                        num: `0${s.steps.length + 1}`,
                        title: { id: 'Tahap Baru', en: 'New Stage' },
                        desc: { id: 'Penjelasan tahap operasional...', en: 'Stage explanation...' },
                        imageUrl: '/images/auth/seafood-processing-in-action.webp',
                        imageAlt: { id: 'Proses operasional FisheryTrade', en: 'FisheryTrade operation' },
                      },
                    ],
                  }))
                }
                className="h-8 px-2.5 text-xs gap-1"
              >
                <PlusIcon size={12} /> Tambah Tahap
              </Button>
            )}
          </div>

          {sec.steps.map((step, idx) => (
            <div key={step.id} className="rounded-[10px] border border-slate-200 bg-slate-50/70 p-3.5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800">Tahap #{idx + 1}</span>
                {sec.steps.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      update((s) => ({
                        ...s,
                        steps: s.steps
                          .filter((x) => x.id !== step.id)
                          .map((x, i) => ({ ...x, num: `0${i + 1}` })),
                      }))
                    }
                    className="text-xs text-rose-600 hover:underline cursor-pointer"
                  >
                    Hapus
                  </button>
                )}
              </div>
              <div className="grid gap-3 sm:grid-cols-4">
                <div>
                  <Label className="text-xs font-semibold text-slate-700">Nomor</Label>
                  <Input
                    value={step.num}
                    maxLength={12}
                    onChange={(e) =>
                      update((s) => ({
                        ...s,
                        steps: s.steps.map((x) => (x.id === step.id ? { ...x, num: e.target.value } : x)),
                      }))
                    }
                    className="mt-1.5 h-10 text-sm font-mono bg-white"
                  />
                </div>
                <div className="sm:col-span-3">
                  <LocalizedField
                    id={`step-title-${step.id}`}
                    label="Judul Tahap"
                    value={step.title}
                    locale={locale}
                    maxLength={120}
                    required
                    onChange={(title) =>
                      update((s) => ({
                        ...s,
                        steps: s.steps.map((x) => (x.id === step.id ? { ...x, title } : x)),
                      }))
                    }
                  />
                </div>
              </div>
              <LocalizedField
                id={`step-desc-${step.id}`}
                label="Deskripsi"
                value={step.desc}
                locale={locale}
                multiline
                rows={2}
                maxLength={400}
                required
                onChange={(desc) =>
                  update((s) => ({
                    ...s,
                    steps: s.steps.map((x) => (x.id === step.id ? { ...x, desc } : x)),
                  }))
                }
              />
              <ImageSlotUploader
                label={`Foto Tahap ${step.num}`}
                imageUrl={step.imageUrl}
                aspectRatio={16 / 10}
                outputWidth={1280}
                outputHeight={800}
                ratioLabel="16:10"
                onChangeUrl={(imageUrl) =>
                  update((s) => ({
                    ...s,
                    steps: s.steps.map((x) => (x.id === step.id ? { ...x, imageUrl } : x)),
                  }))
                }
                onRequestCrop={onRequestCrop}
              />
              <LocalizedField
                id={`step-alt-${step.id}`}
                label="Alt Text Foto"
                value={step.imageAlt}
                locale={locale}
                maxLength={240}
                onChange={(imageAlt) =>
                  update((s) => ({
                    ...s,
                    steps: s.steps.map((x) => (x.id === step.id ? { ...x, imageAlt } : x)),
                  }))
                }
              />
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function VisionMissionEditor({ doc, locale, onChangeDoc }: Omit<EditorBaseProps, 'onRequestCrop'>) {
  const sec = doc.visionMission;
  const update = (
    updater: (s: LandingPageDocument['visionMission']) => LandingPageDocument['visionMission']
  ) => {
    onChangeDoc((prev) => ({ ...prev, visionMission: updater(prev.visionMission) }));
  };

  return (
    <Card className="border-slate-200 bg-white shadow-sm">
      <CardHeader className="p-4 border-b border-slate-100 flex flex-row items-center justify-between gap-3">
        <div>
          <CardTitle className="text-sm font-bold text-slate-900">Visi & Misi</CardTitle>
          <p className="text-xs text-slate-500 mt-0.5">Blok warna navy gelap untuk visi strategis dan daftar misi.</p>
        </div>
        <ToggleSwitch
          id="vision-enabled"
          checked={sec.enabled}
          onChange={(enabled) => update((s) => ({ ...s, enabled }))}
        />
      </CardHeader>
      <CardContent className="p-4 space-y-4">
        <LocalizedField
          id="vis-eyebrow"
          label="Eyebrow Visi"
          value={sec.visionEyebrow}
          locale={locale}
          maxLength={80}
          onChange={(visionEyebrow) => update((s) => ({ ...s, visionEyebrow }))}
        />
        <LocalizedField
          id="vis-title"
          label="Judul Visi"
          value={sec.visionTitle}
          locale={locale}
          maxLength={160}
          required
          onChange={(visionTitle) => update((s) => ({ ...s, visionTitle }))}
        />
        <LocalizedField
          id="vis-quote"
          label="Pernyataan Visi"
          value={sec.visionQuote}
          locale={locale}
          multiline
          rows={3}
          maxLength={400}
          required
          onChange={(visionQuote) => update((s) => ({ ...s, visionQuote }))}
        />

        <div className="pt-3 border-t border-slate-100 space-y-3">
          <LocalizedField
            id="mis-eyebrow"
            label="Eyebrow Misi"
            value={sec.missionEyebrow}
            locale={locale}
            maxLength={80}
            onChange={(missionEyebrow) => update((s) => ({ ...s, missionEyebrow }))}
          />
          <div className="flex items-center justify-between">
            <Label className="text-xs font-semibold text-slate-700">Daftar Misi ({sec.missions.length}/8)</Label>
            {sec.missions.length < 8 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  update((s) => ({
                    ...s,
                    missions: [
                      ...s.missions,
                      { id: `m-${Date.now().toString(36)}`, text: { id: 'Misi baru...', en: 'New mission...' } },
                    ],
                  }))
                }
                className="h-8 px-2.5 text-xs gap-1"
              >
                <PlusIcon size={12} /> Tambah Misi
              </Button>
            )}
          </div>
          {sec.missions.map((m, idx) => (
            <div key={m.id} className="rounded-[10px] border border-slate-200 bg-slate-50/70 p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-600">Misi 0{idx + 1}</span>
                {sec.missions.length > 1 && (
                  <button
                    type="button"
                    onClick={() => update((s) => ({ ...s, missions: s.missions.filter((x) => x.id !== m.id) }))}
                    className="text-xs text-rose-600 hover:underline cursor-pointer"
                  >
                    Hapus
                  </button>
                )}
              </div>
              <LocalizedField
                id={`mis-item-${m.id}`}
                label="Teks Misi"
                value={m.text}
                locale={locale}
                maxLength={300}
                required
                onChange={(text) =>
                  update((s) => ({
                    ...s,
                    missions: s.missions.map((x) => (x.id === m.id ? { ...x, text } : x)),
                  }))
                }
              />
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function CommitmentEditor({ doc, locale, onChangeDoc, onRequestCrop }: EditorBaseProps) {
  const sec = doc.ourCommitment;
  const update = (
    updater: (s: LandingPageDocument['ourCommitment']) => LandingPageDocument['ourCommitment']
  ) => {
    onChangeDoc((prev) => ({ ...prev, ourCommitment: updater(prev.ourCommitment) }));
  };

  return (
    <Card className="border-slate-200 bg-white shadow-sm">
      <CardHeader className="p-4 border-b border-slate-100 flex flex-row items-center justify-between gap-3">
        <div>
          <CardTitle className="text-sm font-bold text-slate-900">Komitmen Kami (Our Commitment)</CardTitle>
          <p className="text-xs text-slate-500 mt-0.5">Pilar mutu, keandalan pasokan, dan integritas dengan foto 4:3.</p>
        </div>
        <ToggleSwitch
          id="commit-enabled"
          checked={sec.enabled}
          onChange={(enabled) => update((s) => ({ ...s, enabled }))}
        />
      </CardHeader>
      <CardContent className="p-4 space-y-4">
        <LocalizedField
          id="com-eyebrow"
          label="Eyebrow"
          value={sec.eyebrow}
          locale={locale}
          maxLength={80}
          onChange={(eyebrow) => update((s) => ({ ...s, eyebrow }))}
        />
        <LocalizedField
          id="com-title"
          label="Judul Section"
          value={sec.title}
          locale={locale}
          maxLength={160}
          required
          onChange={(title) => update((s) => ({ ...s, title }))}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <LocalizedField
            id="com-link-lbl"
            label="Label Tautan Halaman Mutu"
            value={sec.qualityLinkLabel}
            locale={locale}
            maxLength={100}
            onChange={(qualityLinkLabel) => update((s) => ({ ...s, qualityLinkLabel }))}
          />
          <HrefPickerInput
            id="com-link-url"
            label="URL Tautan Mutu"
            value={sec.qualityLinkUrl}
            onChange={(qualityLinkUrl) => update((s) => ({ ...s, qualityLinkUrl }))}
          />
        </div>

        <div className="space-y-3 pt-2 border-t border-slate-100">
          <Label className="text-xs font-semibold text-slate-700">Pilar Komitmen ({sec.pillars.length}/6)</Label>
          {sec.pillars.map((pillar, idx) => (
            <div key={pillar.id} className="rounded-[10px] border border-slate-200 bg-slate-50/70 p-3.5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800">Pilar #{idx + 1}</span>
                {sec.pillars.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      update((s) => ({ ...s, pillars: s.pillars.filter((x) => x.id !== pillar.id) }))
                    }
                    className="text-xs text-rose-600 hover:underline cursor-pointer"
                  >
                    Hapus
                  </button>
                )}
              </div>
              <LocalizedField
                id={`com-p-title-${pillar.id}`}
                label="Judul Pilar"
                value={pillar.title}
                locale={locale}
                maxLength={120}
                required
                onChange={(title) =>
                  update((s) => ({
                    ...s,
                    pillars: s.pillars.map((x) => (x.id === pillar.id ? { ...x, title } : x)),
                  }))
                }
              />
              <LocalizedField
                id={`com-p-desc-${pillar.id}`}
                label="Deskripsi"
                value={pillar.desc}
                locale={locale}
                multiline
                rows={2}
                maxLength={400}
                required
                onChange={(desc) =>
                  update((s) => ({
                    ...s,
                    pillars: s.pillars.map((x) => (x.id === pillar.id ? { ...x, desc } : x)),
                  }))
                }
              />
              <ImageSlotUploader
                label={`Foto Pilar #${idx + 1}`}
                imageUrl={pillar.imageUrl}
                aspectRatio={4 / 3}
                outputWidth={1200}
                outputHeight={900}
                ratioLabel="4:3"
                onChangeUrl={(imageUrl) =>
                  update((s) => ({
                    ...s,
                    pillars: s.pillars.map((x) => (x.id === pillar.id ? { ...x, imageUrl } : x)),
                  }))
                }
                onRequestCrop={onRequestCrop}
              />
              <LocalizedField
                id={`com-p-alt-${pillar.id}`}
                label="Alt Text Foto"
                value={pillar.imageAlt}
                locale={locale}
                maxLength={240}
                onChange={(imageAlt) =>
                  update((s) => ({
                    ...s,
                    pillars: s.pillars.map((x) => (x.id === pillar.id ? { ...x, imageAlt } : x)),
                  }))
                }
              />
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function ContactCtaEditor({ doc, locale, onChangeDoc }: Omit<EditorBaseProps, 'onRequestCrop'>) {
  const sec = doc.contactCta;
  const update = (updater: (s: LandingPageDocument['contactCta']) => LandingPageDocument['contactCta']) => {
    onChangeDoc((prev) => ({ ...prev, contactCta: updater(prev.contactCta) }));
  };

  return (
    <Card className="border-slate-200 bg-white shadow-sm">
      <CardHeader className="p-4 border-b border-slate-100 flex flex-row items-center justify-between gap-3">
        <div>
          <CardTitle className="text-sm font-bold text-slate-900">Final CTA & Formulir Inquiry</CardTitle>
          <p className="text-xs text-slate-500 mt-0.5">Ajakan konversi akhir, tombol WhatsApp, dan form inquiry B2B.</p>
        </div>
        <ToggleSwitch
          id="cta-enabled"
          checked={sec.enabled}
          onChange={(enabled) => update((s) => ({ ...s, enabled }))}
        />
      </CardHeader>
      <CardContent className="p-4 space-y-4">
        <LocalizedField
          id="cta-eyebrow"
          label="Eyebrow"
          value={sec.eyebrow}
          locale={locale}
          maxLength={80}
          onChange={(eyebrow) => update((s) => ({ ...s, eyebrow }))}
        />
        <LocalizedField
          id="cta-title"
          label="Judul CTA"
          value={sec.title}
          locale={locale}
          maxLength={160}
          required
          onChange={(title) => update((s) => ({ ...s, title }))}
        />
        <LocalizedField
          id="cta-desc"
          label="Deskripsi"
          value={sec.desc}
          locale={locale}
          multiline
          rows={2}
          maxLength={400}
          onChange={(desc) => update((s) => ({ ...s, desc }))}
        />

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-2 rounded-[10px] border border-slate-200 p-3">
            <LocalizedField
              id="cta-btn1-lbl"
              label="Label Tombol Utama"
              value={sec.primaryBtnLabel}
              locale={locale}
              maxLength={80}
              onChange={(primaryBtnLabel) => update((s) => ({ ...s, primaryBtnLabel }))}
            />
            <HrefPickerInput
              id="cta-btn1-url"
              label="Tujuan Tombol Utama"
              value={sec.primaryBtnUrl}
              onChange={(primaryBtnUrl) => update((s) => ({ ...s, primaryBtnUrl }))}
            />
          </div>
          <div className="space-y-2 rounded-[10px] border border-slate-200 p-3">
            <LocalizedField
              id="cta-btn2-lbl"
              label="Label Tombol Sekunder"
              value={sec.secondaryBtnLabel}
              locale={locale}
              maxLength={80}
              onChange={(secondaryBtnLabel) => update((s) => ({ ...s, secondaryBtnLabel }))}
            />
            <HrefPickerInput
              id="cta-btn2-url"
              label="Tujuan Tombol Sekunder"
              value={sec.secondaryBtnUrl}
              onChange={(secondaryBtnUrl) => update((s) => ({ ...s, secondaryBtnUrl }))}
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <LocalizedField
            id="cta-wa-lbl"
            label="Label Tombol WhatsApp"
            value={sec.whatsappBtnLabel}
            locale={locale}
            maxLength={80}
            onChange={(whatsappBtnLabel) => update((s) => ({ ...s, whatsappBtnLabel }))}
          />
          <LocalizedField
            id="cta-wa-prefill"
            label="Pesan Pembuka WhatsApp"
            value={sec.whatsappPrefill}
            locale={locale}
            maxLength={300}
            onChange={(whatsappPrefill) => update((s) => ({ ...s, whatsappPrefill }))}
          />
        </div>

        <div className="rounded-[10px] border border-slate-200 bg-slate-50/70 p-3.5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-800">Tampilkan Formulir Permintaan Sales</span>
            <ToggleSwitch
              id="cta-show-form"
              compact
              checked={sec.showInquiryForm}
              onChange={(showInquiryForm) => update((s) => ({ ...s, showInquiryForm }))}
            />
          </div>
          {sec.showInquiryForm && (
            <>
              <LocalizedField
                id="cta-inq-title"
                label="Judul Formulir"
                value={sec.inquiryTitle}
                locale={locale}
                maxLength={120}
                onChange={(inquiryTitle) => update((s) => ({ ...s, inquiryTitle }))}
              />
              <LocalizedField
                id="cta-inq-intro"
                label="Subjudul Formulir"
                value={sec.inquiryIntro}
                locale={locale}
                multiline
                rows={2}
                maxLength={300}
                onChange={(inquiryIntro) => update((s) => ({ ...s, inquiryIntro }))}
              />
            </>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function SeoAnnouncementEditor({ doc, locale, onChangeDoc, onRequestCrop }: EditorBaseProps) {
  return (
    <div className="space-y-4">
      <Card className="border-slate-200 bg-white shadow-sm">
        <CardHeader className="p-4 border-b border-slate-100 flex flex-row items-center justify-between gap-3">
          <div>
            <CardTitle className="text-sm font-bold text-slate-900">Announcement Bar (Paling Atas)</CardTitle>
            <p className="text-xs text-slate-500 mt-0.5">Pita pengumuman singkat untuk jadwal panen/ekspor atau promo stok.</p>
          </div>
          <ToggleSwitch
            id="ann-enabled"
            checked={doc.announcement.enabled}
            onChange={(enabled) =>
              onChangeDoc((prev) => ({ ...prev, announcement: { ...prev.announcement, enabled } }))
            }
          />
        </CardHeader>
        <CardContent className="p-4 space-y-3">
          <LocalizedField
            id="ann-text"
            label="Teks Pengumuman"
            value={doc.announcement.text}
            locale={locale}
            maxLength={220}
            onChange={(text) =>
              onChangeDoc((prev) => ({ ...prev, announcement: { ...prev.announcement, text } }))
            }
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <LocalizedField
              id="ann-link-lbl"
              label="Label Tautan (Opsional)"
              value={doc.announcement.linkLabel}
              locale={locale}
              maxLength={60}
              onChange={(linkLabel) =>
                onChangeDoc((prev) => ({ ...prev, announcement: { ...prev.announcement, linkLabel } }))
              }
            />
            <HrefPickerInput
              id="ann-link-url"
              label="Link Tujuan"
              value={doc.announcement.linkUrl}
              onChange={(linkUrl) =>
                onChangeDoc((prev) => ({ ...prev, announcement: { ...prev.announcement, linkUrl } }))
              }
            />
          </div>
        </CardContent>
      </Card>

      <Card className="border-slate-200 bg-white shadow-sm">
        <CardHeader className="p-4 border-b border-slate-100">
          <CardTitle className="text-sm font-bold text-slate-900">SEO & OpenGraph Halaman</CardTitle>
          <p className="text-xs text-slate-500 mt-0.5">Judul & deskripsi yang muncul di hasil pencarian Google dan link WhatsApp.</p>
        </CardHeader>
        <CardContent className="p-4 space-y-4">
          <LocalizedField
            id="seo-title"
            label="Meta Title"
            value={doc.seo.title}
            locale={locale}
            maxLength={160}
            required
            onChange={(title) => onChangeDoc((prev) => ({ ...prev, seo: { ...prev.seo, title } }))}
          />
          <LocalizedField
            id="seo-desc"
            label="Meta Description"
            value={doc.seo.description}
            locale={locale}
            multiline
            rows={3}
            maxLength={320}
            required
            onChange={(description) =>
              onChangeDoc((prev) => ({ ...prev, seo: { ...prev.seo, description } }))
            }
          />
          <ImageSlotUploader
            label="Gambar Share Media Sosial (OG Image)"
            imageUrl={doc.seo.ogImageUrl}
            aspectRatio={1200 / 630}
            outputWidth={1200}
            outputHeight={630}
            ratioLabel="1.91:1"
            onChangeUrl={(ogImageUrl) =>
              onChangeDoc((prev) => ({ ...prev, seo: { ...prev.seo, ogImageUrl } }))
            }
            onRequestCrop={onRequestCrop}
          />
        </CardContent>
      </Card>
    </div>
  );
}

function SiteProfileEditor({
  profile,
  onChangeProfile,
  onSaveProfile,
  isSavingProfile,
}: {
  profile: UpdateSiteProfileInput;
  onChangeProfile: (next: UpdateSiteProfileInput) => void;
  onSaveProfile: () => void;
  isSavingProfile: boolean;
}) {
  return (
    <Card className="border-slate-200 bg-white shadow-sm">
      <CardHeader className="p-4 border-b border-slate-100 flex flex-row flex-wrap items-center justify-between gap-3">
        <div>
          <CardTitle className="text-sm font-bold text-slate-900">Kontak & Legalitas Global Situs</CardTitle>
          <p className="text-xs text-slate-500 mt-0.5">
            Dipakai di Landing Page, Footer seluruh halaman, tombol WhatsApp, dan schema Google (Organization).
          </p>
        </div>
        <Button
          type="button"
          disabled={isSavingProfile}
          onClick={onSaveProfile}
          className="h-9 px-4 bg-[var(--ocean-600)] hover:bg-[var(--ocean-700)] text-white text-xs font-semibold rounded-[10px]"
        >
          {isSavingProfile ? 'Menyimpan...' : 'Simpan Kontak Global'}
        </Button>
      </CardHeader>
      <CardContent className="p-4 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="sp-brand" className="text-xs font-semibold text-slate-700">
              Nama Brand <span className="text-rose-500">*</span>
            </Label>
            <Input
              id="sp-brand"
              value={profile.brandName}
              onChange={(e) => onChangeProfile({ ...profile, brandName: e.target.value })}
              className="h-10 text-sm bg-white"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sp-legal" className="text-xs font-semibold text-slate-700">
              Nama Badan Usaha (PT / CV)
            </Label>
            <Input
              id="sp-legal"
              value={profile.legalName}
              placeholder="Contoh: PT Samudra Perikanan Nusantara"
              onChange={(e) => onChangeProfile({ ...profile, legalName: e.target.value })}
              className="h-10 text-sm bg-white"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sp-wa" className="text-xs font-semibold text-slate-700">
              Nomor WhatsApp Sales (wa.me) <span className="text-rose-500">*</span>
            </Label>
            <Input
              id="sp-wa"
              type="tel"
              value={profile.whatsappNumber}
              placeholder="6282241114959"
              onChange={(e) =>
                onChangeProfile({ ...profile, whatsappNumber: e.target.value.replace(/[^\d+\s-]/g, '') })
              }
              className="h-10 text-sm font-mono bg-white"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sp-email" className="text-xs font-semibold text-slate-700">
              Email Sales Resmi
            </Label>
            <Input
              id="sp-email"
              type="email"
              value={profile.email}
              placeholder="sales@fisherytrade.com"
              onChange={(e) => onChangeProfile({ ...profile, email: e.target.value })}
              className="h-10 text-sm bg-white"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sp-phone" className="text-xs font-semibold text-slate-700">
              Telepon Kantor (Opsional)
            </Label>
            <Input
              id="sp-phone"
              value={profile.phone}
              placeholder="+62 21 ..."
              onChange={(e) => onChangeProfile({ ...profile, phone: e.target.value })}
              className="h-10 text-sm bg-white"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sp-linkedin" className="text-xs font-semibold text-slate-700">
              URL LinkedIn Perusahaan
            </Label>
            <Input
              id="sp-linkedin"
              value={profile.linkedinUrl}
              placeholder="https://www.linkedin.com/company/..."
              onChange={(e) => onChangeProfile({ ...profile, linkedinUrl: e.target.value })}
              className="h-10 text-sm bg-white"
            />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="sp-address" className="text-xs font-semibold text-slate-700">
            Alamat Kantor / Gudang Utama
          </Label>
          <textarea
            id="sp-address"
            rows={2}
            value={profile.address}
            onChange={(e) => onChangeProfile({ ...profile, address: e.target.value })}
            className="flex w-full resize-y rounded-[10px] border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ocean-600)]"
          />
        </div>
      </CardContent>
    </Card>
  );
}

export function ActiveSectionEditor({
  activeTab,
  doc,
  locale,
  onChangeDoc,
  onRequestCrop,
  onUploadMultipleSlides,
  isUploadingSlides,
  profile,
  onChangeProfile,
  onSaveProfile,
  isSavingProfile,
}: EditorBaseProps & {
  activeTab: StudioTabKey;
  onUploadMultipleSlides: (files: FileList) => void;
  isUploadingSlides: boolean;
  profile: UpdateSiteProfileInput;
  onChangeProfile: (next: UpdateSiteProfileInput) => void;
  onSaveProfile: () => void;
  isSavingProfile: boolean;
}) {
  switch (activeTab) {
    case 'hero':
      return (
        <HeroEditor
          doc={doc}
          locale={locale}
          onChangeDoc={onChangeDoc}
          onRequestCrop={onRequestCrop}
          onUploadMultipleSlides={onUploadMultipleSlides}
          isUploadingSlides={isUploadingSlides}
        />
      );
    case 'whoWeAre':
      return (
        <WhoWeAreEditor
          doc={doc}
          locale={locale}
          onChangeDoc={onChangeDoc}
          onRequestCrop={onRequestCrop}
        />
      );
    case 'ourDifference':
      return (
        <PillarCardsEditor
          title="Keunggulan Kami (Our Difference)"
          subtitle="Grid 2×2 keunggulan pasokan langsung dibandingkan marketplace."
          enabled={doc.ourDifference.enabled}
          onToggleEnabled={(enabled) =>
            onChangeDoc((p) => ({ ...p, ourDifference: { ...p.ourDifference, enabled } }))
          }
          eyebrow={doc.ourDifference.eyebrow}
          onChangeEyebrow={(eyebrow) =>
            onChangeDoc((p) => ({ ...p, ourDifference: { ...p.ourDifference, eyebrow } }))
          }
          heading={doc.ourDifference.title}
          onChangeHeading={(title) =>
            onChangeDoc((p) => ({ ...p, ourDifference: { ...p.ourDifference, title } }))
          }
          introNode={
            <LocalizedField
              id="diff-intro"
              label="Deskripsi Pengantar"
              value={doc.ourDifference.intro}
              locale={locale}
              multiline
              rows={2}
              maxLength={400}
              onChange={(intro) =>
                onChangeDoc((p) => ({ ...p, ourDifference: { ...p.ourDifference, intro } }))
              }
            />
          }
          items={doc.ourDifference.items}
          onChangeItems={(items) =>
            onChangeDoc((p) => ({ ...p, ourDifference: { ...p.ourDifference, items } }))
          }
          locale={locale}
          prefix="diff"
        />
      );
    case 'featuredCatalog':
      return <FeaturedCatalogEditor doc={doc} locale={locale} onChangeDoc={onChangeDoc} />;
    case 'ourJourney':
      return (
        <JourneyEditor
          doc={doc}
          locale={locale}
          onChangeDoc={onChangeDoc}
          onRequestCrop={onRequestCrop}
        />
      );
    case 'visionMission':
      return <VisionMissionEditor doc={doc} locale={locale} onChangeDoc={onChangeDoc} />;
    case 'digitalApproach':
      return (
        <PillarCardsEditor
          title="Pendekatan Digital (Digital Approach)"
          subtitle="4 kartu fitur platform perdagangan digital B2B."
          enabled={doc.digitalApproach.enabled}
          onToggleEnabled={(enabled) =>
            onChangeDoc((p) => ({ ...p, digitalApproach: { ...p.digitalApproach, enabled } }))
          }
          eyebrow={doc.digitalApproach.eyebrow}
          onChangeEyebrow={(eyebrow) =>
            onChangeDoc((p) => ({ ...p, digitalApproach: { ...p.digitalApproach, eyebrow } }))
          }
          heading={doc.digitalApproach.title}
          onChangeHeading={(title) =>
            onChangeDoc((p) => ({ ...p, digitalApproach: { ...p.digitalApproach, title } }))
          }
          introNode={
            <div className="space-y-3">
              {doc.digitalApproach.bodies.map((b, idx) => (
                <LocalizedField
                  key={idx}
                  id={`dig-body-${idx}`}
                  label={`Paragraf Pengantar #${idx + 1}`}
                  value={b}
                  locale={locale}
                  multiline
                  rows={2}
                  maxLength={400}
                  onChange={(nextB) =>
                    onChangeDoc((p) => ({
                      ...p,
                      digitalApproach: {
                        ...p.digitalApproach,
                        bodies: p.digitalApproach.bodies.map((x, i) => (i === idx ? nextB : x)),
                      },
                    }))
                  }
                />
              ))}
            </div>
          }
          items={doc.digitalApproach.cards}
          onChangeItems={(cards) =>
            onChangeDoc((p) => ({ ...p, digitalApproach: { ...p.digitalApproach, cards } }))
          }
          locale={locale}
          prefix="dig"
        />
      );
    case 'ourCommitment':
      return (
        <CommitmentEditor
          doc={doc}
          locale={locale}
          onChangeDoc={onChangeDoc}
          onRequestCrop={onRequestCrop}
        />
      );
    case 'contactCta':
      return <ContactCtaEditor doc={doc} locale={locale} onChangeDoc={onChangeDoc} />;
    case 'seoAnnouncement':
      return (
        <SeoAnnouncementEditor
          doc={doc}
          locale={locale}
          onChangeDoc={onChangeDoc}
          onRequestCrop={onRequestCrop}
        />
      );
    case 'siteProfile':
      return (
        <SiteProfileEditor
          profile={profile}
          onChangeProfile={onChangeProfile}
          onSaveProfile={onSaveProfile}
          isSavingProfile={isSavingProfile}
        />
      );
  }
}
