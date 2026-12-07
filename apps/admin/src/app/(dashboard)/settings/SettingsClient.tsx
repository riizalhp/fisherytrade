'use client';

import React, { useState, useTransition } from 'react';
import { Button, Card, CardContent, CardHeader, CardTitle, Input, Label } from '@fisherytrade/ui';
import { PlusIcon, TrashIcon } from '@fisherytrade/ui/icons';
import { hasCaseInsensitiveDuplicate } from '@fisherytrade/api/storage-types';
import {
  createProductOptionAction,
  deleteProductOptionAction,
  type ProductOptionKind,
} from './actions';

export interface ProductOptionItem {
  id: string;
  kind: string;
  value: string;
  order: number;
}

const SECTIONS: Array<{
  kind: ProductOptionKind;
  title: string;
  description: string;
  placeholder: string;
  empty: string;
}> = [
  {
    kind: 'form',
    title: 'Bentuk Olahan',
    description:
      'Daftar pilihan pada dropdown "Bentuk Olahan" di form komoditas baru. Hapus yang tidak dipakai agar pilihan tetap ringkas.',
    placeholder: 'Contoh: Fillet Skinless',
    empty: 'Belum ada bentuk olahan. Tambahkan minimal satu pilihan.',
  },
  {
    kind: 'grade',
    title: 'Mutu / Grade Standar',
    description:
      'Daftar pilihan pada dropdown "Mutu / Grade Standar" di form komoditas baru.',
    placeholder: 'Contoh: Grade A (Standard Export)',
    empty: 'Belum ada grade. Tambahkan minimal satu pilihan.',
  },
  {
    kind: 'packaging_inner',
    title: 'Kemasan Primer (Inner Pack)',
    description:
      'Daftar pilihan isi kemasan dalam (polybag, pouch, block, liner) pada form komoditas baru.',
    placeholder: 'Contoh: 10×1kg Polybag',
    empty: 'Belum ada kemasan primer. Tambahkan minimal satu pilihan.',
  },
  {
    kind: 'packaging_master',
    title: 'Master / Outer Box',
    description:
      'Daftar pilihan ukuran karton luar / master box pada form komoditas baru.',
    placeholder: 'Contoh: 10kg Master Carton',
    empty: 'Belum ada master box. Tambahkan minimal satu pilihan.',
  },
  {
    kind: 'storage_type',
    title: 'Jenis Penyimpanan (Storage)',
    description:
      'Daftar pilihan jenis gudang & penyimpanan produk (Cold Storage, Dry Storage, atau tipe custom lainnya).',
    placeholder: 'Contoh: Chilled Storage (0°C - 4°C)',
    empty: 'Belum ada jenis penyimpanan. Tambahkan minimal satu pilihan.',
  },
];

export function SettingsClient({ initialOptions }: { initialOptions: ProductOptionItem[] }) {
  const [options, setOptions] = useState<ProductOptionItem[]>(initialOptions);
  const [drafts, setDrafts] = useState<Record<string, string>>({
    form: '',
    grade: '',
    packaging_inner: '',
    packaging_master: '',
    storage_type: '',
  });
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleAdd(kind: ProductOptionKind) {
    const value = drafts[kind].trim();

    if (value.length < 2) {
      setError('Nama pilihan minimal 2 karakter.');
      return;
    }

    const existingValues = options
      .filter((o) => o.kind === kind)
      .map((o) => o.value);
    if (hasCaseInsensitiveDuplicate(existingValues, value)) {
      setError('Pilihan dengan nama ini sudah ada.');
      return;
    }

    setError(null);
    startTransition(async () => {
      const result = await createProductOptionAction(kind, value);

      if (!result.success) {
        setError(result.error);
        return;
      }

      setOptions((prev) => [...prev, result.option]);
      setDrafts((prev) => ({ ...prev, [kind]: '' }));
    });
  }

  function handleDelete(id: string) {
    setError(null);
    setDeletingId(id);
    startTransition(async () => {
      const result = await deleteProductOptionAction(id);
      setDeletingId(null);

      if (!result.success) {
        setError(result.error);
        return;
      }

      setOptions((prev) => prev.filter((option) => option.id !== id));
    });
  }

  return (
    <div className="space-y-4 w-full max-w-full">
      <div className="pb-4 border-b border-slate-200">
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
          Pengaturan Katalog
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 mt-1">
          Kelola daftar pilihan bentuk olahan, grade, dan kemasan produk.
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
          {error}
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        {SECTIONS.map((section) => {
          const items = options
            .filter((option) => option.kind === section.kind)
            .sort((a, b) => a.order - b.order || a.value.localeCompare(b.value));

          return (
            <Card key={section.kind} className="border-slate-200 shadow-xs">
              <CardHeader className="p-4 sm:p-5 border-b border-slate-100 bg-slate-50/50">
                <CardTitle className="text-sm font-bold text-slate-900 flex items-center justify-between gap-2">
                  <span>{section.title}</span>
                  <span className="text-[11px] font-semibold text-slate-500">{items.length} pilihan</span>
                </CardTitle>
              </CardHeader>

              <CardContent className="p-4 sm:p-5 space-y-4">
                <p className="text-[11px] leading-relaxed text-slate-500">{section.description}</p>

                <form
                  onSubmit={(event) => {
                    event.preventDefault();
                    handleAdd(section.kind);
                  }}
                  className="space-y-1.5"
                >
                  <Label htmlFor={`${section.kind}-option`} className="text-xs font-semibold text-slate-700">
                    Tambah pilihan
                  </Label>
                  <div className="flex gap-2">
                    <Input
                      id={`${section.kind}-option`}
                      value={drafts[section.kind]}
                      onChange={(event) =>
                        setDrafts((prev) => ({ ...prev, [section.kind]: event.target.value }))
                      }
                      placeholder={section.placeholder}
                      maxLength={80}
                      className="text-xs"
                    />
                    <Button
                      type="submit"
                      disabled={isPending}
                      className="bg-[var(--ocean-600)] hover:bg-[var(--ocean-700)] text-white text-xs font-bold shrink-0"
                    >
                      <PlusIcon size={14} className="mr-1" />
                      Tambah
                    </Button>
                  </div>
                </form>

                {items.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-4 text-center text-[11px] text-slate-500">
                    {section.empty}
                  </p>
                ) : (
                  <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white">
                    {items.map((option) => (
                      <li key={option.id} className="flex items-center justify-between gap-3 px-3 py-2">
                        <span className="text-xs font-medium text-slate-800">{option.value}</span>
                        <button
                          type="button"
                          onClick={() => handleDelete(option.id)}
                          disabled={isPending && deletingId === option.id}
                          aria-label={`Hapus ${option.value}`}
                          title="Hapus pilihan"
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                        >
                          <TrashIcon size={14} />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      <p className="text-[11px] text-slate-500">
        Menghapus pilihan tidak mengubah komoditas yang sudah tersimpan. Nilai lama tetap tampil di
        data produk tersebut.
      </p>
    </div>
  );
}
