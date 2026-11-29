'use client';

import React, { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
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
  Toast,
} from '@fisherytrade/ui';
import {
  FileTextIcon,
  CheckIcon,
  ChevronRightIcon,
  AlertCircleIcon,
  ShieldCheckIcon,
  WarehouseIcon,
  PackageIcon,
  ClockIcon,
  UserIcon,
  PlusIcon,
  TrashIcon,
  EyeIcon,
} from '@fisherytrade/ui/icons';
import {
  OrderItemData,
  CATALOG_COMMODITIES,
  WAREHOUSE_LIST,
  REGISTERED_BUYERS,
  generateNewInvoiceNumber,
  generateUniqueCode,
  getStoredOrders,
  saveStoredOrders,
  terbilang,
} from '../orders-data';
import { issueInvoiceAction } from '../actions';
import { A4InvoicePaperCanvas } from './A4InvoicePaperCanvas';

interface NewInvoiceClientProps {
  initialOrderId?: string;
}

export function NewInvoiceClient({ initialOrderId }: NewInvoiceClientProps) {
  const router = useRouter();
  const [allOrders, setAllOrders] = useState<OrderItemData[]>([]);

  // Selected existing order if coming from /orders?orderId=...
  const [selectedOrderId, setSelectedOrderId] = useState<string>(initialOrderId || 'NONE');

  // Mobile / Tablet Tab Toggle (< xl): 'editor' vs 'preview' (mirroring d:\cuti CV editor)
  const [mobileActiveView, setMobileActiveView] = useState<'editor' | 'preview'>('editor');

  // Load orders from localStorage / default on mount & generate client-side randoms safely
  useEffect(() => {
    const orders = getStoredOrders();
    setAllOrders(orders);
    if (initialOrderId && initialOrderId !== 'NONE') {
      setSelectedOrderId(initialOrderId);
    }
    setInvoiceNumber(generateNewInvoiceNumber());
    setUniqueCode(generateUniqueCode());
    setIssuedDate(new Date().toISOString().slice(0, 10));
  }, [initialOrderId]);

  // Form State (Deterministic initial values to prevent SSR hydration mismatch)
  const [invoiceNumber, setInvoiceNumber] = useState('INV-20261124-1001');
  const [issuedDate, setIssuedDate] = useState('2026-11-24');
  const [dueDays, setDueDays] = useState<number>(3);
  const [currency] = useState('IDR');

  // Buyer Form
  const [buyerCompany, setBuyerCompany] = useState(REGISTERED_BUYERS[0].company);
  const [buyerName, setBuyerName] = useState(REGISTERED_BUYERS[0].name);
  const [buyerEmail, setBuyerEmail] = useState(REGISTERED_BUYERS[0].email);
  const [buyerPhone, setBuyerPhone] = useState(REGISTERED_BUYERS[0].phone);
  const [buyerAddress, setBuyerAddress] = useState(REGISTERED_BUYERS[0].address);
  const [buyerCountry, setBuyerCountry] = useState(REGISTERED_BUYERS[0].country);
  const [buyerTaxId, setBuyerTaxId] = useState(REGISTERED_BUYERS[0].taxId);

  // Line Items
  const [lineItems, setLineItems] = useState([
    {
      id: 'item-init-1',
      sku: CATALOG_COMMODITIES[0].sku,
      nameId: CATALOG_COMMODITIES[0].nameId,
      nameEn: CATALOG_COMMODITIES[0].nameEn,
      species: CATALOG_COMMODITIES[0].species,
      form: CATALOG_COMMODITIES[0].form,
      grade: CATALOG_COMMODITIES[0].grade,
      packaging: CATALOG_COMMODITIES[0].packaging,
      hsCode: CATALOG_COMMODITIES[0].hsCode,
      warehouseCode: CATALOG_COMMODITIES[0].defaultWarehouseCode,
      quantityKg: 2500,
      pricePerKg: CATALOG_COMMODITIES[0].refPriceIdr,
    },
  ]);

  // Payment & Unique Code
  const [paymentMethod, setPaymentMethod] = useState<'BANK_TRANSFER' | 'QRIS_STATIC'>('BANK_TRANSFER');
  const [bankDestination, setBankDestination] = useState<'MANDIRI' | 'BCA'>('MANDIRI');
  const [uniqueCode, setUniqueCode] = useState<number>(247);
  const [termsNotes, setTermsNotes] = useState(
    '1. Pembayaran penuh (full payment) wajib diterima sebelum pelepasan Delivery Order (DO) cold storage.\n2. Mohon cantumkan No. Invoice pada berita transfer bank.\n3. Bukti transfer diunggah untuk verifikasi pelepasan muatan reefer kontainer.'
  );

  // Notification / Submit State
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successToast, setSuccessToast] = useState<string | null>(null);

  // Sync Form if selectedOrderId changes
  useEffect(() => {
    if (selectedOrderId && selectedOrderId !== 'NONE' && allOrders.length > 0) {
      const found = allOrders.find((o) => o.id === selectedOrderId || o.orderNumber === selectedOrderId);
      if (found) {
        setBuyerName(found.buyer?.name || '');
        setBuyerEmail(found.buyer?.email || '');
        setBuyerCompany(found.buyer?.company?.name || '');
        setBuyerCountry(found.buyer?.company?.country || 'ID');
        setBuyerAddress(found.buyer?.company?.address || '');
        setBuyerPhone(found.buyer?.company?.phone || '');

        if (found.items && found.items.length > 0) {
          setLineItems(
            found.items.map((it, idx) => ({
              id: `item-${idx}-${Date.now()}`,
              sku: it.product.sku,
              nameId: it.product.nameId,
              nameEn: it.product.nameEn || '',
              species: it.product.species || '',
              form: it.product.form || 'Olahan Beku',
              grade: it.product.grade || 'Grade A',
              packaging: it.product.packaging || 'Master Carton',
              hsCode: 'HS 0303.42.00',
              warehouseCode: it.warehouse.code,
              quantityKg: it.quantityKg,
              pricePerKg: it.pricePerKg,
            }))
          );
        }
      }
    }
  }, [selectedOrderId, allOrders]);

  // Computed Totals
  const subtotalCommodity = useMemo(() => {
    return lineItems.reduce((acc, it) => acc + (Number(it.quantityKg) || 0) * (Number(it.pricePerKg) || 0), 0);
  }, [lineItems]);

  const taxAmount = 0; // Bebas PPN Hasil Laut Ekspor PP 49/2022
  const grandTotal = subtotalCommodity + taxAmount + (paymentMethod === 'BANK_TRANSFER' ? uniqueCode : 0);

  const computedDueDate = useMemo(() => {
    const d = new Date(issuedDate);
    d.setDate(d.getDate() + dueDays);
    return d.toISOString().slice(0, 10);
  }, [issuedDate, dueDays]);

  // Item Actions
  const handleAddItem = () => {
    const nextComm = CATALOG_COMMODITIES[lineItems.length % CATALOG_COMMODITIES.length];
    setLineItems((prev) => [
      ...prev,
      {
        id: `item-${Date.now()}`,
        sku: nextComm.sku,
        nameId: nextComm.nameId,
        nameEn: nextComm.nameEn,
        species: nextComm.species,
        form: nextComm.form,
        grade: nextComm.grade,
        packaging: nextComm.packaging,
        hsCode: nextComm.hsCode,
        warehouseCode: nextComm.defaultWarehouseCode,
        quantityKg: 1000,
        pricePerKg: nextComm.refPriceIdr,
      },
    ]);
  };

  const handleRemoveItem = (index: number) => {
    if (lineItems.length <= 1) return;
    setLineItems((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleUpdateItem = (index: number, field: string, val: any) => {
    setLineItems((prev) =>
      prev.map((item, idx) => {
        if (idx === index) {
          if (field === 'sku') {
            const comm = CATALOG_COMMODITIES.find((c) => c.sku === val);
            if (comm) {
              return {
                ...item,
                sku: comm.sku,
                nameId: comm.nameId,
                nameEn: comm.nameEn,
                species: comm.species,
                form: comm.form,
                grade: comm.grade,
                packaging: comm.packaging,
                hsCode: comm.hsCode,
                warehouseCode: comm.defaultWarehouseCode,
                pricePerKg: comm.refPriceIdr,
              };
            }
          }
          return { ...item, [field]: val };
        }
        return item;
      })
    );
  };

  // Submit Handler
  const handleIssueInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    const now = new Date();
    const dueDate = new Date(computedDueDate);

    // Order number logic: connect to selected order or create new order ID
    const targetOrder = allOrders.find((o) => o.id === selectedOrderId || o.orderNumber === selectedOrderId);
    const orderNumber = targetOrder
      ? targetOrder.orderNumber
      : `ORD-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.floor(1000 + Math.random() * 9000)}`;

    const newInvoice = {
      id: `inv-${Date.now()}`,
      invoiceNumber,
      orderId: targetOrder?.id || `ord-${Date.now()}`,
      amount: subtotalCommodity,
      uniqueCode,
      totalAmount: grandTotal,
      currency: 'IDR',
      paymentMethod,
      status: 'UNPAID' as const,
      issuedAt: now,
      dueAt: dueDate,
      notes: termsNotes,
      paymentProofs: [],
    };

    let updatedOrders: OrderItemData[];

    if (targetOrder) {
      updatedOrders = allOrders.map((o) => {
        if (o.id === targetOrder.id) {
          return {
            ...o,
            status: 'AWAITING_PAYMENT' as const,
            totalAmount: subtotalCommodity,
            invoice: newInvoice,
          };
        }
        return o;
      });
    } else {
      const newOrderEntry: OrderItemData = {
        id: newInvoice.orderId,
        orderNumber,
        status: 'AWAITING_PAYMENT' as const,
        totalAmount: subtotalCommodity,
        currency: 'IDR',
        notes: termsNotes,
        shippingAddress: `${lineItems[0]?.warehouseCode || 'Gudang Cold Storage'} (Siap Ekspor)`,
        createdAt: now,
        buyer: {
          name: buyerName,
          email: buyerEmail,
          company: {
            name: buyerCompany,
            country: buyerCountry,
            address: buyerAddress,
            phone: buyerPhone,
          },
        },
        items: lineItems.map((it, idx) => ({
          id: `item-${Date.now()}-${idx}`,
          productId: `prod-${it.sku}`,
          warehouseId: `wh-${it.warehouseCode}`,
          quantityKg: Number(it.quantityKg) || 0,
          pricePerKg: Number(it.pricePerKg) || 0,
          subtotal: (Number(it.quantityKg) || 0) * (Number(it.pricePerKg) || 0),
          product: {
            sku: it.sku,
            nameId: it.nameId,
            nameEn: it.nameEn,
            species: it.species,
            form: it.form,
            grade: it.grade,
            packaging: it.packaging,
          },
          warehouse: {
            code: it.warehouseCode,
            name: WAREHOUSE_LIST.find((w) => w.code === it.warehouseCode)?.name || it.warehouseCode,
            city: WAREHOUSE_LIST.find((w) => w.code === it.warehouseCode)?.city || '',
          },
        })),
        invoice: newInvoice,
      };

      updatedOrders = [newOrderEntry, ...allOrders];
    }

    // Persist to localStorage
    saveStoredOrders(updatedOrders);
    setAllOrders(updatedOrders);

    // Call server action in background
    if (targetOrder) {
      issueInvoiceAction({
        orderId: targetOrder.id,
        paymentMethod,
        dueDays,
        notes: termsNotes,
      }).catch((err) => console.log('Server action fallback:', err));
    }

    setSuccessToast(`Invoice ${invoiceNumber} berhasil diterbitkan dengan total Rp ${grandTotal.toLocaleString('id-ID')}!`);
    setIsSubmitting(false);

    // Redirect to orders page after short moment
    setTimeout(() => {
      router.push('/orders');
    }, 1800);
  };

  const handleCopyPaymentSnippet = () => {
    const text = `[TAGIHAN RESMI FISHERYTRADE]
No. Invoice: ${invoiceNumber}
Jatuh Tempo: ${new Date(computedDueDate).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
Penerima: PT Fishery Trade Indonesia

RINCIAN TAGIHAN:
Subtotal: Rp ${subtotalCommodity.toLocaleString('id-ID')}
Kode Unik Rekening: + Rp ${uniqueCode}
TOTAL TRANSFER: Rp ${grandTotal.toLocaleString('id-ID')} (WAJIB TEPAT)

REKENING RESMI ESCROW:
1. Bank Mandiri: 123-00-9876543-2 a/n PT Fishery Trade Indonesia
2. BCA: 880-1234-567 a/n PT Fishery Trade Indonesia

*Mohon cantumkan No. Invoice (${invoiceNumber}) pada berita transfer.`;

    navigator.clipboard?.writeText(text);
    setSuccessToast('Instruksi pembayaran berhasil disalin ke clipboard!');
    setTimeout(() => setSuccessToast(null), 3000);
  };

  return (
    <div className="space-y-6 w-full max-w-full pb-16 print:p-0 print:m-0 print:pb-0 print:space-y-0">
      {/* Floating Toast Notification (Zero Layout Shift) */}
      <div className="print:hidden">
        <Toast
          open={!!successToast}
          type="success"
          message={successToast}
          onClose={() => setSuccessToast(null)}
        />
      </div>

      {/* Page Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 print:hidden">
        <div className="min-w-0">
          <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            Penerbitan Invoice Baru
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            Buat invoice penjualan dan periksa rincian tagihan sebelum diterbitkan.
          </p>
        </div>

        {/* Quick Top Actions */}
        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <Button
            type="button"
            variant="outline"
            onClick={handleCopyPaymentSnippet}
            className="text-xs min-h-[44px] px-3 text-slate-700 hover:text-slate-900"
          >
            <FileTextIcon size={14} className="mr-1.5" />
            <span>Salin WA</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => window.print()}
            className="text-xs min-h-[44px] px-3 text-slate-700 hover:text-slate-900"
          >
            <span>Cetak</span>
          </Button>
          <Button
            onClick={handleIssueInvoice}
            disabled={isSubmitting}
            className="bg-[var(--ocean-600)] hover:bg-[var(--ocean-700)] text-white text-xs font-bold min-h-[44px] px-4 shadow-xs flex items-center gap-1.5 transition-transform active:scale-98"
          >
            <CheckIcon size={16} />
            <span>{isSubmitting ? 'Menerbitkan...' : 'Terbitkan Invoice'}</span>
          </Button>
        </div>
      </div>

      {/* Mobile / Tablet Segmented Toggle (< xl) mirroring d:\cuti CV editor */}
      <div className="block xl:hidden w-full no-print">
        <div className="p-1 rounded-xl bg-slate-100 border border-slate-200 flex items-center gap-1 shadow-2xs">
          <button
            type="button"
            onClick={() => setMobileActiveView('editor')}
            className={`flex-1 py-2 px-3 rounded-lg font-bold text-xs flex items-center justify-center gap-2 transition min-h-[42px] cursor-pointer ${
              mobileActiveView === 'editor'
                ? 'bg-[var(--ocean-600)] text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileTextIcon size={14} />
            <span>Formulir Invoice</span>
          </button>
          <button
            type="button"
            onClick={() => setMobileActiveView('preview')}
            className={`flex-1 py-2 px-3 rounded-lg font-bold text-xs flex items-center justify-center gap-2 transition min-h-[42px] cursor-pointer ${
              mobileActiveView === 'preview'
                ? 'bg-[var(--ocean-600)] text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <EyeIcon size={14} />
            <span>Pratinjau Dokumen (A4)</span>
          </button>
        </div>
      </div>

      {/* Workspace Grid 12 Kolom: Kiri (A4 Document Canvas Lega) + Kanan (Formulir Input) Mirip d:\cuti */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start print:block print:w-full print:m-0 print:p-0">
        {/* ========================================================================= */}
        {/* KOLOM KIRI (6-7 Kolom): Live Real-Time Commercial Proforma A4 Document    */}
        {/* ========================================================================= */}
        <div
          className={`xl:col-span-6 2xl:col-span-7 sticky top-4 print:col-span-12 print:static print:w-full print:m-0 print:p-0 print:block ${
            mobileActiveView === 'preview' ? 'block' : 'hidden xl:block'
          }`}
        >
          <A4InvoicePaperCanvas
            invoiceNumber={invoiceNumber}
            issuedDate={issuedDate}
            computedDueDate={computedDueDate}
            buyerCompany={buyerCompany}
            buyerName={buyerName}
            buyerEmail={buyerEmail}
            buyerPhone={buyerPhone}
            buyerAddress={buyerAddress}
            buyerCountry={buyerCountry}
            buyerTaxId={buyerTaxId}
            lineItems={lineItems}
            subtotalCommodity={subtotalCommodity}
            uniqueCode={uniqueCode}
            grandTotal={grandTotal}
            paymentMethod={paymentMethod}
            termsNotes={termsNotes}
            onPrint={() => window.print()}
          />
        </div>

        {/* ========================================================================= */}
        {/* KOLOM KANAN (6-5 Kolom): Formulir Lengkap Pembuatan Invoice               */}
        {/* ========================================================================= */}
        <form
          onSubmit={handleIssueInvoice}
          className={`xl:col-span-6 2xl:col-span-5 space-y-5 print:hidden ${
            mobileActiveView === 'editor' ? 'block' : 'hidden xl:block'
          }`}
        >
          {/* Card 1: Metadata Invoice & Kaitan Pesanan */}
          <Card className="border-slate-200 bg-white shadow-xs rounded-xl">
            <CardHeader className="pb-3 border-b border-slate-100 flex flex-row items-center justify-between">
              <div className="flex items-center gap-2">
                <FileTextIcon size={16} className="text-[var(--ocean-600)]" />
                <CardTitle className="text-sm font-bold text-slate-900">1. Metadata & Masa Berlaku Invoice</CardTitle>
              </div>
              <span className="text-[11px] text-slate-500 font-mono font-medium">Standar Ekspor RI</span>
            </CardHeader>
            <CardContent className="p-4 sm:p-5 space-y-4">
              {/* Opsi Kaitan Pesanan Terdaftar */}
              <div className="space-y-1.5">
                <Label htmlFor="orderSelect" className="text-xs font-semibold text-slate-700 flex items-center justify-between">
                  <span>Hubungkan dengan Pesanan Terdaftar (Opsional)</span>
                  <span className="text-[11px] text-slate-400 font-normal">Otomatis mengisi rincian pembeli & lot</span>
                </Label>
                <select
                  id="orderSelect"
                  value={selectedOrderId}
                  onChange={(e) => setSelectedOrderId(e.target.value)}
                  className="h-10 px-3 w-full text-xs border border-slate-200 rounded-lg bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-[var(--ocean-600)]"
                >
                  <option value="NONE">-- Transaksi Baru Langsung (Input Manual) --</option>
                  {allOrders.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.orderNumber} | {o.buyer?.company?.name || o.buyer?.name} | Rp {o.totalAmount.toLocaleString('id-ID')} ({o.status})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                <div className="space-y-1.5">
                  <Label htmlFor="invNum" className="text-xs font-semibold text-slate-700">
                    Nomor Invoice Resmi *
                  </Label>
                  <Input
                    id="invNum"
                    required
                    value={invoiceNumber}
                    onChange={(e) => setInvoiceNumber(e.target.value)}
                    className="text-xs font-mono font-bold"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="issueDate" className="text-xs font-semibold text-slate-700">
                    Tanggal Terbit *
                  </Label>
                  <Input
                    id="issueDate"
                    type="date"
                    required
                    value={issuedDate}
                    onChange={(e) => setIssuedDate(e.target.value)}
                    className="text-xs font-mono"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="dueDaysSelect" className="text-xs font-semibold text-slate-700">
                    Jatuh Tempo (Batas Bayar) *
                  </Label>
                  <select
                    id="dueDaysSelect"
                    value={dueDays}
                    onChange={(e) => setDueDays(Number(e.target.value))}
                    className="h-10 px-3 w-full text-xs border border-slate-200 rounded-lg bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-[var(--ocean-600)]"
                  >
                    <option value={3}>3 Hari Kalender (Standar)</option>
                    <option value={7}>7 Hari Kalender</option>
                    <option value={14}>14 Hari Kalender</option>
                    <option value={30}>30 Hari Kalender (Termin)</option>
                  </select>
                </div>
              </div>

              <div className="p-2.5 bg-slate-50 border border-slate-200/80 rounded-lg flex items-center justify-between text-xs">
                <span className="text-slate-500">Batas Waktu Pembayaran Terhitung:</span>
                <span className="font-mono font-bold text-amber-800">
                  {new Date(computedDueDate).toLocaleDateString('id-ID', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  })}
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Card 2: Entitas Pembeli & Penagihan (Bill To) */}
          <Card className="border-slate-200 bg-white shadow-xs rounded-xl">
            <CardHeader className="pb-3 border-b border-slate-100 flex flex-row items-center justify-between">
              <div className="flex items-center gap-2">
                <UserIcon size={16} className="text-[var(--ocean-600)]" />
                <CardTitle className="text-sm font-bold text-slate-900">2. Entitas Pembeli & Penagihan (Bill To)</CardTitle>
              </div>
              <select
                aria-label="Pilih Template Mitra Terdaftar"
                onChange={(e) => {
                  const b = REGISTERED_BUYERS.find((x) => x.company === e.target.value);
                  if (b) {
                    setBuyerCompany(b.company);
                    setBuyerName(b.name);
                    setBuyerEmail(b.email);
                    setBuyerPhone(b.phone);
                    setBuyerAddress(b.address);
                    setBuyerCountry(b.country);
                    setBuyerTaxId(b.taxId);
                  }
                }}
                className="text-xs h-7 px-2 border border-slate-200 rounded bg-slate-50 text-slate-700"
              >
                <option value="">Pilih Preset Mitra...</option>
                {REGISTERED_BUYERS.map((b) => (
                  <option key={b.company} value={b.company}>
                    {b.company} ({b.country})
                  </option>
                ))}
              </select>
            </CardHeader>
            <CardContent className="p-4 sm:p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="buyerCompany" className="text-xs font-semibold text-slate-700">
                    Nama Perusahaan Pembeli (Legal Entity) *
                  </Label>
                  <Input
                    id="buyerCompany"
                    required
                    value={buyerCompany}
                    onChange={(e) => setBuyerCompany(e.target.value)}
                    className="text-xs font-semibold"
                    placeholder="Contoh: Tokyo Marine Trading Co., Ltd."
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="buyerName" className="text-xs font-semibold text-slate-700">
                    Nama PIC / Kontak Person *
                  </Label>
                  <Input
                    id="buyerName"
                    required
                    value={buyerName}
                    onChange={(e) => setBuyerName(e.target.value)}
                    className="text-xs"
                    placeholder="Contoh: Kenji Takahashi"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="buyerCountry" className="text-xs font-semibold text-slate-700">
                    Negara Tujuan *
                  </Label>
                  <Input
                    id="buyerCountry"
                    required
                    value={buyerCountry}
                    onChange={(e) => setBuyerCountry(e.target.value)}
                    className="text-xs font-mono uppercase"
                    placeholder="JP, US, CN, SG, ID"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="buyerEmail" className="text-xs font-semibold text-slate-700">
                    Email Tagihan
                  </Label>
                  <Input
                    id="buyerEmail"
                    type="email"
                    value={buyerEmail}
                    onChange={(e) => setBuyerEmail(e.target.value)}
                    className="text-xs"
                    placeholder="billing@buyer.com"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="buyerPhone" className="text-xs font-semibold text-slate-700">
                    Telepon / WhatsApp
                  </Label>
                  <Input
                    id="buyerPhone"
                    value={buyerPhone}
                    onChange={(e) => setBuyerPhone(e.target.value)}
                    className="text-xs"
                    placeholder="+81-3-5555-0199"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="buyerAddress" className="text-xs font-semibold text-slate-700">
                  Alamat Lengkap Penagihan (Billing Address)
                </Label>
                <textarea
                  id="buyerAddress"
                  rows={2}
                  value={buyerAddress}
                  onChange={(e) => setBuyerAddress(e.target.value)}
                  className="w-full p-2.5 text-xs border border-slate-200 rounded-lg bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-[var(--ocean-600)]"
                  placeholder="Gedung, Jalan, Kota, Kode Pos, Negara"
                />
              </div>
            </CardContent>
          </Card>

          {/* Card 3: Rincian Komoditas & Cold Storage (Line Items) */}
          <Card className="border-slate-200 bg-white shadow-xs rounded-xl">
            <CardHeader className="pb-3 border-b border-slate-100 flex flex-row items-center justify-between">
              <div className="flex items-center gap-2">
                <PackageIcon size={16} className="text-[var(--ocean-600)]" />
                <CardTitle className="text-sm font-bold text-slate-900">3. Rincian Komoditas & Gudang Cold Storage</CardTitle>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleAddItem}
                className="text-xs h-7 px-2.5 font-semibold text-[var(--ocean-700)] border-[var(--ocean-300)] hover:bg-[var(--ocean-50)]"
              >
                <PlusIcon size={12} className="mr-1" />
                Tambah Komoditas
              </Button>
            </CardHeader>
            <CardContent className="p-4 sm:p-5 space-y-4">
              <div className="space-y-3">
                {lineItems.map((item, index) => {
                  const itemSubtotal = (Number(item.quantityKg) || 0) * (Number(item.pricePerKg) || 0);
                  return (
                    <div
                      key={item.id}
                      className="p-3.5 border border-slate-200 rounded-lg bg-slate-50/60 space-y-3 relative group"
                    >
                      <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-2">
                        <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                          <span className="h-4 w-4 rounded-full bg-[var(--ocean-100)] text-[var(--ocean-900)] flex items-center justify-center text-[10px]">
                            {index + 1}
                          </span>
                          Komoditas Ekspor
                        </span>
                        {lineItems.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveItem(index)}
                            className="text-slate-400 hover:text-rose-600 transition-colors p-1"
                            title="Hapus komoditas ini"
                          >
                            <TrashIcon size={14} />
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="text-[11px] font-semibold text-slate-600 block">Pilih Komoditas Master</label>
                          <select
                            value={item.sku}
                            onChange={(e) => handleUpdateItem(index, 'sku', e.target.value)}
                            className="h-9 px-2.5 w-full text-xs border border-slate-200 rounded-md bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-[var(--ocean-600)]"
                          >
                            {CATALOG_COMMODITIES.map((c) => (
                              <option key={c.sku} value={c.sku}>
                                {c.nameId} ({c.species})
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="space-y-1">
                          <label className="text-[11px] font-semibold text-slate-600 block">Fasilitas Cold Storage Asal</label>
                          <select
                            value={item.warehouseCode}
                            onChange={(e) => handleUpdateItem(index, 'warehouseCode', e.target.value)}
                            className="h-9 px-2.5 w-full text-xs border border-slate-200 rounded-md bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-[var(--ocean-600)]"
                          >
                            {WAREHOUSE_LIST.map((w) => (
                              <option key={w.code} value={w.code}>
                                {w.name} ({w.city})
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 items-end">
                        <div className="space-y-1">
                          <label className="text-[11px] font-semibold text-slate-600 block">Volume (kg) *</label>
                          <Input
                            type="number"
                            min={1}
                            value={item.quantityKg}
                            onChange={(e) => handleUpdateItem(index, 'quantityKg', e.target.value)}
                            className="text-xs h-9 font-mono tabular-nums font-semibold"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-[11px] font-semibold text-slate-600 block">Harga Kesepakatan (Rp/kg) *</label>
                          <Input
                            type="number"
                            min={1000}
                            step={500}
                            value={item.pricePerKg}
                            onChange={(e) => handleUpdateItem(index, 'pricePerKg', e.target.value)}
                            className="text-xs h-9 font-mono tabular-nums font-semibold"
                          />
                        </div>

                        <div className="col-span-2 sm:col-span-1 text-right sm:text-right pb-1">
                          <span className="text-[10px] text-slate-500 uppercase block">Subtotal Item:</span>
                          <span className="font-mono font-bold text-xs text-slate-900 tabular-nums">
                            Rp {itemSubtotal.toLocaleString('id-ID')}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Rangkuman Subtotal */}
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-between text-xs">
                <span className="text-slate-600 font-medium">Subtotal Keseluruhan Komoditas ({lineItems.length} lot):</span>
                <span className="font-mono font-bold text-sm text-slate-900 tabular-nums">
                  Rp {subtotalCommodity.toLocaleString('id-ID')}
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Card 4: Metode Pembayaran, Rekening Escrow & Kode Unik 3 Digit */}
          <Card className="border-slate-200 bg-white shadow-xs rounded-xl">
            <CardHeader className="pb-3 border-b border-slate-100 flex flex-row items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheckIcon size={16} className="text-teal-700" />
                <CardTitle className="text-sm font-bold text-slate-900">
                  4. Ketentuan Pembayaran & Kode Unik 3 Digit
                </CardTitle>
              </div>
              <Badge variant="secondary" className="text-[10px] font-mono font-semibold">
                Auto-Matching Mutasi
              </Badge>
            </CardHeader>
            <CardContent className="p-4 sm:p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="payMethod" className="text-xs font-semibold text-slate-700">
                    Kanal Pembayaran Resmi *
                  </Label>
                  <select
                    id="payMethod"
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value as any)}
                    className="h-10 px-3 w-full text-xs border border-slate-200 rounded-lg bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-[var(--ocean-600)]"
                  >
                    <option value="BANK_TRANSFER">Transfer Bank (Escrow Resmi Mandiri / BCA)</option>
                    <option value="QRIS_STATIC">QRIS Statis Kode Unik (GoPay / ShopeePay / Mandiri)</option>
                  </select>
                </div>

                {paymentMethod === 'BANK_TRANSFER' && (
                  <div className="space-y-1.5">
                    <Label htmlFor="bankDest" className="text-xs font-semibold text-slate-700">
                      Rekening Escrow Penampung *
                    </Label>
                    <select
                      id="bankDest"
                      value={bankDestination}
                      onChange={(e) => setBankDestination(e.target.value as any)}
                      className="h-10 px-3 w-full text-xs border border-slate-200 rounded-lg bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-[var(--ocean-600)]"
                    >
                      <option value="MANDIRI">Bank Mandiri (123-00-9876543-2)</option>
                      <option value="BCA">BCA (880-1234-567)</option>
                    </select>
                  </div>
                )}
              </div>

              {/* Box Kode Unik 3 Digit */}
              <div className="p-4 bg-teal-50/70 border border-teal-200 rounded-xl space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-teal-950 uppercase tracking-wider flex items-center gap-1.5">
                    <ShieldCheckIcon size={15} className="text-teal-700" />
                    Kalkulasi Kode Unik Verifikasi Mutasi (3 Digit)
                  </span>
                  <button
                    type="button"
                    onClick={() => setUniqueCode(generateUniqueCode())}
                    className="text-xs font-bold text-[var(--ocean-700)] hover:underline"
                  >
                    Acak Ulang Kode
                  </button>
                </div>

                <div className="space-y-1.5 text-xs text-slate-700">
                  <div className="flex justify-between">
                    <span>Subtotal Nilai Komoditas:</span>
                    <span className="font-mono">Rp {subtotalCommodity.toLocaleString('id-ID')}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span>Kode Unik Verifikasi Rekening:</span>
                    <span className="font-mono font-bold text-teal-800 bg-teal-100/90 px-2 py-0.5 rounded text-xs">
                      + Rp {uniqueCode}
                    </span>
                  </div>
                  <div className="h-px bg-teal-200 my-1" />
                  <div className="flex justify-between items-baseline pt-0.5">
                    <span className="font-bold text-slate-950 text-sm">TOTAL TAGIHAN TRANSFER (WAJIB TEPAT):</span>
                    <span className="font-mono font-black text-base text-[var(--ocean-800)]">
                      Rp {grandTotal.toLocaleString('id-ID')}
                    </span>
                  </div>
                </div>
                <p className="text-[11px] text-teal-800/80 leading-normal">
                  *Buyer wajib mentransfer dengan 3 digit terakhir yang tepat agar mutasi rekening cocok otomatis dan surat jalan (Delivery Order) dapat segera diterbitkan.
                </p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="terms" className="text-xs font-semibold text-slate-700">
                  Syarat & Ketentuan Penyerahan Barang (Tercantum pada Invoice)
                </Label>
                <textarea
                  id="terms"
                  rows={3}
                  value={termsNotes}
                  onChange={(e) => setTermsNotes(e.target.value)}
                  className="w-full p-2.5 text-xs border border-slate-200 rounded-lg bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-[var(--ocean-600)]"
                />
              </div>
            </CardContent>
          </Card>

          {/* Bottom Action Footer */}
          <div className="p-4 bg-white border border-slate-200 rounded-xl shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
            <Link href="/orders">
              <Button type="button" variant="outline" className="text-xs min-h-[42px] px-4 w-full sm:w-auto">
                Batal & Kembali ke Daftar
              </Button>
            </Link>

            <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={() => window.print()}
                className="text-xs min-h-[42px] px-3 hidden sm:flex items-center gap-1.5"
              >
                <span>Pratinjau Cetak</span>
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="bg-[var(--ocean-600)] hover:bg-[var(--ocean-700)] text-white text-xs font-bold min-h-[42px] px-5 w-full sm:w-auto shadow-xs flex items-center justify-center gap-1.5 transition-transform active:scale-98"
              >
                <CheckIcon size={16} />
                <span>{isSubmitting ? 'Memproses Penerbitan...' : 'Terbitkan & Kunci Tagihan'}</span>
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
