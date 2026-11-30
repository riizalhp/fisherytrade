'use client';

import React from 'react';
import { usePathname } from 'next/navigation';

export function StorefrontShell({
  header,
  buyerHeader,
  children,
  footer,
  buyerFooter,
  mobileBottomNav,
  isLoggedIn = false,
}: {
  header: React.ReactNode;
  buyerHeader?: React.ReactNode;
  children: React.ReactNode;
  footer: React.ReactNode;
  buyerFooter?: React.ReactNode;
  mobileBottomNav?: React.ReactNode;
  isLoggedIn?: boolean;
}) {
  const pathname = usePathname();
  const normalizedPath = (pathname ?? '/').replace(/^\/(id|en)(?=\/|$)/, '') || '/';

  // 1. Deteksi rute auth yang harus tampil standalone tanpa header & footer situs
  const isAuthPage =
    normalizedPath === '/masuk' ||
    normalizedPath === '/daftar' ||
    normalizedPath === '/lupa-sandi';

  if (isAuthPage) {
    return (
      <main id="konten" className="min-h-screen w-full flex-1 bg-white">
        {children}
      </main>
    );
  }

  // Landing page (/) / (/perusahaan) / (/tentang) tidak menampilkan bottom nav di mobile
  const isLandingPage =
    normalizedPath === '/' ||
    normalizedPath === '/perusahaan' ||
    normalizedPath === '/tentang';

  const showMobileBottomNav = Boolean(mobileBottomNav) && isLoggedIn && !isLandingPage;

  // 2. Deteksi rute akun / Dedicated Buyer Workspace
  const isAccountPage =
    normalizedPath === '/akun' || normalizedPath.startsWith('/akun/');

  if (isAccountPage) {
    return (
      <div className="flex min-h-screen w-full flex-1 flex-col bg-slate-50">
        {header}
        <main id="konten" className={`flex-1 ${showMobileBottomNav ? 'pb-24 sm:pb-28 lg:pb-0' : ''}`}>
          {children}
        </main>
        {buyerFooter}
        {showMobileBottomNav ? mobileBottomNav : null}
      </div>
    );
  }

  // 3. Rute Storefront (Landing page, Katalog, Gudang, Mutu, dsb.)
  // Jika user sudah login (isLoggedIn):
  // - Hilangkan footer raksasa korporat marketing 120 baris, ganti dengan buyerFooter minimal.
  return (
    <div className={`flex min-h-screen w-full flex-1 flex-col ${isLoggedIn ? 'bg-slate-50/50' : 'bg-white'}`}>
      {header}
      <main id="konten" className={`flex-1 ${showMobileBottomNav ? 'pb-16 lg:pb-0' : ''}`}>
        {children}
      </main>
      {isLoggedIn ? (buyerFooter ?? footer) : footer}
      {showMobileBottomNav ? mobileBottomNav : null}
    </div>
  );
}
