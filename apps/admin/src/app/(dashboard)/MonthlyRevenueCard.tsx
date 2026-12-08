'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  Badge,
  Button,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@fisherytrade/ui';
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  FileTextIcon,
  EyeIcon,
} from '@fisherytrade/ui/icons';

export interface RevenueOrderItem {
  id: string;
  orderNumber: string;
  status: string;
  totalAmount: number;
  createdAt: Date | string;
  buyer?: {
    name?: string | null;
    email?: string | null;
    company?: {
      name?: string | null;
    } | null;
  } | null;
  invoice?: {
    id?: string;
    invoiceNumber?: string | null;
    status?: string | null;
    amount?: number | null;
    totalAmount?: number | null;
    issuedAt?: Date | string | null;
    paidAt?: Date | string | null;
  } | null;
}

export interface MonthlyRevenueCardProps {
  orders: RevenueOrderItem[];
  initialNowIso: string;
}

type RevenueBucketKey = 'all' | 'paid' | 'pending' | 'draft';
type OrderCategory = 'paid' | 'pending' | 'draft' | 'cancelled';

interface NormalizedOrder {
  id: string;
  orderNumber: string;
  invoiceNumber: string | null;
  status: string;
  category: OrderCategory;
  amount: number;
  buyerLabel: string;
  companyLabel: string | null;
  date: Date;
  monthKey: string; // YYYY-MM (Asia/Jakarta)
  dayOfMonth: number; // 1..31 (Asia/Jakarta)
  dateDisplay: string;
}

interface BucketTotals {
  paid: number;
  paidCount: number;
  pending: number;
  pendingCount: number;
  draft: number;
  draftCount: number;
  totalAll: number;
  totalCount: number;
}

const PAID_STATUSES = new Set(['PAID', 'PREPARING', 'SHIPPED', 'COMPLETED']);
const PENDING_STATUSES = new Set(['AWAITING_PAYMENT']);

const MONTH_NAMES_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

const MONTH_SHORT_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

const jakartaDateFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Jakarta',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

function getJakartaParts(dateInput: Date | string): {
  year: number;
  month: number; // 1..12
  day: number; // 1..31
  monthKey: string;
  dateDisplay: string;
} {
  const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
  const safeDate = Number.isNaN(date.getTime()) ? new Date() : date;
  const formatted = jakartaDateFormatter.format(safeDate); // YYYY-MM-DD
  const [yStr, mStr, dStr] = formatted.split('-');
  const year = Number(yStr);
  const month = Number(mStr);
  const day = Number(dStr);
  return {
    year,
    month,
    day,
    monthKey: `${yStr}-${mStr}`,
    dateDisplay: `${day} ${MONTH_SHORT_ID[month - 1] ?? ''} ${year}`,
  };
}

function shiftMonthKey(monthKey: string, deltaMonths: number): string {
  const [yStr, mStr] = monthKey.split('-');
  const year = Number(yStr);
  const monthIndex = Number(mStr) - 1;
  const d = new Date(Date.UTC(year, monthIndex + deltaMonths, 1));
  const nextY = d.getUTCFullYear();
  const nextM = String(d.getUTCMonth() + 1).padStart(2, '0');
  return `${nextY}-${nextM}`;
}

function compareMonthKeys(a: string, b: string): number {
  return a.localeCompare(b);
}

function formatMonthLabel(monthKey: string, short = false): string {
  const [yStr, mStr] = monthKey.split('-');
  const idx = Number(mStr) - 1;
  const name = short ? MONTH_SHORT_ID[idx] : MONTH_NAMES_ID[idx];
  return `${name ?? mStr} ${yStr}`;
}

function getDaysInMonth(monthKey: string): number {
  const [yStr, mStr] = monthKey.split('-');
  const year = Number(yStr);
  const month = Number(mStr);
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function formatCompactIdr(amount: number): string {
  if (amount <= 0) return 'Rp 0';
  if (amount >= 1_000_000_000) {
    const val = amount / 1_000_000_000;
    return `Rp ${val.toFixed(val >= 10 ? 1 : 2).replace('.', ',')} M`;
  }
  if (amount >= 1_000_000) {
    const val = amount / 1_000_000;
    return `Rp ${val.toFixed(val >= 100 ? 0 : 1).replace('.', ',')} Jt`;
  }
  if (amount >= 1_000) {
    return `Rp ${Math.round(amount / 1_000).toLocaleString('id-ID')} Rb`;
  }
  return `Rp ${amount.toLocaleString('id-ID')}`;
}

function createEmptyTotals(): BucketTotals {
  return {
    paid: 0,
    paidCount: 0,
    pending: 0,
    pendingCount: 0,
    draft: 0,
    draftCount: 0,
    totalAll: 0,
    totalCount: 0,
  };
}

function addOrderToTotals(totals: BucketTotals, order: NormalizedOrder): void {
  if (order.category === 'cancelled') return;
  if (order.category === 'paid') {
    totals.paid += order.amount;
    totals.paidCount += 1;
  } else if (order.category === 'pending') {
    totals.pending += order.amount;
    totals.pendingCount += 1;
  } else if (order.category === 'draft') {
    totals.draft += order.amount;
    totals.draftCount += 1;
  }
  totals.totalAll += order.amount;
  totals.totalCount += 1;
}

function getBucketValue(totals: BucketTotals, filter: RevenueBucketKey): number {
  if (filter === 'paid') return totals.paid;
  if (filter === 'pending') return totals.pending;
  if (filter === 'draft') return totals.draft;
  return totals.totalAll;
}

function getStatusBadgeMeta(status: string): {
  label: string;
  variant: 'success' | 'warning' | 'secondary' | 'outline' | 'destructive';
} {
  switch (status) {
    case 'PAID':
      return { label: 'Lunas', variant: 'success' };
    case 'PREPARING':
      return { label: 'Disiapkan', variant: 'success' };
    case 'SHIPPED':
      return { label: 'Dikirim', variant: 'success' };
    case 'COMPLETED':
      return { label: 'Selesai', variant: 'success' };
    case 'AWAITING_PAYMENT':
      return { label: 'Menunggu Bayar', variant: 'warning' };
    case 'DRAFT':
      return { label: 'Draft', variant: 'secondary' };
    case 'CANCELLED':
      return { label: 'Dibatalkan', variant: 'destructive' };
    default:
      return { label: status, variant: 'outline' };
  }
}

export function MonthlyRevenueCard({
  orders = [],
  initialNowIso,
}: MonthlyRevenueCardProps) {
  const currentMonthKey = useMemo(
    () => getJakartaParts(initialNowIso).monthKey,
    [initialNowIso]
  );

  const [selectedMonthKey, setSelectedMonthKey] = useState<string>(currentMonthKey);
  const [windowMonths, setWindowMonths] = useState<6 | 12>(6);
  const [activeFilter, setActiveFilter] = useState<RevenueBucketKey>('all');
  const [hoveredMonthKey, setHoveredMonthKey] = useState<string | null>(null);

  // State Modal Detail Omset Harian
  const [isDailyModalOpen, setIsDailyModalOpen] = useState(false);
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [hoveredDay, setHoveredDay] = useState<number | null>(null);

  // Normalisasi seluruh order menjadi entri berbasis tanggal efektif (Asia/Jakarta)
  const { normalizedOrders, earliestMonthKey, cancelledCount } = useMemo(() => {
    let earliest = currentMonthKey;
    let cancelled = 0;

    const list: NormalizedOrder[] = orders.map((o) => {
      let category: OrderCategory = 'draft';
      if (o.status === 'CANCELLED') {
        category = 'cancelled';
        cancelled += 1;
      } else if (PAID_STATUSES.has(o.status)) {
        category = 'paid';
      } else if (PENDING_STATUSES.has(o.status)) {
        category = 'pending';
      }

      // Gunakan paidAt untuk yang sudah lunas, issuedAt untuk awaiting payment, fallback createdAt
      const effectiveDateRaw =
        category === 'paid'
          ? o.invoice?.paidAt || o.createdAt
          : category === 'pending'
          ? o.invoice?.issuedAt || o.createdAt
          : o.createdAt;

      const parts = getJakartaParts(effectiveDateRaw);
      if (category !== 'cancelled' && compareMonthKeys(parts.monthKey, earliest) < 0) {
        earliest = parts.monthKey;
      }

      const safeDate =
        effectiveDateRaw instanceof Date
          ? effectiveDateRaw
          : new Date(effectiveDateRaw);

      return {
        id: o.id,
        orderNumber: o.orderNumber,
        invoiceNumber: o.invoice?.invoiceNumber ?? null,
        status: o.status,
        category,
        amount: Number(o.totalAmount) || 0,
        buyerLabel: o.buyer?.name || 'Buyer Perusahaan',
        companyLabel: o.buyer?.company?.name || null,
        date: Number.isNaN(safeDate.getTime()) ? new Date() : safeDate,
        monthKey: parts.monthKey,
        dayOfMonth: parts.day,
        dateDisplay: parts.dateDisplay,
      };
    });

    list.sort((a, b) => b.date.getTime() - a.date.getTime());

    return {
      normalizedOrders: list,
      earliestMonthKey: earliest,
      cancelledCount: cancelled,
    };
  }, [orders, currentMonthKey]);

  // Agregasi per bulan
  const monthlyMap = useMemo(() => {
    const map: Record<string, BucketTotals & { orders: NormalizedOrder[] }> = {};

    normalizedOrders.forEach((order) => {
      if (order.category === 'cancelled') return;
      if (!map[order.monthKey]) {
        map[order.monthKey] = {
          ...createEmptyTotals(),
          orders: [],
        };
      }
      addOrderToTotals(map[order.monthKey], order);
      map[order.monthKey].orders.push(order);
    });

    return map;
  }, [normalizedOrders]);

  // Opsi dropdown bulan: minimal 12 bulan terakhir hingga currentMonthKey, atau lebih jauh jika ada data lama
  const selectableMonths = useMemo(() => {
    const twelveMonthsAgo = shiftMonthKey(currentMonthKey, -11);
    const startMonth =
      compareMonthKeys(earliestMonthKey, twelveMonthsAgo) < 0
        ? earliestMonthKey
        : twelveMonthsAgo;

    const result: string[] = [];
    let cursor = currentMonthKey;
    let guard = 0;
    while (compareMonthKeys(cursor, startMonth) >= 0 && guard < 60) {
      result.push(cursor);
      cursor = shiftMonthKey(cursor, -1);
      guard += 1;
    }
    return result;
  }, [currentMonthKey, earliestMonthKey]);

  // Window bulan untuk bar chart bulanan (selalu memuat selectedMonthKey)
  const chartMonths = useMemo(() => {
    const minWindowStart = shiftMonthKey(currentMonthKey, -(windowMonths - 1));
    let endMonth = currentMonthKey;

    if (compareMonthKeys(selectedMonthKey, minWindowStart) < 0) {
      // Geser window agar bulan lama yang dipilih menjadi ujung kanan atau berada dalam jangkauan
      endMonth = selectedMonthKey;
    }

    const keys: string[] = [];
    for (let i = windowMonths - 1; i >= 0; i -= 1) {
      keys.push(shiftMonthKey(endMonth, -i));
    }

    return keys.map((key) => {
      const data = monthlyMap[key];
      const totals: BucketTotals = data
        ? {
            paid: data.paid,
            paidCount: data.paidCount,
            pending: data.pending,
            pendingCount: data.pendingCount,
            draft: data.draft,
            draftCount: data.draftCount,
            totalAll: data.totalAll,
            totalCount: data.totalCount,
          }
        : createEmptyTotals();

      return {
        monthKey: key,
        shortLabel: formatMonthLabel(key, true),
        fullLabel: formatMonthLabel(key, false),
        totals,
        displayValue: getBucketValue(totals, activeFilter),
      };
    });
  }, [currentMonthKey, selectedMonthKey, windowMonths, monthlyMap, activeFilter]);

  const maxChartMonthValue = useMemo(() => {
    const max = Math.max(...chartMonths.map((m) => m.displayValue), 0);
    return max > 0 ? max : 1;
  }, [chartMonths]);

  // Summary bulan terpilih & perbandingan dengan bulan sebelumnya
  const selectedMonthStats = useMemo(() => {
    const current = monthlyMap[selectedMonthKey] ?? {
      ...createEmptyTotals(),
      orders: [],
    };
    const prevKey = shiftMonthKey(selectedMonthKey, -1);
    const prev = monthlyMap[prevKey] ?? {
      ...createEmptyTotals(),
      orders: [],
    };

    const currentVal = getBucketValue(current, activeFilter);
    const prevVal = getBucketValue(prev, activeFilter);

    let momPercent: number | null = null;
    if (prevVal > 0) {
      momPercent = ((currentVal - prevVal) / prevVal) * 100;
    }

    const realizationRate =
      current.totalAll > 0 ? Math.round((current.paid / current.totalAll) * 100) : 0;

    return {
      ...current,
      prevMonthLabel: formatMonthLabel(prevKey, true),
      prevValue: prevVal,
      momPercent,
      realizationRate,
    };
  }, [monthlyMap, selectedMonthKey, activeFilter]);

  // Agregasi harian untuk Modal Detail Omset Harian pada selectedMonthKey
  const dailyBreakdown = useMemo(() => {
    const daysCount = getDaysInMonth(selectedMonthKey);
    const days = Array.from({ length: daysCount }, (_, idx) => ({
      day: idx + 1,
      totals: createEmptyTotals(),
      orders: [] as NormalizedOrder[],
    }));

    const monthOrders = monthlyMap[selectedMonthKey]?.orders ?? [];
    monthOrders.forEach((o) => {
      const target = days[o.dayOfMonth - 1];
      if (!target) return;
      addOrderToTotals(target.totals, o);
      target.orders.push(o);
    });

    const maxDayVal = Math.max(
      ...days.map((d) => getBucketValue(d.totals, activeFilter)),
      0
    );

    const activeDaysCount = days.filter(
      (d) => getBucketValue(d.totals, activeFilter) > 0
    ).length;

    return {
      days,
      maxDayVal: maxDayVal > 0 ? maxDayVal : 1,
      activeDaysCount,
      monthOrders,
    };
  }, [monthlyMap, selectedMonthKey, activeFilter]);

  const modalFilteredOrders = useMemo(() => {
    let list = dailyBreakdown.monthOrders;
    if (activeFilter !== 'all') {
      list = list.filter((o) => o.category === activeFilter);
    }
    if (selectedDay !== null) {
      list = list.filter((o) => o.dayOfMonth === selectedDay);
    }
    return list;
  }, [dailyBreakdown.monthOrders, activeFilter, selectedDay]);

  const activeHoveredMonth = useMemo(() => {
    const key = hoveredMonthKey ?? selectedMonthKey;
    return chartMonths.find((m) => m.monthKey === key) ?? chartMonths[chartMonths.length - 1];
  }, [hoveredMonthKey, selectedMonthKey, chartMonths]);

  const inspectedDayData = useMemo(() => {
    const targetDay = hoveredDay ?? selectedDay;
    if (targetDay === null) return null;
    return dailyBreakdown.days[targetDay - 1] ?? null;
  }, [hoveredDay, selectedDay, dailyBreakdown.days]);

  const oldestSelectable = selectableMonths[selectableMonths.length - 1] ?? currentMonthKey;
  const canGoPrev = compareMonthKeys(selectedMonthKey, oldestSelectable) > 0;
  const canGoNext = compareMonthKeys(selectedMonthKey, currentMonthKey) < 0;

  function handleSelectMonth(monthKey: string) {
    setSelectedMonthKey(monthKey);
    setSelectedDay(null);
    setHoveredDay(null);
  }

  function handleOpenDailyModal(monthKey?: string) {
    if (monthKey && monthKey !== selectedMonthKey) {
      setSelectedMonthKey(monthKey);
    }
    setSelectedDay(null);
    setHoveredDay(null);
    setIsDailyModalOpen(true);
  }

  return (
    <>
      <Card className="overflow-hidden border-slate-200 shadow-xs bg-white">
        {/* Card Header: Judul + Kontrol Navigasi Bulan & Filter Status */}
        <CardHeader className="p-5 pb-4 border-b border-slate-100 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <div className="p-2 rounded-lg bg-ocean-50 text-ocean-600 shrink-0">
                <FileTextIcon size={18} />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <CardTitle className="text-base font-bold text-slate-900">
                    Infografis Omset Bulanan
                  </CardTitle>
                  <Badge variant="secondary" className="text-[11px] font-semibold">
                    {formatMonthLabel(selectedMonthKey)}
                  </Badge>
                </div>
                <p className="text-xs text-slate-600 mt-0.5">
                  Pantau omset lunas, tagihan menunggu bayar, dan draft penawaran. Klik batang bulan untuk detail harian.
                </p>
              </div>
            </div>
          </div>

          {/* Controls: Filter Status + Navigasi Bulan Sebelumnya */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Status Category Filter */}
            <div
              className="flex items-center rounded-lg bg-slate-100 p-1 border border-slate-200/80"
              role="group"
              aria-label="Filter kategori omset"
            >
              {(
                [
                  { key: 'all', label: 'Semua' },
                  { key: 'paid', label: 'Lunas' },
                  { key: 'pending', label: 'Menunggu' },
                  { key: 'draft', label: 'Draft' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveFilter(tab.key)}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-semibold transition-all min-h-[36px] cursor-pointer ${
                    activeFilter === tab.key
                      ? 'bg-white text-ocean-900 shadow-2xs font-bold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Month Switcher (< [Select Bulan] >) */}
            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="icon"
                disabled={!canGoPrev}
                onClick={() => handleSelectMonth(shiftMonthKey(selectedMonthKey, -1))}
                aria-label="Bulan sebelumnya"
                title="Bulan sebelumnya"
                className="h-11 w-11 rounded-lg border-slate-200 shrink-0"
              >
                <ChevronLeftIcon size={16} />
              </Button>

              <Select value={selectedMonthKey} onValueChange={handleSelectMonth}>
                <SelectTrigger
                  aria-label="Pilih bulan omset"
                  className="h-11 w-[155px] rounded-lg text-xs font-semibold text-slate-800"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {selectableMonths.map((mk) => (
                    <SelectItem key={mk} value={mk}>
                      {formatMonthLabel(mk)}
                      {mk === currentMonthKey ? ' (Bulan Ini)' : ''}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Button
                type="button"
                variant="outline"
                size="icon"
                disabled={!canGoNext}
                onClick={() => handleSelectMonth(shiftMonthKey(selectedMonthKey, 1))}
                aria-label="Bulan berikutnya"
                title="Bulan berikutnya"
                className="h-11 w-11 rounded-lg border-slate-200 shrink-0"
              >
                <ChevronRightIcon size={16} />
              </Button>

              {selectedMonthKey !== currentMonthKey && (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => handleSelectMonth(currentMonthKey)}
                  className="h-11 px-3 rounded-lg text-xs font-semibold text-ocean-700 hover:bg-ocean-50"
                >
                  Bulan Ini
                </Button>
              )}
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-5 space-y-5">
          {/* 4 Summary Metric Strip untuk Bulan Terpilih (Bisa diklik untuk buka Detail Harian) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {/* Total Semua Status (Clickable hero strip) */}
            <button
              type="button"
              onClick={() => handleOpenDailyModal()}
              className="text-left p-4 rounded-xl border border-ocean-200 bg-ocean-50/60 hover:bg-ocean-50 hover:border-ocean-300 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ocean-500 group"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-ocean-800">
                  Total Nilai ({formatMonthLabel(selectedMonthKey, true)})
                </span>
                <span className="text-[11px] font-semibold text-ocean-700 inline-flex items-center gap-1 group-hover:underline">
                  <EyeIcon size={13} />
                  Detail
                </span>
              </div>
              <div className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 tabular-nums tracking-tight mt-1.5">
                Rp {selectedMonthStats.totalAll.toLocaleString('id-ID')}
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-600 mt-1.5 gap-2">
                <span>{selectedMonthStats.totalCount} transaksi aktif</span>
                {selectedMonthStats.momPercent !== null ? (
                  <span
                    className={`font-bold tabular-nums ${
                      selectedMonthStats.momPercent >= 0
                        ? 'text-emerald-700'
                        : 'text-amber-700'
                    }`}
                  >
                    {selectedMonthStats.momPercent >= 0 ? '+' : ''}
                    {selectedMonthStats.momPercent.toFixed(1)}% vs {selectedMonthStats.prevMonthLabel}
                  </span>
                ) : (
                  <span className="text-slate-500">Klik untuk rincian harian</span>
                )}
              </div>
            </button>

            {/* Omset Lunas */}
            <button
              type="button"
              onClick={() => handleOpenDailyModal()}
              className="text-left p-4 rounded-xl border border-emerald-200/80 bg-emerald-50/40 hover:bg-emerald-50/80 hover:border-emerald-300 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-800">
                  <span className="w-2 h-2 rounded-full bg-emerald-600" />
                  Omset Lunas
                </span>
                <span className="text-[11px] font-bold text-emerald-700 tabular-nums">
                  {selectedMonthStats.realizationRate}%
                </span>
              </div>
              <div className="font-display text-lg sm:text-xl font-extrabold text-slate-900 tabular-nums tracking-tight mt-1.5">
                Rp {selectedMonthStats.paid.toLocaleString('id-ID')}
              </div>
              <p className="text-[11px] text-slate-600 mt-1.5">
                {selectedMonthStats.paidCount} pesanan terbayar / terkirim
              </p>
            </button>

            {/* Menunggu Bayar */}
            <button
              type="button"
              onClick={() => handleOpenDailyModal()}
              className="text-left p-4 rounded-xl border border-amber-200/80 bg-amber-50/40 hover:bg-amber-50/80 hover:border-amber-300 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-800">
                  <span className="w-2 h-2 rounded-full bg-amber-500" />
                  Menunggu Bayar
                </span>
                <span className="text-[11px] font-semibold text-amber-700 tabular-nums">
                  {selectedMonthStats.pendingCount} inv
                </span>
              </div>
              <div className="font-display text-lg sm:text-xl font-extrabold text-slate-900 tabular-nums tracking-tight mt-1.5">
                Rp {selectedMonthStats.pending.toLocaleString('id-ID')}
              </div>
              <p className="text-[11px] text-slate-600 mt-1.5">
                Invoice diterbitkan, menunggu transfer
              </p>
            </button>

            {/* Draft Penawaran */}
            <button
              type="button"
              onClick={() => handleOpenDailyModal()}
              className="text-left p-4 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-slate-100/70 hover:border-slate-300 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ocean-500"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-700">
                  <span className="w-2 h-2 rounded-full bg-sky-500" />
                  Draft Penawaran
                </span>
                <span className="text-[11px] font-semibold text-slate-600 tabular-nums">
                  {selectedMonthStats.draftCount} draft
                </span>
              </div>
              <div className="font-display text-lg sm:text-xl font-extrabold text-slate-900 tabular-nums tracking-tight mt-1.5">
                Rp {selectedMonthStats.draft.toLocaleString('id-ID')}
              </div>
              <p className="text-[11px] text-slate-600 mt-1.5">
                Kesepakatan harga belum terbit invoice
              </p>
            </button>
          </div>

          {/* Interactive Monthly Bar Chart Section */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 sm:p-5 space-y-4">
            {/* Bar Chart Top Strip: Info Bulan yang Disorot + Toggle 6/12 Bulan + Tombol Detail Harian */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs">
                <span className="font-bold text-slate-800">
                  Tren Perbandingan Per Bulan ({windowMonths} Bulan)
                </span>
                {activeHoveredMonth && (
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-600 mt-1 tabular-nums">
                    <span className="font-semibold text-ocean-800">
                      {activeHoveredMonth.fullLabel}:
                    </span>
                    <span>
                      Total <strong className="text-slate-900">Rp {activeHoveredMonth.totals.totalAll.toLocaleString('id-ID')}</strong>
                    </span>
                    <span className="text-emerald-700">
                      Lunas Rp {activeHoveredMonth.totals.paid.toLocaleString('id-ID')}
                    </span>
                    <span className="text-amber-700">
                      Menunggu Rp {activeHoveredMonth.totals.pending.toLocaleString('id-ID')}
                    </span>
                    <span className="text-sky-700">
                      Draft Rp {activeHoveredMonth.totals.draft.toLocaleString('id-ID')}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0 flex-wrap">
                <div className="flex items-center rounded-lg bg-white p-0.5 border border-slate-200 text-xs">
                  <button
                    type="button"
                    onClick={() => setWindowMonths(6)}
                    className={`px-2.5 py-1.5 rounded-md text-[11px] font-semibold min-h-[34px] cursor-pointer transition-colors ${
                      windowMonths === 6
                        ? 'bg-ocean-50 text-ocean-800 font-bold'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    6 Bulan
                  </button>
                  <button
                    type="button"
                    onClick={() => setWindowMonths(12)}
                    className={`px-2.5 py-1.5 rounded-md text-[11px] font-semibold min-h-[34px] cursor-pointer transition-colors ${
                      windowMonths === 12
                        ? 'bg-ocean-50 text-ocean-800 font-bold'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    12 Bulan
                  </button>
                </div>

                <Button
                  type="button"
                  onClick={() => handleOpenDailyModal()}
                  className="min-h-[44px] px-4 rounded-lg text-xs font-bold gap-1.5"
                >
                  <EyeIcon size={14} />
                  <span>Detail Omset Harian ({formatMonthLabel(selectedMonthKey, true)})</span>
                </Button>
              </div>
            </div>

            {/* Stacked Vertical Bars */}
            <div className="overflow-x-auto pb-1">
              <div
                className={`grid gap-2 sm:gap-3 items-end pt-6 pb-1 ${
                  windowMonths === 12
                    ? 'grid-cols-12 min-w-[680px]'
                    : 'grid-cols-6 min-w-[440px]'
                }`}
              >
                {chartMonths.map((item) => {
                  const isSelected = item.monthKey === selectedMonthKey;
                  const isHovered = item.monthKey === hoveredMonthKey;
                  const totalHeightPct =
                    item.displayValue > 0
                      ? Math.max((item.displayValue / maxChartMonthValue) * 100, 6)
                      : 0;

                  const paidRatio =
                    item.displayValue > 0 && (activeFilter === 'all' || activeFilter === 'paid')
                      ? (item.totals.paid / item.displayValue) * 100
                      : 0;
                  const pendingRatio =
                    item.displayValue > 0 && (activeFilter === 'all' || activeFilter === 'pending')
                      ? (item.totals.pending / item.displayValue) * 100
                      : 0;
                  const draftRatio =
                    item.displayValue > 0 && (activeFilter === 'all' || activeFilter === 'draft')
                      ? (item.totals.draft / item.displayValue) * 100
                      : 0;

                  return (
                    <button
                      key={item.monthKey}
                      type="button"
                      onClick={() => handleOpenDailyModal(item.monthKey)}
                      onMouseEnter={() => setHoveredMonthKey(item.monthKey)}
                      onMouseLeave={() => setHoveredMonthKey(null)}
                      aria-label={`Lihat detail omset harian ${item.fullLabel}, total ${formatCompactIdr(item.displayValue)}`}
                      className={`group flex flex-col items-center rounded-xl p-2 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ocean-500 ${
                        isSelected
                          ? 'bg-white ring-2 ring-ocean-500 shadow-xs'
                          : isHovered
                          ? 'bg-white/90 ring-1 ring-slate-300'
                          : 'hover:bg-white/70'
                      }`}
                    >
                      {/* Compact Value Label above Bar */}
                      <span
                        className={`text-[10px] font-bold tabular-nums mb-1.5 truncate max-w-full ${
                          item.displayValue > 0
                            ? isSelected
                              ? 'text-ocean-800'
                              : 'text-slate-700'
                            : 'text-slate-400'
                        }`}
                      >
                        {formatCompactIdr(item.displayValue)}
                      </span>

                      {/* Bar Track */}
                      <div className="w-full max-w-[46px] h-36 rounded-lg bg-slate-200/60 flex flex-col justify-end overflow-hidden p-0.5 relative">
                        {item.displayValue > 0 ? (
                          <div
                            className="w-full rounded-md overflow-hidden flex flex-col-reverse transition-all duration-300"
                            style={{ height: `${totalHeightPct}%` }}
                          >
                            {paidRatio > 0 && (
                              <div
                                className="w-full bg-emerald-600 transition-all"
                                style={{ height: `${paidRatio}%` }}
                              />
                            )}
                            {pendingRatio > 0 && (
                              <div
                                className="w-full bg-amber-500 transition-all"
                                style={{ height: `${pendingRatio}%` }}
                              />
                            )}
                            {draftRatio > 0 && (
                              <div
                                className="w-full bg-sky-500 transition-all"
                                style={{ height: `${draftRatio}%` }}
                              />
                            )}
                          </div>
                        ) : (
                          <div className="w-full h-1 rounded-full bg-slate-300/70" />
                        )}
                      </div>

                      {/* Month Label */}
                      <span
                        className={`mt-2 text-[11px] font-semibold truncate ${
                          isSelected ? 'text-ocean-900 font-bold' : 'text-slate-600'
                        }`}
                      >
                        {item.shortLabel}
                      </span>
                      <span className="text-[10px] text-slate-400 tabular-nums">
                        {item.totals.totalCount} ord
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Legend & Footer Hint */}
            <div className="pt-2 border-t border-slate-200/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-slate-600">
              <div className="flex flex-wrap items-center gap-4">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-emerald-600" />
                  Omset Lunas
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-amber-500" />
                  Menunggu Bayar
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-sky-500" />
                  Draft Penawaran
                </span>
                {cancelledCount > 0 && (
                  <span className="text-slate-400">
                    ({cancelledCount} pesanan dibatalkan tidak dihitung dalam omset)
                  </span>
                )}
              </div>
              <span className="text-slate-500">
                Klik batang bulan mana saja untuk membuka grafik omset harian
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ================================================================ */}
      {/* MODAL DETAIL OMSET HARIAN                                        */}
      {/* ================================================================ */}
      <Dialog open={isDailyModalOpen} onOpenChange={setIsDailyModalOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto p-5 sm:p-6">
          <DialogHeader className="pr-10">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <DialogTitle className="text-lg sm:text-xl font-bold text-slate-900">
                  Detail Omset Harian - {formatMonthLabel(selectedMonthKey)}
                </DialogTitle>
                <DialogDescription className="text-xs text-slate-600 mt-1">
                  Rincian omset harian dari tanggal 1 sampai {dailyBreakdown.days.length}. Klik tanggal untuk memfilter daftar transaksi.
                </DialogDescription>
              </div>

              {/* Prev / Next Month switcher inside Modal */}
              <div className="flex items-center gap-1.5 shrink-0">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={!canGoPrev}
                  onClick={() => handleSelectMonth(shiftMonthKey(selectedMonthKey, -1))}
                  className="min-h-[40px] px-2.5 text-xs gap-1"
                >
                  <ChevronLeftIcon size={14} />
                  <span>{formatMonthLabel(shiftMonthKey(selectedMonthKey, -1), true)}</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={!canGoNext}
                  onClick={() => handleSelectMonth(shiftMonthKey(selectedMonthKey, 1))}
                  className="min-h-[40px] px-2.5 text-xs gap-1"
                >
                  <span>{formatMonthLabel(shiftMonthKey(selectedMonthKey, 1), true)}</span>
                  <ChevronRightIcon size={14} />
                </Button>
              </div>
            </div>
          </DialogHeader>

          {/* Ringkasan Bulan Terpilih di Modal */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <span className="text-[11px] font-semibold text-slate-500 block">
                Total Keseluruhan
              </span>
              <span className="font-bold text-sm text-slate-900 tabular-nums mt-0.5 block">
                Rp {selectedMonthStats.totalAll.toLocaleString('id-ID')}
              </span>
              <span className="text-[10px] text-slate-500">
                {selectedMonthStats.totalCount} transaksi ({dailyBreakdown.activeDaysCount} hari aktif)
              </span>
            </div>
            <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-3">
              <span className="text-[11px] font-semibold text-emerald-700 block">
                Omset Lunas
              </span>
              <span className="font-bold text-sm text-emerald-900 tabular-nums mt-0.5 block">
                Rp {selectedMonthStats.paid.toLocaleString('id-ID')}
              </span>
              <span className="text-[10px] text-emerald-700">
                {selectedMonthStats.paidCount} pesanan
              </span>
            </div>
            <div className="rounded-lg border border-amber-200 bg-amber-50/50 p-3">
              <span className="text-[11px] font-semibold text-amber-700 block">
                Menunggu Bayar
              </span>
              <span className="font-bold text-sm text-amber-900 tabular-nums mt-0.5 block">
                Rp {selectedMonthStats.pending.toLocaleString('id-ID')}
              </span>
              <span className="text-[10px] text-amber-700">
                {selectedMonthStats.pendingCount} pesanan
              </span>
            </div>
            <div className="rounded-lg border border-sky-200 bg-sky-50/50 p-3">
              <span className="text-[11px] font-semibold text-sky-700 block">
                Draft Penawaran
              </span>
              <span className="font-bold text-sm text-sky-900 tabular-nums mt-0.5 block">
                Rp {selectedMonthStats.draft.toLocaleString('id-ID')}
              </span>
              <span className="text-[10px] text-sky-700">
                {selectedMonthStats.draftCount} pesanan
              </span>
            </div>
          </div>

          {/* Daily Bar Chart (Tanggal 1 - 28/30/31) */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div className="font-bold text-slate-800">
                Grafik Harian ({formatMonthLabel(selectedMonthKey)})
              </div>

              {inspectedDayData ? (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] tabular-nums bg-white px-3 py-1.5 rounded-lg border border-slate-200">
                  <span className="font-bold text-ocean-800">
                    Tgl {inspectedDayData.day} {formatMonthLabel(selectedMonthKey, true)}:
                  </span>
                  <span className="font-bold text-slate-900">
                    Rp {inspectedDayData.totals.totalAll.toLocaleString('id-ID')}
                  </span>
                  <span className="text-emerald-700">
                    Lunas Rp {inspectedDayData.totals.paid.toLocaleString('id-ID')}
                  </span>
                  <span className="text-amber-700">
                    Menunggu Rp {inspectedDayData.totals.pending.toLocaleString('id-ID')}
                  </span>
                  <span className="text-sky-700">
                    Draft Rp {inspectedDayData.totals.draft.toLocaleString('id-ID')}
                  </span>
                </div>
              ) : (
                <span className="text-[11px] text-slate-500">
                  Arahkan kursor atau klik tanggal untuk melihat rincian hari itu
                </span>
              )}
            </div>

            <div className="overflow-x-auto pb-1">
              <div
                className="grid gap-1 items-end h-44 min-w-[620px] pt-4"
                style={{
                  gridTemplateColumns: `repeat(${dailyBreakdown.days.length}, minmax(0, 1fr))`,
                }}
              >
                {dailyBreakdown.days.map((d) => {
                  const val = getBucketValue(d.totals, activeFilter);
                  const heightPct =
                    val > 0 ? Math.max((val / dailyBreakdown.maxDayVal) * 100, 7) : 0;
                  const isDaySelected = selectedDay === d.day;

                  const paidRatio =
                    val > 0 && (activeFilter === 'all' || activeFilter === 'paid')
                      ? (d.totals.paid / val) * 100
                      : 0;
                  const pendingRatio =
                    val > 0 && (activeFilter === 'all' || activeFilter === 'pending')
                      ? (d.totals.pending / val) * 100
                      : 0;
                  const draftRatio =
                    val > 0 && (activeFilter === 'all' || activeFilter === 'draft')
                      ? (d.totals.draft / val) * 100
                      : 0;

                  return (
                    <button
                      key={d.day}
                      type="button"
                      onClick={() =>
                        setSelectedDay((prev) => (prev === d.day ? null : d.day))
                      }
                      onMouseEnter={() => setHoveredDay(d.day)}
                      onMouseLeave={() => setHoveredDay(null)}
                      aria-label={`Tanggal ${d.day} ${formatMonthLabel(selectedMonthKey)}: Rp ${val.toLocaleString('id-ID')}`}
                      className={`flex flex-col items-center justify-end h-full rounded-md py-1 px-0.5 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ocean-500 ${
                        isDaySelected
                          ? 'bg-ocean-100/80 ring-1 ring-ocean-500'
                          : 'hover:bg-slate-200/60'
                      }`}
                    >
                      <div className="w-full flex-1 flex flex-col justify-end items-center">
                        {val > 0 ? (
                          <div
                            className="w-full max-w-[16px] rounded-t-sm overflow-hidden flex flex-col-reverse transition-all"
                            style={{ height: `${heightPct}%` }}
                          >
                            {paidRatio > 0 && (
                              <div
                                className="w-full bg-emerald-600"
                                style={{ height: `${paidRatio}%` }}
                              />
                            )}
                            {pendingRatio > 0 && (
                              <div
                                className="w-full bg-amber-500"
                                style={{ height: `${pendingRatio}%` }}
                              />
                            )}
                            {draftRatio > 0 && (
                              <div
                                className="w-full bg-sky-500"
                                style={{ height: `${draftRatio}%` }}
                              />
                            )}
                          </div>
                        ) : (
                          <div className="w-full max-w-[14px] h-0.5 bg-slate-300/70 rounded-full" />
                        )}
                      </div>
                      <span
                        className={`text-[10px] tabular-nums mt-1.5 ${
                          isDaySelected
                            ? 'font-extrabold text-ocean-900'
                            : val > 0
                            ? 'font-bold text-slate-700'
                            : 'text-slate-400'
                        }`}
                      >
                        {d.day}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Tabel Daftar Transaksi Bulan / Tanggal Terpilih */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-xs font-bold text-slate-900">
                {selectedDay !== null
                  ? `Transaksi Tanggal ${selectedDay} ${formatMonthLabel(selectedMonthKey)}`
                  : `Daftar Transaksi ${formatMonthLabel(selectedMonthKey)}`}{' '}
                ({modalFilteredOrders.length})
              </h4>

              <div className="flex items-center gap-2">
                {selectedDay !== null && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setSelectedDay(null)}
                    className="h-8 text-[11px]"
                  >
                    Tampilkan Semua Hari
                  </Button>
                )}
                <Link
                  href="/orders"
                  className="text-xs font-semibold text-ocean-600 hover:text-ocean-700 hover:underline px-2 py-1"
                >
                  Kelola Order →
                </Link>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 overflow-hidden bg-white">
              {modalFilteredOrders.length > 0 ? (
                <Table className="w-full">
                  <TableHeader>
                    <TableRow className="[&_th]:px-3.5 [&_th]:py-2.5 text-xs bg-slate-50">
                      <TableHead className="font-semibold text-slate-700">Tanggal</TableHead>
                      <TableHead className="font-semibold text-slate-700">Order / Invoice</TableHead>
                      <TableHead className="font-semibold text-slate-700">Buyer</TableHead>
                      <TableHead className="font-semibold text-slate-700 text-right">Nominal</TableHead>
                      <TableHead className="font-semibold text-slate-700 text-right">Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {modalFilteredOrders.map((ord) => {
                      const badge = getStatusBadgeMeta(ord.status);
                      return (
                        <TableRow key={ord.id} className="[&_td]:px-3.5 [&_td]:py-2.5 text-xs">
                          <TableCell className="text-slate-600 whitespace-nowrap tabular-nums">
                            {ord.dateDisplay}
                          </TableCell>
                          <TableCell>
                            <div className="font-bold text-ocean-900">{ord.orderNumber}</div>
                            {ord.invoiceNumber && (
                              <div className="text-[10px] text-slate-500">
                                {ord.invoiceNumber}
                              </div>
                            )}
                          </TableCell>
                          <TableCell>
                            <div className="font-medium text-slate-800 truncate max-w-[180px]">
                              {ord.companyLabel || ord.buyerLabel}
                            </div>
                            {ord.companyLabel && (
                              <div className="text-[10px] text-slate-500 truncate max-w-[180px]">
                                {ord.buyerLabel}
                              </div>
                            )}
                          </TableCell>
                          <TableCell className="text-right font-bold text-slate-900 tabular-nums whitespace-nowrap">
                            Rp {ord.amount.toLocaleString('id-ID')}
                          </TableCell>
                          <TableCell className="text-right">
                            <Badge variant={badge.variant} className="text-[10px]">
                              {badge.label}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              ) : (
                <div className="py-10 px-4 text-center text-xs">
                  <p className="font-semibold text-slate-700">
                    Belum ada transaksi pada periode ini
                  </p>
                  <p className="text-slate-500 mt-1">
                    Pilih tanggal atau bulan lain untuk melihat riwayat transaksi yang tercatat.
                  </p>
                </div>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
