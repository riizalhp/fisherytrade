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

  // 1. Deteksi rute auth yang harus tampil standalone tanpa header & footer situs
  const isAuthPage = Boolean(
    pathname &&
      (pathname === '/masuk' ||
        pathname === '/daftar' ||
        pathname === '/lupa-sandi' ||
        pathname.endsWith('/masuk') ||
        pathname.endsWith('/daftar') ||
        pathname.endsWith('/lupa-sandi'))
  );

  if (isAuthPage) {
    return (
      <main id="konten" className="min-h-screen w-full flex-1 bg-white">
        {children}
      </main>
    );
  }

  // 2. Deteksi rute akun / Dedicated Buyer Workspace
  const isAccountPage = Boolean(
    pathname &&
      (pathname === '/akun' ||
        pathname.startsWith('/akun/') ||
        pathname.endsWith('/akun') ||
        pathname.includes('/akun/'))
  );

  if (isAccountPage) {
    return (
      <div className="flex min-h-screen w-full flex-1 flex-col bg-slate-50">
        {header}
        <main id="konten" className="flex-1 pb-24 sm:pb-28 lg:pb-0">
          {children}
        </main>
        {buyerFooter}
        {mobileBottomNav}
      </div>
    );
  }

  // 3. Rute Storefront (Landing page, Katalog, Gudang, Mutu, dsb.)
  // Jika user sudah login (isLoggedIn):
  // - Hilangkan footer raksasa korporat marketing 120 baris, ganti dengan buyerFooter minimal.
  return (
    <div className={`flex min-h-screen w-full flex-1 flex-col ${isLoggedIn ? 'bg-slate-50/50' : 'bg-white'}`}>
      {header}
      <main id="konten" className="flex-1 pb-16 lg:pb-0">
        {children}
      </main>
      {isLoggedIn ? (buyerFooter ?? footer) : footer}
      {mobileBottomNav}
    </div>
  );
}
