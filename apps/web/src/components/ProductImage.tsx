'use client';

import React, { useEffect, useRef, useState } from 'react';

/** Foto produk. Bila file tidak ada atau gagal dimuat, tampil bidang netral dengan keterangan. */
export function ProductImage({
  src,
  alt,
  missingLabel,
  className = '',
  priority = false,
}: {
  src?: string | null;
  alt: string;
  missingLabel: string;
  className?: string;
  priority?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const ref = useRef<HTMLImageElement>(null);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  // Gambar yang gagal sebelum hydration hanya diperiksa bila eager/priority.
  // Lazy image yang berada di luar viewport belum di-fetch oleh browser sehingga naturalWidth masih 0.
  useEffect(() => {
    const img = ref.current;
    if (img && priority && img.complete && img.naturalWidth === 0) {
      setFailed(true);
    }
  }, [priority]);

  if (!src || failed) {
    return (
      <div
        className={`flex h-full w-full flex-col items-center justify-center gap-2.5 bg-gradient-to-b from-slate-100 to-slate-200/60 p-4 text-center text-xs text-slate-600 ${className}`}
      >
        <div className="flex h-11 w-11 items-center justify-center rounded-full border border-slate-200/80 bg-white/80 text-slate-500 shadow-xs">
          <svg
            aria-hidden="true"
            className="h-5 w-5 text-slate-500"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth="1.5"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="m2.25 15.75 5.159-5.159a2.25 2.25 0 0 1 3.182 0l5.159 5.159m-1.5-1.5 1.409-1.409a2.25 2.25 0 0 1 3.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 0 0 1.5-1.5V6a1.5 1.5 0 0 0-1.5-1.5H3.75A1.5 1.5 0 0 0 2.25 6v12a1.5 1.5 0 0 0 1.5 1.5Zm10.5-11.25h.008v.008h-.008V8.25Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z"
            />
          </svg>
        </div>
        <span className="max-w-[12rem] font-medium leading-tight text-slate-600">{missingLabel}</span>
      </div>
    );
  }

  return (
    <img
      ref={ref}
      src={src}
      alt={alt}
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      onError={() => setFailed(true)}
      className={`h-full w-full object-cover object-center ${className}`}
    />
  );
}
