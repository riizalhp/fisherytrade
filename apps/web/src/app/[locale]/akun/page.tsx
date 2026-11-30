import React from 'react';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { asLocale, href } from '../../../lib/site';
import { formatDateTime, formatIdr } from '../../../lib/format';
import { getAuthedApi, getCurrentAccount } from '../../../trpc/server';
import { requireUser } from '../../../server/require-user';
import { Notice } from '../../../components/PageShell';
import {
  PackageIcon,
  FileTextIcon,
  WarehouseIcon,
  UserIcon,
  ChevronRightIcon,
  ShieldCheckIcon,
  AlertCircleIcon,
} from '@fisherytrade/ui/icons';

const ACTIVE_ORDER = ['DRAFT', 'AWAITING_PAYMENT', 'PAID', 'PREPARING', 'SHIPPED'];

export default async function AccountOverviewPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const loc = asLocale(locale);
  const session = await requireUser(loc, href(loc, '/akun'));
  const isEn = loc === 'en';

  const loadAccountData = async () => {
    try {
      const caller = await getAuthedApi();
      const [conversations, orders, me] = await Promise.all([
        caller.conversation.list(),
        caller.order.list(),
        getCurrentAccount(),
      ]);
      return { conversations, orders, me };
    } catch (error) {
      console.error('Gagal memuat ringkasan akun:', error);
      return null;
    }
  };

  const [t, tc, data] = await Promise.all([
    getTranslations({ locale: loc, namespace: 'Account' }),
    getTranslations({ locale: loc, namespace: 'Common' }),
    loadAccountData(),
  ]);

  if (!data) return <Notice tone="warning">{tc('loadError')}</Notice>;

  const company = data.me?.company ?? null;
  const companyName = company?.name ?? null;
  const activeOrders = data.orders.filter((o) => ACTIVE_ORDER.includes(o.status));
  const unpaid = data.orders.filter(
    (o): o is (typeof data.orders)[number] & { invoice: NonNullable<(typeof data.orders)[number]['invoice']> } =>
      o.invoice?.status === 'UNPAID'
  );
  const openConversations = data.conversations.filter((c) => c.status === 'OPEN');

  const next: Array<{ label: string; href: string; type: 'invoice' | 'profile'; amount?: number }> = [
    ...unpaid.map((o) => ({
      type: 'invoice' as const,
      label: t('nextUnpaid', { number: o.invoice.invoiceNumber }),
      href: href(loc, `/akun/invoice/${o.invoice.id}`),
      amount: o.invoice.totalAmount,
    })),
    ...(!companyName
      ? [
          {
            type: 'profile' as const,
            label: t('nextCompany'),
            href: href(loc, '/akun/profil'),
          },
        ]
      : []),
  ];

  const initial = (companyName || session.user.name || 'B').trim().charAt(0).toUpperCase();

  const getOrderStatusBadge = (status: string) => {
    switch (status) {
      case 'PAID':
      case 'COMPLETED':
        return 'bg-emerald-50 text-emerald-800 border-emerald-200';
      case 'AWAITING_PAYMENT':
      case 'DRAFT':
        return 'bg-amber-50 text-amber-800 border-amber-200';
      case 'PREPARING':
      case 'SHIPPED':
        return 'bg-ocean-50 text-ocean-800 border-ocean-200';
      case 'CANCELLED':
        return 'bg-red-50 text-red-800 border-red-200';
      default:
        return 'bg-slate-50 text-slate-700 border-slate-200';
    }
  };

  return (
    <div className="space-y-4 sm:space-y-6 w-full min-w-0 max-w-full">
      {/* 1. Buyer Profile & Verification Header Card */}
      <section
        aria-label={isEn ? 'Buyer Profile' : 'Profil Pembeli'}
        className="rounded-xl sm:rounded-2xl border border-slate-200/90 bg-gradient-to-b from-ocean-50/40 via-white to-slate-50/50 p-3.5 sm:p-5 shadow-2xs w-full min-w-0"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between w-full min-w-0">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div className="flex h-11 w-11 sm:h-13 sm:w-13 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-ocean-600 to-ocean-800 text-white font-black text-lg shadow-xs ring-2 ring-ocean-100">
              {initial}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <h1 className="text-base sm:text-2xl font-bold text-slate-900 tracking-tight truncate">
                  {t('hello', { name: session.user.name || session.user.email })}
                </h1>
                {companyName ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] sm:text-xs font-semibold text-emerald-800 shadow-2xs shrink-0">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" aria-hidden="true" />
                    <span>{t('verifiedBuyer')}</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] sm:text-xs font-semibold text-amber-800 shadow-2xs shrink-0">
                    <span className="h-1.5 w-1.5 rounded-full bg-amber-500" aria-hidden="true" />
                    <span>{t('unverifiedBuyer')}</span>
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-xs sm:text-sm font-medium text-slate-600 truncate">
                {companyName ? companyName : session.user.email}
              </p>
            </div>
          </div>

          <div className="pt-2 sm:pt-0 border-t border-slate-100 sm:border-t-0 shrink-0">
            <Link
              href={href(loc, '/akun/profil')}
              className="inline-flex min-h-10 w-full sm:w-auto items-center justify-between sm:justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-ocean-700 hover:border-ocean-300 transition-all shadow-2xs active:scale-[0.98]"
            >
              <span className="inline-flex items-center gap-1.5">
                <UserIcon size={14} className="text-slate-500" aria-hidden="true" />
                <span>{t('companyTitle')}</span>
              </span>
              <ChevronRightIcon size={14} className="text-slate-400" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* 2. Urgent Attention Section (Follow-up Tasks) */}
      <section aria-labelledby="tindak-lanjut" className="w-full min-w-0">
        {next.length > 0 ? (
          <div className="rounded-xl sm:rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50/80 to-amber-100/40 p-3.5 sm:p-5 shadow-2xs w-full min-w-0">
            <div className="flex items-center gap-2 mb-2.5">
              <AlertCircleIcon size={16} className="text-amber-700 shrink-0" aria-hidden="true" />
              <h2 id="tindak-lanjut" className="text-xs sm:text-sm font-bold text-amber-950">
                {t('nextTitle')} ({next.length})
              </h2>
            </div>
            <ul className="space-y-2">
              {next.map((n) => (
                <li key={n.href + n.label}>
                  <Link
                    href={n.href}
                    className="flex min-h-11 items-center justify-between gap-2 rounded-xl border border-amber-200/90 bg-white px-3 py-2 text-xs sm:text-sm font-semibold text-slate-900 shadow-2xs hover:bg-amber-50/50 hover:border-amber-300 transition-all active:scale-[0.98]"
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-800">
                        {n.type === 'invoice' ? <FileTextIcon size={14} /> : <UserIcon size={14} />}
                      </span>
                      <span className="truncate">{n.label}</span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {n.amount && (
                        <span className="text-xs font-bold text-amber-900 tabular-nums">
                          {formatIdr(n.amount, loc)}
                        </span>
                      )}
                      <ChevronRightIcon size={14} className="text-slate-400" aria-hidden="true" />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <div className="rounded-xl sm:rounded-2xl border border-emerald-200/90 bg-emerald-50/40 p-3.5 sm:p-4 flex items-center gap-3 shadow-2xs w-full min-w-0">
            <div className="flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
              <ShieldCheckIcon size={18} aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <h2 id="tindak-lanjut" className="text-xs sm:text-sm font-bold text-emerald-950 leading-tight">
                {t('allClearTitle')}
              </h2>
              <p className="text-[11px] sm:text-xs text-emerald-800/90 mt-0.5 leading-snug">
                {t('allClearDesc')}
              </p>
            </div>
          </div>
        )}
      </section>

      {/* 3. Core B2B Operational Metric Bento Cards */}
      <section aria-label={isEn ? 'Account Statistics' : 'Statistik Akun'} className="w-full min-w-0">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-4 w-full min-w-0">
          {/* Card 1: Active Orders */}
          <Link
            href={href(loc, '/akun/pesanan')}
            className="group flex items-center justify-between sm:flex-col sm:justify-between sm:items-stretch rounded-xl sm:rounded-2xl border border-slate-200/90 bg-white p-3 sm:p-5 shadow-2xs hover:border-ocean-300 hover:shadow-xs transition-all active:scale-[0.98] min-h-[58px] sm:min-h-[120px] w-full min-w-0"
          >
            <div className="flex items-center gap-2.5 min-w-0 flex-1 sm:justify-between sm:w-full">
              <div className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-lg sm:rounded-xl bg-ocean-50 text-ocean-700 border border-ocean-100 group-hover:bg-ocean-100 transition-colors">
                <PackageIcon size={18} className="sm:w-5 sm:h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1 sm:hidden">
                <span className="block text-xs font-bold text-slate-800 leading-tight truncate">
                  {t('summaryOrders')}
                </span>
                <span className="text-[10px] text-slate-500 block mt-0.5 truncate">
                  {activeOrders.length > 0
                    ? `${activeOrders.length} dalam proses`
                    : 'Belum ada pesanan aktif'}
                </span>
              </div>
              <ChevronRightIcon size={16} className="text-slate-300 group-hover:text-ocean-600 transition-colors hidden sm:block" aria-hidden="true" />
            </div>

            <div className="flex items-center gap-2 sm:block sm:mt-4 shrink-0 pl-2 sm:pl-0">
              <span className="block text-xl sm:text-3xl font-extrabold tabular-nums text-slate-900 leading-none">
                {activeOrders.length}
              </span>
              <ChevronRightIcon size={14} className="text-slate-400 group-hover:text-ocean-600 transition-colors sm:hidden" aria-hidden="true" />

              <div className="hidden sm:block">
                <span className="mt-1.5 block text-sm font-semibold text-slate-700 leading-tight">
                  {t('summaryOrders')}
                </span>
                <span className="text-[11px] text-slate-500 block mt-0.5 truncate">
                  {activeOrders.length > 0
                    ? isEn
                      ? 'Orders in fulfillment'
                      : 'Pesanan dalam proses logistik'
                    : isEn
                    ? 'No active orders'
                    : 'Belum ada pesanan berjalan'}
                </span>
              </div>
            </div>
          </Link>

          {/* Card 2: Unpaid Invoices */}
          <Link
            href={href(loc, '/akun/invoice')}
            className="group flex items-center justify-between sm:flex-col sm:justify-between sm:items-stretch rounded-xl sm:rounded-2xl border border-slate-200/90 bg-white p-3 sm:p-5 shadow-2xs hover:border-ocean-300 hover:shadow-xs transition-all active:scale-[0.98] min-h-[58px] sm:min-h-[120px] w-full min-w-0"
          >
            <div className="flex items-center gap-2.5 min-w-0 flex-1 sm:justify-between sm:w-full">
              <div
                className={`flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-lg sm:rounded-xl border transition-colors ${
                  unpaid.length > 0
                    ? 'bg-amber-50 text-amber-700 border-amber-200 group-hover:bg-amber-100'
                    : 'bg-slate-50 text-slate-600 border-slate-100 group-hover:bg-slate-100'
                }`}
              >
                <FileTextIcon size={18} className="sm:w-5 sm:h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1 sm:hidden">
                <span className="block text-xs font-bold text-slate-800 leading-tight truncate">
                  {t('summaryUnpaid')}
                </span>
                <span className="text-[10px] text-slate-500 block mt-0.5 truncate">
                  {unpaid.length > 0
                    ? isEn
                      ? 'Settlement required'
                      : 'Perlu pelunasan tagihan'
                    : isEn
                    ? 'All invoices settled'
                    : 'Semua tagihan lunas'}
                </span>
              </div>
              <ChevronRightIcon size={16} className="text-slate-300 group-hover:text-ocean-600 transition-colors hidden sm:block" aria-hidden="true" />
            </div>

            <div className="flex items-center gap-2 sm:block sm:mt-4 shrink-0 pl-2 sm:pl-0">
              <span
                className={`block text-xl sm:text-3xl font-extrabold tabular-nums leading-none ${
                  unpaid.length > 0 ? 'text-amber-700' : 'text-slate-900'
                }`}
              >
                {unpaid.length}
              </span>
              <ChevronRightIcon size={14} className="text-slate-400 group-hover:text-ocean-600 transition-colors sm:hidden" aria-hidden="true" />

              <div className="hidden sm:block">
                <span className="mt-1.5 block text-sm font-semibold text-slate-700 leading-tight">
                  {t('summaryUnpaid')}
                </span>
                <span className="text-[11px] text-slate-500 block mt-0.5 truncate">
                  {unpaid.length > 0
                    ? isEn
                      ? 'Settlement required'
                      : 'Perlu pelunasan tagihan'
                    : isEn
                    ? 'All invoices settled'
                    : 'Semua tagihan lunas'}
                </span>
              </div>
            </div>
          </Link>

          {/* Card 3: Active Negotiations */}
          <Link
            href={href(loc, '/akun/negosiasi')}
            className="group flex items-center justify-between sm:flex-col sm:justify-between sm:items-stretch rounded-xl sm:rounded-2xl border border-slate-200/90 bg-white p-3 sm:p-5 shadow-2xs hover:border-ocean-300 hover:shadow-xs transition-all active:scale-[0.98] min-h-[58px] sm:min-h-[120px] w-full min-w-0"
          >
            <div className="flex items-center gap-2.5 min-w-0 flex-1 sm:justify-between sm:w-full">
              <div className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-lg sm:rounded-xl bg-sky-50 text-sky-700 border border-sky-100 group-hover:bg-sky-100 transition-colors">
                <WarehouseIcon size={18} className="sm:w-5 sm:h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1 sm:hidden">
                <span className="block text-xs font-bold text-slate-800 leading-tight truncate">
                  {t('summaryNegotiations')}
                </span>
                <span className="text-[10px] text-slate-500 block mt-0.5 truncate">
                  {openConversations.length > 0
                    ? `${openConversations.length} diskusi aktif`
                    : 'Belum ada negosiasi terbuka'}
                </span>
              </div>
              <ChevronRightIcon size={16} className="text-slate-300 group-hover:text-ocean-600 transition-colors hidden sm:block" aria-hidden="true" />
            </div>

            <div className="flex items-center gap-2 sm:block sm:mt-4 shrink-0 pl-2 sm:pl-0">
              <span className="block text-xl sm:text-3xl font-extrabold tabular-nums text-slate-900 leading-none">
                {openConversations.length}
              </span>
              <ChevronRightIcon size={14} className="text-slate-400 group-hover:text-ocean-600 transition-colors sm:hidden" aria-hidden="true" />

              <div className="hidden sm:block">
                <span className="mt-1.5 block text-sm font-semibold text-slate-700 leading-tight">
                  {t('summaryNegotiations')}
                </span>
                <span className="text-[11px] text-slate-500 block mt-0.5 truncate">
                  {openConversations.length > 0
                    ? isEn
                      ? 'Price inquiries'
                      : 'Diskusi harga & stok'
                    : isEn
                    ? 'No active inquiries'
                    : 'Belum ada negosiasi terbuka'}
                </span>
              </div>
            </div>
          </Link>
        </div>
      </section>

      {/* 4. Quick Procurement Shortcuts */}
      <section aria-labelledby="aksi-cepat" className="w-full min-w-0">
        <h2 id="aksi-cepat" className="text-xs sm:text-sm font-bold text-slate-900 mb-2.5">
          {t('quickActions')}
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3 w-full min-w-0">
          <Link
            href={href(loc, '/produk')}
            className="flex flex-col justify-between rounded-xl sm:rounded-2xl border border-slate-200/90 bg-white p-3 sm:p-4 shadow-2xs hover:border-ocean-300 hover:bg-ocean-50/20 transition-all min-h-[84px] active:scale-[0.98] w-full min-w-0"
          >
            <div className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-lg sm:rounded-xl bg-ocean-50 text-ocean-700 border border-ocean-100">
              <PackageIcon size={16} aria-hidden="true" />
            </div>
            <div className="mt-2.5 min-w-0">
              <p className="text-xs sm:text-sm font-bold text-slate-900 leading-tight truncate">
                {t('catalogAction')}
              </p>
              <p className="text-[10px] sm:text-[11px] text-slate-500 mt-0.5 hidden sm:block truncate">
                {t('catalogActionDesc')}
              </p>
            </div>
          </Link>

          <Link
            href={href(loc, '/alat/kalkulator-kontainer')}
            className="flex flex-col justify-between rounded-xl sm:rounded-2xl border border-slate-200/90 bg-white p-3 sm:p-4 shadow-2xs hover:border-ocean-300 hover:bg-ocean-50/20 transition-all min-h-[84px] active:scale-[0.98] w-full min-w-0"
          >
            <div className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-lg sm:rounded-xl bg-sky-50 text-sky-700 border border-sky-100">
              <WarehouseIcon size={16} aria-hidden="true" />
            </div>
            <div className="mt-2.5 min-w-0">
              <p className="text-xs sm:text-sm font-bold text-slate-900 leading-tight truncate">
                {t('calculatorAction')}
              </p>
              <p className="text-[10px] sm:text-[11px] text-slate-500 mt-0.5 hidden sm:block truncate">
                {t('calculatorActionDesc')}
              </p>
            </div>
          </Link>

          <Link
            href={href(loc, '/akun/invoice')}
            className="flex flex-col justify-between rounded-xl sm:rounded-2xl border border-slate-200/90 bg-white p-3 sm:p-4 shadow-2xs hover:border-ocean-300 hover:bg-ocean-50/20 transition-all min-h-[84px] active:scale-[0.98] w-full min-w-0"
          >
            <div className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-lg sm:rounded-xl bg-amber-50 text-amber-700 border border-amber-100">
              <FileTextIcon size={16} aria-hidden="true" />
            </div>
            <div className="mt-2.5 min-w-0">
              <p className="text-xs sm:text-sm font-bold text-slate-900 leading-tight truncate">
                {t('invoicesAction')}
              </p>
              <p className="text-[10px] sm:text-[11px] text-slate-500 mt-0.5 hidden sm:block truncate">
                {t('invoicesActionDesc')}
              </p>
            </div>
          </Link>

          <Link
            href={href(loc, '/akun/profil')}
            className="flex flex-col justify-between rounded-xl sm:rounded-2xl border border-slate-200/90 bg-white p-3 sm:p-4 shadow-2xs hover:border-ocean-300 hover:bg-ocean-50/20 transition-all min-h-[84px] active:scale-[0.98] w-full min-w-0"
          >
            <div className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-lg sm:rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-100">
              <UserIcon size={16} aria-hidden="true" />
            </div>
            <div className="mt-2.5 min-w-0">
              <p className="text-xs sm:text-sm font-bold text-slate-900 leading-tight truncate">
                {t('profileAction')}
              </p>
              <p className="text-[10px] sm:text-[11px] text-slate-500 mt-0.5 hidden sm:block truncate">
                {t('profileActionDesc')}
              </p>
            </div>
          </Link>
        </div>
      </section>

      {/* 5. Recent Operational Activity OR Procurement Onboarding Guide */}
      {data.orders.length > 0 ? (
        <section aria-labelledby="pesanan-terkini" className="space-y-2.5 w-full min-w-0">
          <div className="flex items-center justify-between">
            <h2 id="pesanan-terkini" className="text-xs sm:text-sm font-bold text-slate-900">
              {t('recentOrders')}
            </h2>
            <Link
              href={href(loc, '/akun/pesanan')}
              className="text-xs font-semibold text-ocean-700 hover:text-ocean-800 transition-colors inline-flex min-h-10 items-center"
            >
              {t('viewAll')} →
            </Link>
          </div>
          <div className="space-y-2">
            {data.orders.slice(0, 3).map((o) => (
              <Link
                key={o.id}
                href={href(loc, `/akun/pesanan/${o.id}`)}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-xl sm:rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-2xs hover:border-slate-300 transition-all active:scale-[0.98] w-full min-w-0"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-xs sm:text-sm text-slate-900 truncate">
                      {o.orderNumber}
                    </span>
                    <span
                      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] sm:text-[11px] font-semibold shrink-0 ${getOrderStatusBadge(
                        o.status
                      )}`}
                    >
                      {t(`order${o.status}`)}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {formatDateTime(o.lockedAt, loc)}
                  </p>
                </div>
                <div className="flex items-center justify-between sm:justify-end gap-3 pt-2 sm:pt-0 border-t border-slate-100 sm:border-t-0 shrink-0">
                  <span className="text-xs sm:text-sm font-bold text-slate-900 tabular-nums">
                    {formatIdr(o.totalAmount, loc)}
                  </span>
                  <ChevronRightIcon size={14} className="text-slate-400" aria-hidden="true" />
                </div>
              </Link>
            ))}
          </div>
        </section>
      ) : (
        /* Procurement Onboarding Step Guide when no orders yet */
        <section
          aria-labelledby="panduan-pengadaan"
          className="rounded-xl sm:rounded-2xl border border-slate-200/90 bg-white p-3.5 sm:p-5 shadow-2xs space-y-3.5 sm:space-y-4 w-full min-w-0"
        >
          <div>
            <h2 id="panduan-pengadaan" className="text-xs sm:text-sm font-bold text-slate-900">
              {t('onboardingTitle')}
            </h2>
            <p className="mt-0.5 text-[11px] sm:text-xs text-slate-600 leading-relaxed max-w-2xl">
              {t('onboardingDesc')}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-3 w-full min-w-0">
            <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-2.5 sm:p-3 space-y-1">
              <div className="flex items-center gap-2">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-ocean-600 text-[10px] font-bold text-white shrink-0">
                  1
                </span>
                <h3 className="text-xs font-bold text-slate-900">
                  {t('step1Title')}
                </h3>
              </div>
              <p className="text-[11px] text-slate-600 leading-normal pl-7 sm:pl-0 sm:pt-0.5">
                {t('step1Desc')}
              </p>
            </div>

            <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-2.5 sm:p-3 space-y-1">
              <div className="flex items-center gap-2">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-ocean-600 text-[10px] font-bold text-white shrink-0">
                  2
                </span>
                <h3 className="text-xs font-bold text-slate-900">
                  {t('step2Title')}
                </h3>
              </div>
              <p className="text-[11px] text-slate-600 leading-normal pl-7 sm:pl-0 sm:pt-0.5">
                {t('step2Desc')}
              </p>
            </div>

            <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-2.5 sm:p-3 space-y-1">
              <div className="flex items-center gap-2">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-ocean-600 text-[10px] font-bold text-white shrink-0">
                  3
                </span>
                <h3 className="text-xs font-bold text-slate-900">
                  {t('step3Title')}
                </h3>
              </div>
              <p className="text-[11px] text-slate-600 leading-normal pl-7 sm:pl-0 sm:pt-0.5">
                {t('step3Desc')}
              </p>
            </div>
          </div>

          <div className="pt-0.5">
            <Link
              href={href(loc, '/produk')}
              className="inline-flex min-h-11 w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-ocean-600 px-5 text-xs sm:text-sm font-bold text-white shadow-xs hover:bg-ocean-700 transition-all active:scale-[0.98]"
            >
              <PackageIcon size={16} aria-hidden="true" />
              <span>{t('toCatalog')}</span>
            </Link>
          </div>
        </section>
      )}

      {/* 6. Concierge & B2B Buyer Support */}
      <section
        aria-label={isEn ? 'Support and Concierge' : 'Bantuan Layanan'}
        className="rounded-xl sm:rounded-2xl border border-slate-200/90 bg-slate-50/80 p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs w-full min-w-0"
      >
        <div className="space-y-0.5 min-w-0">
          <p className="text-xs sm:text-sm font-bold text-slate-900">
            {t('supportTitle')}
          </p>
          <p className="text-[11px] text-slate-600 leading-relaxed max-w-xl">
            {t('supportDesc')}
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0 w-full sm:w-auto">
          <Link
            href={href(loc, '/faq')}
            className="inline-flex min-h-10 items-center justify-center rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors shadow-2xs active:scale-[0.98]"
          >
            {t('supportFaq')}
          </Link>
          <Link
            href={href(loc, '/kontak')}
            className="inline-flex min-h-10 items-center justify-center rounded-xl bg-ocean-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-ocean-700 transition-colors shadow-2xs active:scale-[0.98]"
          >
            {t('supportContact')}
          </Link>
        </div>
      </section>
    </div>
  );
}
