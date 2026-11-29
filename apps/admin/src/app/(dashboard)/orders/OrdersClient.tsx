'use client';

import React, { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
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
  Button,
  Input,
  Label,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
  Toast,
} from '@fisherytrade/ui';
import {
  FileTextIcon,
  SearchIcon,
  PlusIcon,
  CheckIcon,
  CloseIcon,
  AlertCircleIcon,
  ShieldCheckIcon,
  WarehouseIcon,
} from '@fisherytrade/ui/icons';
import {
  OrderItemData,
  DEFAULT_DEMO_ORDERS,
  getStoredOrders,
  saveStoredOrders,
  terbilang,
} from './orders-data';

export * from './orders-data';
import { verifyPaymentProofAction, rejectPaymentProofAction } from './actions';

export function OrdersClient({ initialOrders }: { initialOrders: OrderItemData[] }) {
  // Ambil data pesanan dari localStorage (jika ada update terkini dari /orders/new-invoice) atau default
  const [orders, setOrders] = useState<OrderItemData[]>(() => {
    return initialOrders && initialOrders.length > 0 ? initialOrders : DEFAULT_DEMO_ORDERS;
  });

  useEffect(() => {
    const stored = getStoredOrders();
    if (stored && stored.length > 0) {
      setOrders(stored);
    }
  }, []);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'DRAFT' | 'AWAITING_PAYMENT' | 'PAID'>('all');
  const [toastMessage, setToastMessage] = useState<{
    text: string;
    type: 'success' | 'info' | 'error';
    actionLabel?: string;
    onAction?: () => void;
  } | null>(null);

  // Modal Pratinjau & Cetak Commercial Invoice (B2B Proforma Export Invoice)
  const [isInvoicePreviewOpen, setIsInvoicePreviewOpen] = useState(false);
  const [selectedOrderForPreview, setSelectedOrderForPreview] = useState<OrderItemData | null>(null);

  // Modal Periksa & Verifikasi Bukti Bayar
  const [isProofModalOpen, setIsProofModalOpen] = useState(false);
  const [selectedOrderForProof, setSelectedOrderForProof] = useState<OrderItemData | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [isRejecting, setIsRejecting] = useState(false);

  // Filtered Orders
  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      // Filter status
      if (statusFilter !== 'all') {
        if (statusFilter === 'DRAFT' && o.invoice !== null) return false;
        if (statusFilter === 'AWAITING_PAYMENT' && o.status !== 'AWAITING_PAYMENT') return false;
        if (statusFilter === 'PAID' && o.status !== 'PAID') return false;
      }

      // Filter search
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchOrderNo = o.orderNumber.toLowerCase().includes(q);
        const matchInvoiceNo = o.invoice?.invoiceNumber.toLowerCase().includes(q) || false;
        const matchBuyer = o.buyer?.name?.toLowerCase().includes(q) || false;
        const matchCompany = o.buyer?.company?.name?.toLowerCase().includes(q) || false;
        const matchProduct = o.items?.[0]?.product?.nameId?.toLowerCase().includes(q) || false;
        const matchSku = o.items?.[0]?.product?.sku?.toLowerCase().includes(q) || false;

        if (!matchOrderNo && !matchInvoiceNo && !matchBuyer && !matchCompany && !matchProduct && !matchSku) {
          return false;
        }
      }

      return true;
    });
  }, [orders, statusFilter, searchQuery]);

  // Telemetry Aggregates
  const telemetry = useMemo(() => {
    const totalOrders = orders.length;
    const totalValue = orders.reduce((acc, o) => acc + o.totalAmount, 0);
    const unbilledOrders = orders.filter((o) => !o.invoice);
    const awaitingOrders = orders.filter((o) => o.status === 'AWAITING_PAYMENT');
    const paidOrders = orders.filter((o) => o.status === 'PAID');

    return {
      totalOrders,
      totalValue,
      unbilledCount: unbilledOrders.length,
      unbilledValue: unbilledOrders.reduce((acc, o) => acc + o.totalAmount, 0),
      awaitingCount: awaitingOrders.length,
      awaitingValue: awaitingOrders.reduce((acc, o) => acc + (o.invoice?.totalAmount || o.totalAmount), 0),
      paidCount: paidOrders.length,
      paidValue: paidOrders.reduce((acc, o) => acc + (o.invoice?.totalAmount || o.totalAmount), 0),
    };
  }, [orders]);

  // Handler Buka Modal Pratinjau Invoice Komersial Resmi
  const handleOpenInvoicePreview = (order: OrderItemData) => {
    setSelectedOrderForPreview(order);
    setIsInvoicePreviewOpen(true);
  };

  // Handler Buka Modal Verifikasi Bukti Bayar
  const handleOpenProofModal = (order: OrderItemData) => {
    setSelectedOrderForProof(order);
    setRejectionReason('');
    setIsRejecting(false);
    setIsProofModalOpen(true);
  };

  // Handler Verifikasi Lunas
  const handleVerifyPayment = async () => {
    if (!selectedOrderForProof || !selectedOrderForProof.invoice) return;

    const proofId = selectedOrderForProof.invoice.paymentProofs?.[0]?.id || `proof-${Date.now()}`;
    const paidAt = new Date();

    const updated = orders.map((o) => {
      if (o.id === selectedOrderForProof.id) {
        return {
          ...o,
          status: 'PAID' as const,
          invoice: o.invoice
            ? {
                ...o.invoice,
                status: 'PAID' as const,
                paidAt,
                paymentProofs: o.invoice.paymentProofs?.map((p) => ({ ...p, status: 'VERIFIED' as const })),
              }
            : null,
        };
      }
      return o;
    });

    setOrders(updated);
    saveStoredOrders(updated);

    verifyPaymentProofAction(proofId).catch((err) => console.log('Offline/simulated mode verify:', err));

    setIsProofModalOpen(false);
    setToastMessage({
      type: 'success',
      text: `Pembayaran tagihan ${selectedOrderForProof.invoice.invoiceNumber} terverifikasi lunas! Stok cold storage ${selectedOrderForProof.items[0]?.warehouse?.city || ''} otomatis disesuaikan.`,
    });

    setTimeout(() => setToastMessage(null), 6000);
  };

  // Handler Tolak Bukti Bayar
  const handleRejectPayment = async () => {
    if (!selectedOrderForProof || !selectedOrderForProof.invoice) return;
    if (!rejectionReason.trim()) {
      alert('Mohon isi alasan penolakan bukti bayar.');
      return;
    }

    const proofId = selectedOrderForProof.invoice.paymentProofs?.[0]?.id || `proof-${Date.now()}`;

    const updated = orders.map((o) => {
      if (o.id === selectedOrderForProof.id) {
        return {
          ...o,
          invoice: o.invoice
            ? {
                ...o.invoice,
                notes: `[Bukti Bayar Ditolak: ${rejectionReason}] ${o.invoice.notes || ''}`,
                paymentProofs: o.invoice.paymentProofs?.map((p) => ({ ...p, status: 'REJECTED' as const, rejectionReason })),
              }
            : null,
          };
      }
      return o;
    });

    setOrders(updated);
    saveStoredOrders(updated);

    rejectPaymentProofAction(proofId, rejectionReason).catch((err) => console.log('Offline/simulated mode reject:', err));

    setIsProofModalOpen(false);
    setToastMessage({
      type: 'info',
      text: `Bukti bayar untuk ${selectedOrderForProof.invoice.invoiceNumber} telah ditolak dengan catatan: "${rejectionReason}".`,
    });

    setTimeout(() => setToastMessage(null), 6000);
  };

  // Salin Instruksi Pembayaran ke Clipboard (WhatsApp / Email ready)
  const handleCopyPaymentInstructions = (order: OrderItemData) => {
    if (!order.invoice) return;
    const inv = order.invoice;
    const buyerName = order.buyer?.name || 'Bapak/Ibu';
    const text = `Halo ${buyerName}, berikut tagihan resmi pesanan FisheryTrade Anda:

No. Invoice: ${inv.invoiceNumber}
No. Order: ${order.orderNumber}
Komoditas: ${order.items[0]?.product?.nameId} (${order.items[0]?.quantityKg?.toLocaleString('id-ID')} kg)
Gudang: ${order.items[0]?.warehouse?.name} (${order.items[0]?.warehouse?.city})

RINCIAN PEMBAYARAN:
Nominal Dasar: Rp ${inv.amount.toLocaleString('id-ID')}
Kode Unik Verifikasi: Rp ${inv.uniqueCode}
TOTAL TRANSFER: Rp ${inv.totalAmount.toLocaleString('id-ID')} (WAJIB TEPAT)
Jatuh Tempo: ${inv.dueAt ? new Date(inv.dueAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : '3 Hari'}

REKENING RESMI ESCROW:
1. Bank Mandiri: 123-00-9876543-2 a/n PT Fishery Trade Indonesia
2. BCA: 880-1234-567 a/n PT Fishery Trade Indonesia

*Mohon cantumkan No. Invoice (${inv.invoiceNumber}) pada berita transfer.
Terima kasih!`;

    navigator.clipboard?.writeText(text);
    setToastMessage({
      type: 'info',
      text: `Instruksi pembayaran tagihan ${inv.invoiceNumber} berhasil disalin ke clipboard!`,
    });
    setTimeout(() => setToastMessage(null), 4000);
  };

  return (
    <div className="space-y-5 w-full">
      {/* Floating Toast Notification (Zero Layout Shift) */}
      <Toast
        open={!!toastMessage}
        type={toastMessage?.type || 'success'}
        message={toastMessage?.text}
        action={
          toastMessage?.actionLabel && toastMessage?.onAction
            ? { label: toastMessage.actionLabel, onClick: toastMessage.onAction }
            : undefined
        }
        onClose={() => setToastMessage(null)}
      />

      {/* Header & Primary Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div className="min-w-0">
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Order &amp; Tagihan
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            Kelola pesanan, invoice, dan verifikasi pembayaran buyer.
          </p>
        </div>

        {/* Action Button: Navigate to Dedicated /orders/new-invoice Page */}
        <Link href="/orders/new-invoice" className="shrink-0">
          <Button className="bg-[var(--ocean-600)] hover:bg-[var(--ocean-700)] text-white text-xs font-bold min-h-[44px] px-4 rounded-lg shadow-xs flex items-center justify-center gap-1.5 shrink-0 transition-transform active:scale-98">
            <PlusIcon size={16} />
            <span>Terbitkan Invoice Baru</span>
          </Button>
        </Link>
      </div>

      {/* Executive Stat Cards / Metric Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Total Nilai Pesanan */}
        <button
          type="button"
          onClick={() => setStatusFilter('all')}
          className={`p-3.5 sm:p-4 rounded-xl border text-left transition-all ${
            statusFilter === 'all'
              ? 'bg-white border-[var(--ocean-600)] ring-1 ring-[var(--ocean-600)] shadow-xs'
              : 'bg-white border-slate-200 hover:border-slate-300 shadow-xs'
          }`}
        >
          <span className="text-[11px] font-semibold text-slate-500 block">Total Nilai Pesanan</span>
          <div className="text-base sm:text-lg font-bold font-mono text-slate-900 mt-1">
            Rp {telemetry.totalValue.toLocaleString('id-ID')}
          </div>
          <span className="text-[11px] text-slate-500 mt-0.5 block">
            {orders.length} Transaksi
          </span>
        </button>

        {/* Belum Terbit */}
        <button
          type="button"
          onClick={() => setStatusFilter('DRAFT')}
          className={`p-3.5 sm:p-4 rounded-xl border text-left transition-all ${
            statusFilter === 'DRAFT'
              ? 'bg-white border-slate-700 ring-1 ring-slate-700 shadow-xs'
              : 'bg-white border-slate-200 hover:border-slate-300 shadow-xs'
          }`}
        >
          <span className="text-[11px] font-semibold text-slate-500 block">Belum Terbit (Draft)</span>
          <div className="text-base sm:text-lg font-bold font-mono text-slate-800 mt-1">
            Rp {telemetry.unbilledValue.toLocaleString('id-ID')}
          </div>
          <span className="text-[11px] text-slate-600 font-medium mt-0.5 block">
            {telemetry.unbilledCount} Pesanan
          </span>
        </button>

        {/* Menunggu Pembayaran */}
        <button
          type="button"
          onClick={() => setStatusFilter('AWAITING_PAYMENT')}
          className={`p-3.5 sm:p-4 rounded-xl border text-left transition-all ${
            statusFilter === 'AWAITING_PAYMENT'
              ? 'bg-amber-50/50 border-amber-500 ring-1 ring-amber-500 shadow-xs'
              : 'bg-white border-slate-200 hover:border-slate-300 shadow-xs'
          }`}
        >
          <span className="text-[11px] font-semibold text-amber-800 block">Menunggu Pembayaran</span>
          <div className="text-base sm:text-lg font-bold font-mono text-amber-900 mt-1">
            Rp {telemetry.awaitingValue.toLocaleString('id-ID')}
          </div>
          <span className="text-[11px] text-amber-700 font-medium mt-0.5 block">
            {telemetry.awaitingCount} Invoice
          </span>
        </button>

        {/* Lunas Terverifikasi */}
        <button
          type="button"
          onClick={() => setStatusFilter('PAID')}
          className={`p-3.5 sm:p-4 rounded-xl border text-left transition-all ${
            statusFilter === 'PAID'
              ? 'bg-emerald-50/40 border-emerald-600 ring-1 ring-emerald-600 shadow-xs'
              : 'bg-white border-slate-200 hover:border-slate-300 shadow-xs'
          }`}
        >
          <span className="text-[11px] font-semibold text-emerald-800 block">Lunas Terverifikasi</span>
          <div className="text-base sm:text-lg font-bold font-mono text-emerald-950 mt-1">
            Rp {telemetry.paidValue.toLocaleString('id-ID')}
          </div>
          <span className="text-[11px] text-emerald-700 font-medium mt-0.5 block">
            {telemetry.paidCount} Invoice
          </span>
        </button>
      </div>

      {/* Main Table Card */}
      <Card className="border-slate-200 bg-white shadow-xs rounded-xl overflow-hidden">
        {/* Table Toolbar */}
        <div className="p-3 sm:p-4 border-b border-slate-200 bg-slate-50/60 flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Status Quick Filter Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
            {[
              { id: 'all', label: 'Semua Status', count: orders.length },
              { id: 'DRAFT', label: 'Belum Terbit', count: telemetry.unbilledCount },
              { id: 'AWAITING_PAYMENT', label: 'Menunggu Bayar', count: telemetry.awaitingCount },
              { id: 'PAID', label: 'Lunas', count: telemetry.paidCount },
            ].map((tab) => {
              const isActive = statusFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id as any)}
                  className={`text-xs px-3 py-1.5 rounded-lg font-medium whitespace-nowrap transition-colors flex items-center gap-1.5 ${
                    isActive
                      ? 'bg-slate-900 text-white font-semibold shadow-xs'
                      : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                      isActive ? 'bg-slate-800 text-slate-200' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Search Input */}
          <div className="flex items-center gap-2.5">
            <div className="relative w-full md:w-64">
              <SearchIcon size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              <Input
                type="text"
                placeholder="Cari order, invoice, buyer..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 text-xs h-9 w-full bg-white border-slate-200 rounded-lg"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                  aria-label="Hapus pencarian"
                >
                  <CloseIcon size={12} />
                </button>
              )}
            </div>
            <span className="text-xs text-slate-500 whitespace-nowrap hidden lg:inline">
              <strong className="text-slate-900">{filteredOrders.length}</strong> transaksi
            </span>
          </div>
        </div>

        {/* Master Orders Table */}
        <CardContent className="p-0">
          <div className="overflow-x-auto w-full">
            <Table className="min-w-[850px]">
              <TableHeader>
                <TableRow className="bg-slate-50/80">
                  <TableHead className="font-semibold text-slate-700 text-xs py-3 px-4 w-[140px]">No. Order</TableHead>
                  <TableHead className="font-semibold text-slate-700 text-xs py-3 px-4 min-w-[200px]">Buyer / Perusahaan</TableHead>
                  <TableHead className="font-semibold text-slate-700 text-xs py-3 px-4 min-w-[180px]">Komoditas & Gudang</TableHead>
                  <TableHead className="font-semibold text-slate-700 text-xs py-3 px-4 text-right w-[110px]">Kuantitas</TableHead>
                  <TableHead className="font-semibold text-slate-700 text-xs py-3 px-4 text-right min-w-[140px]">Total Nilai Tagihan</TableHead>
                  <TableHead className="font-semibold text-slate-700 text-xs py-3 px-4 min-w-[160px]">No. Invoice</TableHead>
                  <TableHead className="font-semibold text-slate-700 text-xs py-3 px-4 text-center w-[130px]">Status</TableHead>
                  <TableHead className="font-semibold text-slate-700 text-xs py-3 px-4 text-right min-w-[170px]">Tindakan Admin</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredOrders.length > 0 ? (
                  filteredOrders.map((o) => {
                    const firstItem = o.items?.[0];
                    const hasInvoice = !!o.invoice;
                    const invoiceNumber = o.invoice?.invoiceNumber;
                    const uniqueCode = o.invoice?.uniqueCode || 0;
                    const displayTotal = o.invoice ? o.invoice.totalAmount : o.totalAmount;

                    return (
                      <TableRow key={o.id} className="hover:bg-slate-50/80 transition-colors">
                        <TableCell className="font-mono font-bold text-[var(--ocean-900)] text-xs px-4 py-3.5 whitespace-nowrap">
                          <span>{o.orderNumber}</span>
                          <span className="block text-[11px] text-slate-500 font-normal font-sans mt-0.5">
                            {new Date(o.createdAt).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })}
                          </span>
                        </TableCell>

                        <TableCell className="px-4 py-3.5">
                          <span className="block font-semibold text-slate-900 text-xs leading-snug">
                            {o.buyer?.name || 'Buyer'}
                          </span>
                          <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-600 font-medium mt-0.5">
                            {o.buyer?.company?.name || '-'}
                            {o.buyer?.company?.country && (
                              <span className="text-[9px] px-1.5 py-0.2 rounded font-mono font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                                {o.buyer.company.country}
                              </span>
                            )}
                          </span>
                        </TableCell>

                        <TableCell className="text-xs text-slate-700 px-4 py-3.5">
                          {firstItem ? (
                            <div>
                              <span className="block font-medium text-slate-900">{firstItem.product.nameId}</span>
                              <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 mt-0.5">
                                <WarehouseIcon size={12} className="text-slate-400" />
                                {firstItem.warehouse.city} ({firstItem.warehouse.code})
                              </span>
                            </div>
                          ) : (
                            <span className="text-slate-400">-</span>
                          )}
                        </TableCell>

                        <TableCell className="text-right text-xs font-semibold tabular-nums text-slate-800 px-4 py-3.5 whitespace-nowrap font-mono">
                          {firstItem?.quantityKg?.toLocaleString('id-ID') || 0} kg
                        </TableCell>

                        <TableCell className="text-right px-4 py-3.5 whitespace-nowrap">
                          <div className="font-bold text-slate-900 text-xs tabular-nums font-mono">
                            Rp {displayTotal.toLocaleString('id-ID')}
                          </div>
                          {hasInvoice && uniqueCode > 0 && (
                            <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                              Kode unik: +{uniqueCode}
                            </div>
                          )}
                        </TableCell>

                        <TableCell className="px-4 py-3.5 whitespace-nowrap">
                          {hasInvoice ? (
                            <button
                              type="button"
                              onClick={() => handleOpenInvoicePreview(o)}
                              className="group text-left inline-flex flex-col focus:outline-none"
                              title="Klik untuk melihat dan mencetak dokumen Invoice resmi"
                            >
                              <span className="font-mono text-xs font-bold text-[var(--ocean-700)] group-hover:underline flex items-center gap-1.5">
                                <FileTextIcon size={13} className="text-[var(--ocean-600)]" />
                                {invoiceNumber}
                              </span>
                              <span className="text-[10px] text-slate-500 mt-0.5">
                                {o.invoice?.paymentMethod === 'BANK_TRANSFER' ? 'Transfer Bank' : 'QRIS Statis'}
                              </span>
                            </button>
                          ) : (
                            <span className="text-slate-400 text-xs font-mono pl-1">—</span>
                          )}
                        </TableCell>

                        <TableCell className="text-center px-4 py-3.5 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold ${
                              o.status === 'PAID'
                                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                : o.status === 'AWAITING_PAYMENT'
                                ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                : 'bg-slate-100 text-slate-700 border border-slate-200'
                            }`}
                          >
                            {o.status === 'PAID'
                              ? 'Lunas'
                              : o.status === 'AWAITING_PAYMENT'
                              ? 'Menunggu Bayar'
                              : 'Draft'}
                          </span>
                        </TableCell>

                        <TableCell className="text-right px-4 py-3.5 whitespace-nowrap">
                          {!hasInvoice ? (
                            <Link href={`/orders/new-invoice?orderId=${o.id}`}>
                              <Button
                                size="sm"
                                className="bg-[var(--ocean-600)] hover:bg-[var(--ocean-700)] text-white text-xs h-8 px-3 font-semibold rounded-lg shadow-xs transition-transform active:scale-95"
                              >
                                Terbitkan Invoice
                              </Button>
                            </Link>
                          ) : o.status === 'AWAITING_PAYMENT' ? (
                            <div className="flex items-center justify-end gap-1.5">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleOpenProofModal(o)}
                                className="border-amber-300 bg-amber-50/70 text-amber-900 hover:bg-amber-100 text-xs h-8 px-2.5 font-semibold rounded-lg shadow-xs"
                              >
                                Periksa Bukti
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleOpenInvoicePreview(o)}
                                className="text-xs h-8 px-2.5 text-slate-700 hover:text-slate-900 border-slate-200 hover:bg-slate-50 rounded-lg"
                                title="Lihat Invoice"
                              >
                                Cetak
                              </Button>
                            </div>
                          ) : (
                            <div className="flex items-center justify-end gap-1.5">
                              <span className="text-[11px] font-semibold text-emerald-700 flex items-center gap-1 mr-1">
                                <CheckIcon size={14} className="text-emerald-600" />
                                Terverifikasi
                              </span>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleOpenInvoicePreview(o)}
                                className="text-xs h-8 px-2.5 text-slate-700 hover:text-slate-900 border-slate-200 hover:bg-slate-50 rounded-lg"
                              >
                                Lihat Invoice
                              </Button>
                            </div>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })
                ) : (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-12 text-slate-500">
                      <div className="flex flex-col items-center justify-center space-y-2">
                        <AlertCircleIcon size={32} className="text-slate-300" />
                        <span className="text-xs font-semibold text-slate-700">
                          Tidak ada pesanan atau tagihan yang sesuai dengan kriteria.
                        </span>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setSearchQuery('');
                            setStatusFilter('all');
                          }}
                          className="mt-1 text-xs"
                        >
                          Reset Filter
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* ========================================================================= */}
      {/* MODAL 1: COMMERCIAL INVOICE PREVIEW / PRINT                               */}
      {/* ========================================================================= */}
      <Dialog open={isInvoicePreviewOpen} onOpenChange={setIsInvoicePreviewOpen}>
        <DialogContent className="max-w-3xl w-full max-h-[95vh] overflow-y-auto p-4 sm:p-7">
          {selectedOrderForPreview && selectedOrderForPreview.invoice && (
            <div className="space-y-6 text-slate-900 printable-area">
              {/* Header Dokumen */}
              <div className="flex flex-col sm:flex-row justify-between items-start gap-4 border-b-2 border-[var(--ocean-700)] pb-4">
                <div>
                  <div className="flex items-center gap-2.5">
                    <img
                      src="/logo.png"
                      alt="FisheryTrade Logo"
                      className="h-8 w-8 sm:h-9 sm:w-9 object-contain shrink-0"
                    />
                    <div>
                      <div className="font-display text-lg font-extrabold tracking-tight text-[var(--ocean-900)]">
                        Fishery<span className="text-[var(--ocean-600)]">Trade</span>
                      </div>
                      <div className="text-[10px] text-slate-500 font-medium">
                        Platform Perdagangan & Rantai Dingin Perikanan Indonesia
                      </div>
                    </div>
                  </div>
                  <div className="text-[11px] text-slate-600 mt-2 space-y-0.5">
                    <p className="font-semibold text-slate-800">PT Fishery Trade Indonesia</p>
                    <p>Kawasan Pelabuhan Perikanan Samudera Muara Baru, Gedung Samudera Lt. 4</p>
                    <p>Jakarta Utara 14440, DKI Jakarta | NPWP: 01.234.567.8-012.000</p>
                    <p>Email: billing@fisherytrade.com | Telp: +62 21 555-8900</p>
                  </div>
                </div>

                <div className="text-right sm:min-w-[200px]">
                  <Badge
                    variant={selectedOrderForPreview.invoice.status === 'PAID' ? 'success' : 'warning'}
                    className="text-xs px-2.5 py-1 uppercase font-bold"
                  >
                    {selectedOrderForPreview.invoice.status === 'PAID' ? 'LUNAS (PAID)' : 'MENUNGGU PEMBAYARAN'}
                  </Badge>
                  <h2 className="font-display text-lg font-black text-[var(--ocean-900)] mt-2">
                    COMMERCIAL INVOICE
                  </h2>
                  <p className="text-[11px] text-slate-500 font-medium">Tagihan Proforma Penjualan Ekspor</p>
                  <div className="mt-2 text-xs space-y-1 font-mono">
                    <div>
                      <span className="text-slate-500">No. Invoice: </span>
                      <strong className="text-slate-900">{selectedOrderForPreview.invoice.invoiceNumber}</strong>
                    </div>
                    <div>
                      <span className="text-slate-500">No. Order: </span>
                      <strong className="text-slate-800">{selectedOrderForPreview.orderNumber}</strong>
                    </div>
                    <div>
                      <span className="text-slate-500">Tanggal Terbit: </span>
                      <span>
                        {new Date(selectedOrderForPreview.invoice.issuedAt).toLocaleDateString('id-ID', {
                          day: '2-digit',
                          month: 'long',
                          year: 'numeric',
                        })}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500">Jatuh Tempo: </span>
                      <span className="text-amber-800 font-bold">
                        {selectedOrderForPreview.invoice.dueAt
                          ? new Date(selectedOrderForPreview.invoice.dueAt).toLocaleDateString('id-ID', {
                              day: '2-digit',
                              month: 'long',
                              year: 'numeric',
                            })
                          : '3 Hari'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Tagihan Kepada (Bill To) & Logistik */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs bg-slate-50 p-4 rounded-lg border border-slate-200">
                <div>
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                    TAGIHAN KEPADA (BILL TO / BUYER):
                  </span>
                  <div className="font-bold text-slate-900 text-sm">
                    {selectedOrderForPreview.buyer?.company?.name || selectedOrderForPreview.buyer?.name}
                  </div>
                  <div className="text-slate-700 font-medium mt-0.5">
                    Attn: {selectedOrderForPreview.buyer?.name}
                  </div>
                  <div className="text-slate-600 mt-1">
                    {selectedOrderForPreview.buyer?.company?.address || 'Alamat Terdaftar Buyer'}
                  </div>
                  <div className="text-slate-600 mt-0.5">
                    Negara: <strong>{selectedOrderForPreview.buyer?.company?.country || 'Internasional'}</strong> | Telp: {selectedOrderForPreview.buyer?.company?.phone || '-'}
                  </div>
                </div>

                <div>
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                    KETENTUAN LOGISTIK & GUDANG:
                  </span>
                  <div className="text-slate-700 space-y-1">
                    <div>
                      <span className="text-slate-500">Fasilitas Cold Storage: </span>
                      <strong className="text-slate-900">{selectedOrderForPreview.items[0]?.warehouse?.name}</strong>
                    </div>
                    <div>
                      <span className="text-slate-500">Ketentuan Penyerahan: </span>
                      <span>Ex-Cold Storage / FOB Loading Port</span>
                    </div>
                    <div>
                      <span className="text-slate-500">Standar Mutu: </span>
                      <span>HACCP | GMP | Bebas Residu Antibiotik</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Tabel Rincian Komoditas */}
              <div>
                <Table className="border border-slate-200 text-xs">
                  <TableHeader className="bg-slate-100">
                    <TableRow>
                      <TableHead className="py-2.5 px-3 font-bold text-slate-800">Deskripsi Komoditas & Spesifikasi</TableHead>
                      <TableHead className="py-2.5 px-3 font-bold text-slate-800 text-center w-[120px]">Gudang</TableHead>
                      <TableHead className="py-2.5 px-3 font-bold text-slate-800 text-right w-[110px]">Volume (kg)</TableHead>
                      <TableHead className="py-2.5 px-3 font-bold text-slate-800 text-right w-[130px]">Harga Satuan</TableHead>
                      <TableHead className="py-2.5 px-3 font-bold text-slate-800 text-right w-[140px]">Subtotal (IDR)</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {selectedOrderForPreview.items.map((item, idx) => (
                      <TableRow key={idx}>
                        <TableCell className="p-3 align-top">
                          <span className="font-bold text-slate-900 block">{item.product.nameId}</span>
                          <span className="text-[11px] text-slate-600 italic block mt-0.5">
                            {item.product.species || item.product.nameEn}
                          </span>
                          <span className="text-[10px] text-slate-500 block mt-0.5">
                            Bentuk: {item.product.form || 'Olahan Beku'} | Grade: {item.product.grade || 'Grade A'} | Kemasan: {item.product.packaging || 'Master Carton'}
                          </span>
                        </TableCell>
                        <TableCell className="p-3 text-center align-top font-mono text-xs">
                          {item.warehouse.code}
                        </TableCell>
                        <TableCell className="p-3 text-right align-top font-mono font-semibold text-slate-800">
                          {item.quantityKg.toLocaleString('id-ID')} kg
                        </TableCell>
                        <TableCell className="p-3 text-right align-top font-mono text-slate-700">
                          Rp {item.pricePerKg.toLocaleString('id-ID')}
                        </TableCell>
                        <TableCell className="p-3 text-right align-top font-mono font-bold text-slate-900">
                          Rp {item.subtotal.toLocaleString('id-ID')}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Rincian Total & Kode Unik */}
              <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
                <div className="max-w-sm text-xs space-y-2">
                  <div className="p-3 bg-amber-50/60 border border-amber-200 rounded-lg text-amber-900 space-y-1">
                    <span className="font-bold flex items-center gap-1.5 text-[11px] uppercase tracking-wide">
                      <ShieldCheckIcon size={14} className="text-amber-700" />
                      Petunjuk Pembayaran Transfer:
                    </span>
                    <p className="text-[11px] leading-relaxed">
                      1. Bank Mandiri: <strong>123-00-9876543-2</strong> a/n PT Fishery Trade Indonesia
                    </p>
                    <p className="text-[11px] leading-relaxed">
                      2. BCA: <strong>880-1234-567</strong> a/n PT Fishery Trade Indonesia
                    </p>
                    <p className="text-[10px] text-amber-800 font-medium pt-1">
                      *Wajib transfer dengan nominal tepat hingga 3 digit kode unik agar tagihan terverifikasi otomatis.
                    </p>
                  </div>
                </div>

                <div className="w-full sm:w-[320px] text-xs space-y-2 bg-slate-50 p-4 rounded-lg border border-slate-200">
                  <div className="flex justify-between text-slate-600">
                    <span>Subtotal Komoditas:</span>
                    <span className="font-mono font-semibold text-slate-800">
                      Rp {selectedOrderForPreview.invoice.amount.toLocaleString('id-ID')}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Pajak Hasil Laut (PPN Ekspor 0%):</span>
                    <span className="font-mono text-slate-500">Rp 0</span>
                  </div>
                  <div className="flex justify-between items-center text-teal-800">
                    <span className="font-medium">Kode Unik Verifikasi Rekening:</span>
                    <span className="font-mono font-bold bg-teal-100 px-1.5 py-0.5 rounded text-xs">
                      + Rp {selectedOrderForPreview.invoice.uniqueCode}
                    </span>
                  </div>
                  <div className="h-px bg-slate-300 my-1" />
                  <div className="flex justify-between items-baseline pt-1">
                    <span className="font-extrabold text-slate-900 text-sm">TOTAL TAGIHAN:</span>
                    <span className="font-mono font-black text-base text-[var(--ocean-800)]">
                      Rp {selectedOrderForPreview.invoice.totalAmount.toLocaleString('id-ID')}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-500 italic pt-0.5">
                    Terbilang: {terbilang(selectedOrderForPreview.invoice.totalAmount)} Rupiah.
                  </div>
                </div>
              </div>

              {/* Syarat & Tanda Tangan */}
              <div className="pt-2 border-t border-slate-200 text-[11px] text-slate-500 flex flex-col sm:flex-row justify-between items-end gap-4">
                <div className="max-w-md">
                  <p className="font-semibold text-slate-700">Catatan & Ketentuan:</p>
                  <p className="mt-0.5 leading-relaxed">{selectedOrderForPreview.invoice.notes || 'Pembayaran penuh wajib diterima sebelum surat jalan Delivery Order (DO) cold storage diterbitkan.'}</p>
                </div>
                <div className="text-right sm:min-w-[180px]">
                  <p className="text-slate-500">Bagian Keuangan & Penagihan</p>
                  <div className="my-2 inline-block px-3 py-1 border border-emerald-500/40 rounded text-emerald-700 font-mono font-bold text-[10px] uppercase">
                    [Tervalidasi Digital]
                  </div>
                  <p className="font-bold text-slate-900">PT Fishery Trade Indonesia</p>
                </div>
              </div>

              {/* Tombol Aksi Dokumen */}
              <div className="flex flex-wrap items-center justify-end gap-2 pt-4 border-t border-slate-200 print:hidden">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => handleCopyPaymentInstructions(selectedOrderForPreview)}
                  className="text-xs min-h-[38px] px-3 flex items-center gap-1.5 text-slate-700"
                >
                  <FileTextIcon size={14} />
                  <span>Salin Teks Tagihan</span>
                </Button>
                <Button
                  type="button"
                  onClick={() => window.print()}
                  className="bg-[var(--ocean-600)] hover:bg-[var(--ocean-700)] text-white text-xs font-bold min-h-[38px] px-4 flex items-center gap-1.5"
                >
                  <span>Cetak / Simpan PDF (Ctrl+P)</span>
                </Button>
                <DialogClose asChild>
                  <Button type="button" variant="outline" className="text-xs min-h-[38px]">
                    Tutup
                  </Button>
                </DialogClose>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* ========================================================================= */}
      {/* MODAL 2: PERIKSA & VERIFIKASI BUKTI BAYAR                                 */}
      {/* ========================================================================= */}
      <Dialog open={isProofModalOpen} onOpenChange={setIsProofModalOpen}>
        <DialogContent className="max-w-lg w-full max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ShieldCheckIcon size={20} className="text-amber-600" />
              <span>Verifikasi Bukti Pembayaran</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-600">
              Pemeriksaan slip transfer bank / mutasi rekening untuk pelunasan tagihan {selectedOrderForProof?.invoice?.invoiceNumber}.
            </DialogDescription>
          </DialogHeader>

          {selectedOrderForProof && selectedOrderForProof.invoice && (
            <div className="space-y-4 pt-1 text-xs">
              {/* Rincian yang Harus Dibayar */}
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg space-y-1.5 text-amber-950">
                <div className="flex justify-between">
                  <span className="text-amber-800">Nomor Invoice:</span>
                  <span className="font-mono font-bold">{selectedOrderForProof.invoice.invoiceNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-amber-800">Nominal Pokok:</span>
                  <span className="font-mono">Rp {selectedOrderForProof.invoice.amount.toLocaleString('id-ID')}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-amber-800">Kode Unik 3 Digit:</span>
                  <span className="font-mono font-bold bg-amber-200/80 px-2 py-0.5 rounded text-xs">
                    + Rp {selectedOrderForProof.invoice.uniqueCode}
                  </span>
                </div>
                <div className="h-px bg-amber-200 my-1" />
                <div className="flex justify-between items-baseline font-bold text-sm">
                  <span>Total yang Harus Ditransfer:</span>
                  <span className="font-mono text-[var(--ocean-900)]">
                    Rp {selectedOrderForProof.invoice.totalAmount.toLocaleString('id-ID')}
                  </span>
                </div>
              </div>

              {/* Pratinjau Dokumen / Slip Bukti Bayar */}
              <div className="space-y-2">
                <span className="font-bold text-slate-700 block text-xs">
                  Dokumen Slip Transfer dari Buyer:
                </span>
                <div className="border border-slate-200 rounded-lg p-3 bg-slate-50 flex flex-col items-center justify-center space-y-2">
                  <div className="w-full bg-white border border-slate-300 rounded p-4 text-center font-mono text-[11px] shadow-2xs space-y-1 text-slate-800">
                    <div className="font-bold text-xs text-slate-900">BANK MANDIRI TRANSFER BERHASIL</div>
                    <div className="text-[10px] text-slate-500">REF: MTR-20261124-883921</div>
                    <div className="h-px bg-slate-200 my-1.5" />
                    <div className="flex justify-between">
                      <span className="text-slate-500">Penerima:</span>
                      <span className="font-bold">PT FISHERY TRADE INDONESIA</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Rekening:</span>
                      <span>123-00-9876543-2</span>
                    </div>
                    <div className="flex justify-between font-bold text-slate-900 pt-1">
                      <span>Jumlah:</span>
                      <span className="text-emerald-700">
                        Rp {selectedOrderForProof.invoice.totalAmount.toLocaleString('id-ID')}
                      </span>
                    </div>
                    <div className="flex justify-between text-[10px] text-slate-500">
                      <span>Berita:</span>
                      <span>{selectedOrderForProof.invoice.invoiceNumber}</span>
                    </div>
                  </div>
                  <span className="text-[10px] text-slate-500">
                    Diunggah oleh {selectedOrderForProof.buyer?.name} pada hari ini
                  </span>
                </div>
              </div>

              {/* Form Alasan Tolak */}
              {isRejecting && (
                <div className="space-y-1.5 p-3 bg-rose-50 border border-rose-200 rounded-lg text-rose-900 animate-in fade-in">
                  <Label htmlFor="rejectReason" className="text-xs font-semibold text-rose-900">
                    Alasan Penolakan Bukti Bayar *
                  </Label>
                  <Input
                    id="rejectReason"
                    placeholder="Contoh: Nominal transfer kurang dari kode unik / mutasi belum masuk"
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    className="text-xs bg-white text-slate-900"
                  />
                  <div className="flex justify-end gap-2 pt-1">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setIsRejecting(false)}
                      className="text-xs h-8"
                    >
                      Batal Tolak
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      onClick={handleRejectPayment}
                      className="bg-rose-600 hover:bg-rose-700 text-white text-xs h-8"
                    >
                      Konfirmasi Tolak
                    </Button>
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              {!isRejecting && (
                <DialogFooter className="gap-2 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsRejecting(true)}
                    className="border-rose-300 text-rose-700 hover:bg-rose-50 text-xs min-h-[40px]"
                  >
                    Tolak Bukti Bayar
                  </Button>
                  <Button
                    type="button"
                    onClick={handleVerifyPayment}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold min-h-[40px] px-4 flex items-center gap-1.5"
                  >
                    <CheckIcon size={16} />
                    <span>Verifikasi & Tandai Lunas</span>
                  </Button>
                </DialogFooter>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
