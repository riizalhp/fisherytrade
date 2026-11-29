'use client';

import React from 'react';
import NextLink from 'next/link';
import { Link as LocaleLink, usePathname } from '../../i18n/routing';
import { PackageIcon, LogOutIcon, UserIcon } from '@fisherytrade/ui/icons';
import { signOutAction } from '../../server/auth-actions';
import type { HeaderUser } from '../Header';

interface BuyerHeaderProps {
  locale: string;
  user: HeaderUser | null;
}

export function BuyerHeader({ locale, user }: BuyerHeaderProps) {
  const pathname = usePathname();
  const p = (path: string) => `/${locale}${path}`;
  const isEn = locale === 'en';

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200/90 bg-white/95 backdrop-blur-md shadow-xs">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Left: Brand Logo & Dedicated Buyer Portal Badge */}
        <div className="flex items-center gap-3">
          <NextLink
            href={p('/akun')}
            className="inline-flex min-h-11 shrink-0 items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ocean-600 rounded-md"
            aria-label="FisheryTrade Portal Pembeli"
          >
            <img
              src="/logo-tulisan.png"
              alt="FisheryTrade"
              className="h-7 sm:h-8 w-auto object-contain"
            />
          </NextLink>

          <div className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-ocean-200 bg-ocean-50/90 px-2.5 py-0.5 text-xs font-semibold text-ocean-800 shadow-2xs">
            <span className="h-1.5 w-1.5 rounded-full bg-ocean-600 animate-pulse" aria-hidden="true" />
            <span>{isEn ? 'Buyer Portal' : 'Portal Pembeli'}</span>
          </div>
        </div>

        {/* Center: Quick navigation back to Storefront & Tools (Desktop only, mobile uses Bottom Nav) */}
        <div className="hidden md:flex items-center gap-1 sm:gap-2">
          <NextLink
            href={p('/produk')}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50/80 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:text-ocean-700 hover:border-slate-300 transition-all shadow-2xs"
          >
            <PackageIcon size={15} className="text-ocean-600" aria-hidden="true" />
            <span>{isEn ? '← Storefront Catalog' : '← Buka Etalase Produk'}</span>
          </NextLink>

          <NextLink
            href={p('/alat/kalkulator-kontainer')}
            className="hidden lg:inline-flex min-h-10 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors"
          >
            <span>{isEn ? 'Reefer Calculator' : 'Kalkulator Kontainer'}</span>
          </NextLink>
        </div>

        {/* Right: Language switch, buyer identity & quick logout */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Language Switcher */}
          <div
            className="flex items-center rounded-md border border-slate-200 bg-white p-0.5 text-xs shadow-2xs"
            role="group"
            aria-label="Language"
          >
            {(['id', 'en'] as const).map((l) => (
              <LocaleLink
                key={l}
                href={pathname}
                locale={l}
                aria-current={locale === l ? 'true' : undefined}
                className={`inline-flex min-h-8 min-w-8 items-center justify-center rounded px-2 font-semibold uppercase transition-colors ${
                  locale === l
                    ? 'bg-ocean-50 text-ocean-900 shadow-2xs'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                {l}
              </LocaleLink>
            ))}
          </div>

          {/* User info & Logout */}
          {user ? (
            <div className="flex items-center gap-2">
              <div className="hidden lg:flex flex-col text-right">
                <span className="text-xs font-bold text-slate-900 max-w-44 truncate">
                  {user.company || user.name}
                </span>
                <span className="text-[11px] text-slate-500 max-w-44 truncate">
                  {user.name}
                </span>
              </div>

              <form action={signOutAction}>
                <input type="hidden" name="locale" value={locale} />
                <button
                  type="submit"
                  title={isEn ? 'Logout' : 'Keluar'}
                  aria-label={isEn ? 'Logout' : 'Keluar'}
                  className="inline-flex min-h-10 min-w-10 sm:px-3 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:border-red-200 hover:bg-red-50 hover:text-red-700 transition-colors shadow-2xs cursor-pointer"
                >
                  <LogOutIcon size={15} aria-hidden="true" />
                  <span className="hidden sm:inline">{isEn ? 'Logout' : 'Keluar'}</span>
                </button>
              </form>
            </div>
          ) : (
            <NextLink
              href={p('/masuk')}
              className="inline-flex min-h-10 items-center justify-center rounded-lg bg-ocean-600 px-3.5 text-xs font-semibold text-white shadow-2xs hover:bg-ocean-700 transition-colors"
            >
              {isEn ? 'Login' : 'Masuk'}
            </NextLink>
          )}
        </div>
      </div>
    </header>
  );
}
