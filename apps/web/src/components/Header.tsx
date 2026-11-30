'use client';
 
import React, { useEffect, useRef, useState } from 'react';
import NextLink from 'next/link';
import { useTranslations } from 'next-intl';
import { Link as LocaleLink, usePathname } from '../i18n/routing';
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '@fisherytrade/ui';
import { ChevronDownIcon, LogOutIcon, MenuIcon, SearchIcon, UserIcon, BellIcon, ShoppingCartIcon } from '@fisherytrade/ui/icons';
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
    <svg viewBox="0 0 24 24" className={`rounded-full overflow-hidden shrink-0 shadow-sm border border-slate-200/80 ${className}`} aria-hidden="true">
      <rect width="24" height="12" fill="#E11D48" />
      <rect y="12" width="24" height="12" fill="#FFFFFF" />
    </svg>
  );
}

function UKFlag({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`rounded-full overflow-hidden shrink-0 shadow-sm border border-slate-200/80 ${className}`} aria-hidden="true">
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

  const companyLinks: MenuLink[] = [
    {
      href: p('/perusahaan'),
      label: t('about'),
      desc: t('aboutDesc'),
    },
    {
      href: p('/perusahaan#vision-mission'),
      label: t('visionMission'),
      desc: t('visionMissionDesc'),
    },
    {
      href: p('/mutu'),
      label: t('quality'),
      desc: t('qualityDesc'),
    },
    {
      href: p('/perusahaan#our-commitment'),
      label: t('ourCommitment'),
      desc: t('ourCommitmentDesc'),
    },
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
  const dropdown = (id: string, label: string, active: boolean, children: React.ReactNode, menuWidth = 'w-72') => (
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
          className={`transition-transform duration-200 ${open === id ? 'rotate-180' : ''} ${
            isTransparent ? 'text-slate-300' : 'text-slate-400'
          }`}
        />
      </button>
      {open === id && (
        <div
          id={`menu-${id}`}
          className={`absolute left-0 top-full z-50 mt-1 ${menuWidth} rounded-xl border border-slate-200 bg-white p-2 shadow-xl text-slate-800 animate-in fade-in zoom-in-95 duration-100`}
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
          className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-colors shadow-sm ${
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

              {/* Kanan: Tombol Pesanan */}
              <NextLink
                href={p('/akun/pesanan')}
                className={`relative inline-flex h-10 w-10 items-center justify-center rounded-full transition-colors ${
                  isTransparent
                    ? 'text-white hover:bg-white/10 active:bg-white/20'
                    : 'text-slate-700 hover:bg-slate-100 active:bg-slate-200'
                }`}
                aria-label={t('orders')}
              >
                <BellIcon size={20} aria-hidden="true" />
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
                className={`relative inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-colors shadow-sm ${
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

              {/* Tombol Pesanan */}
              <NextLink
                href={p('/akun/pesanan')}
                className={`relative inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-colors shadow-sm ${
                  isTransparent
                    ? 'border-white/25 bg-white/10 text-white hover:bg-white/20 backdrop-blur-sm'
                    : 'border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
                aria-label={t('orders')}
              >
                <BellIcon size={18} aria-hidden="true" />
              </NextLink>

              {/* Profile Icon Button Only */}
              <div className="relative">
                <button
                  type="button"
                  data-menu="akun"
                  aria-expanded={open === 'akun'}
                  aria-controls="menu-akun"
                  onClick={() => setOpen(open === 'akun' ? null : 'akun')}
                  className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-colors shadow-sm ${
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
              {/* 1. Company Dropdown */}
              {dropdown(
                'company',
                t('company'),
                isActive('/perusahaan') || isActive('/tentang') || isActive('/mutu'),
                <div className="space-y-1">
                  {companyLinks.map((item) => (
                    <NextLink
                      key={item.href}
                      href={item.href}
                      onClick={() => setOpen(null)}
                      className="group block rounded-xl px-3.5 py-2.5 transition-colors hover:bg-ocean-50 focus-visible:bg-ocean-50"
                    >
                      <span className="block text-sm font-semibold text-slate-900 group-hover:text-ocean-700 transition-colors">
                        {item.label}
                      </span>
                      {item.desc && (
                        <span className="mt-0.5 block text-xs text-slate-500 group-hover:text-slate-600 transition-colors">
                          {item.desc}
                        </span>
                      )}
                    </NextLink>
                  ))}
                </div>,
                'w-80'
              )}

              {/* 2. Products */}
              <NextLink
                href={p('/produk')}
                className={navLinkClass(isActive('/produk') || isActive('/beranda'))}
              >
                {t('catalog')}
              </NextLink>

              {/* 3. Operations */}
              <NextLink
                href={p('/perusahaan#our-journey')}
                className={navLinkClass(isActive('/gudang'))}
              >
                {t('operations')}
              </NextLink>

              {/* 4. How to Buy */}
              <NextLink
                href={p('/cara-membeli')}
                className={navLinkClass(isActive('/cara-membeli'))}
              >
                {t('howToBuy')}
              </NextLink>

              {/* 5. Contact */}
              <NextLink
                href={p('/kontak')}
                className={navLinkClass(isActive('/kontak'))}
              >
                {t('contact')}
              </NextLink>
            </nav>

            <div className="ml-auto flex items-center gap-2">
              <div className="hidden sm:block">{languageSwitch()}</div>

              <NextLink
                href={p('/draft')}
                className={`relative hidden lg:inline-flex h-10 w-10 items-center justify-center rounded-lg border transition-colors shadow-sm ${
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
                    {/* 1. Company Group */}
                    <div className="pb-2 mb-2 border-b border-slate-100">
                      <p className="px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-ocean-700">
                        {t('company')}
                      </p>
                      <div className="space-y-0.5">
                        {companyLinks.map((item) => (
                          <NextLink
                            key={item.href}
                            href={item.href}
                            onClick={() => setSheetOpen(false)}
                            className="block rounded-lg px-3 py-2 transition-colors hover:bg-ocean-50 text-slate-800"
                          >
                            <span className="block text-sm font-semibold text-slate-900">{item.label}</span>
                            {item.desc && <span className="block text-xs text-slate-500">{item.desc}</span>}
                          </NextLink>
                        ))}
                      </div>
                    </div>

                    {/* 2. Products */}
                    <NextLink
                      href={p('/produk')}
                      onClick={() => setSheetOpen(false)}
                      className={`${menuItemClass} font-semibold ${isActive('/produk') || isActive('/beranda') ? 'text-ocean-700 bg-ocean-50' : ''}`}
                    >
                      {t('catalog')}
                    </NextLink>

                    {/* 3. Operations */}
                    <NextLink
                      href={p('/perusahaan#our-journey')}
                      onClick={() => setSheetOpen(false)}
                      className={`${menuItemClass} font-semibold`}
                    >
                      {t('operations')}
                    </NextLink>

                    {/* 4. How to Buy */}
                    <NextLink
                      href={p('/cara-membeli')}
                      onClick={() => setSheetOpen(false)}
                      className={`${menuItemClass} font-semibold ${isActive('/cara-membeli') ? 'text-ocean-700 bg-ocean-50' : ''}`}
                    >
                      {t('howToBuy')}
                    </NextLink>

                    {/* 5. Contact */}
                    <NextLink
                      href={p('/kontak')}
                      onClick={() => setSheetOpen(false)}
                      className={`${menuItemClass} font-semibold ${isActive('/kontak') ? 'text-ocean-700 bg-ocean-50' : ''}`}
                    >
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