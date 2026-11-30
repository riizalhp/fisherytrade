'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  PackageIcon,
  WarehouseIcon,
  SnowflakeIcon,
  FileTextIcon,
  UserIcon,
  ShieldCheckIcon,
  AlertCircleIcon,
  CloseIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ImageIcon,
} from '@fisherytrade/ui/icons';

interface NavItem {
  name: string;
  href: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
}

const navItems: NavItem[] = [
  { name: 'Ringkasan', href: '/', icon: ShieldCheckIcon },
  { name: 'Produk', href: '/products', icon: PackageIcon },
  { name: 'Data Gudang', href: '/warehouses', icon: WarehouseIcon },
  { name: 'Stok Gudang', href: '/stocks', icon: SnowflakeIcon },
  { name: 'Order & Invoice', href: '/orders', icon: FileTextIcon },
  { name: 'Buyer', href: '/buyers', icon: UserIcon },
  { name: 'Banner Etalase', href: '/banners', icon: ImageIcon },
  { name: 'Landing Page', href: '/landing-page', icon: FileTextIcon },
  { name: 'Log & Keamanan', href: '/logs', icon: AlertCircleIcon },
];

export interface SidebarProps {
  onNavigate?: () => void;
  isMobile?: boolean;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  onNavigate,
  isMobile = false,
  isCollapsed = false,
  onToggleCollapse,
}) => {
  const pathname = usePathname();

  const collapsed = !isMobile && isCollapsed;

  return (
    <aside
      className={`${
        isMobile
          ? 'w-full border-r-0'
          : collapsed
          ? 'w-16 border-r border-slate-800'
          : 'w-60 border-r border-slate-800'
      } shrink-0 bg-[var(--ocean-900)] text-slate-300 flex flex-col h-full transition-[width] duration-300 ease-in-out`}
    >
      {/* Brand Header */}
      <div
        className={`h-16 flex items-center ${
          collapsed ? 'justify-center px-2' : 'justify-between px-4'
        } border-b border-slate-800 shrink-0`}
      >
        <Link
          href="/"
          prefetch={true}
          onClick={onNavigate}
          className={`flex items-center ${
            collapsed ? 'justify-center' : 'gap-3'
          } min-w-0 group`}
          title="FisheryTrade Admin"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white p-1 shadow-xs group-hover:scale-105 transition-transform">
            <img
              src="/logo.png"
              alt="FisheryTrade Icon"
              className="h-full w-full max-h-7 max-w-7 object-contain"
            />
          </div>
          {!collapsed && (
            <div className="min-w-0 flex flex-col justify-center leading-none">
              <span className="font-sans font-bold text-white text-[17.5px] sm:text-[18px] tracking-tight lowercase block truncate">
                fisherytrade
              </span>
              <div className="flex items-center justify-end -mt-0.5 pr-0.5">
                <span className="text-[11px] font-bold text-[var(--ocean-300)] tracking-tight lowercase">
                  .admin
                </span>
              </div>
            </div>
          )}
        </Link>

        {/* Mobile Close Button */}
        {isMobile && onNavigate && (
          <button
            type="button"
            onClick={onNavigate}
            aria-label="Tutup navigasi"
            className="flex h-11 w-11 items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors shrink-0"
          >
            <CloseIcon size={18} />
          </button>
        )}
      </div>

      {/* Nav Menu */}
      <nav className={`flex-1 py-4 ${collapsed ? 'px-2 space-y-2' : 'px-3 space-y-1.5'} overflow-y-auto`}>
        {collapsed ? (
          <div className="my-1 border-t border-slate-800/80 mx-1" aria-hidden="true" />
        ) : (
          <div className="px-3 pb-2 text-[11px] font-semibold text-slate-300">
            Navigasi
          </div>
        )}

        {navItems.map((item) => {
          const isActive =
            item.href === '/'
              ? pathname === '/'
              : pathname === item.href || pathname.startsWith(item.href + '/');
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              prefetch={true}
              onClick={onNavigate}
              title={collapsed ? item.name : undefined}
              className={`flex items-center ${
                collapsed
                  ? 'justify-center px-0 py-2.5 relative group'
                  : 'gap-3 px-3 py-2.5'
              } rounded-[8px] text-xs font-medium min-h-[40px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ocean-400)] ${
                isActive
                  ? 'bg-[var(--ocean-700)] text-white shadow-xs font-semibold ring-1 ring-white/10'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <Icon
                size={18}
                className={
                  isActive
                    ? 'text-[var(--ocean-300)] shrink-0'
                    : 'text-slate-300 shrink-0 group-hover:text-white'
                }
              />
              {collapsed ? (
                <>
                  <span className="sr-only">{item.name}</span>
                  <span className="pointer-events-none absolute left-full ml-2 z-50 hidden rounded-[4px] bg-slate-900 px-2 py-1 text-xs font-medium text-white shadow-lg ring-1 ring-white/10 whitespace-nowrap group-hover:block animate-in fade-in-50 zoom-in-95 duration-150">
                    {item.name}
                  </span>
                </>
              ) : (
                <span className="truncate whitespace-nowrap">{item.name}</span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Bottom Toggle Minimize/Expand Button on Desktop */}
      {!isMobile && onToggleCollapse && (
        <div className="p-3 border-t border-slate-800 shrink-0">
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Perluas sidebar' : 'Kecilkan sidebar'}
            title={collapsed ? 'Perluas sidebar' : 'Kecilkan sidebar'}
            className={`flex items-center ${
              collapsed ? 'justify-center px-0 relative group' : 'gap-3 px-3'
            } w-full py-2.5 rounded-[8px] text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ocean-400)]`}
          >
            {collapsed ? (
              <>
                <ChevronRightIcon size={18} className="text-slate-300 group-hover:text-white shrink-0" />
                <span className="pointer-events-none absolute left-full ml-2 z-50 hidden rounded-[4px] bg-slate-900 px-2 py-1 text-xs font-medium text-white shadow-lg ring-1 ring-white/10 whitespace-nowrap group-hover:block animate-in fade-in-50 zoom-in-95 duration-150">
                  Perluas Sidebar
                </span>
              </>
            ) : (
              <>
                <ChevronLeftIcon size={16} className="text-slate-300 shrink-0" />
                <span className="truncate whitespace-nowrap">Kecilkan Sidebar</span>
              </>
            )}
          </button>
        </div>
      )}

      {/* Footer System Status */}
      {collapsed ? (
        <div
          className="py-3 border-t border-slate-800 bg-slate-900/50 shrink-0 flex items-center justify-center relative group cursor-default"
          title="Sistem Aktif"
        >
          <span className="inline-flex rounded-full h-2 w-2 bg-emerald-400" aria-hidden="true" />
          <span className="pointer-events-none absolute left-full ml-2 z-50 hidden rounded-[4px] bg-slate-900 px-2 py-1 text-xs font-medium text-white shadow-lg ring-1 ring-white/10 whitespace-nowrap group-hover:block animate-in fade-in-50 zoom-in-95 duration-150">
            Sistem Aktif
          </span>
        </div>
      ) : (
        <div className="px-4 py-3 border-t border-slate-800 text-[11px] text-slate-300 bg-slate-900/50 shrink-0">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex rounded-full h-2 w-2 bg-emerald-400 shrink-0" aria-hidden="true" />
            <span className="font-medium text-slate-200 truncate">Sistem Aktif</span>
          </div>
        </div>
      )}
    </aside>
  );
};
