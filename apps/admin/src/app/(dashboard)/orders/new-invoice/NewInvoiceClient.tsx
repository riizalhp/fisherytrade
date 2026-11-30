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
  Button,
  Input,
  Label,
  Textarea,
  Toast,
} from '@fisherytrade/ui';
import {
  FileTextIcon,
  CheckIcon,
  AlertCircleIcon,
  ShieldCheckIcon,
  PackageIcon,
  UserIcon,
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
} from '../orders-data';
import { issueInvoiceAction } from '../actions';
import { A4InvoicePaperCanvas } from './A4InvoicePaperCanvas';
import { DataLookupPicker, type LookupItem } from './components/DataLookupPicker';
import { InvoiceLineItemsGrid } from './components/InvoiceLineItemsGrid';
import type {
  InvoiceBuyerDirectoryItem,
  InvoiceCommodityCatalogItem,
  InvoiceLineItem,
  InvoiceStockMapItem,
  InvoiceWarehouseItem,
} from './types';

interface NewInvoiceClientProps {
  initialOrderId?: string;
  initialOrders?: OrderItemData[];
  initialBuyers?: InvoiceBuyerDirectoryItem[];
  initialCommodities?: InvoiceCommodityCatalogItem[];
  initialWarehouses?: InvoiceWarehouseItem[];
  initialStocks?: InvoiceStockMapItem[];
}

type DesktopViewMode = 'focus' | 'split' | 'preview';

const DUE_DAY_PRESETS = [3, 7, 14, 30, 60];

const DEFAULT_TERMS =
  '1. Pembayaran penuh (full payment) wajib diterima sebelum pelepasan Delivery Order (DO) cold storage.\n2. Mohon cantumkan No. Invoice pada berita transfer bank.\n3. Bukti transfer diunggah untuk verifikasi pelepasan muatan reefer kontainer.';

export function NewInvoiceClient({
  initialOrderId,
  initialOrders = [],
  initialBuyers = [],
  initialCommodities = [],
  initialWarehouses = [],
  initialStocks = [],
}: NewInvoiceClientProps) {
  const router = useRouter();

  const buyersCatalog: InvoiceBuyerDirectoryItem[] = useMemo(() => {
    if (initialBuyers.length > 0) return initialBuyers;
    return REGISTERED_BUYERS.map((b, i) => ({
      id: `demo-buyer-${i}`,
      company: b.company,
      name: b.name,
      email: b.email,
      phone: b.phone,
      address: b.address,
      country: b.country,
      taxId: b.taxId,
      businessType: 'Seafood Importer',
    }));
  }, [initialBuyers]);

  const commoditiesCatalog: InvoiceCommodityCatalogItem[] = useMemo(() => {
    if (initialCommodities.length > 0) return initialCommodities;
    return CATALOG_COMMODITIES.map((c) => ({
      id: c.sku,
      sku: c.sku,
      nameId: c.nameId,
      nameEn: c.nameEn,
      species: c.species,
      form: c.form,
      grade: c.grade,
      packaging: c.packaging,
      minOrderKg: c.minOrderKg,
      refPriceIdr: c.refPriceIdr,
      defaultWarehouseCode: c.defaultWarehouseCode,
      hsCode: c.hsCode,
    }));
  }, [initialCommodities]);

  const warehousesCatalog: InvoiceWarehouseItem[] = useMemo(() => {
    if (initialWarehouses.length > 0) return initialWarehouses;
    return WAREHOUSE_LIST.map((w) => ({
      id: w.code,
      code: w.code,
      name: w.name,
      city: w.city,
      province: w.province,
    }));
  }, [initialWarehouses]);

  const [allOrders, setAllOrders] = useState<OrderItemData[]>(initialOrders);
  const [selectedOrderId, setSelectedOrderId] = useState<string>(initialOrderId || 'NONE');
  const [selectedBuyerId, setSelectedBuyerId] = useState<string>(buyersCatalog[0]?.id || '');

  // Responsive workspace modes:
  // - Desktop < 2xl (1280x800): default 'focus' (wide comfortable data-entry table, zero horizontal squeeze)
  // - Desktop >= 2xl (1536px+): user can switch to 'split' or auto-upgrade
  const [desktopMode, setDesktopMode] = useState<DesktopViewMode>('focus');
  const [mobileActiveView, setMobileActiveView] = useState<'editor' | 'preview'>('editor');

  useEffect(() => {
    const stored = getStoredOrders();
    // Gabungkan order DB + localStorage tanpa duplikasi orderNumber
    const mergedMap = new Map<string, OrderItemData>();
    for (const o of initialOrders) {
      mergedMap.set(o.orderNumber, o);
    }
    for (const o of stored) {
      if (!mergedMap.has(o.orderNumber)) {
        mergedMap.set(o.orderNumber, o);
      }
    }
    setAllOrders(Array.from(mergedMap.values()));

    if (initialOrderId && initialOrderId !== 'NONE') {
      setSelectedOrderId(initialOrderId);
    }
    setInvoiceNumber(generateNewInvoiceNumber());
    setUniqueCode(generateUniqueCode());
    setIssuedDate(new Date().toISOString().slice(0, 10));

    if (typeof window !== 'undefined' && window.innerWidth >= 1536) {
      setDesktopMode('split');
    }
  }, [initialOrderId, initialOrders]);

  // Form State
  const [invoiceNumber, setInvoiceNumber] = useState('INV-20261124-1001');
  const [issuedDate, setIssuedDate] = useState('2026-11-24');
  const [dueDays, setDueDays] = useState<number>(3);

  // Buyer Form
  const [buyerCompany, setBuyerCompany] = useState(buyersCatalog[0]?.company || '');
  const [buyerName, setBuyerName] = useState(buyersCatalog[0]?.name || '');
  const [buyerEmail, setBuyerEmail] = useState(buyersCatalog[0]?.email || '');
  const [buyerPhone, setBuyerPhone] = useState(buyersCatalog[0]?.phone || '');
  const [buyerAddress, setBuyerAddress] = useState(buyersCatalog[0]?.address || '');
  const [buyerCountry, setBuyerCountry] = useState(buyersCatalog[0]?.country || 'ID');
  const [buyerTaxId, setBuyerTaxId] = useState(buyersCatalog[0]?.taxId || '');

  // Line Items
  const [lineItems, setLineItems] = useState<InvoiceLineItem[]>(() => {
    const first = commoditiesCatalog[0] || CATALOG_COMMODITIES[0];
    return [
      {
        id: 'item-init-1',
        sku: first.sku,
        nameId: first.nameId,
        nameEn: first.nameEn,
        species: first.species,
        form: first.form,
        grade: first.grade,
        packaging: first.packaging,
        hsCode: first.hsCode,
        warehouseCode: first.defaultWarehouseCode || warehousesCatalog[0]?.code || 'JKT-01',
        quantityKg: 2500,
        pricePerKg: first.refPriceIdr,
      },
    ];
  });

  // Payment & Unique Code
  const [paymentMethod, setPaymentMethod] = useState<'BANK_TRANSFER' | 'QRIS_STATIC'>('BANK_TRANSFER');
  const [bankDestination, setBankDestination] = useState<'MANDIRI' | 'BCA'>('MANDIRI');
  const [uniqueCode, setUniqueCode] = useState<number>(247);
  const [termsNotes, setTermsNotes] = useState(DEFAULT_TERMS);

  // Feedback / Validation State
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [successToast, setSuccessToast] = useState<string | null>(null);

  // Sync Form if selectedOrderId changes
  useEffect(() => {
    if (selectedOrderId && selectedOrderId !== 'NONE' && allOrders.length > 0) {
      const found = allOrders.find(
        (o) => o.id === selectedOrderId || o.orderNumber === selectedOrderId
      );
      if (found) {
        setSelectedBuyerId('');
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
              hsCode:
                commoditiesCatalog.find((c) => c.sku === it.product.sku)?.hsCode || 'HS 0303.42.00',
              warehouseCode: it.warehouse.code,
              quantityKg: it.quantityKg,
              pricePerKg: it.pricePerKg,
            }))
          );
        }
      }
    }
  }, [selectedOrderId, allOrders, commoditiesCatalog]);

  // Lookup Items: Orders
  const orderLookupItems: LookupItem<OrderItemData>[] = useMemo(() => {
    return allOrders.map((o) => {
      const companyName = o.buyer?.company?.name || o.buyer?.name || 'Buyer';
      const totalKg = (o.items || []).reduce((acc, it) => acc + (Number(it.quantityKg) || 0), 0);
      const hasInvoice = Boolean(o.invoice);
      return {
        id: o.id,
        title: `${o.orderNumber} — ${companyName}`,
        subtitle: `PIC: ${o.buyer?.name || '-'} • ${(o.items || []).length} komoditas (${totalKg.toLocaleString('id-ID')} kg) • ${o.items?.[0]?.product?.nameId || ''}`,
        metaRight: `Rp ${o.totalAmount.toLocaleString('id-ID')}`,
        badgeText: hasInvoice ? `Invoice: ${o.invoice?.invoiceNumber}` : o.status,
        badgeTone: o.status === 'DRAFT' ? 'warning' : o.status === 'PAID' ? 'success' : 'muted',
        searchText: `${o.orderNumber} ${companyName} ${o.buyer?.name || ''} ${o.status} ${o.invoice?.invoiceNumber || ''} ${(o.items || []).map((i) => `${i.product.sku} ${i.product.nameId}`).join(' ')}`,
        filterKey: !hasInvoice ? 'UNBILLED' : o.status,
        raw: o,
      };
    });
  }, [allOrders]);

  const selectedOrderRecord = useMemo(
    () =>
      selectedOrderId && selectedOrderId !== 'NONE'
        ? allOrders.find((o) => o.id === selectedOrderId || o.orderNumber === selectedOrderId) || null
        : null,
    [allOrders, selectedOrderId]
  );

  // Lookup Items: Buyers
  const buyerLookupItems: LookupItem<InvoiceBuyerDirectoryItem>[] = useMemo(() => {
    return buyersCatalog.map((b) => ({
      id: b.id,
      title: b.company,
      subtitle: `PIC: ${b.name || '-'} • ${b.email || 'Email belum diisi'} • ${b.address || 'Alamat belum diisi'}`,
      metaRight: b.country,
      badgeText: b.businessType || 'Partner B2B',
      badgeTone: 'muted',
      searchText: `${b.company} ${b.name} ${b.email} ${b.phone} ${b.country} ${b.address} ${b.taxId || ''} ${b.businessType || ''}`,
      filterKey: b.country,
      raw: b,
    }));
  }, [buyersCatalog]);

  const buyerCountryChips = useMemo(() => {
    const uniq = Array.from(new Set(buyersCatalog.map((b) => b.country).filter(Boolean))).slice(0, 6);
    if (uniq.length <= 1) return undefined;
    return [
      { value: 'ALL', label: `Semua Negara (${buyersCatalog.length})` },
      ...uniq.map((c) => ({ value: c, label: c })),
    ];
  }, [buyersCatalog]);

  // Computed Totals
  const subtotalCommodity = useMemo(() => {
    return lineItems.reduce(
      (acc, it) => acc + (Number(it.quantityKg) || 0) * (Number(it.pricePerKg) || 0),
      0
    );
  }, [lineItems]);

  const totalWeightKg = useMemo(() => {
    return lineItems.reduce((acc, it) => acc + (Number(it.quantityKg) || 0), 0);
  }, [lineItems]);

  const taxAmount = 0;
  const grandTotal = subtotalCommodity + taxAmount + (paymentMethod === 'BANK_TRANSFER' ? uniqueCode : 0);

  const computedDueDate = useMemo(() => {
    const d = new Date(issuedDate);
    if (Number.isNaN(d.getTime())) return issuedDate;
    d.setDate(d.getDate() + Math.max(1, Number(dueDays) || 1));
    return d.toISOString().slice(0, 10);
  }, [issuedDate, dueDays]);

  // Line Item Handlers
  const handleAddSingleItem = () => {
    const nextComm = commoditiesCatalog[lineItems.length % commoditiesCatalog.length];
    if (!nextComm) return;
    setLineItems((prev) => [
      ...prev,
      {
        id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        sku: nextComm.sku,
        nameId: nextComm.nameId,
        nameEn: nextComm.nameEn,
        species: nextComm.species,
        form: nextComm.form,
        grade: nextComm.grade,
        packaging: nextComm.packaging,
        hsCode: nextComm.hsCode,
        warehouseCode: nextComm.defaultWarehouseCode || warehousesCatalog[0]?.code || 'JKT-01',
        quantityKg: Math.max(nextComm.minOrderKg || 100, 1000),
        pricePerKg: nextComm.refPriceIdr,
      },
    ]);
  };

  const handleAddBatchItems = (batch: InvoiceLineItem[]) => {
    if (batch.length === 0) return;
    setLineItems((prev) => [...prev, ...batch]);
    setSuccessToast(`${batch.length} komoditas berhasil ditambahkan ke daftar tagihan.`);
    setTimeout(() => setSuccessToast(null), 3500);
  };

  const handleDuplicateItem = (index: number) => {
    const src = lineItems[index];
    if (!src) return;
    const copy: InvoiceLineItem = {
      ...src,
      id: `item-dup-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    };
    setLineItems((prev) => {
      const next = [...prev];
      next.splice(index + 1, 0, copy);
      return next;
    });
  };

  const handleRemoveItem = (index: number) => {
    if (lineItems.length <= 1) return;
    setLineItems((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleRemoveBatch = (ids: string[]) => {
    setLineItems((prev) => {
      const remaining = prev.filter((item) => !ids.includes(item.id));
      return remaining.length >= 1 ? remaining : prev;
    });
  };

  const handleBulkSetWarehouse = (ids: string[], warehouseCode: string) => {
    setLineItems((prev) =>
      prev.map((item) => (ids.includes(item.id) ? { ...item, warehouseCode } : item))
    );
    setSuccessToast(`Gudang ${warehouseCode} diterapkan ke ${ids.length} baris terpilih.`);
    setTimeout(() => setSuccessToast(null), 3000);
  };

  const handleUpdateItem = (index: number, field: keyof InvoiceLineItem, val: any) => {
    setLineItems((prev) =>
      prev.map((item, idx) => {
        if (idx !== index) return item;
        if (field === 'sku') {
          const comm = commoditiesCatalog.find((c) => c.sku === val);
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
              warehouseCode: comm.defaultWarehouseCode || item.warehouseCode,
              pricePerKg: comm.refPriceIdr,
            };
          }
        }
        return { ...item, [field]: val };
      })
    );
  };

  // Validation & Submit
  const validateForm = (): string | null => {
    if (!invoiceNumber.trim()) return 'Masukkan Nomor Invoice Resmi terlebih dahulu.';
    if (!buyerCompany.trim()) return 'Masukkan Nama Perusahaan Pembeli (Legal Entity).';
    if (!buyerName.trim()) return 'Masukkan Nama PIC / Kontak Person pembeli.';
    if (!buyerCountry.trim()) return 'Masukkan kode Negara Tujuan pembeli.';
    if (lineItems.length === 0) return 'Tambahkan minimal 1 komoditas ke dalam invoice.';
    const invalidRowIdx = lineItems.findIndex(
      (it) => (Number(it.quantityKg) || 0) <= 0 || (Number(it.pricePerKg) || 0) <= 0
    );
    if (invalidRowIdx !== -1) {
      return `Periksa Baris #${invalidRowIdx + 1} (${lineItems[invalidRowIdx].nameId}): volume dan harga per kg harus lebih dari 0.`;
    }
    return null;
  };

  const handleIssueInvoice = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const err = validateForm();
    if (err) {
      setFormError(err);
      return;
    }

    setFormError(null);
    setIsSubmitting(true);

    const now = new Date();
    const dueDate = new Date(computedDueDate);
    const targetOrder = allOrders.find(
      (o) => o.id === selectedOrderId || o.orderNumber === selectedOrderId
    );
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
      updatedOrders = allOrders.map((o) =>
        o.id === targetOrder.id
          ? {
              ...o,
              status: 'AWAITING_PAYMENT' as const,
              totalAmount: subtotalCommodity,
              invoice: newInvoice,
            }
          : o
      );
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
        items: lineItems.map((it, idx) => {
          const wh = warehousesCatalog.find((w) => w.code === it.warehouseCode);
          return {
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
              name: wh?.name || it.warehouseCode,
              city: wh?.city || '',
            },
          };
        }),
        invoice: newInvoice,
      };
      updatedOrders = [newOrderEntry, ...allOrders];
    }

    saveStoredOrders(updatedOrders);
    setAllOrders(updatedOrders);

    if (targetOrder) {
      issueInvoiceAction({
        orderId: targetOrder.id,
        paymentMethod,
        dueDays,
        notes: termsNotes,
      }).catch((actionErr) => console.log('Server action fallback:', actionErr));
    }

    setSuccessToast(
      `Invoice ${invoiceNumber} (${lineItems.length} komoditas) berhasil diterbitkan dengan total Rp ${grandTotal.toLocaleString('id-ID')}.`
    );
    setIsSubmitting(false);

    setTimeout(() => {
      router.push('/orders');
    }, 1800);
  };

  const handleCopyPaymentSnippet = () => {
    const text = `[TAGIHAN RESMI FISHERYTRADE]
No. Invoice: ${invoiceNumber}
Kepada: ${buyerCompany} (${buyerName})
Jumlah Item: ${lineItems.length} komoditas (${totalWeightKg.toLocaleString('id-ID')} kg)
Jatuh Tempo: ${new Date(computedDueDate).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })}

RINCIAN TAGIHAN:
Subtotal: Rp ${subtotalCommodity.toLocaleString('id-ID')}
Kode Unik Rekening: + Rp ${paymentMethod === 'BANK_TRANSFER' ? uniqueCode : 0}
TOTAL TRANSFER: Rp ${grandTotal.toLocaleString('id-ID')} (WAJIB TEPAT)

REKENING RESMI ESCROW:
1. Bank Mandiri: 123-00-9876543-2 a/n PT Fishery Trade Indonesia
2. BCA: 880-1234-567 a/n PT Fishery Trade Indonesia

*Mohon cantumkan No. Invoice (${invoiceNumber}) pada berita transfer.`;

    navigator.clipboard?.writeText(text);
    setSuccessToast('Instruksi pembayaran berhasil disalin ke clipboard.');
    setTimeout(() => setSuccessToast(null), 3000);
  };

  const showEditorOnDesktop = desktopMode === 'focus' || desktopMode === 'split';
  const showPreviewOnDesktop = desktopMode === 'preview' || desktopMode === 'split';
  const isSplitDesktop = desktopMode === 'split';

  return (
    <div className="space-y-5 w-full max-w-full pb-16 print:p-0 print:m-0 print:pb-0 print:space-y-0">
      {/* Floating Toast Notification */}
      <div className="print:hidden">
        <Toast
          open={!!successToast}
          type="success"
          message={successToast}
          onClose={() => setSuccessToast(null)}
        />
      </div>

      {/* Page Header Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200 print:hidden">
        <div className="min-w-0">
          <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            Penerbitan Invoice Baru
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            Dirancang untuk pengelolaan tagihan B2B berskala banyak — pencarian cepat, multi-SKU, dan impor CSV/Excel.
          </p>
        </div>

        {/* Workspace Mode Switcher + Primary Actions */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {/* Desktop Mode Switcher (>= xl) */}
          <div className="hidden xl:inline-flex p-1 rounded-xl bg-slate-100 border border-slate-200 items-center gap-1">
            <button
              type="button"
              onClick={() => setDesktopMode('focus')}
              className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                desktopMode === 'focus'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Fokus Input (Lega)
            </button>
            <button
              type="button"
              onClick={() => setDesktopMode('split')}
              className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                desktopMode === 'split'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Split Form + A4
            </button>
            <button
              type="button"
              onClick={() => setDesktopMode('preview')}
              className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                desktopMode === 'preview'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Pratinjau A4 Penuh
            </button>
          </div>

          <Button
            type="button"
            variant="outline"
            onClick={handleCopyPaymentSnippet}
            className="text-xs min-h-[44px] px-3.5 text-slate-700 hover:text-slate-900"
          >
            <FileTextIcon size={14} className="mr-1.5" />
            <span>Salin WA</span>
          </Button>

          <Button
            type="button"
            onClick={() => handleIssueInvoice()}
            disabled={isSubmitting}
            className="bg-[var(--ocean-600)] hover:bg-[var(--ocean-700)] text-white text-xs font-bold min-h-[44px] px-4 shadow-xs flex items-center gap-1.5 transition-transform active:scale-98"
          >
            <CheckIcon size={16} />
            <span>{isSubmitting ? 'Menerbitkan...' : 'Terbitkan Invoice'}</span>
          </Button>
        </div>
      </div>

      {/* Mobile / Tablet Segmented Toggle (< xl) */}
      <div className="block xl:hidden w-full no-print">
        <div className="p-1 rounded-xl bg-slate-100 border border-slate-200 flex items-center gap-1 shadow-2xs">
          <button
            type="button"
            onClick={() => setMobileActiveView('editor')}
            className={`flex-1 py-2 px-3 rounded-lg font-bold text-xs flex items-center justify-center gap-2 transition min-h-[44px] cursor-pointer ${
              mobileActiveView === 'editor'
                ? 'bg-[var(--ocean-600)] text-white shadow-xs'
                : 'text-slate-700 hover:text-slate-900'
            }`}
          >
            <FileTextIcon size={15} />
            <span>Formulir ({lineItems.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setMobileActiveView('preview')}
            className={`flex-1 py-2 px-3 rounded-lg font-bold text-xs flex items-center justify-center gap-2 transition min-h-[44px] cursor-pointer ${
              mobileActiveView === 'preview'
                ? 'bg-[var(--ocean-600)] text-white shadow-xs'
                : 'text-slate-700 hover:text-slate-900'
            }`}
          >
            <EyeIcon size={15} />
            <span>Pratinjau A4</span>
          </button>
        </div>
      </div>

      {/* Inline Validation Alert */}
      {formError && (
        <div
          role="alert"
          className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs flex items-center gap-2.5 print:hidden"
        >
          <AlertCircleIcon size={18} className="text-red-600 shrink-0" />
          <span className="font-medium">{formError}</span>
        </div>
      )}

      {/* Main Workspace Container */}
      <div
        className={`grid grid-cols-1 gap-6 items-start print:block print:w-full print:m-0 print:p-0 ${
          isSplitDesktop ? 'xl:grid-cols-12' : 'xl:grid-cols-12'
        }`}
      >
        {/* ===================================================================== */}
        {/* FORMULIR INPUT SKALA DATA BANYAK                                      */}
        {/* ===================================================================== */}
        <form
          onSubmit={handleIssueInvoice}
          className={`space-y-5 min-w-0 print:hidden ${
            isSplitDesktop ? 'xl:col-span-7' : 'xl:col-span-12'
          } ${
            mobileActiveView === 'editor'
              ? showEditorOnDesktop
                ? 'block'
                : 'block xl:hidden'
              : showEditorOnDesktop
              ? 'hidden xl:block'
              : 'hidden'
          }`}
        >
          {/* Card 1 & Card 2 Side-by-Side when in Focus Mode */}
          <div className={`grid grid-cols-1 gap-5 ${isSplitDesktop ? '' : 'lg:grid-cols-12'}`}>
            {/* Card 1: Metadata Invoice & Pencarian Pesanan */}
            <Card
              className={`border-slate-200 bg-white shadow-xs rounded-xl ${
                isSplitDesktop ? '' : 'lg:col-span-5'
              }`}
            >
              <CardHeader className="pb-3 border-b border-slate-100 flex flex-row items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <FileTextIcon size={16} className="text-[var(--ocean-600)] shrink-0" />
                  <CardTitle className="text-sm font-bold text-slate-900 truncate">
                    1. Metadata &amp; Sumber Pesanan
                  </CardTitle>
                </div>
                <Badge variant="secondary" className="text-[11px] font-mono shrink-0">
                  Ekspor RI
                </Badge>
              </CardHeader>

              <CardContent className="p-4 sm:p-5 space-y-4">
                {/* Searchable Order Lookup (Pengganti dropdown native) */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor="orderLookupBtn" className="text-xs font-semibold text-slate-700">
                      Tautkan Pesanan Terdaftar (Opsional)
                    </Label>
                    <span className="text-[11px] text-slate-500 font-mono tabular-nums">
                      {allOrders.length} pesanan
                    </span>
                  </div>
                  <DataLookupPicker
                    id="orderLookupBtn"
                    dialogTitle="Cari & Tautkan Pesanan Terdaftar"
                    dialogDescription={`Pilih dari ${allOrders.length} pesanan untuk mengisi otomatis buyer dan seluruh item komoditas.`}
                    placeholder="Transaksi Baru Manual — Klik untuk cari pesanan..."
                    searchPlaceholder="Ketik No. Order, nama perusahaan, PIC, atau SKU..."
                    items={orderLookupItems}
                    selectedId={selectedOrderRecord?.id}
                    displayValue={
                      selectedOrderRecord
                        ? `${selectedOrderRecord.orderNumber} — ${
                            selectedOrderRecord.buyer?.company?.name ||
                            selectedOrderRecord.buyer?.name
                          }`
                        : undefined
                    }
                    displaySubvalue={
                      selectedOrderRecord
                        ? `${selectedOrderRecord.items?.length || 0} komoditas • Rp ${selectedOrderRecord.totalAmount.toLocaleString('id-ID')}`
                        : undefined
                    }
                    filterChips={[
                      { value: 'ALL', label: `Semua (${allOrders.length})` },
                      { value: 'UNBILLED', label: 'Belum Ada Invoice' },
                      { value: 'AWAITING_PAYMENT', label: 'Menunggu Bayar' },
                    ]}
                    allowClear
                    clearLabel="Lepas tautan & input manual"
                    onSelect={(picked) => setSelectedOrderId(picked.raw.id)}
                    onClear={() => setSelectedOrderId('NONE')}
                  />
                </div>

                {/* No Invoice & Tanggal (Always min-w comfortable, never 3-col squished) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="invNum" className="text-xs font-semibold text-slate-700">
                      Nomor Invoice Resmi *
                    </Label>
                    <Input
                      id="invNum"
                      required
                      value={invoiceNumber}
                      onChange={(e) => setInvoiceNumber(e.target.value)}
                      className="min-h-[44px] sm:min-h-[40px] text-xs font-mono font-bold"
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
                      className="min-h-[44px] sm:min-h-[40px] text-xs font-mono"
                    />
                  </div>
                </div>

                {/* Termin Jatuh Tempo: Quick Chips + Custom Input (Pengganti dropdown native) */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor="dueDaysCustom" className="text-xs font-semibold text-slate-700">
                      Termin Jatuh Tempo (Hari Kalender) *
                    </Label>
                    <span className="text-xs font-mono font-bold text-amber-800">
                      {new Date(computedDueDate).toLocaleDateString('id-ID', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {DUE_DAY_PRESETS.map((days) => (
                      <button
                        key={days}
                        type="button"
                        onClick={() => setDueDays(days)}
                        className={`min-h-[44px] sm:min-h-[36px] px-3 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                          dueDays === days
                            ? 'bg-[var(--ocean-600)] text-white border-[var(--ocean-600)]'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {days} Hari
                      </button>
                    ))}
                    <div className="flex items-center gap-1.5 ml-auto">
                      <Input
                        id="dueDaysCustom"
                        type="number"
                        min={1}
                        max={365}
                        value={dueDays}
                        onChange={(e) => setDueDays(Math.max(1, Number(e.target.value) || 1))}
                        className="w-20 min-h-[44px] sm:min-h-[36px] text-xs font-mono text-center font-bold tabular-nums"
                        aria-label="Custom hari jatuh tempo"
                      />
                      <span className="text-xs text-slate-500">hari</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Card 2: Entitas Pembeli & Direktori Buyer */}
            <Card
              className={`border-slate-200 bg-white shadow-xs rounded-xl ${
                isSplitDesktop ? '' : 'lg:col-span-7'
              }`}
            >
              <CardHeader className="pb-3 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <UserIcon size={16} className="text-[var(--ocean-600)] shrink-0" />
                  <CardTitle className="text-sm font-bold text-slate-900">
                    2. Entitas Pembeli &amp; Penagihan (Bill To)
                  </CardTitle>
                </div>
                <div className="w-full sm:w-56 shrink-0">
                  <DataLookupPicker
                    compact
                    id="buyerLookupBtn"
                    dialogTitle="Cari Direktori Buyer / Importir"
                    dialogDescription={`Pilih dari ${buyersCatalog.length} perusahaan buyer terdaftar untuk mengisi seluruh rincian penagihan.`}
                    placeholder={`Cari di ${buyersCatalog.length} Buyer...`}
                    searchPlaceholder="Ketik nama perusahaan, PIC, negara (JP/US/ID), atau email..."
                    items={buyerLookupItems}
                    selectedId={selectedBuyerId}
                    displayValue={selectedBuyerId ? buyerCompany : undefined}
                    filterChips={buyerCountryChips}
                    allowClear
                    clearLabel="Kosongkan / isi buyer baru"
                    onSelect={(picked) => {
                      const b = picked.raw;
                      setSelectedBuyerId(b.id);
                      setBuyerCompany(b.company);
                      setBuyerName(b.name);
                      setBuyerEmail(b.email);
                      setBuyerPhone(b.phone);
                      setBuyerAddress(b.address);
                      setBuyerCountry(b.country);
                      setBuyerTaxId(b.taxId || '');
                    }}
                    onClear={() => {
                      setSelectedBuyerId('');
                      setBuyerCompany('');
                      setBuyerName('');
                      setBuyerEmail('');
                      setBuyerPhone('');
                      setBuyerAddress('');
                      setBuyerCountry('ID');
                      setBuyerTaxId('');
                    }}
                  />
                </div>
              </CardHeader>

              <CardContent className="p-4 sm:p-5 space-y-3.5">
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
                      className="min-h-[44px] sm:min-h-[40px] text-xs font-semibold"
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
                      className="min-h-[44px] sm:min-h-[40px] text-xs"
                      placeholder="Contoh: Kenji Takahashi"
                    />
                  </div>
                </div>

                {/* Use 2-col on split/mobile, 4-col on wide focus mode so email never truncates */}
                <div
                  className={`grid grid-cols-1 sm:grid-cols-2 gap-3 ${
                    isSplitDesktop ? '' : 'xl:grid-cols-12'
                  }`}
                >
                  <div className={`space-y-1.5 ${isSplitDesktop ? '' : 'xl:col-span-5'}`}>
                    <Label htmlFor="buyerEmail" className="text-xs font-semibold text-slate-700">
                      Email Tagihan
                    </Label>
                    <Input
                      id="buyerEmail"
                      type="email"
                      value={buyerEmail}
                      onChange={(e) => setBuyerEmail(e.target.value)}
                      className="min-h-[44px] sm:min-h-[40px] text-xs"
                      placeholder="billing@buyer.com"
                    />
                  </div>
                  <div className={`space-y-1.5 ${isSplitDesktop ? '' : 'xl:col-span-4'}`}>
                    <Label htmlFor="buyerPhone" className="text-xs font-semibold text-slate-700">
                      Telepon / WhatsApp
                    </Label>
                    <Input
                      id="buyerPhone"
                      value={buyerPhone}
                      onChange={(e) => setBuyerPhone(e.target.value)}
                      className="min-h-[44px] sm:min-h-[40px] text-xs"
                      placeholder="+81-3-5555-0199"
                    />
                  </div>
                  <div className={`space-y-1.5 ${isSplitDesktop ? '' : 'xl:col-span-3'}`}>
                    <Label htmlFor="buyerCountry" className="text-xs font-semibold text-slate-700">
                      Negara *
                    </Label>
                    <Input
                      id="buyerCountry"
                      required
                      value={buyerCountry}
                      onChange={(e) => setBuyerCountry(e.target.value.toUpperCase())}
                      className="min-h-[44px] sm:min-h-[40px] text-xs font-mono uppercase"
                      placeholder="JP, US, ID"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="buyerAddress" className="text-xs font-semibold text-slate-700">
                    Alamat Lengkap Penagihan (Billing Address)
                  </Label>
                  <Textarea
                    id="buyerAddress"
                    rows={2}
                    value={buyerAddress}
                    onChange={(e) => setBuyerAddress(e.target.value)}
                    className="min-h-[64px] text-xs"
                    placeholder="Gedung, Jalan, Kota, Kode Pos, Negara"
                  />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Card 3: High-Density Line Items Grid & Bulk Tools */}
          <Card className="border-slate-200 bg-white shadow-xs rounded-xl">
            <CardHeader className="pb-3 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <PackageIcon size={16} className="text-[var(--ocean-600)] shrink-0" />
                <div>
                  <CardTitle className="text-sm font-bold text-slate-900">
                    3. Rincian Komoditas &amp; Gudang Cold Storage
                  </CardTitle>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Gunakan pencarian SKU, tambah banyak komoditas sekaligus, atau tempel daftar dari Excel/CSV.
                  </p>
                </div>
              </div>
              <Badge variant="secondary" className="font-mono text-xs w-fit tabular-nums">
                Katalog: {commoditiesCatalog.length} SKU • {warehousesCatalog.length} Gudang
              </Badge>
            </CardHeader>

            <CardContent className="p-4 sm:p-5">
              <InvoiceLineItemsGrid
                lineItems={lineItems}
                commodities={commoditiesCatalog}
                warehouses={warehousesCatalog}
                stocks={initialStocks}
                onAddSingle={handleAddSingleItem}
                onAddBatch={handleAddBatchItems}
                onDuplicateItem={handleDuplicateItem}
                onRemoveItem={handleRemoveItem}
                onRemoveBatch={handleRemoveBatch}
                onUpdateItem={handleUpdateItem}
                onBulkSetWarehouse={handleBulkSetWarehouse}
              />
            </CardContent>
          </Card>

          {/* Card 4: Payment & Unique Code + Terms */}
          <Card className="border-slate-200 bg-white shadow-xs rounded-xl">
            <CardHeader className="pb-3 border-b border-slate-100 flex flex-row items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <ShieldCheckIcon size={16} className="text-[var(--ocean-600)] shrink-0" />
                <CardTitle className="text-sm font-bold text-slate-900 truncate">
                  4. Ketentuan Pembayaran &amp; Kode Unik 3 Digit
                </CardTitle>
              </div>
              <Badge variant="secondary" className="text-[11px] font-mono font-semibold shrink-0">
                Auto-Matching Mutasi
              </Badge>
            </CardHeader>

            <CardContent className="p-4 sm:p-5 space-y-4">
              <div className={`grid grid-cols-1 gap-4 ${isSplitDesktop ? '' : 'lg:grid-cols-12'}`}>
                {/* Left: Payment Method & Escrow Radio Cards */}
                <div className={`space-y-4 ${isSplitDesktop ? '' : 'lg:col-span-6'}`}>
                  <div className="space-y-2">
                    <span className="text-xs font-semibold text-slate-700 block">
                      Kanal Pembayaran Resmi *
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setPaymentMethod('BANK_TRANSFER')}
                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer min-h-[60px] ${
                          paymentMethod === 'BANK_TRANSFER'
                            ? 'border-[var(--ocean-600)] bg-[var(--ocean-50)]/70 ring-1 ring-[var(--ocean-600)]'
                            : 'border-slate-200 bg-white hover:bg-slate-50'
                        }`}
                      >
                        <div className="text-xs font-bold text-slate-900">Transfer Bank Escrow</div>
                        <div className="text-xs text-slate-600 mt-0.5">
                          Mandiri / BCA + Kode Unik 3 Digit
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setPaymentMethod('QRIS_STATIC')}
                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer min-h-[60px] ${
                          paymentMethod === 'QRIS_STATIC'
                            ? 'border-[var(--ocean-600)] bg-[var(--ocean-50)]/70 ring-1 ring-[var(--ocean-600)]'
                            : 'border-slate-200 bg-white hover:bg-slate-50'
                        }`}
                      >
                        <div className="text-xs font-bold text-slate-900">QRIS Statis Merchant</div>
                        <div className="text-xs text-slate-600 mt-0.5">
                          GoPay / ShopeePay / Bank QR
                        </div>
                      </button>
                    </div>
                  </div>

                  {paymentMethod === 'BANK_TRANSFER' && (
                    <div className="space-y-2">
                      <span className="text-xs font-semibold text-slate-700 block">
                        Rekening Escrow Utama *
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          onClick={() => setBankDestination('MANDIRI')}
                          className={`p-3 rounded-xl border text-left transition-all cursor-pointer min-h-[54px] ${
                            bankDestination === 'MANDIRI'
                              ? 'border-[var(--ocean-600)] bg-[var(--ocean-50)]/70 ring-1 ring-[var(--ocean-600)]'
                              : 'border-slate-200 bg-white hover:bg-slate-50'
                          }`}
                        >
                          <div className="text-xs font-bold text-slate-900">Bank Mandiri</div>
                          <div className="text-xs font-mono text-slate-600 mt-0.5">123-00-9876543-2</div>
                        </button>

                        <button
                          type="button"
                          onClick={() => setBankDestination('BCA')}
                          className={`p-3 rounded-xl border text-left transition-all cursor-pointer min-h-[54px] ${
                            bankDestination === 'BCA'
                              ? 'border-[var(--ocean-600)] bg-[var(--ocean-50)]/70 ring-1 ring-[var(--ocean-600)]'
                              : 'border-slate-200 bg-white hover:bg-slate-50'
                          }`}
                        >
                          <div className="text-xs font-bold text-slate-900">Bank BCA</div>
                          <div className="text-xs font-mono text-slate-600 mt-0.5">880-1234-567</div>
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <Label htmlFor="terms" className="text-xs font-semibold text-slate-700">
                      Syarat &amp; Ketentuan Penyerahan Barang
                    </Label>
                    <Textarea
                      id="terms"
                      rows={3}
                      value={termsNotes}
                      onChange={(e) => setTermsNotes(e.target.value)}
                      className="text-xs"
                    />
                  </div>
                </div>

                {/* Right: Unique Code & Final Amount Summary */}
                <div className={`${isSplitDesktop ? '' : 'lg:col-span-6'}`}>
                  <div className="p-4 bg-[var(--ocean-50)]/70 border border-[var(--ocean-200)] rounded-xl space-y-3 h-full flex flex-col justify-between">
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[var(--ocean-900)] uppercase tracking-wider flex items-center gap-1.5">
                          <ShieldCheckIcon size={15} className="text-[var(--ocean-700)]" />
                          Kalkulasi Kode Unik (3 Digit)
                        </span>
                        <button
                          type="button"
                          onClick={() => setUniqueCode(generateUniqueCode())}
                          className="min-h-[36px] px-2.5 rounded-lg text-xs font-bold text-[var(--ocean-700)] hover:bg-white border border-transparent hover:border-[var(--ocean-200)] cursor-pointer"
                        >
                          Acak Ulang Kode
                        </button>
                      </div>

                      <div className="space-y-2 text-xs text-slate-700 pt-1">
                        <div className="flex justify-between">
                          <span>Jumlah Baris / Total Tonase:</span>
                          <span className="font-mono font-semibold text-slate-900 tabular-nums">
                            {lineItems.length} item ({totalWeightKg.toLocaleString('id-ID')} kg)
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>Subtotal Nilai Komoditas:</span>
                          <span className="font-mono font-semibold text-slate-900 tabular-nums">
                            Rp {subtotalCommodity.toLocaleString('id-ID')}
                          </span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span>Kode Unik Verifikasi Rekening:</span>
                          <span className="font-mono font-bold text-[var(--ocean-900)] bg-white border border-[var(--ocean-200)] px-2 py-0.5 rounded text-xs tabular-nums">
                            + Rp {paymentMethod === 'BANK_TRANSFER' ? uniqueCode : 0}
                          </span>
                        </div>
                        <div className="h-px bg-[var(--ocean-200)] my-1" />
                        <div className="flex flex-wrap justify-between items-baseline gap-2 pt-0.5">
                          <span className="font-bold text-slate-950 text-sm">
                            TOTAL TAGIHAN (WAJIB TEPAT):
                          </span>
                          <span className="font-mono font-black text-lg text-[var(--ocean-800)] tabular-nums">
                            Rp {grandTotal.toLocaleString('id-ID')}
                          </span>
                        </div>
                      </div>
                    </div>

                    <p className="text-xs text-[var(--ocean-900)]/80 leading-relaxed border-t border-[var(--ocean-200)] pt-2.5">
                      Buyer wajib mentransfer dengan 3 digit terakhir yang tepat agar mutasi rekening cocok otomatis dan Delivery Order (DO) segera terbit.
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Bottom Action Footer (Wrap Safe, Zero Horizontal Overflow) */}
          <div className="p-4 bg-white border border-slate-200 rounded-xl shadow-xs flex flex-wrap items-center justify-between gap-3">
            <Link href="/orders" className="w-full sm:w-auto">
              <Button
                type="button"
                variant="outline"
                className="text-xs min-h-[44px] px-4 w-full sm:w-auto"
              >
                Batal &amp; Kembali
              </Button>
            </Link>

            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end">
              {desktopMode === 'focus' && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setDesktopMode('preview')}
                  className="text-xs min-h-[44px] px-4 hidden xl:flex items-center gap-1.5"
                >
                  <EyeIcon size={15} />
                  <span>Lihat Pratinjau A4</span>
                </Button>
              )}
              <Button
                type="button"
                variant="outline"
                onClick={() => window.print()}
                className="text-xs min-h-[44px] px-4"
              >
                Cetak Dokumen
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="bg-[var(--ocean-600)] hover:bg-[var(--ocean-700)] text-white text-xs font-bold min-h-[44px] px-5 flex-1 sm:flex-none shadow-xs flex items-center justify-center gap-1.5 transition-transform active:scale-98"
              >
                <CheckIcon size={16} />
                <span>{isSubmitting ? 'Memproses...' : 'Terbitkan & Kunci Tagihan'}</span>
              </Button>
            </div>
          </div>
        </form>

        {/* ===================================================================== */}
        {/* LIVE REAL-TIME A4 DOCUMENT PREVIEW                                    */}
        {/* ===================================================================== */}
        <div
          className={`min-w-0 print:col-span-12 print:static print:w-full print:m-0 print:p-0 print:block ${
            isSplitDesktop ? 'xl:col-span-5 sticky top-4' : 'xl:col-span-12'
          } ${
            mobileActiveView === 'preview'
              ? showPreviewOnDesktop
                ? 'block'
                : 'block xl:hidden'
              : showPreviewOnDesktop
              ? 'hidden xl:block'
              : 'hidden'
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
            warehouses={warehousesCatalog}
            subtotalCommodity={subtotalCommodity}
            uniqueCode={uniqueCode}
            grandTotal={grandTotal}
            paymentMethod={paymentMethod}
            bankDestination={bankDestination}
            termsNotes={termsNotes}
            onPrint={() => window.print()}
          />
        </div>
      </div>
    </div>
  );
}
