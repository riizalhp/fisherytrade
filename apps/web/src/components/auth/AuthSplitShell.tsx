import React from 'react';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { ArrowLeft } from 'lucide-react';
import { asLocale, href } from '../../lib/site';
import { AuthImageSlider } from './AuthImageSlider';

/**
 * Kerangka halaman autentikasi dua kolom (gambar di kiri, formulir di kanan).
 * Menggunakan `my-auto` pada kartu formulir agar tetap terpusat saat ruang
 * cukup, tetapi tidak terpotong di bagian atas ketika isi melebihi tinggi layar.
 */
export async function AuthSplitShell({
  locale,
  maxWidth = 'sm',
  children,
}: {
  locale: string;
  maxWidth?: 'sm' | 'md';
  children: React.ReactNode;
}) {
  const loc = asLocale(locale);
  const t = await getTranslations({ locale: loc, namespace: 'Auth' });
  const widthClass = maxWidth === 'md' ? 'max-w-[400px]' : 'max-w-[360px]';

  return (
    <div className="min-h-screen w-full grid grid-cols-1 md:grid-cols-2 bg-white">
      {/* Kolom Kiri — Galeri Visual Tetap di Kiri */}
      <AuthImageSlider locale={loc} />

      {/* Kolom Kanan — Area Formulir */}
      <div className="flex flex-col justify-between min-h-screen bg-white p-6 sm:p-10">
        {/* Bar Atas: Logo & tautan kembali mobile */}
        <div className="flex items-center justify-between gap-4 w-full">
          <Link
            href={href(loc)}
            className="inline-flex items-center rounded-[10px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ocean-600 focus-visible:ring-offset-2"
            aria-label={t('backHome')}
          >
            <img
              src="/logo-tulisan.png"
              alt="FisheryTrade"
              className="h-7 w-auto select-none object-contain"
              width={105}
              height={28}
              draggable={false}
            />
          </Link>
          <Link
            href={href(loc)}
            className="inline-flex min-h-11 items-center gap-1.5 text-xs font-medium text-slate-500 transition-colors hover:text-ocean-700 md:hidden"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            {t('backHome')}
          </Link>
        </div>

        {/* Kartu Formulir Terpusat */}
        <div className={`w-full ${widthClass} mx-auto my-auto py-8`}>
          {children}
        </div>

        {/* Footer Ringkas */}
        <div className="w-full text-center sm:text-left text-xs text-slate-400">
          &copy; {new Date().getFullYear()} FisheryTrade
        </div>
      </div>
    </div>
  );
}
