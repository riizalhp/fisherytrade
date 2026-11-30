'use client';

import React, { useRef, useState, useEffect } from 'react';
import { WAREHOUSE_LIST, terbilang } from '../orders-data';

export interface A4InvoiceItem {
  id: string;
  sku: string;
  nameId: string;
  nameEn?: string;
  species?: string;
  form?: string;
  grade?: string;
  packaging?: string;
  hsCode?: string;
  warehouseCode: string;
  quantityKg: number;
  pricePerKg: number;
}

export interface A4WarehouseOption {
  code: string;
  name: string;
  city?: string;
}

export interface A4InvoicePaperCanvasProps {
  invoiceNumber: string;
  issuedDate: string;
  computedDueDate: string;
  buyerCompany: string;
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string;
  buyerAddress: string;
  buyerCountry: string;
  buyerTaxId?: string;
  lineItems: A4InvoiceItem[];
  warehouses?: A4WarehouseOption[];
  subtotalCommodity: number;
  uniqueCode: number;
  grandTotal: number;
  paymentMethod: 'BANK_TRANSFER' | 'QRIS_STATIC';
  bankDestination?: 'MANDIRI' | 'BCA';
  termsNotes: string;
  onPrint?: () => void;
}

export const A4InvoicePaperCanvas: React.FC<A4InvoicePaperCanvasProps> = ({
  invoiceNumber,
  issuedDate,
  computedDueDate,
  buyerCompany,
  buyerName,
  buyerEmail,
  buyerPhone,
  buyerAddress,
  buyerCountry,
  buyerTaxId,
  lineItems,
  warehouses,
  subtotalCommodity,
  uniqueCode,
  grandTotal,
  paymentMethod,
  bankDestination = 'MANDIRI',
  termsNotes,
  onPrint,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const [autoScale, setAutoScale] = useState<number>(0.85);
  const [zoomScale, setZoomScale] = useState<number | null>(null);

  // A4 Standard Dimensions at 96 DPI: 210mm = 794px, 297mm = 1123px min-height
  const A4_WIDTH_PX = 794;
  const A4_MIN_HEIGHT_PX = 1123;
  const [sheetHeightPx, setSheetHeightPx] = useState<number>(A4_MIN_HEIGHT_PX);

  const warehouseSource = warehouses && warehouses.length > 0 ? warehouses : WAREHOUSE_LIST;

  // Responsive scale & dynamic sheet height calculation (never clips multi-item invoices)
  useEffect(() => {
    let isMounted = true;

    const updateDimensions = () => {
      if (!isMounted) return;
      if (containerRef.current) {
        const availW = containerRef.current.clientWidth - 24;
        if (availW > 0) {
          const computedScale = availW / A4_WIDTH_PX;
          const clampedScale = Math.min(Math.max(computedScale, 0.42), 1.0);
          setAutoScale(Number(clampedScale.toFixed(3)));
        }
      }
      if (sheetRef.current) {
        const measured = Math.max(A4_MIN_HEIGHT_PX, sheetRef.current.scrollHeight);
        setSheetHeightPx(measured);
      }
    };

    updateDimensions();

    const ro = new ResizeObserver(updateDimensions);
    if (containerRef.current) ro.observe(containerRef.current);
    if (sheetRef.current) ro.observe(sheetRef.current);
    window.addEventListener('resize', updateDimensions);

    return () => {
      isMounted = false;
      ro.disconnect();
      window.removeEventListener('resize', updateDimensions);
    };
  }, [lineItems.length, termsNotes, buyerAddress]);

  const effectiveScale = zoomScale !== null ? zoomScale : autoScale;
  const scaledWidth = Math.round(A4_WIDTH_PX * effectiveScale);
  const scaledHeight = Math.round(sheetHeightPx * effectiveScale);
  const estimatedPages = Math.max(1, Math.ceil(sheetHeightPx / A4_MIN_HEIGHT_PX));
  const totalKg = lineItems.reduce((sum, it) => sum + (Number(it.quantityKg) || 0), 0);

  const uniqueWarehouseCodes = Array.from(
    new Set(lineItems.map((it) => it.warehouseCode).filter(Boolean))
  );
  const logisticsWarehouseLabel =
    uniqueWarehouseCodes.length > 1
      ? `Multi-Gudang (${uniqueWarehouseCodes.join(', ')})`
      : warehouseSource.find((w) => w.code === uniqueWarehouseCodes[0])?.name ||
        uniqueWarehouseCodes[0] ||
        'Cold Storage Muara Baru';

  const handleZoomChange = (delta: number) => {
    const current = effectiveScale;
    const next = Math.min(Math.max(Number((current + delta).toFixed(2)), 0.4), 1.3);
    setZoomScale(next);
  };

  const formatIndoDate = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      if (Number.isNaN(d.getTime())) return dateStr;
      return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
    } catch {
      return dateStr;
    }
  };

  return (
    <div
      ref={containerRef}
      className={`w-full flex flex-col items-center gap-3.5 bg-slate-200/50 border border-slate-300/70 p-3 sm:p-4 rounded-2xl select-none min-h-[600px] shadow-xs print:bg-white print:border-none print:p-0 print:min-h-0 print:overflow-visible ${
        zoomScale !== null && zoomScale > autoScale ? 'overflow-x-auto' : 'overflow-x-hidden'
      }`}
    >
      {/* ========================================================================= */}
      {/* 1. DOCUMENT CONTROL TOOLBAR (Flex-Wrap Safe, No Overlap, >=44px Mobile)   */}
      {/* ========================================================================= */}
      <div className="w-full flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-white border border-slate-200 shadow-xs text-xs no-print">
        {/* Left: Status Pill & Paper Specs */}
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span className="flex items-center gap-1.5 font-bold text-slate-800 text-xs whitespace-nowrap">
            <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
            <span>Pratinjau Proforma</span>
          </span>
          <span className="text-xs text-slate-600 font-mono px-2 py-0.5 rounded bg-slate-100 border border-slate-200 whitespace-nowrap font-medium tabular-nums">
            A4 • {estimatedPages} hal • {lineItems.length} item ({totalKg.toLocaleString('id-ID')} kg)
          </span>
        </div>

        {/* Right: Zoom Controls & Quick Print */}
        <div className="flex flex-wrap items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => handleZoomChange(-0.1)}
            disabled={effectiveScale <= 0.4}
            className="min-h-[44px] min-w-[44px] sm:min-h-[34px] sm:min-w-[34px] rounded-lg flex items-center justify-center text-slate-700 hover:text-slate-900 hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed transition cursor-pointer font-bold text-sm"
            title="Perkecil Zoom (-)"
            aria-label="Perkecil zoom"
          >
            −
          </button>

          <button
            type="button"
            onClick={() => setZoomScale(zoomScale === 1.0 ? null : 1.0)}
            className="min-h-[44px] sm:min-h-[34px] px-2.5 text-xs font-mono font-bold text-slate-700 hover:bg-slate-100 rounded-lg transition cursor-pointer tabular-nums"
            title={zoomScale === null ? 'Mode Otomatis Fit (Klik untuk 100%)' : 'Klik untuk kembali ke Fit'}
          >
            {Math.round(effectiveScale * 100)}%
          </button>

          <button
            type="button"
            onClick={() => handleZoomChange(0.1)}
            disabled={effectiveScale >= 1.3}
            className="min-h-[44px] min-w-[44px] sm:min-h-[34px] sm:min-w-[34px] rounded-lg flex items-center justify-center text-slate-700 hover:text-slate-900 hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed transition cursor-pointer font-bold text-sm"
            title="Perbesar Zoom (+)"
            aria-label="Perbesar zoom"
          >
            +
          </button>

          <button
            type="button"
            onClick={() => setZoomScale(null)}
            className={`min-h-[44px] sm:min-h-[34px] px-3 text-xs font-bold rounded-lg transition cursor-pointer ${
              zoomScale === null
                ? 'bg-[var(--ocean-600)] text-white shadow-xs'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
            title="Muat Sesuai Lebar Kolom (Fit)"
          >
            Fit
          </button>

          <button
            type="button"
            onClick={() => setZoomScale(1.0)}
            className={`min-h-[44px] sm:min-h-[34px] px-3 text-xs font-bold rounded-lg transition cursor-pointer ${
              zoomScale === 1.0
                ? 'bg-[var(--ocean-600)] text-white shadow-xs'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
            title="Ukuran Asli 100% (Real Size)"
          >
            100%
          </button>

          {onPrint && (
            <button
              type="button"
              onClick={onPrint}
              className="min-h-[44px] sm:min-h-[34px] ml-1 px-3.5 rounded-lg bg-[var(--ocean-900)] hover:bg-[var(--ocean-800)] text-white font-bold text-xs flex items-center gap-1 transition cursor-pointer shadow-xs"
              title="Cetak Dokumen A4"
            >
              <span>Cetak</span>
            </button>
          )}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 2. A4 PAPER SHEET CONTAINER (Dynamic Multi-Page Height, Never Clipped)    */}
      {/* ========================================================================= */}
      <div
        className="a4-paper-sheet-container flex flex-col items-center transition-all duration-150 print:transform-none print:m-0 print:!w-[210mm] print:!h-auto"
        style={{
          width: `${scaledWidth}px`,
          height: `${scaledHeight}px`,
        }}
      >
        <div className="a4-page-frame w-full h-full rounded-xl shadow-2xl shadow-slate-900/12 ring-1 ring-slate-900/5 border border-slate-300/80 overflow-visible bg-white print:overflow-visible print:shadow-none print:border-none print:rounded-none print:w-[210mm] print:h-auto print:m-0 print:block print:p-0">
          {/* Scaled viewport container */}
          <div
            className="w-[210mm] origin-top-left transition-transform duration-150 print:!transform-none print:!w-[210mm] print:!h-auto"
            style={{
              minHeight: '297mm',
              transform: effectiveScale !== 1 ? `scale(${effectiveScale})` : undefined,
              transformOrigin: 'top left',
            }}
          >
            {/* A4 Paper Sheet Content */}
            <div
              ref={sheetRef}
              className="a4-paper-sheet printable-area relative bg-white text-slate-900 shrink-0 print:m-0 p-8 sm:p-10 flex flex-col justify-between gap-6"
              style={{
                width: '210mm',
                minHeight: '297mm',
                boxSizing: 'border-box',
              }}
            >
              {/* Paper Texture Micro-Grain Overlay */}
              <div
                className="absolute inset-0 pointer-events-none opacity-[0.025] mix-blend-multiply no-print"
                style={{
                  backgroundImage: `radial-gradient(#000 1px, transparent 1px)`,
                  backgroundSize: '16px 16px',
                }}
              />

              {/* ----------------------------------------------------------------- */}
              {/* TOP SECTION: Formal Letterhead & Clean Metadata Table             */}
              {/* ----------------------------------------------------------------- */}
              <div className="space-y-4">
                {/* Formal Letterhead Header */}
                <div className="flex justify-between items-start gap-4 pb-3 border-b-2 border-slate-800">
                  {/* Company Branding & Legal Data */}
                  <div className="flex items-start gap-3">
                    <img
                      src="/logo.png"
                      alt="FisheryTrade Logo"
                      className="h-10 w-10 object-contain shrink-0 mt-0.5"
                    />
                    <div>
                      <div className="font-display font-black text-lg tracking-tight text-slate-900 leading-tight">
                        PT FISHERY TRADE INDONESIA
                      </div>
                      <div className="text-[11px] font-semibold text-slate-700 mt-0.5">
                        Eksportir &amp; Pengelola Cold Storage Hasil Perikanan Laut
                      </div>
                      <div className="text-[10px] text-slate-500 leading-tight mt-0.5">
                        Kawasan Pelabuhan Perikanan Samudera Muara Baru, Jakarta 14440, Indonesia
                      </div>
                      <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                        NPWP: 01.234.567.8-012.000 | SIUP: 503/001/P-EXP/2026 | Telp: +62 21 668-9000
                      </div>
                    </div>
                  </div>

                  {/* Commercial Title & Document Info Table */}
                  <div className="text-right shrink-0">
                    <div className="font-black text-base tracking-wider text-slate-900 uppercase">
                      PROFORMA INVOICE
                    </div>
                    <table className="mt-1 text-xs text-left ml-auto border-collapse">
                      <tbody>
                        <tr>
                          <td className="text-slate-500 pr-2 py-0.5 text-[11px]">No. Invoice</td>
                          <td className="font-mono font-bold text-slate-900 py-0.5 text-[11px]">: {invoiceNumber}</td>
                        </tr>
                        <tr>
                          <td className="text-slate-500 pr-2 py-0.5 text-[11px]">Tanggal Terbit</td>
                          <td className="font-semibold text-slate-900 py-0.5 text-[11px]">: {formatIndoDate(issuedDate)}</td>
                        </tr>
                        <tr>
                          <td className="text-slate-500 pr-2 py-0.5 text-[11px]">Jatuh Tempo</td>
                          <td className="font-bold text-slate-900 py-0.5 text-[11px]">: {formatIndoDate(computedDueDate)}</td>
                        </tr>
                        <tr>
                          <td className="text-slate-500 pr-2 py-0.5 text-[11px]">Mata Uang</td>
                          <td className="font-semibold text-slate-900 py-0.5 text-[11px]">: IDR (Rupiah)</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Bill To & Logistics Facility Table (Clean 2-Column Table, NO CARDS) */}
                <table className="w-full text-xs border border-slate-300 border-collapse">
                  <tbody>
                    <tr className="bg-slate-100/90 border-b border-slate-300 font-bold text-[10px] text-slate-700 uppercase tracking-wider">
                      <td className="py-1.5 px-3 w-1/2 border-r border-slate-300">TAGIHAN KEPADA / BILL TO:</td>
                      <td className="py-1.5 px-3 w-1/2">INFORMASI LOGISTIK &amp; PENGIRIMAN:</td>
                    </tr>
                    <tr className="align-top">
                      <td className="p-3 border-r border-slate-300 leading-snug">
                        <div className="font-bold text-slate-900 text-xs">{buyerCompany || 'Perusahaan Buyer'}</div>
                        <div className="text-slate-700 text-[11px] mt-0.5">PIC: {buyerName || '-'}</div>
                        <div className="text-slate-600 text-[11px] mt-0.5 leading-tight">{buyerAddress || 'Alamat Penagihan'}</div>
                        <div className="text-slate-600 text-[11px] mt-1 flex items-center gap-2">
                          <span>Negara: <strong className="text-slate-800">{buyerCountry}</strong></span>
                          {buyerPhone && <span>• Telp: {buyerPhone}</span>}
                        </div>
                        {buyerTaxId && (
                          <div className="text-slate-500 text-[10px] font-mono mt-0.5">NPWP / Tax ID: {buyerTaxId}</div>
                        )}
                      </td>
                      <td className="p-3 leading-snug space-y-1">
                        <div className="flex justify-between gap-2 text-[11px]">
                          <span className="text-slate-500 shrink-0">Gudang Asal:</span>
                          <span className="font-semibold text-slate-900 text-right">
                            {logisticsWarehouseLabel}
                          </span>
                        </div>
                        <div className="flex justify-between gap-2 text-[11px]">
                          <span className="text-slate-500 shrink-0">Total Item / Muatan:</span>
                          <span className="font-semibold text-slate-900 tabular-nums text-right">
                            {lineItems.length} Lot ({totalKg.toLocaleString('id-ID')} kg)
                          </span>
                        </div>
                        <div className="flex justify-between gap-2 text-[11px]">
                          <span className="text-slate-500 shrink-0">Ketentuan Serah:</span>
                          <span className="font-semibold text-slate-900 text-right">Ex-Cold Storage / FOB Tanjung Priok</span>
                        </div>
                        <div className="flex justify-between gap-2 text-[11px]">
                          <span className="text-slate-500 shrink-0">Kondisi Muatan:</span>
                          <span className="font-semibold text-slate-900 text-right">Blast Frozen (-18°C s/d -25°C)</span>
                        </div>
                        <div className="flex justify-between gap-2 text-[11px]">
                          <span className="text-slate-500 shrink-0">Standar Mutu:</span>
                          <span className="font-semibold text-emerald-800 text-right">HACCP Grade A | Bebas Residu</span>
                        </div>
                      </td>
                    </tr>
                  </tbody>
                </table>

                {/* Line Items Table (Clean Professional Commercial Grid) */}
                <table className="w-full text-xs border border-slate-300 border-collapse">
                  <thead className="bg-slate-100 text-slate-800 border-b border-slate-300 font-bold text-[11px]">
                    <tr>
                      <th className="py-2.5 px-2 text-center w-8 border-r border-slate-300 font-mono">No</th>
                      <th className="py-2.5 px-3 text-left border-r border-slate-300">Komoditas &amp; Deskripsi Spesifikasi</th>
                      <th className="py-2.5 px-2 text-center w-20 border-r border-slate-300">Gudang</th>
                      <th className="py-2.5 px-3 text-right w-24 border-r border-slate-300">Volume</th>
                      <th className="py-2.5 px-3 text-right w-28 border-r border-slate-300">Harga Satuan</th>
                      <th className="py-2.5 px-3 text-right w-32">Total (IDR)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-300 bg-white">
                    {lineItems.map((item, idx) => {
                      const rowTotal = (Number(item.quantityKg) || 0) * (Number(item.pricePerKg) || 0);
                      return (
                        <tr key={item.id || idx} className="print:break-inside-avoid">
                          <td className="py-2 px-2 text-center text-slate-500 border-r border-slate-300 text-[11px] tabular-nums">
                            {idx + 1}
                          </td>
                          <td className="py-2 px-3 border-r border-slate-300 leading-tight">
                            <span className="font-bold text-slate-900 block text-xs">
                              {item.nameId}
                            </span>
                            <span className="text-[11px] text-slate-600 italic block mt-0.5">
                              {item.species || 'Marine species'} • {item.form || 'Frozen'} • {item.grade || 'Grade A'}
                            </span>
                            <span className="text-[10px] text-slate-500 block mt-0.5 font-mono">
                              SKU: {item.sku} {item.hsCode ? `• ${item.hsCode}` : ''}
                            </span>
                          </td>
                          <td className="py-2 px-2 text-center font-mono text-[11px] text-slate-700 border-r border-slate-300">
                            {item.warehouseCode}
                          </td>
                          <td className="py-2 px-3 text-right font-mono font-semibold text-slate-800 border-r border-slate-300 tabular-nums">
                            {(Number(item.quantityKg) || 0).toLocaleString('id-ID')} kg
                          </td>
                          <td className="py-2 px-3 text-right font-mono text-slate-700 border-r border-slate-300 tabular-nums">
                            Rp {(Number(item.pricePerKg) || 0).toLocaleString('id-ID')}
                          </td>
                          <td className="py-2 px-3 text-right font-mono font-bold text-slate-900 tabular-nums">
                            Rp {rowTotal.toLocaleString('id-ID')}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>

                {/* Clean Tabular Summary & Payment Section (NO CARDS) */}
                <table className="w-full text-xs border border-slate-300 border-collapse print:break-inside-avoid">
                  <tbody>
                    <tr className="align-top">
                      {/* Left: Escrow Accounts & Commercial Terms */}
                      <td className="p-3.5 w-7/12 border-r border-slate-300 bg-slate-50/50">
                        <div className="font-bold text-slate-800 text-[11px] uppercase tracking-wider mb-1.5">
                          {paymentMethod === 'QRIS_STATIC'
                            ? 'KANAL QRIS STATIS RESMI (KODE UNIK):'
                            : 'REKENING RESMI ESCROW (PENAMPUNGAN AMAN):'}
                        </div>
                        {paymentMethod === 'QRIS_STATIC' ? (
                          <div className="space-y-1 text-[11px] text-slate-700">
                            <div className="font-semibold text-slate-900">
                              Merchant QRIS: PT Fishery Trade Indonesia (NMID: ID102600049218)
                            </div>
                            <div className="text-slate-600">
                              Mendukung GoPay Merchant, ShopeePay, BCA QR, dan Mandiri Livin.
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-1 text-[11px] text-slate-700">
                            <div className={`flex items-center gap-1.5 ${bankDestination === 'MANDIRI' ? 'font-semibold' : 'opacity-80'}`}>
                              <span className="w-24 text-slate-500 shrink-0">Bank Mandiri:</span>
                              <span className="font-mono font-bold text-slate-900 whitespace-nowrap">123-00-9876543-2</span>
                              <span className="text-slate-500 text-[10px]">
                                {bankDestination === 'MANDIRI' ? '(Utama · a/n PT Fishery Trade Indonesia)' : '(a/n PT Fishery Trade Indonesia)'}
                              </span>
                            </div>
                            <div className={`flex items-center gap-1.5 ${bankDestination === 'BCA' ? 'font-semibold' : 'opacity-80'}`}>
                              <span className="w-24 text-slate-500 shrink-0">BCA:</span>
                              <span className="font-mono font-bold text-slate-900 whitespace-nowrap">880-1234-567</span>
                              <span className="text-slate-500 text-[10px]">
                                {bankDestination === 'BCA' ? '(Utama · a/n PT Fishery Trade Indonesia)' : '(a/n PT Fishery Trade Indonesia)'}
                              </span>
                            </div>
                          </div>
                        )}
                        <div className="text-[10px] text-slate-500 italic mt-2">
                          *Wajib mencantumkan nomor invoice <strong>{invoiceNumber}</strong> pada berita transfer bank.
                        </div>

                        {termsNotes && (
                          <div className="mt-3 pt-2 border-t border-slate-200 text-[10.5px] text-slate-600 leading-snug">
                            <div className="font-bold text-slate-700 text-[10px] uppercase mb-0.5">
                              Ketentuan Transaksi &amp; Serah Muatan:
                            </div>
                            <div className="whitespace-pre-line">{termsNotes}</div>
                          </div>
                        )}
                      </td>

                      {/* Right: Financial Calculation Table */}
                      <td className="p-3.5 w-5/12">
                        <table className="w-full text-xs border-collapse">
                          <tbody>
                            <tr>
                              <td className="py-1 text-slate-600 text-xs">Subtotal Komoditas</td>
                              <td className="py-1 text-right font-mono font-semibold text-slate-900 text-xs">
                                Rp {subtotalCommodity.toLocaleString('id-ID')}
                              </td>
                            </tr>
                            <tr>
                              <td className="py-1 text-slate-600 text-xs">PPN Ekspor (Bebas 0%)</td>
                              <td className="py-1 text-right font-mono text-slate-500 text-xs">Rp 0</td>
                            </tr>
                            {paymentMethod === 'BANK_TRANSFER' && (
                              <tr>
                                <td className="py-1 text-slate-600 text-xs">Kode Unik Verifikasi</td>
                                <td className="py-1 text-right font-mono font-bold text-slate-800 text-xs">
                                  + Rp {uniqueCode}
                                </td>
                              </tr>
                            )}
                            <tr className="border-t-2 border-slate-800 font-bold">
                              <td className="pt-2 text-slate-900 text-xs">TOTAL TAGIHAN</td>
                              <td className="pt-2 text-right font-mono font-black text-sm text-slate-900">
                                Rp {grandTotal.toLocaleString('id-ID')}
                              </td>
                            </tr>
                          </tbody>
                        </table>
                        <div className="mt-2.5 text-[10px] text-slate-500 italic leading-snug border-t border-slate-200 pt-2">
                          Terbilang: {terbilang(grandTotal)} Rupiah.
                        </div>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* ----------------------------------------------------------------- */}
              {/* BOTTOM SECTION: Formal Signature Block & Disclaimer               */}
              {/* ----------------------------------------------------------------- */}
              <div className="pt-4 border-t-2 border-slate-800 space-y-2">
                <div className="flex justify-between items-end text-xs">
                  {/* Left: Document Verification Status */}
                  <div className="space-y-1 text-slate-600 text-[10.5px]">
                    <div className="font-semibold text-slate-800">
                      Status: <span className="text-emerald-700 font-bold">Tervalidasi Sistem Rantai Dingin IoT Muara Baru</span>
                    </div>
                    <div className="text-slate-500 font-mono text-[10px]">
                      ID Dokumen: FT-DOC-{invoiceNumber.replace(/[^0-9]/g, '') || '20261124'}
                    </div>
                    <div className="text-slate-400 text-[9.5px]">
                      Diperiksa &amp; Dikunci Otomatis oleh Smart Escrow Engine
                    </div>
                  </div>

                  {/* Right: Signature Box */}
                  <div className="text-center w-56">
                    <div className="text-[11px] text-slate-600">Jakarta, {formatIndoDate(issuedDate)}</div>
                    <div className="font-bold text-slate-900 text-xs mt-0.5">PT Fishery Trade Indonesia</div>
                    <div className="h-14 flex items-center justify-center">
                      <span className="text-[9.5px] font-mono text-emerald-800 border border-emerald-600/70 bg-emerald-50/50 px-2 py-0.5 rounded uppercase tracking-wider font-bold">
                        [DIGITALLY VERIFIED]
                      </span>
                    </div>
                    <div className="border-b border-slate-800 w-44 mx-auto" />
                    <div className="text-[10.5px] font-bold text-slate-900 mt-1">Direktur Keuangan &amp; Operasional</div>
                  </div>
                </div>

                {/* Bottom Legal Disclaimer */}
                <div className="text-center text-[9px] text-slate-400 border-t border-slate-200 pt-1.5 select-none font-mono">
                  Dokumen proforma ini diterbitkan secara resmi melalui platform FisheryTrade B2B dan sah menurut peraturan perdagangan komoditas ekspor Republik Indonesia.
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
