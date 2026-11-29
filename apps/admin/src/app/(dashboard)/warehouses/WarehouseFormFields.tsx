'use client';

import React from 'react';
import { Input, Label } from '@fisherytrade/ui';
import { INDONESIA_PROVINCES, suggestWarehouseCode } from './warehouse-helpers';

export interface WarehouseFormValues {
  code: string;
  name: string;
  city: string;
  province: string;
  address: string;
  isActive: boolean;
}

interface WarehouseFormFieldsProps {
  values: WarehouseFormValues;
  onChange: (next: WarehouseFormValues) => void;
  existingCodes?: string[];
  idPrefix?: string;
  showStatusToggle?: boolean;
}

export function WarehouseFormFields({
  values,
  onChange,
  existingCodes = [],
  idPrefix = 'wh',
  showStatusToggle = true,
}: WarehouseFormFieldsProps) {
  const handleAutoSuggestCode = () => {
    const suggested = suggestWarehouseCode(values.city || values.name, existingCodes);
    onChange({ ...values, code: suggested });
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
        <div className="sm:col-span-5 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor={`${idPrefix}-code`} className="text-xs font-semibold text-slate-700">
              Kode Gudang *
            </Label>
            <button
              type="button"
              onClick={handleAutoSuggestCode}
              className="text-[11px] font-semibold text-[var(--ocean-600)] hover:text-[var(--ocean-700)] hover:underline"
            >
              Saran Otomatis
            </button>
          </div>
          <Input
            id={`${idPrefix}-code`}
            required
            maxLength={20}
            placeholder="Contoh: SBY-01"
            value={values.code}
            onChange={(e) =>
              onChange({
                ...values,
                code: e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, ''),
              })
            }
            className="text-xs font-mono font-bold uppercase tracking-wider"
          />
          <p className="text-[11px] text-slate-500">
            Format huruf kapital, angka, dan tanda hubung (mis. SBY-01).
          </p>
        </div>

        <div className="sm:col-span-7 space-y-1.5">
          <Label htmlFor={`${idPrefix}-name`} className="text-xs font-semibold text-slate-700">
            Nama Fasilitas Cold Storage *
          </Label>
          <Input
            id={`${idPrefix}-name`}
            required
            maxLength={120}
            placeholder="Contoh: Cold Storage Tanjung Perak"
            value={values.name}
            onChange={(e) => onChange({ ...values, name: e.target.value })}
            className="text-xs"
          />
          <p className="text-[11px] text-slate-500">
            Ditampilkan di katalog publik dan dokumen invoice B2B.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor={`${idPrefix}-city`} className="text-xs font-semibold text-slate-700">
            Kota / Kabupaten *
          </Label>
          <Input
            id={`${idPrefix}-city`}
            required
            maxLength={80}
            placeholder="Contoh: Surabaya"
            value={values.city}
            onChange={(e) => onChange({ ...values, city: e.target.value })}
            className="text-xs"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor={`${idPrefix}-province`} className="text-xs font-semibold text-slate-700">
            Provinsi *
          </Label>
          <Input
            id={`${idPrefix}-province`}
            list={`${idPrefix}-province-options`}
            required
            maxLength={80}
            placeholder="Pilih atau ketik provinsi..."
            value={values.province}
            onChange={(e) => onChange({ ...values, province: e.target.value })}
            className="text-xs"
          />
          <datalist id={`${idPrefix}-province-options`}>
            {INDONESIA_PROVINCES.map((prov) => (
              <option key={prov} value={prov} />
            ))}
          </datalist>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor={`${idPrefix}-address`} className="text-xs font-semibold text-slate-700">
          Alamat Lengkap / Kawasan Pelabuhan
        </Label>
        <textarea
          id={`${idPrefix}-address`}
          rows={3}
          maxLength={500}
          placeholder="Contoh: Kawasan Pelabuhan Perikanan Nusantara Brondong, Jl. Pelabuhan Raya No. 12"
          value={values.address}
          onChange={(e) => onChange({ ...values, address: e.target.value })}
          className="w-full text-xs p-3 rounded-lg border border-slate-200 bg-white text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[var(--ocean-600)]/20 focus:border-[var(--ocean-600)]"
        />
      </div>

      {showStatusToggle && (
        <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
          <div>
            <span className="text-xs font-semibold text-slate-800 block">
              Status Operasional Gudang
            </span>
            <span className="text-[11px] text-slate-500">
              Gudang aktif dapat menerima stok inbound dan tampil di etalase publik.
            </span>
          </div>
          <label className="inline-flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={values.isActive}
              onChange={(e) => onChange({ ...values, isActive: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300 text-[var(--ocean-600)] focus:ring-[var(--ocean-600)]"
            />
            <span
              className={`text-xs font-bold ${
                values.isActive ? 'text-emerald-700' : 'text-slate-500'
              }`}
            >
              {values.isActive ? 'Aktif' : 'Nonaktif'}
            </span>
          </label>
        </div>
      )}
    </div>
  );
}
