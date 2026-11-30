'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ChevronRightIcon } from '@fisherytrade/ui/icons';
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
  slides: CompanyHeroSlideItem[];
  intervalSec: number;
  title: string;
  subtitle: string;
  showPrimaryBtn: boolean;
  primaryBtnLabel: string;
  primaryBtnHref: string;
  showSecondaryBtn: boolean;
  secondaryBtnLabel: string;
  secondaryBtnHref: string;
  countsReady: boolean;
  warehousesCount: number;
  productsCount: number;
  statWarehousesLabel: string;
  statProductsLabel: string;
  statOwnStockLabel: string;
}

function resolveClientHref(locale: 'id' | 'en', rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return `/${locale}/produk`;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  const normalized = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  if (normalized.startsWith(`/${locale}/`) || normalized === `/${locale}`) return normalized;
  return `/${locale}${normalized}`;
}

export function CompanyHeroSection({
  locale,
  isPreview = false,
  slides,
  intervalSec,
  title,
  subtitle,
  showPrimaryBtn,
  primaryBtnLabel,
  primaryBtnHref,
  showSecondaryBtn,
  secondaryBtnLabel,
  secondaryBtnHref,
  countsReady,
  warehousesCount,
  productsCount,
  statWarehousesLabel,
  statProductsLabel,
  statOwnStockLabel,
}: CompanyHeroSectionProps) {
  const [liveOverride, setLiveOverride] = useState<PreviewPayload | null>(null);

  useEffect(() => {
    if (!isPreview) return;

    const handleMessage = (event: MessageEvent) => {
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
      : [{ id: 'default-poster', imageUrl: '/videos/hero-poster.jpg', altText: '' }];

  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (displaySlides.length <= 1) return;
    const ms = Math.max(2, effectiveInterval || 6) * 1000;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % displaySlides.length);
    }, ms);
    return () => clearInterval(timer);
  }, [displaySlides.length, effectiveInterval]);

  useEffect(() => {
    if (activeIndex >= displaySlides.length) {
      setActiveIndex(0);
    }
  }, [activeIndex, displaySlides.length]);

  const hasButtons = effectiveShowPrimary || effectiveShowSecondary;

  return (
    <section className="relative isolate flex min-h-[100svh] flex-col justify-center overflow-hidden bg-slate-950 text-white">
      {/* Lapisan gambar latar belakang (mendukung > 1 gambar slideshow) */}
      {displaySlides.map((slide, idx) => {
        const isCurrent = idx === activeIndex;
        return (
          <img
            key={slide.id}
            src={slide.imageUrl}
            alt={slide.altText || ''}
            aria-hidden={!slide.altText}
            className={`absolute inset-0 -z-10 h-full w-full object-cover object-center transition-opacity duration-1000 ease-in-out ${
              isCurrent ? 'opacity-100' : 'opacity-0'
            }`}
          />
        );
      })}

      {/* Scrim netral agar teks putih terbaca tanpa nuansa biru */}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-gradient-to-r from-black/60 via-black/30 to-black/15"
      />

      <Container className="relative z-10 pb-16 pt-24 sm:pb-20 sm:pt-28">
        <div className="max-w-3xl">
          <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-white text-balance sm:text-4xl lg:text-5xl">
            {effectiveTitle}
          </h1>
          <p className="mt-4 max-w-[62ch] text-sm leading-7 text-white/90 text-pretty sm:text-base">
            {effectiveSubtitle}
          </p>

          {hasButtons && (
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              {effectiveShowPrimary && (
                <Link
                  href={effectivePrimaryHref}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-[10px] bg-brand-aqua px-6 text-sm font-bold text-brand-ink transition-colors hover:bg-ocean-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-aqua focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
                >
                  {effectivePrimaryLabel}
                  <ChevronRightIcon size={16} aria-hidden="true" />
                </Link>
              )}
              {effectiveShowSecondary && (
                <Link
                  href={effectiveSecondaryHref}
                  className="inline-flex min-h-11 items-center justify-center rounded-[10px] border border-white/30 px-6 text-sm font-semibold text-white transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-aqua focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
                >
                  {effectiveSecondaryLabel}
                </Link>
              )}
            </div>
          )}
        </div>

        {countsReady && (
          <dl className="mt-10 grid max-w-2xl grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-[10px] border border-white/15 bg-white/5 px-4 py-3 backdrop-blur-sm">
              <dt className="text-[11px] font-semibold uppercase tracking-wider text-white/80">
                {statWarehousesLabel}
              </dt>
              <dd className="mt-1 text-2xl font-extrabold tabular-nums text-white">{warehousesCount}</dd>
            </div>
            <div className="rounded-[10px] border border-white/15 bg-white/5 px-4 py-3 backdrop-blur-sm">
              <dt className="text-[11px] font-semibold uppercase tracking-wider text-white/80">
                {statProductsLabel}
              </dt>
              <dd className="mt-1 text-2xl font-extrabold tabular-nums text-white">{productsCount}</dd>
            </div>
            <div className="rounded-[10px] border border-white/15 bg-white/5 px-4 py-3 backdrop-blur-sm">
              <dt className="text-[11px] font-semibold uppercase tracking-wider text-white/80">
                {statOwnStockLabel}
              </dt>
              <dd className="mt-1 text-2xl font-extrabold text-white">100%</dd>
            </div>
          </dl>
        )}
      </Container>

      {/* Indikator slide jika gambar hero > 1 */}
      {displaySlides.length > 1 && (
        <div
          className="absolute bottom-6 inset-x-0 z-20 flex items-center justify-center gap-2"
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
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  isSelected ? 'w-6 bg-white shadow-xs' : 'w-2 bg-white/45 hover:bg-white/75'
                }`}
              />
            );
          })}
        </div>
      )}
    </section>
  );
}
