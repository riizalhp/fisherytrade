'use client';

import React, { useState, useEffect } from 'react';
import { Label, Input, Button } from '@fisherytrade/ui';
import { PlusIcon } from '@fisherytrade/ui/icons';
import { createProductOptionAction } from '../settings/actions';

export interface ExportPackagingInputProps {
  value: string;
  onChange: (value: string) => void;
  id?: string;
  className?: string;
  initialInnerOptions?: string[];
  initialMasterOptions?: string[];
  onOptionAdded?: (kind: 'packaging_inner' | 'packaging_master', value: string) => void;
}

const DEFAULT_METHODS = [
  'IQF',
  'Block Frozen',
  'IVP',
  'Interleaved',
  'Semi-IQF',
  'Air Blast Frozen',
  'Air Freight (Fresh/Chilled)',
];

const DEFAULT_MASTERS = [
  '10kg Master Carton',
  '20kg Master Carton',
  '5kg Master Carton',
  '12kg Master Carton',
  '15kg Master Carton',
  '15kg Styrofoam Box',
  '20kg Styrofoam Box',
  '10 lbs (4.54kg) Master Carton',
  '25 lbs (11.34kg) Master Carton',
];

const DEFAULT_INNERS = [
  '10×1kg Polybag',
  '5×2kg Polybag',
  '4×2.5kg Polybag',
  '2×5kg Polybag',
  '2×10kg Block',
  '1×10kg Bulk Liner',
  '1×20kg Bulk Liner',
  'Individually Vacuum Packed',
  'Layer Packed with Poly Sheet',
  'Chilled with Gel Pack & Liner',
];

export function ExportPackagingInput({
  value,
  onChange,
  id = 'packaging',
  className = '',
  initialInnerOptions = [],
  initialMasterOptions = [],
  onOptionAdded,
}: ExportPackagingInputProps) {
  const [isManual, setIsManual] = useState(false);
  const [method, setMethod] = useState('IQF');
  const [master, setMaster] = useState('10kg Master Carton');
  const [inner, setInner] = useState('10×1kg Polybag');

  // Dynamic Options state merged from defaults + PostgreSQL database records
  const [masterOptions, setMasterOptions] = useState<string[]>(() =>
    Array.from(new Set([...DEFAULT_MASTERS, ...initialMasterOptions]))
  );
  const [innerOptions, setInnerOptions] = useState<string[]>(() =>
    Array.from(new Set([...DEFAULT_INNERS, ...initialInnerOptions]))
  );

  // Quick Add state for Dropdown 3 (Kemasan Primer / Inner)
  const [showAddInner, setShowAddInner] = useState(false);
  const [newInnerDraft, setNewInnerDraft] = useState('');
  const [isSavingInner, setIsSavingInner] = useState(false);
  const [innerError, setInnerError] = useState<string | null>(null);

  // Quick Add state for Dropdown 2 (Master / Outer Box)
  const [showAddMaster, setShowAddMaster] = useState(false);
  const [newMasterDraft, setNewMasterDraft] = useState('');
  const [isSavingMaster, setIsSavingMaster] = useState(false);
  const [masterError, setMasterError] = useState<string | null>(null);

  // Keep options in sync if props change
  useEffect(() => {
    if (initialInnerOptions.length > 0) {
      setInnerOptions((prev) => Array.from(new Set([...prev, ...initialInnerOptions])));
    }
  }, [initialInnerOptions]);

  useEffect(() => {
    if (initialMasterOptions.length > 0) {
      setMasterOptions((prev) => Array.from(new Set([...prev, ...initialMasterOptions])));
    }
  }, [initialMasterOptions]);

  // Parse initial value to prefill selectors if it matches format
  useEffect(() => {
    if (!value) return;

    const match = value.match(/^(IQF|Block Frozen|IVP|Interleaved|Semi-IQF|Air Blast Frozen|Air Freight \(Fresh\/Chilled\))\s+(.+?)\s+\((.+?)\)$/i);
    if (match) {
      const parsedMethod = match[1];
      const parsedMaster = match[2];
      const parsedInner = match[3];

      const foundMethod = DEFAULT_METHODS.find(
        (m) => m.toLowerCase() === parsedMethod.toLowerCase()
      );
      if (foundMethod) setMethod(foundMethod);

      setMasterOptions((prev) => {
        if (!prev.some((m) => m.toLowerCase() === parsedMaster.toLowerCase())) {
          return [...prev, parsedMaster];
        }
        return prev;
      });
      setMaster(parsedMaster);

      setInnerOptions((prev) => {
        if (!prev.some((i) => i.toLowerCase() === parsedInner.toLowerCase())) {
          return [...prev, parsedInner];
        }
        return prev;
      });
      setInner(parsedInner);
    }
  }, []);

  const handleSegmentChange = (newMethod: string, newMaster: string, newInner: string) => {
    setMethod(newMethod);
    setMaster(newMaster);
    setInner(newInner);
    const compiled = `${newMethod} ${newMaster} (${newInner})`;
    onChange(compiled);
  };

  const handleSaveNewInner = async () => {
    const trimmed = newInnerDraft.trim();
    if (trimmed.length < 2) {
      setInnerError('Nama kemasan primer minimal 2 karakter.');
      return;
    }
    if (innerOptions.some((i) => i.toLowerCase() === trimmed.toLowerCase())) {
      setInnerError('Pilihan kemasan primer ini sudah terdaftar.');
      return;
    }

    setInnerError(null);
    setIsSavingInner(true);

    try {
      const res = await createProductOptionAction('packaging_inner', trimmed);
      if (!res.success) {
        setInnerError(res.error);
        setIsSavingInner(false);
        return;
      }

      setInnerOptions((prev) => Array.from(new Set([...prev, trimmed])));
      setNewInnerDraft('');
      setShowAddInner(false);
      setIsSavingInner(false);
      handleSegmentChange(method, master, trimmed);
      if (onOptionAdded) onOptionAdded('packaging_inner', trimmed);
    } catch (err: any) {
      setInnerError(err?.message || 'Gagal menyimpan pilihan ke database.');
      setIsSavingInner(false);
    }
  };

  const handleSaveNewMaster = async () => {
    const trimmed = newMasterDraft.trim();
    if (trimmed.length < 2) {
      setMasterError('Nama master box minimal 2 karakter.');
      return;
    }
    if (masterOptions.some((m) => m.toLowerCase() === trimmed.toLowerCase())) {
      setMasterError('Pilihan master box ini sudah terdaftar.');
      return;
    }

    setMasterError(null);
    setIsSavingMaster(true);

    try {
      const res = await createProductOptionAction('packaging_master', trimmed);
      if (!res.success) {
        setMasterError(res.error);
        setIsSavingMaster(false);
        return;
      }

      setMasterOptions((prev) => Array.from(new Set([...prev, trimmed])));
      setNewMasterDraft('');
      setShowAddMaster(false);
      setIsSavingMaster(false);
      handleSegmentChange(method, trimmed, inner);
      if (onOptionAdded) onOptionAdded('packaging_master', trimmed);
    } catch (err: any) {
      setMasterError(err?.message || 'Gagal menyimpan pilihan ke database.');
      setIsSavingMaster(false);
    }
  };

  return (
    <div className={`space-y-2.5 ${className}`}>
      {/* Group Header & Mode Toggle */}
      <div className="flex items-center justify-between h-6 border-b border-slate-100 pb-2 mb-1">
        <Label htmlFor={id} className="text-xs font-bold text-slate-800">
          Kemasan Ekspor Standar *
        </Label>
        <button
          type="button"
          onClick={() => {
            const nextMode = !isManual;
            setIsManual(nextMode);
            if (!nextMode) {
              const compiled = `${method} ${master} (${inner})`;
              onChange(compiled);
            }
          }}
          className="text-[11px] font-semibold text-[var(--ocean-600)] hover:text-[var(--ocean-700)] underline transition-colors"
        >
          {isManual ? 'Gunakan Pilihan Form' : 'Input Teks Bebas'}
        </button>
      </div>

      {!isManual ? (
        <div className="space-y-3">
          {/* 3 Form Dropdowns - Aligned Pixel Perfect with h-6 label heights */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* Dropdown 1: Metode Pembekuan */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between h-6">
                <label htmlFor={`${id}-method`} className="text-xs font-semibold text-slate-700">
                  Metode Pembekuan
                </label>
              </div>
              <select
                id={`${id}-method`}
                value={method}
                onChange={(e) => handleSegmentChange(e.target.value, master, inner)}
                className="w-full text-xs h-10 px-3 rounded-lg border border-slate-200 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-[var(--ocean-600)]/20 focus:border-[var(--ocean-600)]"
              >
                {DEFAULT_METHODS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            {/* Dropdown 2: Master / Outer Box */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between h-6">
                <label htmlFor={`${id}-master`} className="text-xs font-semibold text-slate-700">
                  Master / Outer Box
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setShowAddMaster((prev) => !prev);
                    setMasterError(null);
                  }}
                  className="text-[11px] font-semibold text-[var(--ocean-600)] hover:text-[var(--ocean-700)] inline-flex items-center gap-1 transition-colors"
                >
                  <PlusIcon size={12} />
                  {showAddMaster ? 'Batal' : 'Tambah'}
                </button>
              </div>

              {showAddMaster ? (
                <div className="p-2 rounded-lg border border-[var(--ocean-200)] bg-[var(--ocean-50)]/40 space-y-1.5 animate-in fade-in-50 duration-150">
                  <div className="flex gap-1.5">
                    <Input
                      autoFocus
                      placeholder="Contoh: 18kg Master Carton"
                      value={newMasterDraft}
                      onChange={(e) => setNewMasterDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleSaveNewMaster();
                        }
                      }}
                      className="text-xs h-8 bg-white flex-1"
                    />
                    <Button
                      type="button"
                      size="sm"
                      onClick={handleSaveNewMaster}
                      disabled={isSavingMaster || !newMasterDraft.trim()}
                      className="h-8 px-2.5 text-xs bg-[var(--ocean-600)] hover:bg-[var(--ocean-700)] text-white font-medium shrink-0"
                    >
                      {isSavingMaster ? 'Menyimpan...' : 'Simpan'}
                    </Button>
                  </div>
                  {masterError && (
                    <p className="text-[10px] text-red-600 font-medium">{masterError}</p>
                  )}
                </div>
              ) : (
                <select
                  id={`${id}-master`}
                  value={master}
                  onChange={(e) => {
                    if (e.target.value === '__ADD_NEW__') {
                      setShowAddMaster(true);
                    } else {
                      handleSegmentChange(method, e.target.value, inner);
                    }
                  }}
                  className="w-full text-xs h-10 px-3 rounded-lg border border-slate-200 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-[var(--ocean-600)]/20 focus:border-[var(--ocean-600)]"
                >
                  {masterOptions.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                  <option value="__ADD_NEW__" className="font-semibold text-[var(--ocean-600)]">
                    + Tambah Master Box Baru...
                  </option>
                </select>
              )}
            </div>

            {/* Dropdown 3: Kemasan Primer (Inner) */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between h-6">
                <label htmlFor={`${id}-inner`} className="text-xs font-semibold text-slate-700">
                  Kemasan Primer (Inner)
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setShowAddInner((prev) => !prev);
                    setInnerError(null);
                  }}
                  className="text-[11px] font-semibold text-[var(--ocean-600)] hover:text-[var(--ocean-700)] inline-flex items-center gap-1 transition-colors"
                >
                  <PlusIcon size={12} />
                  {showAddInner ? 'Batal' : 'Tambah'}
                </button>
              </div>

              {showAddInner ? (
                <div className="p-2 rounded-lg border border-[var(--ocean-200)] bg-[var(--ocean-50)]/40 space-y-1.5 animate-in fade-in-50 duration-150">
                  <div className="flex gap-1.5">
                    <Input
                      autoFocus
                      placeholder="Contoh: 10×500g Polybag"
                      value={newInnerDraft}
                      onChange={(e) => setNewInnerDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleSaveNewInner();
                        }
                      }}
                      className="text-xs h-8 bg-white flex-1"
                    />
                    <Button
                      type="button"
                      size="sm"
                      onClick={handleSaveNewInner}
                      disabled={isSavingInner || !newInnerDraft.trim()}
                      className="h-8 px-2.5 text-xs bg-[var(--ocean-600)] hover:bg-[var(--ocean-700)] text-white font-medium shrink-0"
                    >
                      {isSavingInner ? 'Menyimpan...' : 'Simpan'}
                    </Button>
                  </div>
                  {innerError && (
                    <p className="text-[10px] text-red-600 font-medium">{innerError}</p>
                  )}
                </div>
              ) : (
                <select
                  id={`${id}-inner`}
                  value={inner}
                  onChange={(e) => {
                    if (e.target.value === '__ADD_NEW__') {
                      setShowAddInner(true);
                    } else {
                      handleSegmentChange(method, master, e.target.value);
                    }
                  }}
                  className="w-full text-xs h-10 px-3 rounded-lg border border-slate-200 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-[var(--ocean-600)]/20 focus:border-[var(--ocean-600)]"
                >
                  {innerOptions.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                  <option value="__ADD_NEW__" className="font-semibold text-[var(--ocean-600)]">
                    + Tambah Kemasan Primer Baru...
                  </option>
                </select>
              )}
            </div>
          </div>

          {/* Clean Output Format Bar */}
          <div className="p-2.5 rounded-lg border border-slate-200/80 bg-slate-50 flex items-center gap-2">
            <span className="text-[11px] font-medium text-slate-500 shrink-0">
              Format Dokumen Ekspor:
            </span>
            <span className="text-xs font-mono font-semibold text-slate-900 bg-white px-2 py-0.5 rounded border border-slate-200 truncate">
              {value || `${method} ${master} (${inner})`}
            </span>
          </div>
        </div>
      ) : (
        <div className="space-y-1.5">
          <Input
            id={id}
            required
            placeholder="Contoh: IQF 10kg master carton (10x1kg polybag)"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="text-xs"
          />
          <p className="text-[11px] text-slate-500">
            Gunakan input bebas jika spesifikasi kemasan dari buyer tidak tersedia pada pilihan standar.
          </p>
        </div>
      )}
    </div>
  );
}
