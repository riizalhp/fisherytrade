'use client';

import React, { useState, useMemo, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  Button,
  Textarea,
  Badge,
} from '@fisherytrade/ui';
import { FileTextIcon, CheckIcon, AlertCircleIcon } from '@fisherytrade/ui/icons';
import type {
  InvoiceCommodityCatalogItem,
  InvoiceLineItem,
  InvoiceWarehouseItem,
} from '../types';

interface BulkPasteItemsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  commodities: InvoiceCommodityCatalogItem[];
  warehouses: InvoiceWarehouseItem[];
  onImportRows: (items: InvoiceLineItem[]) => void;
}

interface ParsedPreviewRow {
  lineNumber: number;
  rawSku: string;
  matchedCommodity: InvoiceCommodityCatalogItem | null;
  warehouseCode: string;
  quantityKg: number;
  pricePerKg: number;
  error?: string;
}

export function BulkPasteItemsModal({
  open,
  onOpenChange,
  commodities,
  warehouses,
  onImportRows,
}: BulkPasteItemsModalProps) {
  const [rawText, setRawText] = useState('');

  useEffect(() => {
    if (open) {
      setRawText('');
    }
  }, [open]);

  const sampleText = useMemo(() => {
    const first = commodities[0];
    const second = commodities[1] || commodities[0];
    if (!first) return 'SKU-TUNA-LOIN-AAA\tJKT-01\t2500\t125000';
    return `${first.sku}\t${first.defaultWarehouseCode || 'JKT-01'}\t2500\t${first.refPriceIdr}\n${second.sku}\t${second.defaultWarehouseCode || 'LMG-01'}\t1800\t${second.refPriceIdr}`;
  }, [commodities]);

  const parsedRows: ParsedPreviewRow[] = useMemo(() => {
    if (!rawText.trim()) return [];
    const lines = rawText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    return lines.map((line, idx) => {
      const cols = line.split(/[\t,;]+/).map((c) => c.trim());
      const rawSku = cols[0] || '';
      const rawWh = cols[1] || '';
      const rawQty = cols[2] || '';
      const rawPrice = cols[3] || '';

      const foundComm =
        commodities.find((c) => c.sku.toLowerCase() === rawSku.toLowerCase()) ||
        commodities.find((c) => c.nameId.toLowerCase() === rawSku.toLowerCase()) ||
        null;

      // Support format 3 kolom: SKU, Volume, Harga (jika kolom ke-2 adalah angka)
      let warehouseCode = rawWh.toUpperCase();
      let qtyParsed = Number(String(rawQty).replace(/[^0-9.]/g, ''));
      let priceParsed = Number(String(rawPrice).replace(/[^0-9.]/g, ''));

      if (/^\d+$/.test(rawWh.replace(/[.,]/g, '')) && !rawPrice) {
        qtyParsed = Number(rawWh.replace(/[^0-9]/g, ''));
        priceParsed = Number(rawQty.replace(/[^0-9]/g, ''));
        warehouseCode = foundComm?.defaultWarehouseCode || warehouses[0]?.code || 'JKT-01';
      }

      if (!warehouseCode) {
        warehouseCode = foundComm?.defaultWarehouseCode || warehouses[0]?.code || 'JKT-01';
      }

      const validWh = warehouses.some((w) => w.code === warehouseCode);
      const finalQty = Number.isFinite(qtyParsed) && qtyParsed > 0 ? Math.round(qtyParsed) : 1000;
      const finalPrice =
        Number.isFinite(priceParsed) && priceParsed > 0
          ? Math.round(priceParsed)
          : foundComm?.refPriceIdr || 0;

      let error: string | undefined;
      if (!foundComm) {
        error = `SKU "${rawSku}" tidak ditemukan di katalog`;
      } else if (!validWh) {
        error = `Kode gudang "${warehouseCode}" tidak dikenal (pakai default ${foundComm.defaultWarehouseCode})`;
      }

      return {
        lineNumber: idx + 1,
        rawSku,
        matchedCommodity: foundComm,
        warehouseCode: validWh ? warehouseCode : foundComm?.defaultWarehouseCode || warehouses[0]?.code || 'JKT-01',
        quantityKg: finalQty,
        pricePerKg: finalPrice,
        error,
      };
    });
  }, [rawText, commodities, warehouses]);

  const validRows = useMemo(
    () => parsedRows.filter((r) => r.matchedCommodity !== null),
    [parsedRows]
  );

  const handleImport = () => {
    if (validRows.length === 0) return;
    const imported: InvoiceLineItem[] = validRows.map((row, idx) => {
      const comm = row.matchedCommodity!;
      return {
        id: `item-csv-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
        sku: comm.sku,
        nameId: comm.nameId,
        nameEn: comm.nameEn,
        species: comm.species,
        form: comm.form,
        grade: comm.grade,
        packaging: comm.packaging,
        hsCode: comm.hsCode,
        warehouseCode: row.warehouseCode,
        quantityKg: row.quantityKg,
        pricePerKg: row.pricePerKg,
      };
    });

    onImportRows(imported);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-w-3xl w-[95vw] p-0 gap-0 overflow-hidden rounded-xl"
        closeLabel="Tutup impor data massal"
      >
        <DialogHeader className="px-5 pt-5 pb-3 border-b border-slate-100 bg-slate-50/70 text-left">
          <DialogTitle className="text-base font-bold text-slate-900 flex items-center gap-2 pr-8">
            <FileTextIcon size={18} className="text-[var(--ocean-600)]" />
            <span>Tempel / Impor Massal Baris Komoditas (Excel / CSV)</span>
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-600 mt-0.5">
            Salin daftar baris dari Excel, Google Sheets, atau CSV dengan urutan kolom:{' '}
            <span className="font-mono font-semibold text-slate-800">
              SKU, Kode Gudang, Volume (kg), Harga/kg
            </span>
            .
          </DialogDescription>
        </DialogHeader>

        <div className="p-4 sm:p-5 space-y-4 bg-white max-h-[65vh] overflow-y-auto">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-700">
                Tempel Data Baris (Dipisah Tab, Koma, atau Titik Koma)
              </span>
              <button
                type="button"
                onClick={() => setRawText(sampleText)}
                className="text-xs font-semibold text-[var(--ocean-600)] hover:underline cursor-pointer min-h-[32px]"
              >
                Isi Contoh Format
              </button>
            </div>
            <Textarea
              rows={5}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder={`Contoh:\n${sampleText}`}
              className="font-mono text-xs min-h-[120px]"
            />
          </div>

          {parsedRows.length > 0 && (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-slate-800">
                  Pratinjau Parsing ({parsedRows.length} baris)
                </span>
                <div className="flex items-center gap-2">
                  <Badge variant="secondary" className="bg-emerald-50 text-emerald-800 border border-emerald-200">
                    {validRows.length} Valid
                  </Badge>
                  {parsedRows.length - validRows.length > 0 && (
                    <Badge variant="secondary" className="bg-amber-50 text-amber-800 border border-amber-200">
                      {parsedRows.length - validRows.length} Tidak Dikenal
                    </Badge>
                  )}
                </div>
              </div>

              <div className="border border-slate-200 rounded-lg overflow-x-auto max-h-56 overflow-y-auto">
                <table className="w-full text-xs border-collapse">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-700">
                    <tr>
                      <th className="py-2 px-2.5 text-left">#</th>
                      <th className="py-2 px-2.5 text-left">SKU / Komoditas</th>
                      <th className="py-2 px-2.5 text-center">Gudang</th>
                      <th className="py-2 px-2.5 text-right">Volume</th>
                      <th className="py-2 px-2.5 text-right">Harga/kg</th>
                      <th className="py-2 px-2.5 text-left">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {parsedRows.map((row) => (
                      <tr key={row.lineNumber} className={row.matchedCommodity ? 'bg-white' : 'bg-red-50/40'}>
                        <td className="py-2 px-2.5 font-mono text-slate-500">{row.lineNumber}</td>
                        <td className="py-2 px-2.5">
                          <div className="font-semibold text-slate-900">
                            {row.matchedCommodity ? row.matchedCommodity.nameId : row.rawSku || '(kosong)'}
                          </div>
                          <div className="font-mono text-[11px] text-slate-500">{row.rawSku}</div>
                        </td>
                        <td className="py-2 px-2.5 text-center font-mono text-slate-700">{row.warehouseCode}</td>
                        <td className="py-2 px-2.5 text-right font-mono tabular-nums">
                          {row.quantityKg.toLocaleString('id-ID')} kg
                        </td>
                        <td className="py-2 px-2.5 text-right font-mono tabular-nums">
                          Rp {row.pricePerKg.toLocaleString('id-ID')}
                        </td>
                        <td className="py-2 px-2.5">
                          {row.matchedCommodity ? (
                            <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                              <CheckIcon size={13} />
                              <span>{row.error ? 'Gudang dialihkan' : 'Siap impor'}</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-red-700 font-medium">
                              <AlertCircleIcon size={13} />
                              <span>{row.error}</span>
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="p-4 border-t border-slate-100 bg-slate-50 gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="min-h-[44px] text-xs"
          >
            Batal
          </Button>
          <Button
            type="button"
            disabled={validRows.length === 0}
            onClick={handleImport}
            className="min-h-[44px] text-xs font-bold bg-[var(--ocean-600)] hover:bg-[var(--ocean-700)] text-white"
          >
            Impor {validRows.length} Baris ke Invoice
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
