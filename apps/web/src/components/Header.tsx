'use client';
 
import React, { useEffect, useRef, useState } from 'react';
import NextLink from 'next/link';
import { useTranslations } from 'next-intl';
import { Link as LocaleLink, usePathname } from '../i18n/routing';
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '@fisherytrade/ui';
import { ChevronDownIcon, LogOutIcon, MenuIcon, SearchIcon, UserIcon, BellIcon, ShoppingCartIcon, CloseIcon } from '@fisherytrade/ui/icons';
import { useDraftCount } from '../lib/draft-store';
import { signOutAction } from '../server/auth-actions';
 
export interface HeaderUser {
  name: string;
  company: string | null;
 }
 
interface MenuLink {
  href: string;
  label: string;
  desc?: string;
}

interface Props {
  locale: string;
  user: HeaderUser | null;
  commodities?: Array<{ slug: string; label: string }>;
}

function IndonesiaFlag({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`rounded-full overflow-hidden shrink-0 shadow-2xs border border-slate-200/80 ${className}`} aria-hidden="true">
      <rect width="24" height="12" fill="#E11D48" />
      <rect y="12" width="24" height="12" fill="#FFFFFF" />
    </svg>
  );
}

function UKFlag({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`rounded-full overflow-hidden shrink-0 shadow-2xs border border-slate-200/80 ${className}`} aria-hidden="true">
      <rect width="24" height="24" fill="#012169" />
      <path d="M0 0l24 24M24 0L0 24" stroke="#FFFFFF" strokeWidth="3.5" />
      <path d="M0 0l24 24M24 0L0 24" stroke="#C8102E" strokeWidth="1.8" />
      <path d="M12 0v24M0 12h24" stroke="#FFFFFF" strokeWidth="5.5" />
      <path d="M12 0v24M0 12h24" stroke="#C8102E" strokeWidth="3" />
    </svg>
  );
}

function useDropdown() {
  const [open, setOpen] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
 
   useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        const trigger = rootRef.current?.querySelector<HTMLButtonElement>(`[data-menu="${open}"]`);
        setOpen(null);
        trigger?.focus();
      }
     };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);
 
  return { open, setOpen, rootRef };
}
 
export function Header({ locale, user, commodities = [] }: Props) {
  const t = useTranslations('Nav');
  const tc = useTranslations('Common');
  const pathname = usePathname();
  const draftCount = useDraftCount();
  const { open, setOpen, rootRef } = useDropdown();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [notifRead, setNotifRead] = useState(false);
  const [showNotifPopup, setShowNotifPopup] = useState(false);

  // Ambil status notifikasi dari sessionStorage agar konsisten selama sesi
  useEffect(() => {
    try {
      const isRead = sessionStorage.getItem('ft_notif_read') === 'true';
      if (isRead) {
        setNotifRead(true);
        setShowNotifPopup(false);
      }
    } catch {
      // ignore
    }
  }, []);

  const handleMarkNotifRead = () => {
    setNotifRead(true);
    setShowNotifPopup(false);
    try {
      sessionStorage.setItem('ft_notif_read', 'true');
    } catch {
      // ignore
    }
  };

  const handleDismissPopup = (e: React.MouseEvent) => {
    e.stopPropagation();
    setShowNotifPopup(false);
  };

  // Deteksi posisi scroll: transparan di puncak (hero) dan solid frosted saat di-scroll
  useEffect(() => {
    const onScroll = () => {
      setIsScrolled(window.scrollY > 20);
     };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
   }, []);
 
  // Tutup menu saat berpindah halaman.
   useEffect(() => {
    setOpen(null);
    setSheetOpen(false);
  }, [pathname, setOpen]);
 
  const p = (path: string) => `/${locale}${path}`;
  const isActive = (path: string) => pathname === path || pathname.startsWith(`${path}/`);

  // Transparan dan menyatu dengan hero section pada halaman /perusahaan saat di puncak (belum di-scroll)
  const isCompanyHero = pathname === '/perusahaan';
  const isTransparent = isCompanyHero && !isScrolled;

  const resourceLinks: MenuLink[] = [
    { href: p('/alat/kalkulator-kontainer'), label: t('calculator'), desc: t('calculatorDesc') },
    { href: p('/faq'), label: t('faq'), desc: t('faqDesc') },
  ];
  const simpleLinks = [
    { path: '/cara-membeli', label: t('howToBuy') },
    { path: '/mutu', label: t('quality') },
  ];
  const accountLinks: MenuLink[] = [
    { href: p('/akun'), label: t('overview') },
    { href: p('/akun/pesanan'), label: t('orders') },
    { href: p('/akun/invoice'), label: t('invoices') },
    { href: p('/akun/profil'), label: t('company') },
  ];
 
  const navLinkClass = (active: boolean) =>
    `inline-flex min-h-11 items-center rounded-md px-3 text-sm font-medium transition-colors ${
      isTransparent
        ? active
          ? 'text-white font-semibold drop-shadow-sm'
          : 'text-slate-200 hover:text-white'
        : active
        ? 'text-ocean-700'
        : 'text-slate-700 hover:text-slate-950'
    }`;

  // Fungsi render biasa, bukan komponen, agar tombol tidak di-remount (fokus tetap) saat state berubah.
  const dropdown = (id: string, label: string, active: boolean, children: React.ReactNode) => (
    <div className="relative">
      <button
        type="button"
        data-menu={id}
        aria-expanded={open === id}
        aria-controls={`menu-${id}`}
        onClick={() => setOpen(open === id ? null : id)}
        className={`${navLinkClass(active)} gap-1`}
      >
        {label}
        <ChevronDownIcon
          size={16}
          aria-hidden="true"
          className={`transition-transform ${open === id ? 'rotate-180' : ''} ${
            isTransparent ? 'text-slate-300' : 'text-slate-400'
          }`}
        />
      </button>
      {open === id && (
        <div
          id={`menu-${id}`}
          className="absolute left-0 top-full z-50 mt-1 w-72 rounded-xl border border-slate-200 bg-white p-2 shadow-xl text-slate-800"
        >
          {children}
        </div>
      )}
    </div>
  );

  const menuItemClass = 'block rounded-lg px-3 py-2.5 text-sm text-slate-800 hover:bg-ocean-50 focus-visible:bg-ocean-50';

  const languageSwitch = (forceLight = false) => {
    const isLangOpen = open === 'bahasa';
    const transparentLang = isTransparent && !forceLight;
    return (
      <div className="relative">
        <button
          type="button"
          data-menu="bahasa"
          aria-expanded={isLangOpen}
          aria-controls="menu-bahasa"
          onClick={() => setOpen(isLangOpen ? null : 'bahasa')}
          className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-colors shadow-2xs ${
            transparentLang
              ? 'border-white/25 bg-white/10 text-white hover:bg-white/20 backdrop-blur-sm'
              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
          }`}
          aria-label={t('language')}
        >
          {locale === 'id' ? <IndonesiaFlag className="w-4 h-4" /> : <UKFlag className="w-4 h-4" />}
          <span className={`uppercase font-bold ${transparentLang ? 'text-white' : 'text-slate-800'}`}>{locale}</span>
          <ChevronDownIcon
            size={13}
            aria-hidden="true"
            className={`transition-transform duration-150 ${transparentLang ? 'text-white/75' : 'text-slate-400'} ${isLangOpen ? 'rotate-180' : ''}`}
          />
        </button>

        {isLangOpen && (
          <div
            id="menu-bahasa"
            className="absolute right-0 top-full z-50 mt-1.5 w-44 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg animate-in fade-in zoom-in-95 duration-100"
          >
            <LocaleLink
              href={pathname}
              locale="id"
              onClick={() => setOpen(null)}
              className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs transition-colors ${
                locale === 'id'
                  ? 'bg-ocean-50 text-ocean-900 font-bold'
                  : 'text-slate-700 hover:bg-slate-50 font-medium'
              }`}
            >
              <IndonesiaFlag className="w-4 h-4" />
              <span>Bahasa Indonesia</span>
            </LocaleLink>
            <LocaleLink
              href={pathname}
              locale="en"
              onClick={() => setOpen(null)}
              className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs transition-colors ${
                locale === 'en'
                  ? 'bg-ocean-50 text-ocean-900 font-bold'
                  : 'text-slate-700 hover:bg-slate-50 font-medium'
              }`}
            >
              <UKFlag className="w-4 h-4" />
              <span>English</span>
            </LocaleLink>
          </div>
        )}
      </div>
    );
  };
 
   return (
    <header
      className={`${isCompanyHero ? 'fixed inset-x-0 top-0' : 'sticky top-0'} z-40 w-full transition-colors duration-300 ${
        isTransparent
          ? 'border-b border-transparent bg-transparent'
          : 'border-b border-slate-200/90 bg-white/95 backdrop-blur-md shadow-sm'
      }`}
    >
      <a
        href="#konten"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-2 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-2 focus:text-sm text-slate-900"
      >
        {tc('skipToContent')}
      </a>
      <div ref={rootRef} className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {user ? (
          /* ========================================================
             1. HEADER PEMBELI TERAUTENTIKASI (BUYER LOGGED-IN)
             ======================================================== */
          <>
            {/* Mobile View (< lg): Logo di kiri, Lonceng di kanan (Profile J dihilangkan, navigasi akun lewat Bottom Nav) */}
            <div className="flex w-full items-center justify-between lg:hidden">
              {/* Kiri: Logo FisheryTrade */}
              <NextLink href={p('/beranda')} prefetch={true} className="inline-flex min-h-11 items-center" aria-label="FisheryTrade Beranda">
                <img
                  src="/logo-tulisan.png"
                  alt="FisheryTrade"
                  className={`h-7 w-auto object-contain ${isTransparent ? 'brightness-0 invert' : ''}`}
                />
              </NextLink>

              {/* Kanan: Lonceng Notifikasi */}
              <NextLink
                href={p('/akun/pesanan')}
                onClick={handleMarkNotifRead}
                className={`relative inline-flex h-10 w-10 items-center justify-center rounded-full transition-colors ${
                  isTransparent
                    ? 'text-white hover:bg-white/10 active:bg-white/20'
                    : 'text-slate-700 hover:bg-slate-100 active:bg-slate-200'
                }`}
                aria-label={locale === 'en' ? 'Orders & Notifications' : 'Pemberitahuan & Pesanan'}
              >
                <BellIcon size={20} aria-hidden="true" />
                {!notifRead && (
                  <span className="absolute top-1.5 right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white ring-2 ring-white">
                    1
                  </span>
                )}
              </NextLink>
            </div>

            {/* Desktop View (>= lg): Brand Logo */}
            <div className="hidden lg:flex items-center gap-3 shrink-0">
              <NextLink href={p('/beranda')} prefetch={true} className="inline-flex min-h-11 items-center" aria-label="FisheryTrade">
                <img
                  src="/logo-tulisan.png"
                  alt="FisheryTrade"
                  className={`h-8 w-auto object-contain ${isTransparent ? 'brightness-0 invert' : ''}`}
                />
              </NextLink>
            </div>

            {/* Desktop Navigation Pembeli (B2B Focused, Menu 1 Kata) */}
            <nav aria-label={t('mainLabel')} className="hidden flex-1 items-center gap-1 lg:flex ml-4">
              <NextLink href={p('/produk')} className={navLinkClass(isActive('/produk'))}>
                {locale === 'en' ? 'Catalog' : 'Katalog'}
              </NextLink>
              <NextLink href={p('/akun/pesanan')} className={navLinkClass(isActive('/akun/pesanan'))}>
                {locale === 'en' ? 'Orders' : 'Pesanan'}
              </NextLink>
              <NextLink href={p('/gudang')} className={navLinkClass(isActive('/gudang'))}>
                {locale === 'en' ? 'Storage' : 'Gudang'}
              </NextLink>
              <NextLink href={p('/alat/kalkulator-kontainer')} className={navLinkClass(isActive('/alat/kalkulator-kontainer'))}>
                {locale === 'en' ? 'Calculator' : 'Kalkulator'}
              </NextLink>
            </nav>

            {/* Desktop Right: Switch Bahasa, Lonceng, Dropdown Akun */}
            <div className="hidden lg:flex items-center gap-3 ml-auto">
              {languageSwitch()}

              <NextLink
                href={p('/draft')}
                className={`relative inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-colors shadow-2xs ${
                  isTransparent
                    ? 'border-white/25 bg-white/10 text-white hover:bg-white/20 backdrop-blur-sm'
                    : 'border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
                aria-label={locale === 'en' ? 'Purchase Draft' : 'Draft Penawaran'}
              >
                <ShoppingCartIcon size={18} aria-hidden="true" />
                {draftCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-emerald-600 px-1 text-[9px] font-black text-white ring-2 ring-white animate-in zoom-in-75">
                    {draftCount > 99 ? '99+' : draftCount}
                  </span>
                )}
              </NextLink>

              {/* Notifikasi Lonceng & Floating Preview */}
              <div
                className="relative"
                onMouseEnter={() => {
                  if (!notifRead) setShowNotifPopup(true);
                }}
                onMouseLeave={() => {
                  setShowNotifPopup(false);
                }}
                onFocus={() => {
                  if (!notifRead) setShowNotifPopup(true);
                }}
                onBlur={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                    setShowNotifPopup(false);
                  }
                }}
              >
                <NextLink
                  href={p('/akun/pesanan')}
                  onClick={handleMarkNotifRead}
                  className={`relative inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-colors shadow-2xs ${
                    isTransparent
                      ? 'border-white/25 bg-white/10 text-white hover:bg-white/20 backdrop-blur-sm'
                      : 'border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                  aria-label={locale === 'en' ? 'Orders & Notifications' : 'Pemberitahuan & Pesanan'}
                >
                  <BellIcon size={18} aria-hidden="true" />
                  {!notifRead && (
                    <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white ring-2 ring-white animate-in zoom-in-75">
                      1
                    </span>
                  )}
                </NextLink>

                {/* Floating Notification Popover (Hanya muncul saat kursor berada di icon bel atau popover) */}
                {!notifRead && showNotifPopup && !open && (
                  <div
                    className="absolute right-0 top-full z-30 mt-2 w-72 rounded-xl border border-slate-200 bg-white p-3 shadow-xl animate-in fade-in slide-in-from-top-2 duration-200 before:absolute before:-top-3 before:left-0 before:right-0 before:h-3 before:content-['']"
                    role="status"
                  >
                    {/* Panah ke lonceng */}
                    <div className="absolute -top-1.5 right-3 h-3 w-3 rotate-45 border-l border-t border-slate-200 bg-white" />

                    <div className="relative z-10">
                      <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-100">
                        <div className="flex items-center gap-1.5">
                          <span className="h-2 w-2 rounded-full bg-red-500 animate-pulse" />
                          <span className="text-xs font-bold text-slate-900">
                            {locale === 'en' ? 'Order Update' : 'Update Pesanan'}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={handleDismissPopup}
                          className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
                          aria-label={locale === 'en' ? 'Dismiss' : 'Tutup notifikasi'}
                        >
                          <CloseIcon size={14} aria-hidden="true" />
                        </button>
                      </div>

                      <NextLink
                        href={p('/akun/pesanan')}
                        onClick={handleMarkNotifRead}
                        className="mt-2 block rounded-lg bg-slate-50 p-2.5 hover:bg-ocean-50/70 border border-slate-100 transition-colors group"
                      >
                        <p className="text-xs font-semibold text-slate-800 group-hover:text-ocean-700">
                          {locale === 'en' ? 'Order #FT-2026-001 updated' : 'Pesanan #FT-2026-001 diproses'}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-500 line-clamp-2">
                          {locale === 'en'
                            ? 'Your order is being prepared at Cold Storage Muara Baru.'
                            : 'Pesanan Anda sedang disiapkan di Cold Storage Muara Baru.'}
                        </p>
                        <div className="mt-2 flex items-center justify-between">
                          <span className="text-[10px] text-slate-400">
                            {locale === 'en' ? 'Just now' : 'Baru saja'}
                          </span>
                          <span className="text-[11px] font-semibold text-ocean-600 group-hover:text-ocean-700">
                            {locale === 'en' ? 'View details →' : 'Lihat pesanan →'}
                          </span>
                        </div>
                      </NextLink>
                    </div>
                  </div>
                )}
              </div>

              {/* Profile Icon Button Only */}
              <div className="relative">
                <button
                  type="button"
                  data-menu="akun"
                  aria-expanded={open === 'akun'}
                  aria-controls="menu-akun"
                  onClick={() => setOpen(open === 'akun' ? null : 'akun')}
                  className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-colors shadow-2xs ${
                    isTransparent
                      ? 'border-white/25 bg-white/10 text-white hover:bg-white/20 backdrop-blur-sm'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                  aria-label={user.company || user.name || (locale === 'en' ? 'Account Menu' : 'Menu Akun')}
                >
                  <UserIcon size={18} className={isTransparent ? 'text-white' : 'text-slate-700'} aria-hidden="true" />
                </button>
                {open === 'akun' && (
                  <div id="menu-akun" className="absolute right-0 top-full z-50 mt-1.5 w-60 rounded-xl border border-slate-200 bg-white p-2 shadow-lg">
                    <div className="px-3 py-2 border-b border-slate-100">
                      <p className="text-xs font-bold text-slate-900 truncate">{user.company || user.name}</p>
                      <p className="text-[11px] text-slate-500 truncate">{user.name}</p>
                    </div>
                    <div className="py-1">
                      {accountLinks.map((l) => (
                        <NextLink key={l.href} href={l.href} className={menuItemClass}>
                          {l.label}
                        </NextLink>
                      ))}
                    </div>
                    <div className="my-1 border-t border-slate-100" />
                    <form action={signOutAction}>
                      <input type="hidden" name="locale" value={locale} />
                      <button type="submit" className={`${menuItemClass} flex w-full items-center gap-2 text-left text-red-600 hover:bg-red-50 hover:text-red-700`}>
                        <LogOutIcon size={16} aria-hidden="true" />
                        {tc('logout')}
                      </button>
                    </form>
                  </div>
                )}
              </div>
            </div>
          </>
        ) : (
          /* ========================================================
             2. HEADER PENGUNJUNG PUBLIK (NON-LOGIN / GUEST)
             ======================================================== */
          <>
            <NextLink href={p('/perusahaan')} prefetch={true} className="inline-flex min-h-11 shrink-0 items-center" aria-label="FisheryTrade">
              <img
                src="/logo-tulisan.png"
                alt="FisheryTrade"
                className={`h-8 w-auto transition-opacity duration-200 ${isTransparent ? 'brightness-0 invert' : ''}`}
              />
            </NextLink>

            <nav aria-label={t('mainLabel')} className="hidden flex-1 items-center gap-1 lg:flex">
              <NextLink
                href={p('/beranda')}
                prefetch={true}
                aria-current={isActive('/beranda') ? 'page' : undefined}
                className={navLinkClass(isActive('/beranda'))}
              >
                {locale === 'en' ? 'Storefront' : 'Etalase'}
              </NextLink>

              {simpleLinks.map((l) => (
                <NextLink
                  key={l.path}
                  href={p(l.path)}
                  prefetch={true}
                  aria-current={isActive(l.path) ? 'page' : undefined}
                  className={navLinkClass(isActive(l.path))}
                >
                  {l.label}
                </NextLink>
              ))}

              {dropdown('panduan', t('resources'), isActive('/alat') || isActive('/faq'), (
                <>
                  {resourceLinks.map((l) => (
                    <NextLink key={l.href} href={l.href} className={menuItemClass}>
                      <span className="block font-medium">{l.label}</span>
                      {l.desc && <span className="block text-xs text-slate-500">{l.desc}</span>}
                    </NextLink>
                  ))}
                </>
              ))}

              <NextLink
                href={p('/tentang')}
                prefetch={true}
                aria-current={isActive('/tentang') ? 'page' : undefined}
                className={navLinkClass(isActive('/tentang'))}
              >
                {t('about')}
              </NextLink>
            </nav>

            <div className="ml-auto flex items-center gap-2">
              <div className="hidden sm:block">{languageSwitch()}</div>

              <NextLink
                href={p('/draft')}
                className={`relative hidden lg:inline-flex h-10 w-10 items-center justify-center rounded-lg border transition-colors shadow-2xs ${
                  isTransparent
                    ? 'border-white/25 bg-white/10 text-white hover:bg-white/20 backdrop-blur-sm'
                    : 'border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
                aria-label={locale === 'en' ? 'Purchase Draft' : 'Draft Penawaran'}
              >
                <ShoppingCartIcon size={18} aria-hidden="true" />
                {draftCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-emerald-600 px-1 text-[9px] font-black text-white ring-2 ring-white animate-in zoom-in-75">
                    {draftCount > 99 ? '99+' : draftCount}
                  </span>
                )}
              </NextLink>

              <NextLink
                href={p('/produk')}
                className={`inline-flex h-11 w-11 items-center justify-center rounded-md lg:hidden transition-colors ${
                  isTransparent ? 'text-white hover:bg-white/10' : 'text-slate-700 hover:bg-slate-100'
                }`}
                aria-label={t('search')}
              >
                <SearchIcon size={20} aria-hidden="true" />
              </NextLink>

              <div className="hidden items-center gap-2 lg:flex">
                <NextLink
                  href={p('/masuk')}
                  className={`inline-flex min-h-11 items-center px-3 text-sm font-medium transition-colors ${
                    isTransparent ? 'text-white/90 hover:text-white' : 'text-slate-800 hover:text-slate-950'
                  }`}
                >
                  {tc('login')}
                </NextLink>
                <NextLink
                  href={p('/daftar')}
                  className="inline-flex min-h-11 items-center rounded-lg bg-ocean-600 px-4 text-sm font-semibold text-white shadow-sm hover:bg-ocean-700 transition-colors"
                >
                  {tc('registerBuyer')}
                </NextLink>
              </div>

              <NextLink
                href={p('/masuk')}
                className={`inline-flex min-h-11 items-center px-2 text-sm font-medium lg:hidden transition-colors ${
                  isTransparent ? 'text-white/90 hover:text-white' : 'text-slate-800'
                }`}
              >
                {tc('login')}
              </NextLink>

              <Dialog open={sheetOpen} onOpenChange={setSheetOpen}>
                <DialogTrigger asChild>
                  <button
                    type="button"
                    className={`inline-flex h-11 w-11 items-center justify-center rounded-md lg:hidden transition-colors ${
                      isTransparent ? 'text-white hover:bg-white/10' : 'text-slate-800 hover:bg-slate-100'
                    }`}
                    aria-label={t('menu')}
                  >
                    <MenuIcon size={22} aria-hidden="true" />
                  </button>
                </DialogTrigger>
                <DialogContent
                  aria-describedby={undefined}
                  closeLabel={t('closeMenu')}
                  className="left-auto right-0 top-0 inset-y-0 flex h-dvh max-h-dvh w-full max-w-sm translate-x-0 translate-y-0 flex-col gap-0 overflow-y-auto rounded-none p-0 pb-[env(safe-area-inset-bottom)] data-[state=closed]:zoom-out-100 data-[state=open]:zoom-in-100"
                >
                  <div className="flex h-16 items-center border-b border-slate-200 px-4">
                    <DialogTitle className="text-base">{t('mainLabel')}</DialogTitle>
                  </div>
                  <nav aria-label={t('mainLabel')} className="flex-1 px-2 py-3">
                    <NextLink
                      href={p('/beranda')}
                      aria-current={isActive('/beranda') ? 'page' : undefined}
                      className={`${menuItemClass} ${isActive('/beranda') ? 'font-semibold text-ocean-700 bg-ocean-50' : ''}`}
                    >
                      {locale === 'en' ? 'Storefront' : 'Etalase'}
                    </NextLink>
                    {simpleLinks.map((l) => (
                      <NextLink
                        key={l.path}
                        href={p(l.path)}
                        aria-current={isActive(l.path) ? 'page' : undefined}
                        className={`${menuItemClass} ${isActive(l.path) ? 'font-semibold text-ocean-700 bg-ocean-50' : ''}`}
                      >
                        {l.label}
                      </NextLink>
                    ))}
                    <p className="px-3 pb-1 pt-4 text-xs font-medium text-slate-500">{t('resources')}</p>
                    {resourceLinks.map((l) => (
                      <NextLink key={l.href} href={l.href} className={menuItemClass}>
                        {l.label}
                      </NextLink>
                    ))}
                    <NextLink href={p('/tentang')} className={menuItemClass}>
                      {t('about')}
                    </NextLink>
                    <NextLink href={p('/kontak')} className={menuItemClass}>
                      {t('contact')}
                    </NextLink>
                  </nav>
                  <div className="space-y-3 border-t border-slate-200 p-4">
                    {languageSwitch(true)}
                    <NextLink
                      href={p('/daftar')}
                      className="inline-flex min-h-11 w-full items-center justify-center rounded-md bg-ocean-600 text-sm font-semibold text-white hover:bg-ocean-700"
                    >
                      {tc('registerBuyer')}
                    </NextLink>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </>
        )}
      </div>
    </header>
  );
}