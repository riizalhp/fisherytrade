'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { FileTextIcon } from '@fisherytrade/ui/icons';
import { Container } from './PageShell';

export interface CompanyHeroSlideItem {
  id: string;
  imageUrl: string;
  altText?: string;
}

interface PreviewPayload {
  settings: {
    titleId: string;
    titleEn: string;
    subtitleId: string;
    subtitleEn: string;
    showPrimaryBtn: boolean;
    primaryBtnLabelId: string;
    primaryBtnLabelEn: string;
    primaryBtnUrl: string;
    showSecondaryBtn: boolean;
    secondaryBtnLabelId: string;
    secondaryBtnLabelEn: string;
    secondaryBtnUrl: string;
    slideIntervalSec: number;
    maxActiveSlides: number;
  };
  slides: Array<{
    id: string;
    imageUrl: string;
    altText?: string;
    isActive: boolean;
  }>;
}

interface CompanyHeroSectionProps {
  locale: 'id' | 'en';
  isPreview?: boolean;
  eyebrow?: string;
  mediaMode?: 'slideshow' | 'video';
  videoUrl?: string;
  posterUrl?: string;
  slides: CompanyHeroSlideItem[];
  intervalSec: number;
  title: string;
  titleLine1?: string;
  titleLine2?: string;
  subtitle: string;
  showPrimaryBtn: boolean;
  primaryBtnLabel: string;
  primaryBtnHref: string;
  showSecondaryBtn: boolean;
  secondaryBtnLabel: string;
  secondaryBtnHref: string;
  showStats?: boolean;
  countsReady: boolean;
  warehousesCount: number;
  productsCount: number;
  statWarehousesLabel: string;
  statProductsLabel: string;
  statOwnStockLabel: string;
  statDirectValue?: string;
}

function resolveClientHref(locale: 'id' | 'en', rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed || /^(javascript|data|vbscript):/i.test(trimmed)) return `/${locale}/produk`;
  if (trimmed.startsWith('#') || /^https?:\/\//i.test(trimmed)) return trimmed;
  const normalized = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  if (normalized.startsWith(`/${locale}/`) || normalized === `/${locale}`) return normalized;
  return `/${locale}${normalized}`;
}

function renderHeroTitle(rawTitle: string, titleLine1?: string, titleLine2?: string) {
  if (rawTitle.includes('\n')) {
    const [firstLine, ...restLines] = rawTitle.split('\n').map((s) => s.trim()).filter(Boolean);
    const secondLine = restLines.join(' ');
    if (firstLine && secondLine) {
      return (
        <>
          <span className="block">{firstLine}</span>
          <span className="mt-1 block sm:mt-1.5">{secondLine}</span>
        </>
      );
    }
  }
  if (titleLine1 && titleLine2) {
    return (
      <>
        <span className="block">{titleLine1}</span>
        <span className="mt-1 block sm:mt-1.5">{titleLine2}</span>
      </>
    );
  }
  return rawTitle;
}

export function CompanyHeroSection({
  locale,
  isPreview = false,
  eyebrow: _eyebrow,
  mediaMode = 'slideshow',
  videoUrl = '/videos/hero-video.webm',
  posterUrl = '/videos/hero-poster.jpg',
  slides,
  intervalSec,
  title,
  titleLine1,
  titleLine2,
  subtitle,
  showPrimaryBtn,
  primaryBtnLabel,
  primaryBtnHref,
  showSecondaryBtn,
  secondaryBtnLabel,
  secondaryBtnHref,
  showStats = true,
  countsReady,
  warehousesCount,
  productsCount,
  statWarehousesLabel,
  statProductsLabel,
  statOwnStockLabel,
  statDirectValue,
}: CompanyHeroSectionProps) {
  const [liveOverride, setLiveOverride] = useState<PreviewPayload | null>(null);

  useEffect(() => {
    if (!isPreview) return;

    const handleMessage = (event: MessageEvent) => {
      if (window.parent && event.source !== window.parent) return;
      if (event.data?.type === 'COMPANY_HERO_PREVIEW' && event.data?.payload) {
        setLiveOverride(event.data.payload as PreviewPayload);
      }
    };

    window.addEventListener('message', handleMessage);
    if (window.parent && window.parent !== window) {
      window.parent.postMessage({ type: 'COMPANY_HERO_PREVIEW_READY' }, '*');
    }

    return () => window.removeEventListener('message', handleMessage);
  }, [isPreview]);

  const isEn = locale === 'en';
  const effectiveSlides = liveOverride
    ? liveOverride.slides
        .filter((s) => s.isActive)
        .slice(0, Math.max(1, liveOverride.settings.maxActiveSlides || 5))
    : slides;
  const effectiveInterval = liveOverride ? liveOverride.settings.slideIntervalSec : intervalSec;
  const effectiveTitle = liveOverride
    ? (isEn ? liveOverride.settings.titleEn || title : liveOverride.settings.titleId || title)
    : title;
  const effectiveSubtitle = liveOverride
    ? (isEn ? liveOverride.settings.subtitleEn || subtitle : liveOverride.settings.subtitleId || subtitle)
    : subtitle;
  const effectiveShowPrimary = liveOverride ? liveOverride.settings.showPrimaryBtn : showPrimaryBtn;
  const effectivePrimaryLabel = liveOverride
    ? (isEn ? liveOverride.settings.primaryBtnLabelEn : liveOverride.settings.primaryBtnLabelId)
    : primaryBtnLabel;
  const effectivePrimaryHref = liveOverride
    ? resolveClientHref(locale, liveOverride.settings.primaryBtnUrl)
    : primaryBtnHref;
  const effectiveShowSecondary = liveOverride ? liveOverride.settings.showSecondaryBtn : showSecondaryBtn;
  const effectiveSecondaryLabel = liveOverride
    ? (isEn ? liveOverride.settings.secondaryBtnLabelEn : liveOverride.settings.secondaryBtnLabelId)
    : secondaryBtnLabel;
  const effectiveSecondaryHref = liveOverride
    ? resolveClientHref(locale, liveOverride.settings.secondaryBtnUrl)
    : secondaryBtnHref;

  const displaySlides: CompanyHeroSlideItem[] =
    effectiveSlides.length > 0
      ? effectiveSlides
      : [{ id: 'default-poster', imageUrl: posterUrl || '/videos/hero-poster.jpg', altText: '' }];
  const useVideoBackground =
    mediaMode === 'video' || (displaySlides.length === 1 && displaySlides[0].id === 'default-poster');

  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (displaySlides.length <= 1 || isPaused) return;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const ms = Math.max(2, effectiveInterval || 6) * 1000;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % displaySlides.length);
    }, ms);
    return () => clearInterval(timer);
  }, [displaySlides.length, effectiveInterval, isPaused]);

  useEffect(() => {
    if (activeIndex >= displaySlides.length) {
      setActiveIndex(0);
    }
  }, [activeIndex, displaySlides.length]);

  const hasButtons = effectiveShowPrimary || effectiveShowSecondary;

  return (
    <section
      id="about-hero"
      className="relative isolate flex min-h-[600px] sm:min-h-[75vh] lg:min-h-[82vh] flex-col justify-center overflow-hidden bg-slate-950 text-white"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      {/* Background visual: Looping video or slideshow images */}
      {useVideoBackground ? (
        <video
          autoPlay
          loop
          muted
          playsInline
          poster={posterUrl || '/videos/hero-poster.jpg'}
          className="absolute inset-0 -z-10 h-full w-full object-cover object-center"
        >
          <source src={videoUrl || '/videos/hero-video.webm'} type="video/webm" />
          <img
            src={posterUrl || '/videos/hero-poster.jpg'}
            alt=""
            aria-hidden="true"
            className="h-full w-full object-cover object-center"
          />
        </video>
      ) : (
        displaySlides.map((slide, idx) => {
          const isCurrent = idx === activeIndex;
          return (
            <img
              key={slide.id}
              src={slide.imageUrl}
              alt={slide.altText || ''}
              aria-hidden={!slide.altText}
              className={`absolute inset-0 -z-10 h-full w-full object-cover object-center transition-opacity duration-1000 ease-in-out motion-reduce:transition-none ${
                isCurrent ? 'opacity-100' : 'opacity-0'
              }`}
            />
          );
        })
      )}

      {/* Scrim netral merata agar teks putih & kontrol memiliki kontras WCAG AA di seluruh bentang foto */}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-slate-950/45"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-gradient-to-r from-slate-950/85 via-slate-950/55 to-slate-950/35"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-gradient-to-t from-slate-950/70 via-transparent to-slate-950/35"
      />

      <Container className="relative z-10 pb-12 pt-20 sm:pb-24 sm:pt-28">
        <div className="max-w-3xl">
          <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-white text-balance sm:text-4xl lg:text-5xl">
            {liveOverride
              ? renderHeroTitle(effectiveTitle)
              : renderHeroTitle(effectiveTitle, titleLine1, titleLine2)}
          </h1>
          <p className="mt-4 max-w-[62ch] text-sm leading-7 text-white/95 text-pretty sm:text-base">
            {effectiveSubtitle}
          </p>

          {hasButtons && (
            <div className="mt-6 sm:mt-7 flex flex-col gap-3 sm:flex-row">
              {effectiveShowPrimary && (
                <Link
                  href={effectivePrimaryHref}
                  className="inline-flex min-h-11 items-center justify-center rounded-[8px] bg-brand-teal px-6 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-ocean-700 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
                >
                  {effectivePrimaryLabel}
                </Link>
              )}
              {effectiveShowSecondary && (
                effectiveSecondaryHref.startsWith('#') ? (
                  <a
                    href={effectiveSecondaryHref}
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-[8px] border border-white/40 bg-slate-950/45 px-6 text-sm font-semibold text-white transition-colors hover:bg-slate-950/65 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
                  >
                    <FileTextIcon size={16} className="text-white/90" aria-hidden="true" />
                    {effectiveSecondaryLabel}
                  </a>
                ) : (
                  <Link
                    href={effectiveSecondaryHref}
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-[8px] border border-white/40 bg-slate-950/45 px-6 text-sm font-semibold text-white transition-colors hover:bg-slate-950/65 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
                  >
                    <FileTextIcon size={16} className="text-white/90" aria-hidden="true" />
                    {effectiveSecondaryLabel}
                  </Link>
                )
              )}
            </div>
          )}
        </div>

        {showStats && countsReady && warehousesCount > 0 && productsCount > 0 && (
          <dl className="mt-7 sm:mt-10 grid max-w-2xl grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3">
            <div className="rounded-[12px] border border-white/25 bg-slate-950/70 px-4 py-3">
              <dt className="text-xs font-medium text-white/90">
                {statWarehousesLabel}
              </dt>
              <dd className="mt-1 text-xl sm:text-2xl font-extrabold tabular-nums text-white">{warehousesCount}</dd>
            </div>
            <div className="rounded-[12px] border border-white/25 bg-slate-950/70 px-4 py-3">
              <dt className="text-xs font-medium text-white/90">
                {statProductsLabel}
              </dt>
              <dd className="mt-1 text-xl sm:text-2xl font-extrabold tabular-nums text-white">{productsCount}</dd>
            </div>
            <div className="col-span-2 sm:col-span-1 rounded-[12px] border border-white/25 bg-slate-950/70 px-4 py-3">
              <dt className="text-xs font-medium text-white/90">
                {statOwnStockLabel}
              </dt>
              <dd className="mt-1 text-lg sm:text-xl font-extrabold text-white">
                {statDirectValue || (isEn ? 'Single Seller' : 'Penjual Tunggal')}
              </dd>
            </div>
          </dl>
        )}
      </Container>

      {/* Indikator slide jika gambar hero > 1 (area sentuh minimal 44x44px) */}
      {!useVideoBackground && displaySlides.length > 1 && (
        <div
          className="absolute bottom-3 inset-x-0 z-20 flex items-center justify-center gap-1"
          role="tablist"
          aria-label="Hero image slides"
        >
          {displaySlides.map((slide, idx) => {
            const isSelected = idx === activeIndex;
            return (
              <button
                key={slide.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                aria-label={`Slide ${idx + 1}`}
                onClick={() => setActiveIndex(idx)}
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-aqua"
              >
                <span
                  className={`block h-1.5 rounded-full transition-all duration-300 ${
                    isSelected ? 'w-6 bg-white shadow-sm' : 'w-2 bg-white/45 hover:bg-white/75'
                  }`}
                />
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
