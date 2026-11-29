'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export interface AuthSlide {
  id: string;
  src: string;
  alt: string;
  tag: {
    id: string;
    en: string;
  };
  title: {
    id: string;
    en: string;
  };
  description: {
    id: string;
    en: string;
  };
}

export const AUTH_SLIDES: AuthSlide[] = [
  {
    id: 'sunrise-catch',
    src: '/images/auth/sunrise-catch-fishing-deck.webp',
    alt: 'Sunrise Catch on the Fishing Deck',
    tag: {
      id: 'ARMADA & TANGKAPAN SEGAR',
      en: 'FLEET & FRESH CATCH',
    },
    title: {
      id: 'Ikan Segar Langsung dari Kapal',
      en: 'Fresh Catch Direct from Boats',
    },
    description: {
      id: 'Ikan ditangani langsung di dek kapal saat fajar untuk menjaga mutu sebelum masuk ke pelabuhan.',
      en: 'Handled on deck at dawn to lock in quality before reaching the port.',
    },
  },
  {
    id: 'refrigerated-truck',
    src: '/images/auth/seafood-team-loading-truck.webp',
    alt: 'Seafood Team Loading Refrigerated Truck',
    tag: {
      id: 'LOGISTIK RANTAI DINGIN',
      en: 'COLD CHAIN LOGISTICS',
    },
    title: {
      id: 'Rantai Dingin Tanpa Putus',
      en: 'Unbroken Cold Chain Delivery',
    },
    description: {
      id: 'Ikan dikirim dengan truk pendingin bersuhu stabil agar mutunya tetap terjaga sampai gudang Anda.',
      en: 'Shipped in refrigerated trucks at steady temperatures so your order arrives fresh.',
    },
  },
  {
    id: 'fish-market',
    src: '/images/auth/busy-fish-market-silver-catch.webp',
    alt: 'Busy Fish Market Weighing Silver Catch',
    tag: {
      id: 'PASAR & KONTROL MUTU',
      en: 'MARKET & QUALITY CONTROL',
    },
    title: {
      id: 'Timbang Tepat dan Pilah Mutu',
      en: 'Careful Weighing and Sorting',
    },
    description: {
      id: 'Tiap keranjang ditimbang dan disortir ukurannya di pangkalan sebelum dikirim ke pembeli.',
      en: 'Every crate is weighed and graded by size at the docks before dispatch.',
    },
  },
  {
    id: 'seafood-processing',
    src: '/images/auth/seafood-processing-in-action.webp',
    alt: 'Seafood Processing in Action',
    tag: {
      id: 'PENGOLAHAN HIGIENIS HACCP',
      en: 'HACCP PROCESSING FACILITY',
    },
    title: {
      id: 'Pengolahan Bersih Siap Ekspor',
      en: 'Clean, Export-Ready Processing',
    },
    description: {
      id: 'Fasilitas bersih dengan pembekuan cepat untuk pesanan partai besar sesuai spesifikasi Anda.',
      en: 'Clean facilities with quick-freeze tech for bulk orders packed to your specs.',
    },
  },
];

interface AuthImageSliderProps {
  locale?: string;
  showOnMobile?: boolean;
}

export function AuthImageSlider({ locale = 'id', showOnMobile = false }: AuthImageSliderProps) {
  const isEn = locale === 'en';
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Touch swipe support
  const touchStartX = useRef<number | null>(null);
  const touchEndX = useRef<number | null>(null);
  const minSwipeDistance = 45;

  const totalSlides = AUTH_SLIDES.length;

  const goToNext = useCallback(() => {
    setCurrentIndex((prev) => (prev + 1) % totalSlides);
  }, [totalSlides]);

  const goToPrev = useCallback(() => {
    setCurrentIndex((prev) => (prev - 1 + totalSlides) % totalSlides);
  }, [totalSlides]);

  const goToSlide = useCallback((index: number) => {
    setCurrentIndex(index);
  }, []);

  // Autoplay timer
  useEffect(() => {
    if (isPaused) {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }

    timerRef.current = setInterval(() => {
      goToNext();
    }, 5500);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isPaused, goToNext]);

  // Pause on page tab hidden
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        setIsPaused(true);
      } else {
        setIsPaused(false);
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, []);

  // Keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowLeft') {
      goToPrev();
    } else if (e.key === 'ArrowRight') {
      goToNext();
    }
  };

  // Touch handlers
  const onTouchStart = (e: React.TouchEvent) => {
    touchEndX.current = null;
    touchStartX.current = e.targetTouches[0].clientX;
  };

  const onTouchMove = (e: React.TouchEvent) => {
    touchEndX.current = e.targetTouches[0].clientX;
  };

  const onTouchEnd = () => {
    if (!touchStartX.current || !touchEndX.current) return;
    const distance = touchStartX.current - touchEndX.current;
    if (distance > minSwipeDistance) {
      goToNext();
    } else if (distance < -minSwipeDistance) {
      goToPrev();
    }
  };

  const currentSlide = AUTH_SLIDES[currentIndex];

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label="Galeri Komoditas Fishery Trade"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
      className={`relative ${
        showOnMobile ? 'block h-64 sm:h-80 md:h-auto' : 'hidden md:block'
      } overflow-hidden bg-slate-950 min-h-[300px] md:sticky md:top-0 md:h-screen select-none outline-none group`}
    >
      {/* Tombol Kembali ke Beranda */}
      <div className="absolute top-6 left-6 lg:top-8 lg:left-8 z-30">
        <Link
          href={`/${locale}`}
          className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-slate-900/60 text-white backdrop-blur-md border border-white/20 hover:bg-slate-900/90 hover:scale-105 active:scale-95 transition-all shadow-lg group/back"
          aria-label={isEn ? 'Back to Home' : 'Kembali ke Beranda'}
        >
          <ArrowLeft className="h-5 w-5 transition-transform group-hover/back:-translate-x-0.5" />
        </Link>
      </div>

      {/* Gambar Slider (Cross-Fade Stack) */}
      <div className="absolute inset-0">
        {AUTH_SLIDES.map((slide, idx) => {
          const isActive = idx === currentIndex;
          return (
            <div
              key={slide.id}
              className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
                isActive ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
              }`}
            >
              <img
                src={slide.src}
                alt={slide.alt}
                className={`h-full w-full object-cover brightness-[0.85] contrast-[1.05] transition-transform duration-7000 ease-out ${
                  isActive ? 'scale-105' : 'scale-100'
                }`}
                loading={idx === 0 ? 'eager' : 'lazy'}
              />
            </div>
          );
        })}

        {/* Gradien Overlay untuk keterbacaan teks dan aksen brand Ocean */}
        <div className="absolute inset-0 z-10 bg-gradient-to-t from-slate-950 via-slate-950/45 to-slate-950/25 pointer-events-none" />
        <div className="absolute inset-0 z-10 bg-gradient-to-r from-slate-950/40 via-transparent to-slate-950/40 pointer-events-none" />
      </div>

      {/* Caption & Konten Slide Bagian Bawah */}
      <div className="absolute bottom-8 left-6 right-6 lg:bottom-10 lg:left-10 lg:right-10 z-20 text-white pointer-events-none">
        <div className="max-w-xl space-y-3">
          {/* Judul Slide (Maksimal 1 Baris) */}
          <h2 className="text-xl sm:text-2xl lg:text-3xl font-extrabold tracking-tight text-white drop-shadow-md leading-tight truncate">
            {isEn ? currentSlide.title.en : currentSlide.title.id}
          </h2>

          {/* Deskripsi Slide (Maksimal 2 Baris) */}
          <p className="text-xs sm:text-sm text-slate-200/90 leading-relaxed max-w-lg drop-shadow line-clamp-2">
            {isEn ? currentSlide.description.en : currentSlide.description.id}
          </p>

          {/* Indikator Slider Bar & Pagination Pills */}
          <div className="pt-2 flex items-center gap-2 pointer-events-auto">
            {AUTH_SLIDES.map((slide, idx) => {
              const isActive = idx === currentIndex;
              return (
                <button
                  key={slide.id}
                  type="button"
                  onClick={() => goToSlide(idx)}
                  className={`h-2 rounded-full transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-ocean-300 ${
                    isActive
                      ? 'w-8 bg-ocean-400 shadow-[0_0_8px_rgba(69,168,177,0.7)]'
                      : 'w-2.5 bg-white/40 hover:bg-white/70'
                  }`}
                  aria-label={`${isEn ? 'Go to slide' : 'Pindah ke slide'} ${idx + 1}`}
                  aria-current={isActive ? 'true' : 'false'}
                />
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
