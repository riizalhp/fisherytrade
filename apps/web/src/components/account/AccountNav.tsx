'use client';

import React from 'react';
import NextLink from 'next/link';
import { useTranslations } from 'next-intl';
import { usePathname } from '../../i18n/routing';
import {
  WarehouseIcon,
  PackageIcon,
  FileTextIcon,
  UserIcon,
  ChevronRightIcon,
} from '@fisherytrade/ui/icons';

interface AccountNavProps {
  locale: string;
  user?: { name: string; company: string | null } | null;
}

export function AccountNav({ locale, user }: AccountNavProps) {
  const t = useTranslations('Nav');
  const pathname = usePathname();
  const isEn = locale === 'en';

  const items = [
    { path: '/akun', label: t('overview'), icon: WarehouseIcon, exact: true },
    { path: '/akun/pesanan', label: t('orders'), icon: PackageIcon },
    { path: '/akun/invoice', label: t('invoices'), icon: FileTextIcon },
    { path: '/akun/profil', label: isEn ? 'Profile' : 'Profil', icon: UserIcon },
  ];

  const displayName = user?.company || user?.name || 'Buyer Workspace';
  const initial = displayName.trim().charAt(0).toUpperCase() || 'B';
  const isOverview = pathname === '/akun' || pathname === '/akun/';

  return (
    <nav aria-label={t('account')} className="w-full min-w-0 max-w-full">
      {/* 1. Desktop Sidebar Container (Hidden on Mobile) */}
      <div className="hidden lg:flex flex-col gap-3 w-full">
        {/* Buyer Identity Profile Summary */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-ocean-50 to-ocean-100/80 text-ocean-700 border border-ocean-200/80 font-bold text-base shadow-2xs">
              {initial}
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-bold text-slate-900 text-sm truncate" title={displayName}>
                {displayName}
              </p>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="h-2 w-2 rounded-full bg-emerald-500 shrink-0" aria-hidden="true" />
                <span className="text-[11px] font-semibold text-emerald-700 truncate">
                  {isEn ? 'Verified Buyer' : 'Buyer Terverifikasi'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Navigation Link Items */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-2.5 shadow-2xs">
          <p className="px-3 pt-2 pb-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
            {isEn ? 'Workspace Menu' : 'Menu Workspace'}
          </p>
          <ul className="space-y-1">
            {items.map((item) => {
              const active = item.exact
                ? pathname === item.path
                : pathname === item.path || pathname.startsWith(`${item.path}/`);
              const Icon = item.icon;

              return (
                <li key={item.path}>
                  <NextLink
                    href={`/${locale}${item.path}`}
                    aria-current={active ? 'page' : undefined}
                    className={`flex min-h-11 items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all ${
                      active
                        ? 'bg-ocean-600 text-white shadow-xs'
                        : 'text-slate-700 hover:bg-slate-50 hover:text-ocean-700'
                    }`}
                  >
                    <Icon
                      size={18}
                      className={active ? 'text-white' : 'text-slate-400 transition-colors group-hover:text-ocean-600'}
                      aria-hidden="true"
                    />
                    <span>{item.label}</span>
                  </NextLink>
                </li>
              );
            })}
          </ul>

          {/* Quick Return to Storefront */}
          <div className="mt-3 pt-2.5 border-t border-slate-100">
            <NextLink
              href={`/${locale}/produk`}
              className="flex min-h-10 items-center justify-between rounded-lg px-3 py-2 text-xs font-semibold text-ocean-700 hover:bg-ocean-50 transition-colors"
            >
              <span>{isEn ? '← Browse Catalog' : '← Buka Etalase Produk'}</span>
              <ChevronRightIcon size={14} aria-hidden="true" />
            </NextLink>
          </div>
        </div>
      </div>

      {/* 2. Mobile Subpage Back Navigation (Hidden on Overview Hub, only on child pages) */}
      {!isOverview && (
        <div className="lg:hidden pb-1 w-full min-w-0">
          <NextLink
            href={`/${locale}/akun`}
            className="inline-flex min-h-11 items-center gap-1.5 text-xs font-semibold text-ocean-700 hover:text-ocean-800 transition-colors py-1"
          >
            <span>← {isEn ? 'Back to Account Overview' : 'Kembali ke Ringkasan Akun'}</span>
          </NextLink>
        </div>
      )}
    </nav>
  );
}
