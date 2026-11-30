'use client';

import React from 'react';
import NextLink from 'next/link';
import { usePathname } from '../i18n/routing';
import {
  HomeIcon,
  PackageIcon,
  ShoppingCartIcon,
  WarehouseIcon,
  UserIcon,
} from '@fisherytrade/ui/icons';
import { useDraftCount } from '../lib/draft-store';

interface MobileBottomNavProps {
  locale: string;
}

export function MobileBottomNav({ locale }: MobileBottomNavProps) {
  const pathname = usePathname();
  const isEn = locale === 'en';
  const draftCount = useDraftCount();

  const navItems = [
    {
      href: `/${locale}/beranda`,
      label: isEn ? 'Home' : 'Beranda',
      icon: HomeIcon,
      isActive: pathname === '/beranda',
    },
    {
      href: `/${locale}/produk`,
      label: isEn ? 'Products' : 'Produk',
      icon: PackageIcon,
      isActive: pathname === '/produk' || pathname.startsWith('/produk/') || pathname.startsWith('/komoditas/'),
    },
    {
      href: `/${locale}/draft`,
      label: isEn ? 'Draft' : 'Draft',
      icon: ShoppingCartIcon,
      badge: draftCount,
      isActive: pathname === '/draft' || pathname.startsWith('/draft/'),
    },
    {
      href: `/${locale}/gudang`,
      label: isEn ? 'Storage' : 'Gudang',
      icon: WarehouseIcon,
      isActive: pathname === '/gudang' || pathname.startsWith('/gudang/'),
    },
    {
      href: `/${locale}/akun`,
      label: isEn ? 'Account' : 'Akun',
      icon: UserIcon,
      isActive: pathname === '/akun' || pathname.startsWith('/akun/pesanan') || pathname.startsWith('/akun/invoice') || pathname.startsWith('/akun/profil'),
    },
  ];

  return (
    <nav
      aria-label={isEn ? 'Mobile bottom navigation' : 'Navigasi bawah ponsel'}
      className="fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200/90 shadow-md lg:hidden pb-[env(safe-area-inset-bottom)]"
    >
      <div className="flex items-center justify-around h-15 max-w-lg mx-auto px-2">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = item.isActive;
          const hasBadge = typeof item.badge === 'number' && item.badge > 0;

          return (
            <NextLink
              key={item.href}
              href={item.href}
              prefetch={true}
              aria-current={active ? 'page' : undefined}
              className={`flex flex-col items-center justify-center flex-1 min-h-[48px] py-1 transition-all select-none ${
                active
                  ? 'text-ocean-700 font-bold'
                  : 'text-slate-500 hover:text-slate-800 font-medium'
              }`}
            >
              <div
                className={`relative flex items-center justify-center h-8 w-12 rounded-full transition-colors ${
                  active ? 'bg-ocean-50 text-ocean-700' : 'text-slate-500'
                }`}
              >
                <Icon size={20} className={active ? 'text-ocean-700' : 'text-slate-500'} aria-hidden="true" />
                
                {/* Badge Counter */}
                {hasBadge && (
                  <span
                    aria-label={`${item.badge} items in draft`}
                    className="absolute -top-1 right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-emerald-600 px-1 text-[9px] font-black text-white shadow-xs ring-2 ring-white animate-in zoom-in-75 duration-200"
                  >
                    {item.badge > 99 ? '99+' : item.badge}
                  </span>
                )}

                {active && (
                  <span
                    className="absolute -bottom-0.5 h-1 w-1 rounded-full bg-ocean-600"
                    aria-hidden="true"
                  />
                )}
              </div>
              <span className="text-[10px] tracking-tight mt-0.5 leading-none">
                {item.label}
              </span>
            </NextLink>
          );
        })}
      </div>
    </nav>
  );
}
