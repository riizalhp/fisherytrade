'use client';

import React, { useState } from 'react';
import { ProductImage } from './ProductImage';

export interface DetailImageGalleryProps {
  images: string[];
  alt: string;
  missingLabel: string;
  aspectClassName?: string;
  frameClassName?: string;
  priority?: boolean;
  overlay?: React.ReactNode;
}

export function DetailImageGallery({
  images,
  alt,
  missingLabel,
  aspectClassName = 'aspect-[4/3]',
  frameClassName = 'rounded-xl border border-slate-200 bg-slate-100',
  priority = true,
  overlay,
}: DetailImageGalleryProps) {
  const [activeIndex, setActiveIndex] = useState(0);

  const safeImages = images.filter(Boolean);
  const currentSrc = safeImages[activeIndex] ?? safeImages[0] ?? null;

  return (
    <div className="space-y-3">
      <div className={`relative w-full overflow-hidden ${aspectClassName} ${frameClassName}`}>
        <ProductImage
          src={currentSrc}
          alt={safeImages.length > 1 ? `${alt} (${activeIndex + 1}/${safeImages.length})` : alt}
          missingLabel={missingLabel}
          priority={priority}
          className="h-full w-full object-cover"
        />
        {overlay}
      </div>

      {safeImages.length > 1 && (
        <div
          className="grid grid-cols-4 sm:grid-cols-5 gap-2.5"
          role="group"
          aria-label={`Galeri foto ${alt}`}
        >
          {safeImages.map((src, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={`${src}-${idx}`}
                type="button"
                onClick={() => setActiveIndex(idx)}
                aria-label={`Lihat foto ${idx + 1} dari ${safeImages.length}`}
                aria-pressed={isActive}
                className={`relative aspect-[4/3] w-full overflow-hidden rounded-lg bg-slate-100 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ocean-600 focus-visible:ring-offset-2 ${
                  isActive
                    ? 'border-2 border-ocean-600 ring-2 ring-ocean-600/20 shadow-xs'
                    : 'border border-slate-200 opacity-80 hover:border-slate-300 hover:opacity-100'
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={src}
                  alt={`${alt} thumbnail ${idx + 1}`}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
