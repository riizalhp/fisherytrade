'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  ShoppingCartIcon,
  PlusIcon,
  MinusIcon,
  TrashIcon,
  PackageIcon,
  WarehouseIcon,
  ShieldCheckIcon,
} from '@fisherytrade/ui/icons';
import {
  useDraftItems,
  updateDraftQuantity,
  removeDraftItem,
  clearDraft,
  formatWhatsAppCheckoutUrl,
  type CustomerOrderInfo,
} from '../../../lib/draft-store';
import { href } from '../../../lib/site';

interface DraftViewProps {
  locale: string;
  whatsappNumber?: string;
}

export function DraftView({ locale, whatsappNumber }: DraftViewProps) {
  const isEn = locale === 'en';
  const items = useDraftItems();
  const [mounted, setMounted] = useState(false);

  // Form states
  const [customerName, setCustomerName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [shippingMethod, setShippingMethod] = useState<'THERMO_TRUCK' | 'SELF_PICKUP'>('THERMO_TRUCK');
  const [destinationCity, setDestinationCity] = useState('');
  const [note, setNote] = useState('');

  // Load saved customer info from localStorage
  useEffect(() => {
    setMounted(true);
    try {
      const savedInfo = localStorage.getItem('fisherytrade_customer_info');
      if (savedInfo) {
        const parsed = JSON.parse(savedInfo);
        if (parsed.customerName) setCustomerName(parsed.customerName);
        if (parsed.companyName) setCompanyName(parsed.companyName);
        if (parsed.destinationCity) setDestinationCity(parsed.destinationCity);
        if (parsed.shippingMethod) setShippingMethod(parsed.shippingMethod);
      }
    } catch (e) {
      // ignore
    }
  }, []);

  // Save customer info automatically
  const handleCustomerChange = (field: string, value: string) => {
    const updated = {
      customerName: field === 'customerName' ? value : customerName,
      companyName: field === 'companyName' ? value : companyName,
      destinationCity: field === 'destinationCity' ? value : destinationCity,
      shippingMethod,
    };
    try {
      localStorage.setItem('fisherytrade_customer_info', JSON.stringify(updated));
    } catch (e) {
      // ignore
    }
  };

  const totalKg = items.reduce((sum, item) => sum + item.quantityKg, 0);

  const handleCheckoutWhatsApp = () => {
    if (items.length === 0) return;

    const info: CustomerOrderInfo = {
      customerName,
      companyName,
      shippingMethod,
      destinationCity,
      note,
    };

    // Save before redirect
    try {
      localStorage.setItem('fisherytrade_customer_info', JSON.stringify(info));
    } catch (e) {
      // ignore
    }

    const waUrl = formatWhatsAppCheckoutUrl(items, info, locale, whatsappNumber);
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  };

  if (!mounted) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center py-16">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-ocean-200 border-t-ocean-600" />
      </div>
    );
  }

  // EMPTY STATE
  if (items.length === 0) {
    return (
      <div className="max-w-xl mx-auto py-16 px-4 text-center">
        <div className="inline-flex h-20 w-20 items-center justify-center rounded-full bg-ocean-50 text-ocean-700 mb-5 border border-ocean-100/80 shadow-xs">
          <ShoppingCartIcon size={36} className="text-ocean-600" />
        </div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          {isEn ? 'Your Purchase Draft is Empty' : 'Draft Penawaran Anda Masih Kosong'}
        </h1>
        <p className="mt-2 text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
          {isEn
            ? 'Explore our frozen commodity catalog, pick fish specifications, and add them to this draft to request an instant WhatsApp wholesale quotation.'
            : 'Pilih komoditas ikan segar & beku dari katalog kami, tentukan perkiraan tonase, lalu susun penawaran harga grosir via WhatsApp dalam hitungan detik.'}
        </p>
        <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            href={href(locale, '/produk')}
            className="w-full sm:w-auto inline-flex min-h-11 items-center justify-center rounded-xl bg-ocean-700 px-6 text-sm font-semibold text-white shadow-xs hover:bg-ocean-800 transition-colors"
          >
            <PackageIcon size={18} className="mr-2" />
            {isEn ? 'Browse Commodity Catalog' : 'Jelajahi Katalog Produk'}
          </Link>
          <Link
            href={href(locale, '/gudang')}
            className="w-full sm:w-auto inline-flex min-h-11 items-center justify-center rounded-xl border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <WarehouseIcon size={18} className="mr-2" />
            {isEn ? 'Check Cold Storage Stock' : 'Lihat Stok Cold Storage'}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto py-6 sm:py-10 px-4 sm:px-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-5">
        <div>
          <div className="inline-flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-emerald-100 text-emerald-800 text-xs font-black">
              RFQ
            </span>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              {isEn ? 'Draft Purchase Order' : 'Draft Penawaran Pesanan'}
            </h1>
          </div>
          <p className="mt-1 text-sm text-slate-600">
            {isEn
              ? `${items.length} commodity items · Total volume: ${totalKg.toLocaleString()} Kg`
              : `${items.length} komoditas terpilih · Total volume: ${totalKg.toLocaleString('id-ID')} Kg`}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            if (confirm(isEn ? 'Clear all items from your draft?' : 'Kosongkan semua daftar draft penawaran?')) {
              clearDraft();
            }
          }}
          className="text-xs font-medium text-slate-500 hover:text-rose-600 transition-colors inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg hover:bg-rose-50"
        >
          <TrashIcon size={14} />
          {isEn ? 'Clear Draft' : 'Kosongkan Draft'}
        </button>
      </div>

      {/* Item List */}
      <div className="mt-6 space-y-4">
        {items.map((item, index) => {
          const displayName = isEn ? item.nameEn || item.name : item.name;

          return (
            <div
              key={item.id}
              className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 sm:p-5 rounded-2xl border border-slate-200/90 bg-white shadow-xs hover:border-slate-300 transition-all"
            >
              {/* Product Info */}
              <div className="flex items-start gap-3.5 min-w-0">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-ocean-50 text-ocean-700 font-black text-sm border border-ocean-100">
                  {index + 1}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={href(locale, `/produk/${item.slug}`)}
                      className="font-bold text-slate-900 hover:text-ocean-700 text-base truncate"
                    >
                      {displayName}
                    </Link>
                    {item.grade && (
                      <span className="rounded-full bg-slate-100 border border-slate-200/80 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                        {item.grade}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {item.form} {item.warehouseName ? `· ${item.warehouseName}` : ''}
                  </p>
                  {item.indicativePricePerKg && item.indicativePricePerKg > 0 && (
                    <p className="text-xs font-semibold text-ocean-700 mt-1">
                      {isEn ? 'Ref. Price: ' : 'Indikasi: '}
                      Rp{item.indicativePricePerKg.toLocaleString('id-ID')}/kg
                    </p>
                  )}
                </div>
              </div>

              {/* Volume Stepper & Delete */}
              <div className="flex items-center justify-between sm:justify-end gap-3 pt-3 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                <div className="flex items-center gap-1.5 bg-slate-50 p-1 rounded-xl border border-slate-200">
                  <button
                    type="button"
                    onClick={() => updateDraftQuantity(item.id, Math.max(50, item.quantityKg - (item.quantityKg > 500 ? 250 : 50)))}
                    aria-label={isEn ? 'Decrease volume' : 'Kurangi volume'}
                    className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-slate-700 shadow-xs hover:bg-slate-100 active:scale-95 transition-all"
                  >
                    <MinusIcon size={14} />
                  </button>

                  <div className="px-2 text-center min-w-[5rem]">
                    <span className="text-sm font-bold tabular-nums text-slate-900">
                      {item.quantityKg.toLocaleString(isEn ? 'en-US' : 'id-ID')}
                    </span>
                    <span className="text-[11px] font-medium text-slate-500 ml-1">Kg</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => updateDraftQuantity(item.id, item.quantityKg + (item.quantityKg >= 500 ? 250 : 50))}
                    aria-label={isEn ? 'Increase volume' : 'Tambah volume'}
                    className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-slate-700 shadow-xs hover:bg-slate-100 active:scale-95 transition-all"
                  >
                    <PlusIcon size={14} />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => removeDraftItem(item.id)}
                  aria-label={isEn ? 'Remove item' : 'Hapus komoditas'}
                  className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                >
                  <TrashIcon size={16} />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Quick Add more commodities */}
      <div className="mt-4 text-center sm:text-left">
        <Link
          href={href(locale, '/produk')}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-ocean-700 hover:text-ocean-800"
        >
          <PlusIcon size={14} />
          {isEn ? '+ Add more fish commodities from catalog' : '+ Tambah komoditas ikan lain dari katalog'}
        </Link>
      </div>

      {/* Form: Logistics & Customer Data */}
      <div className="mt-8 space-y-6 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs">
        <div>
          <h2 className="text-base font-bold text-slate-900 tracking-tight">
            {isEn ? '1. Logistics & Fulfillment Method' : '1. Metode Logistik & Muat'}
          </h2>
          <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label
              className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition-all ${
                shippingMethod === 'THERMO_TRUCK'
                  ? 'border-ocean-600 bg-ocean-50/50 ring-2 ring-ocean-600/20'
                  : 'border-slate-200 hover:bg-slate-50'
              }`}
            >
              <input
                type="radio"
                name="shippingMethod"
                value="THERMO_TRUCK"
                checked={shippingMethod === 'THERMO_TRUCK'}
                onChange={() => setShippingMethod('THERMO_TRUCK')}
                className="mt-0.5 text-ocean-600 focus:ring-ocean-500"
              />
              <div>
                <p className="text-sm font-bold text-slate-900">
                  {isEn ? 'Reefer Thermo Truck (-20°C)' : 'Truk Pendingin Thermo (-20°C)'}
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  {isEn ? 'Delivered directly to your destination city' : 'Dikirim langsung ke gudang / pabrik tujuan Anda'}
                </p>
              </div>
            </label>

            <label
              className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition-all ${
                shippingMethod === 'SELF_PICKUP'
                  ? 'border-ocean-600 bg-ocean-50/50 ring-2 ring-ocean-600/20'
                  : 'border-slate-200 hover:bg-slate-50'
              }`}
            >
              <input
                type="radio"
                name="shippingMethod"
                value="SELF_PICKUP"
                checked={shippingMethod === 'SELF_PICKUP'}
                onChange={() => setShippingMethod('SELF_PICKUP')}
                className="mt-0.5 text-ocean-600 focus:ring-ocean-500"
              />
              <div>
                <p className="text-sm font-bold text-slate-900">
                  {isEn ? 'Self Pick-up (Cold Storage)' : 'Pengambilan Mandiri di Cold Storage'}
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  {isEn ? 'Load directly with your own fleet' : 'Muat mandiri menggunakan armada berpendingin Anda'}
                </p>
              </div>
            </label>
          </div>
        </div>

        {/* Destination & Buyer Info */}
        <div className="pt-4 border-t border-slate-100">
          <h2 className="text-base font-bold text-slate-900 tracking-tight">
            {isEn ? '2. Buyer & Destination Details' : '2. Data Pembeli & Tujuan'}
          </h2>
          <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="customerName" className="block text-xs font-semibold text-slate-700">
                {isEn ? 'Your Name / PIC *' : 'Nama Pemesan / PIC *'}
              </label>
              <input
                id="customerName"
                type="text"
                placeholder={isEn ? 'e.g. Pak Hendra' : 'Contoh: Bpk. Hendra'}
                value={customerName}
                onChange={(e) => {
                  setCustomerName(e.target.value);
                  handleCustomerChange('customerName', e.target.value);
                }}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-ocean-600 focus:outline-none focus:ring-2 focus:ring-ocean-600/20"
              />
            </div>

            <div>
              <label htmlFor="companyName" className="block text-xs font-semibold text-slate-700">
                {isEn ? 'Company / Business Name' : 'Nama PT / CV / Usaha (Opsional)'}
              </label>
              <input
                id="companyName"
                type="text"
                placeholder={isEn ? 'e.g. PT Segara Berkah' : 'Contoh: CV Laut Lestari'}
                value={companyName}
                onChange={(e) => {
                  setCompanyName(e.target.value);
                  handleCustomerChange('companyName', e.target.value);
                }}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-ocean-600 focus:outline-none focus:ring-2 focus:ring-ocean-600/20"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="destinationCity" className="block text-xs font-semibold text-slate-700">
                {isEn ? 'Destination City / Regencies' : 'Kota / Kabupaten Tujuan Pengiriman'}
              </label>
              <input
                id="destinationCity"
                type="text"
                placeholder={isEn ? 'e.g. Surabaya, East Java' : 'Contoh: Semarang, Jawa Tengah'}
                value={destinationCity}
                onChange={(e) => {
                  setDestinationCity(e.target.value);
                  handleCustomerChange('destinationCity', e.target.value);
                }}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-ocean-600 focus:outline-none focus:ring-2 focus:ring-ocean-600/20"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="orderNote" className="block text-xs font-semibold text-slate-700">
                {isEn ? 'Additional Notes / Delivery Deadline' : 'Catatan Khusus (Opsional)'}
              </label>
              <input
                id="orderNote"
                type="text"
                placeholder={isEn ? 'e.g. Need delivery next Monday morning' : 'Contoh: Butuh sampel atau kirim bertahap'}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-ocean-600 focus:outline-none focus:ring-2 focus:ring-ocean-600/20"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Sticky Bottom Action / Bar */}
      <div className="mt-8 rounded-2xl bg-gradient-to-br from-slate-900 to-ocean-950 p-5 sm:p-6 text-white shadow-lg">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-xs uppercase tracking-wider text-ocean-300 font-bold">
              {isEn ? 'Total Inquiry Volume' : 'Total Estimasi Muatan'}
            </span>
            <p className="text-2xl sm:text-3xl font-black tracking-tight mt-0.5">
              {totalKg.toLocaleString(isEn ? 'en-US' : 'id-ID')}{' '}
              <span className="text-lg font-medium text-ocean-200">Kg</span>
            </p>
            <p className="text-xs text-slate-300 mt-1">
              {isEn
                ? `${items.length} items will be formatted into an official WhatsApp inquiry`
                : `${items.length} komoditas akan disusun ke format penawaran resmi WhatsApp`}
            </p>
          </div>

          <button
            type="button"
            onClick={handleCheckoutWhatsApp}
            className="w-full sm:w-auto inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] px-7 py-3 text-base font-bold text-white shadow-md transition-all cursor-pointer"
          >
            <svg
              className="h-5 w-5 fill-current"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z" />
            </svg>
            {isEn ? 'Send RFQ to WhatsApp Sales' : 'Kirim Penawaran ke WhatsApp Sales'}
          </button>
        </div>

        <div className="mt-4 pt-3 border-t border-white/10 flex items-center gap-2 text-xs text-ocean-200">
          <ShieldCheckIcon size={16} className="text-emerald-400 shrink-0" />
          <span>
            {isEn
              ? 'Official FisheryTrade Sales Team · Fast response during office hours (08:00 - 17:00 WIB)'
              : 'Tim Sales Resmi FisheryTrade · Respon cepat jam kerja (08:00 - 17:00 WIB)'}
          </span>
        </div>
      </div>
    </div>
  );
}
