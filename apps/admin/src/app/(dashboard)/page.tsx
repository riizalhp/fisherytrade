import React from 'react';
import Link from 'next/link';
import { api } from '@/trpc/server';
import { prisma } from '@fisherytrade/db';
import { DashboardCharts } from './DashboardCharts';
import { MonthlyRevenueCard } from './MonthlyRevenueCard';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Badge,
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@fisherytrade/ui';
import {
  PackageIcon,
  WarehouseIcon,
  UserIcon,
  FileTextIcon,
  ClockIcon,
  CheckIcon,
} from '@fisherytrade/ui/icons';

function formatRelativeTime(date: Date) {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffMins < 1) return 'Baru saja';
  if (diffMins < 60) return `${diffMins} mnt lalu`;
  if (diffHours < 24) return `${diffHours} jam lalu`;
  if (diffDays < 7) return `${diffDays} hari lalu`;
  return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
}

export default async function AdminDashboardPage() {
  let products: any[] = [];
  let warehouses: any[] = [];
  let orders: any[] = [];
  let companyCount = 0;
  let auditLogs: any[] = [];
  let stockMutations: any[] = [];

  try {
    const [p, w, o, cCount, logs, mutations] = await Promise.all([
      api.product.list(),
      api.warehouse.list(),
      api.order.list(),
      prisma.company.count(),
      prisma.auditLog.findMany({
        take: 6,
        orderBy: { createdAt: 'desc' },
        include: { actor: { select: { name: true, email: true } } },
      }),
      prisma.stockMutation.findMany({
        take: 6,
        orderBy: { createdAt: 'desc' },
        include: {
          product: { select: { nameId: true, sku: true } },
          warehouse: { select: { name: true, code: true, city: true } },
          actor: { select: { name: true, email: true } },
        },
      }),
    ]);
    products = p || [];
    warehouses = w || [];
    orders = o || [];
    companyCount = cCount || 0;
    auditLogs = logs || [];
    stockMutations = mutations || [];
  } catch (err) {
    console.error('Failed to load dashboard data:', err);
  }

  // Agregasi log aktivitas operasional terpadu
  const recentActivities: {
    id: string;
    type: 'INBOUND' | 'OPNAME' | 'ORDER' | 'PAYMENT' | 'SYSTEM';
    title: string;
    subtitle: string;
    badgeText: string;
    badgeVariant: 'success' | 'warning' | 'secondary' | 'outline';
    actorName: string;
    createdAt: Date;
  }[] = [];

  stockMutations.forEach((m) => {
    let actionLabel = 'Mutasi';
    let variant: 'success' | 'warning' | 'secondary' | 'outline' = 'outline';
    let actType: 'INBOUND' | 'OPNAME' | 'SYSTEM' = 'SYSTEM';

    if (m.type === 'INBOUND') {
      actionLabel = 'Inbound';
      variant = 'success';
      actType = 'INBOUND';
    } else if (m.type === 'ADJUSTMENT') {
      actionLabel = 'Opname';
      variant = 'warning';
      actType = 'OPNAME';
    } else if (m.type === 'ORDER_DEDUCTED' || m.type === 'OUTBOUND') {
      actionLabel = 'Pengeluaran';
      variant = 'secondary';
    }

    recentActivities.push({
      id: `mut-${m.id}`,
      type: actType,
      title: `${m.product?.nameId || 'Komoditas'} (${(m.quantityKg ?? 0) >= 0 ? '+' : ''}${(m.quantityKg ?? 0).toLocaleString('id-ID')} kg)`,
      subtitle: `${m.warehouse?.name || 'Gudang'} (${m.warehouse?.code || '-'}) ${m.reason ? `· ${m.reason}` : ''}`,
      badgeText: actionLabel,
      badgeVariant: variant,
      actorName: m.actor?.name || 'Admin',
      createdAt: new Date(m.createdAt),
    });
  });

  auditLogs.forEach((log) => {
    let actionLabel = 'Audit';
    let variant: 'success' | 'warning' | 'secondary' | 'outline' = 'outline';
    let title = log.action.replace(/_/g, ' ');
    let actType: 'PAYMENT' | 'ORDER' | 'SYSTEM' = 'SYSTEM';

    if (log.action.includes('PAYMENT_VERIFIED')) {
      actionLabel = 'Pembayaran';
      title = 'Bukti Pembayaran Terverifikasi';
      variant = 'success';
      actType = 'PAYMENT';
    } else if (log.action.includes('INVOICE_ISSUED')) {
      actionLabel = 'Invoice';
      title = 'Faktur Tagihan Diterbitkan';
      variant = 'secondary';
      actType = 'ORDER';
    } else if (log.action.includes('STOCK')) {
      actionLabel = 'Stok';
      variant = 'warning';
    }

    let detailsText = '';
    try {
      if (log.details) {
        const parsed = JSON.parse(log.details);
        if (parsed.reason) detailsText = parsed.reason;
        else if (parsed.orderNumber) detailsText = `Order ${parsed.orderNumber}`;
      }
    } catch {
      detailsText = log.details || '';
    }

    const targetInfo = log.targetId
      ? `${log.targetType || 'Entitas'} (${String(log.targetId).slice(-6)})`
      : (log.targetType || log.summary || 'Aktivitas sistem');

    recentActivities.push({
      id: `audit-${log.id}`,
      type: actType,
      title,
      subtitle: detailsText || targetInfo,
      badgeText: actionLabel,
      badgeVariant: variant,
      actorName: log.actor?.name || 'Admin',
      createdAt: new Date(log.createdAt),
    });
  });

  recentActivities.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  const displayActivities = recentActivities.slice(0, 5);

  const totalStockKg = products.reduce((acc, p) => {
    return (
      acc +
      (p.stocks?.reduce((sAcc: number, s: any) => sAcc + s.availableStockKg, 0) || 0)
    );
  }, 0);

  const pendingPayments = orders.filter(
    (o) => o.status === 'AWAITING_PAYMENT'
  ).length;
  const initialNowIso = new Date().toISOString();

  return (
    <div className="space-y-8 w-full">
      {/* Header */}
      <div className="pb-4 border-b border-slate-200">
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
          Ringkasan Operasional
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 mt-1">
          Pantau stok di {warehouses.length} gudang, pesanan aktif, dan status tagihan.
        </p>
      </div>

      {/* Infografis Omset Bulanan (Posisi paling atas di bawah judul) */}
      <MonthlyRevenueCard orders={orders} initialNowIso={initialNowIso} />

      {/* Interactive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* Master Produk */}
        <Link
          href="/products"
          className="group block rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-ocean-500 transition-all"
        >
          <Card className="h-full transition-all duration-150 group-hover:border-ocean-300 group-hover:shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between pb-2 p-5">
              <CardTitle className="text-xs font-bold text-slate-600 uppercase tracking-wider">
                Master Produk
              </CardTitle>
              <div className="p-2 rounded-lg bg-ocean-50 text-ocean-600 group-hover:bg-ocean-100 transition-colors">
                <PackageIcon size={18} />
              </div>
            </CardHeader>
            <CardContent className="p-5 pt-0">
              <div className="font-display text-2xl font-extrabold text-slate-900 tabular-nums tracking-tight">
                {products.length} SKU
              </div>
              <div className="flex items-center justify-between text-xs text-slate-500 mt-1">
                <span>Komoditas aktif di etalase</span>
                <span className="text-ocean-600 font-semibold opacity-0 group-hover:opacity-100 transition-opacity">
                  Kelola →
                </span>
              </div>
            </CardContent>
          </Card>
        </Link>

        {/* Total Stok Fisik */}
        <Link
          href="/stocks"
          className="group block rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 transition-all"
        >
          <Card className="h-full transition-all duration-150 group-hover:border-emerald-300 group-hover:shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between pb-2 p-5">
              <CardTitle className="text-xs font-bold text-slate-600 uppercase tracking-wider">
                Total Stok Fisik
              </CardTitle>
              <div className="p-2 rounded-lg bg-emerald-50 text-emerald-600 group-hover:bg-emerald-100 transition-colors">
                <WarehouseIcon size={18} />
              </div>
            </CardHeader>
            <CardContent className="p-5 pt-0">
              <div className="font-display text-2xl font-extrabold text-slate-900 tabular-nums tracking-tight">
                {totalStockKg.toLocaleString('id-ID')} kg
              </div>
              <div className="flex items-center justify-between text-xs text-slate-500 mt-1">
                <span>Tersebar di {warehouses.length} cold storage</span>
                <span className="text-emerald-600 font-semibold opacity-0 group-hover:opacity-100 transition-opacity">
                  Lihat Stok →
                </span>
              </div>
            </CardContent>
          </Card>
        </Link>

        {/* Buyer Perusahaan */}
        <Link
          href="/buyers"
          className="group block rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-ocean-500 transition-all"
        >
          <Card className="h-full transition-all duration-150 group-hover:border-ocean-300 group-hover:shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between pb-2 p-5">
              <CardTitle className="text-xs font-bold text-slate-600 uppercase tracking-wider">
                Buyer Perusahaan
              </CardTitle>
              <div className="p-2 rounded-lg bg-ocean-50 text-ocean-600 group-hover:bg-ocean-100 transition-colors">
                <UserIcon size={18} />
              </div>
            </CardHeader>
            <CardContent className="p-5 pt-0">
              <div className="font-display text-2xl font-extrabold text-slate-900 tabular-nums tracking-tight">
                {companyCount} Akun
              </div>
              <div className="flex items-center justify-between text-xs text-slate-500 mt-1">
                <span>Perusahaan importir terdaftar</span>
                <span className="text-ocean-600 font-semibold opacity-0 group-hover:opacity-100 transition-opacity">
                  Data Buyer →
                </span>
              </div>
            </CardContent>
          </Card>
        </Link>

        {/* Menunggu Bayar */}
        <Link
          href="/orders?status=AWAITING_PAYMENT"
          className="group block rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 transition-all"
        >
          <Card className="h-full transition-all duration-150 group-hover:border-amber-300 group-hover:shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between pb-2 p-5">
              <CardTitle className="text-xs font-bold text-slate-600 uppercase tracking-wider">
                Menunggu Bayar
              </CardTitle>
              <div className="p-2 rounded-lg bg-amber-50 text-amber-600 group-hover:bg-amber-100 transition-colors">
                <FileTextIcon size={18} />
              </div>
            </CardHeader>
            <CardContent className="p-5 pt-0">
              <div className="font-display text-2xl font-extrabold text-slate-900 tabular-nums tracking-tight">
                {pendingPayments} Order
              </div>
              <div className="flex items-center justify-between text-xs text-slate-500 mt-1">
                <span>Menunggu bukti transfer / QRIS</span>
                <span className="text-amber-600 font-semibold opacity-0 group-hover:opacity-100 transition-opacity">
                  Proses →
                </span>
              </div>
            </CardContent>
          </Card>
        </Link>
      </div>

      {/* Visual Analytics & Operational Charts */}
      <DashboardCharts
        products={products}
        warehouses={warehouses}
        orders={orders}
      />

      {/* Tables Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Recent Orders Card */}
        <Card className="overflow-hidden">
          <CardHeader className="flex flex-row items-center justify-between pb-3 p-5 border-b border-slate-100">
            <div>
              <CardTitle className="text-sm font-bold text-slate-900">
                Pesanan & Status Tagihan Terbaru
              </CardTitle>
              <p className="text-xs text-slate-500 mt-0.5">Hasil penguncian negosiasi harga</p>
            </div>
            <Link
              href="/orders"
              className="text-xs font-semibold text-ocean-600 hover:text-ocean-700 hover:underline inline-flex items-center min-h-[44px] px-2"
            >
              Buka Semua →
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            <Table className="w-full">
              <TableHeader>
                <TableRow className="[&_th]:px-4 [&_th]:py-2.5 text-xs bg-slate-50/75">
                  <TableHead className="w-28 font-semibold text-slate-700">No. Order</TableHead>
                  <TableHead className="font-semibold text-slate-700">Buyer</TableHead>
                  <TableHead className="text-right w-32 font-semibold text-slate-700">Total Nilai</TableHead>
                  <TableHead className="text-right w-28 font-semibold text-slate-700">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orders.length > 0 ? (
                  orders.slice(0, 5).map((order) => (
                    <TableRow key={order.id} className="[&_td]:px-4 [&_td]:py-3 text-xs">
                      <TableCell className="font-bold text-ocean-900">
                        {order.orderNumber}
                      </TableCell>
                      <TableCell className="text-slate-800 font-medium truncate max-w-[140px]">
                        {order.buyer?.name || 'Buyer Perusahaan'}
                      </TableCell>
                      <TableCell className="text-right font-semibold tabular-nums text-slate-900">
                        Rp {order.totalAmount.toLocaleString('id-ID')}
                      </TableCell>
                      <TableCell className="text-right">
                        <Badge
                          variant={
                            order.status === 'PAID'
                              ? 'success'
                              : order.status === 'AWAITING_PAYMENT'
                              ? 'warning'
                              : 'outline'
                          }
                          className="text-[11px] font-semibold px-2 py-0.5 inline-block text-center"
                        >
                          {order.status}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center py-10 px-4 text-xs">
                      <p className="font-semibold text-slate-700">Belum ada pesanan aktif</p>
                      <p className="text-slate-400 mt-1">
                        Pesanan dari buyer terverifikasi akan muncul otomatis di konsol ini.
                      </p>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Aktivitas Operasional Terakhir Card */}
        <Card className="overflow-hidden">
          <CardHeader className="flex flex-row items-center justify-between pb-3 p-5 border-b border-slate-100">
            <div>
              <CardTitle className="text-sm font-bold text-slate-900">
                Aktivitas Operasional Terakhir
              </CardTitle>
              <p className="text-xs text-slate-500 mt-0.5">Perekaman mutasi saldo stok dan audit transaksi</p>
            </div>
            <Link
              href="/stocks"
              className="text-xs font-semibold text-ocean-600 hover:text-ocean-700 hover:underline inline-flex items-center min-h-[44px] px-2"
            >
              Semua Log →
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            {displayActivities.length > 0 ? (
              <div className="divide-y divide-slate-100">
                {displayActivities.map((act) => (
                  <div key={act.id} className="p-4 flex items-start justify-between gap-3 hover:bg-slate-50/60 transition-colors text-xs">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="mt-0.5 p-1.5 rounded-md bg-slate-100 text-slate-600 shrink-0">
                        {act.type === 'INBOUND' ? (
                          <WarehouseIcon size={14} />
                        ) : act.type === 'PAYMENT' ? (
                          <CheckIcon size={14} />
                        ) : act.type === 'OPNAME' ? (
                          <PackageIcon size={14} />
                        ) : (
                          <FileTextIcon size={14} />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900 truncate">
                            {act.title}
                          </span>
                          <Badge
                            variant={act.badgeVariant}
                            className="text-[10px] font-semibold px-1.5 py-0.2 shrink-0"
                          >
                            {act.badgeText}
                          </Badge>
                        </div>
                        <p className="text-[11px] text-slate-500 truncate mt-0.5">
                          {act.subtitle}
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="text-[11px] font-medium text-slate-400 block">
                        {formatRelativeTime(act.createdAt)}
                      </span>
                      <span className="text-[10px] text-slate-500 block truncate max-w-[90px]">
                        {act.actorName}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-10 px-4 text-xs">
                <div className="flex flex-col items-center justify-center max-w-sm mx-auto">
                  <div className="p-2.5 rounded-full bg-slate-100 text-slate-400 mb-2">
                    <ClockIcon size={18} />
                  </div>
                  <p className="font-semibold text-slate-700">Belum ada aktivitas operasional</p>
                  <p className="text-slate-400 mt-0.5 text-[11px]">
                    Riwayat penerimaan stok masuk, opname, dan verifikasi faktur akan otomatis tercatat di log ini.
                  </p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
