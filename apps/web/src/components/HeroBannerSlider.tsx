'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';

export interface BannerItem {
  id: string;
  titleId: string;
  titleEn: string;
  subtitleId?: string;
  subtitleEn?: string;
  badge?: string;
  badgeEn?: string;
  imageUrl: string;
  targetUrl: string;
  isActive: boolean;
  order: number;
  openNewTab?: boolean;
}

interface HeroBannerSliderProps {
  banners: BannerItem[];
  locale: string;
}

export function HeroBannerSlider({ banners, locale }: HeroBannerSliderProps) {
  const isEn = locale === 'en';
  // Tidak ada banner default: bila admin belum membuat banner aktif, bagian ini tidak dirender.
  const displayBanners: BannerItem[] = (banners || []).filter((b) => b.isActive);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const touchEndX = useRef<number | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const total = displayBanners.length;

  const goToNext = useCallback(() => {
    setCurrentIndex((prev) => (prev + 1) % total);
  }, [total]);

  const goToPrev = useCallback(() => {
    setCurrentIndex((prev) => (prev - 1 + total) % total);
  }, [total]);

  const goToSlide = (idx: number) => {
    setCurrentIndex(idx);
  };

  // Auto-play timer (5.5s)
  useEffect(() => {
    if (total <= 1 || isPaused) return;

    timerRef.current = setInterval(() => {
      goToNext();
    }, 5500);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [total, isPaused, goToNext]);

  // Touch Swipe Handlers
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.targetTouches[0].clientX;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    touchEndX.current = e.targetTouches[0].clientX;
  };

  const handleTouchEnd = () => {
    if (!touchStartX.current || !touchEndX.current) return;
    const diff = touchStartX.current - touchEndX.current;
    const minSwipeDistance = 45;

    if (diff > minSwipeDistance) {
      goToNext();
    } else if (diff < -minSwipeDistance) {
      goToPrev();
    }

    touchStartX.current = null;
    touchEndX.current = null;
  };

  const currentBanner = displayBanners[currentIndex] || displayBanners[0];
  if (!currentBanner) return null;

  return (
    <section
      aria-label="Banner Promo Ekspor"
      className="relative select-none"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      <div className="relative w-full aspect-[16/9] overflow-hidden rounded-2xl sm:rounded-3xl shadow-lg border border-slate-200/90 bg-slate-950">
        {/* Banner Images Carousel Container */}
        {displayBanners.map((banner, idx) => {
          const isActive = idx === currentIndex;
          const bannerTitle = isEn ? banner.titleEn : banner.titleId;
          const bannerBadge = isEn ? banner.badgeEn || banner.badge : banner.badge;

          return (
            <div
              key={banner.id}
              className={`absolute inset-0 w-full h-full transition-opacity duration-700 ease-in-out ${
                isActive ? 'opacity-100 z-10 pointer-events-auto' : 'opacity-0 z-0 pointer-events-none'
              }`}
              aria-hidden={!isActive}
            >
              <div className="block w-full h-full relative rounded-2xl sm:rounded-3xl">
                <img
                  src={banner.imageUrl}
                  alt={bannerTitle}
                  className="w-full h-full object-cover"
                  loading={idx === 0 ? 'eager' : 'lazy'}
                />

                {/* Optional floating badge/pill overlay if present and not default banner */}
                {bannerBadge && (
                  <div className="absolute top-3 left-3 sm:top-5 sm:left-5 pointer-events-none z-20">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] sm:text-xs font-bold tracking-wide uppercase bg-slate-950/70 text-ocean-300 backdrop-blur-md border border-ocean-500/30 shadow-md">
                      <span className="w-1.5 h-1.5 rounded-full bg-ocean-400 animate-pulse" />
                      {bannerBadge}
                    </span>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {/* Dots Pagination Indicator (Persis Mockup HP: [—] [·] [·]) */}
        {total > 1 && (
          <div
            className="absolute bottom-2.5 sm:bottom-4 inset-x-0 flex justify-center items-center gap-1.5 z-20"
            role="tablist"
            aria-label="Navigasi banner slide"
          >
            {displayBanners.map((_, idx) => {
              const isSelected = idx === currentIndex;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => goToSlide(idx)}
                  role="tab"
                  aria-selected={isSelected}
                  aria-label={`Pindah ke banner ${idx + 1}`}
                  className={`h-1.5 transition-all duration-300 rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                    isSelected
                      ? 'w-5 bg-white shadow-xs'
                      : 'w-1.5 bg-white/50 hover:bg-white/80 backdrop-blur-xs'
                  }`}
                />
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
