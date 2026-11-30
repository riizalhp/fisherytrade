'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { UserIcon, MenuIcon, PanelLeftCloseIcon, PanelLeftOpenIcon, ChevronLeftIcon } from '@fisherytrade/ui/icons';
import type { AdminUserProfile } from './AdminShell';

export interface HeaderProps {
  onOpenMobileMenu?: () => void;
  isSidebarCollapsed?: boolean;
  onToggleSidebar?: () => void;
  breadcrumb?: React.ReactNode;
  adminUser?: AdminUserProfile;
}

export const Header: React.FC<HeaderProps> = ({
  onOpenMobileMenu,
  isSidebarCollapsed = false,
  onToggleSidebar,
  breadcrumb,
  adminUser,
}) => {
  const pathname = usePathname();
  const normalizedPath = pathname?.replace(/\/$/, '') || '';
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } finally {
      window.location.assign('/login');
    }
  };

  const renderBreadcrumb = () => {
    if (breadcrumb) {
      return breadcrumb;
    }

    if (normalizedPath === '/orders/new-invoice' || normalizedPath.startsWith('/orders/new-invoice')) {
      return (
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm text-slate-500 min-w-0 overflow-hidden py-1">
          <Link
            href="/orders"
            className="text-[var(--ocean-600)] hover:text-[var(--ocean-700)] font-semibold inline-flex items-center gap-1 transition-colors shrink-0 min-h-[44px] lg:min-h-0 px-1 -ml-1 rounded-[4px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ocean-600)]"
          >
            <ChevronLeftIcon size={14} aria-hidden="true" />
            <span className="sm:hidden">Pesanan</span>
            <span className="hidden sm:inline">Kembali ke Daftar Pesanan</span>
          </Link>
          <span className="text-slate-300 shrink-0 hidden md:inline">/</span>
          <span className="shrink-0 text-slate-600 hidden md:inline">Finance &amp; Billing</span>
          <span className="text-slate-300 shrink-0">/</span>
          <span className="text-slate-900 font-semibold truncate">Penerbitan Invoice</span>
        </nav>
      );
    }

    if (normalizedPath === '/orders' || normalizedPath.startsWith('/orders')) {
      return (
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm text-slate-500 min-w-0 overflow-x-auto no-scrollbar py-1">
          <span className="shrink-0 text-slate-600">Finance & Billing</span>
          <span className="text-slate-300 shrink-0">/</span>
          <span className="text-slate-900 font-semibold shrink-0">Order & Tagihan</span>
        </nav>
      );
    }

    if (normalizedPath === '/buyers/new' || normalizedPath.startsWith('/buyers/new')) {
      return (
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm text-slate-500 min-w-0 overflow-x-auto no-scrollbar py-1">
          <Link
            href="/buyers"
            className="text-[var(--ocean-600)] hover:text-[var(--ocean-700)] font-semibold inline-flex items-center gap-1 transition-colors shrink-0 rounded-[4px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ocean-600)]"
          >
            <ChevronLeftIcon size={14} aria-hidden="true" /> Kembali ke Master Buyer
          </Link>
          <span className="text-slate-300 shrink-0">/</span>
          <span className="shrink-0 text-slate-600">Kemitraan & Buyer</span>
          <span className="text-slate-300 shrink-0">/</span>
          <span className="text-slate-900 font-semibold shrink-0">Daftarkan Buyer Baru</span>
        </nav>
      );
    }

    if (normalizedPath === '/buyers' || normalizedPath.startsWith('/buyers')) {
      return (
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm text-slate-500 min-w-0 overflow-x-auto no-scrollbar py-1">
          <span className="shrink-0 text-slate-600">Kemitraan & Buyer</span>
          <span className="text-slate-300 shrink-0">/</span>
          <span className="text-slate-900 font-semibold shrink-0">Direktori Buyer</span>
        </nav>
      );
    }

    if (normalizedPath === '/products/new' || normalizedPath.startsWith('/products/new')) {
      return (
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm text-slate-500 min-w-0 overflow-x-auto no-scrollbar py-1">
          <Link
            href="/products"
            className="text-[var(--ocean-600)] hover:text-[var(--ocean-700)] font-semibold inline-flex items-center gap-1 transition-colors shrink-0 rounded-[4px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ocean-600)]"
          >
            <ChevronLeftIcon size={14} aria-hidden="true" /> Kembali ke Master Produk
          </Link>
          <span className="text-slate-300 shrink-0">/</span>
          <span className="shrink-0 text-slate-600">Master Data & Katalog</span>
          <span className="text-slate-300 shrink-0">/</span>
          <span className="text-slate-900 font-semibold shrink-0">Tambah Komoditas Baru</span>
        </nav>
      );
    }

    if (normalizedPath === '/products' || normalizedPath.startsWith('/products')) {
      return (
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm text-slate-500 min-w-0 overflow-x-auto no-scrollbar py-1">
          <span className="shrink-0 text-slate-600">Master Data & Katalog</span>
          <span className="text-slate-300 shrink-0">/</span>
          <span className="text-slate-900 font-semibold shrink-0">Katalog Komoditas Ekspor</span>
        </nav>
      );
    }

    if (normalizedPath === '/warehouses/new' || normalizedPath.startsWith('/warehouses/new')) {
      return (
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm text-slate-500 min-w-0 overflow-x-auto no-scrollbar py-1">
          <Link
            href="/warehouses"
            className="text-[var(--ocean-600)] hover:text-[var(--ocean-700)] font-semibold inline-flex items-center gap-1 transition-colors shrink-0 rounded-[4px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ocean-600)]"
          >
            <ChevronLeftIcon size={14} aria-hidden="true" /> Kembali ke Data Gudang
          </Link>
          <span className="text-slate-300 shrink-0">/</span>
          <span className="shrink-0 text-slate-600">Logistik & Pergudangan</span>
          <span className="text-slate-300 shrink-0">/</span>
          <span className="text-slate-900 font-semibold shrink-0">Tambah Gudang Baru</span>
        </nav>
      );
    }

    if (normalizedPath === '/warehouses' || normalizedPath.startsWith('/warehouses')) {
      return (
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm text-slate-500 min-w-0 overflow-x-auto no-scrollbar py-1">
          <span className="shrink-0 text-slate-600">Logistik & Pergudangan</span>
          <span className="text-slate-300 shrink-0">/</span>
          <span className="text-slate-900 font-semibold shrink-0">Manajemen Data Gudang</span>
        </nav>
      );
    }

    if (normalizedPath === '/stocks/new' || normalizedPath.startsWith('/stocks/new')) {
      return (
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm text-slate-500 min-w-0 overflow-x-auto no-scrollbar py-1">
          <Link
            href="/stocks"
            className="text-[var(--ocean-600)] hover:text-[var(--ocean-700)] font-semibold inline-flex items-center gap-1 transition-colors shrink-0 rounded-[4px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ocean-600)]"
          >
            <ChevronLeftIcon size={14} aria-hidden="true" /> Kembali ke Stok Gudang
          </Link>
          <span className="text-slate-300 shrink-0">/</span>
          <span className="shrink-0 text-slate-600">Logistik & Pergudangan</span>
          <span className="text-slate-300 shrink-0">/</span>
          <span className="text-slate-900 font-semibold shrink-0">Catat Stok Masuk</span>
        </nav>
      );
    }

    if (normalizedPath === '/stocks' || normalizedPath.startsWith('/stocks')) {
      return (
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm text-slate-500 min-w-0 overflow-x-auto no-scrollbar py-1">
          <span className="shrink-0 text-slate-600">Logistik & Pergudangan</span>
          <span className="text-slate-300 shrink-0">/</span>
          <span className="text-slate-900 font-semibold shrink-0">Kendali Stok & Mutasi</span>
        </nav>
      );
    }

    if (normalizedPath === '/banners' || normalizedPath.startsWith('/banners')) {
      return (
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm text-slate-600 min-w-0 overflow-x-auto no-scrollbar py-1">
          <span className="shrink-0 text-slate-600">Konten &amp; Etalase</span>
          <span className="text-slate-300 shrink-0">/</span>
          <span className="text-slate-900 font-semibold shrink-0">Banner &amp; Gambar Hero</span>
        </nav>
      );
    }

    if (normalizedPath === '/company-hero' || normalizedPath.startsWith('/company-hero')) {
      return (
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm text-slate-600 min-w-0 overflow-x-auto no-scrollbar py-1">
          <span className="shrink-0 text-slate-600">Konten &amp; Etalase</span>
          <span className="text-slate-400 shrink-0">/</span>
          <span className="text-slate-900 font-semibold shrink-0">Hero Perusahaan</span>
        </nav>
      );
    }

    if (normalizedPath === '/landing-page' || normalizedPath.startsWith('/landing-page')) {
      return (
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm text-slate-600 min-w-0 overflow-x-auto no-scrollbar py-1">
          <span className="shrink-0 text-slate-600">Konten &amp; Etalase</span>
          <span className="text-slate-400 shrink-0">/</span>
          <span className="text-slate-900 font-semibold shrink-0">Landing Page Studio</span>
        </nav>
      );
    }

    if (normalizedPath === '/logs' || normalizedPath.startsWith('/logs')) {
      return (
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm text-slate-600 min-w-0 overflow-x-auto no-scrollbar py-1">
          <span className="shrink-0 text-slate-600">Sistem &amp; Keamanan</span>
          <span className="text-slate-400 shrink-0">/</span>
          <span className="text-slate-900 font-semibold shrink-0">Log &amp; Keamanan</span>
        </nav>
      );
    }

    return (
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm text-slate-500 min-w-0 overflow-x-auto no-scrollbar py-1">
        <span className="shrink-0 text-slate-600">Dashboard & Monitoring</span>
        <span className="text-slate-300 shrink-0">/</span>
        <span className="text-slate-900 font-semibold shrink-0">Ringkasan Operasional</span>
      </nav>
    );
  };

  return (
    <header className="h-16 border-b border-slate-200 bg-white px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30 shadow-xs shrink-0">
      <div className="flex items-center gap-3 min-w-0 flex-1 mr-4">
        {/* Mobile Hamburger Menu Toggle */}
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Buka navigasi menu"
          className="flex lg:hidden h-11 w-11 items-center justify-center rounded-[8px] border border-slate-200 text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ocean-600)]"
        >
          <MenuIcon size={20} />
        </button>

        {/* Desktop Sidebar Minimize/Expand Toggle */}
        {onToggleSidebar && (
          <button
            type="button"
            onClick={onToggleSidebar}
            aria-label={isSidebarCollapsed ? 'Perluas sidebar' : 'Kecilkan sidebar'}
            title={isSidebarCollapsed ? 'Perluas sidebar' : 'Kecilkan sidebar'}
            className="hidden lg:flex h-9 w-9 items-center justify-center rounded-[8px] border border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900 hover:border-slate-300 transition-all shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ocean-600)]"
          >
            {isSidebarCollapsed ? (
              <PanelLeftOpenIcon size={18} />
            ) : (
              <PanelLeftCloseIcon size={18} />
            )}
          </button>
        )}

        <div className="min-w-0 flex-1">
          {renderBreadcrumb()}
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 py-1 px-2.5 sm:py-1.5 sm:px-3">
          {adminUser?.picture ? (
            <img
              src={adminUser.picture}
              alt={adminUser.name}
              referrerPolicy="no-referrer"
              className="h-7 w-7 rounded-full object-cover shrink-0 border border-slate-200"
            />
          ) : (
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--ocean-600)] text-white shrink-0">
              <UserIcon size={14} />
            </div>
          )}
          <div className="text-left hidden xs:block sm:block max-w-[180px]">
            <span className="block text-xs font-bold text-slate-800 leading-tight truncate">
              {adminUser?.name || 'Admin'}
            </span>
            <span className="block text-[11px] text-slate-500 leading-tight truncate">
              {adminUser?.email || ''}
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          title="Keluar dari sesi admin"
          className="min-h-[44px] lg:min-h-0 lg:h-9 px-3 rounded-[8px] border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors disabled:opacity-60 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ocean-600)]"
        >
          {loggingOut ? 'Keluar...' : 'Keluar'}
        </button>
      </div>
    </header>
  );
};
