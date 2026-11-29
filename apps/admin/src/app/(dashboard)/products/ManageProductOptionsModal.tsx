'use client';

import React, { useState, useTransition } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  Button,
  Input,
  Label,
} from '@fisherytrade/ui';
import { PlusIcon, TrashIcon } from '@fisherytrade/ui/icons';
import {
  createProductOptionAction,
  deleteProductOptionAction,
  type ProductOptionKind,
} from '../settings/actions';

export interface ProductOptionItem {
  id: string;
  kind: string;
  value: string;
  order: number;
}

interface ManageProductOptionsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialOptions: ProductOptionItem[];
  onOptionsChange?: (options: ProductOptionItem[]) => void;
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
    description: 'Pilihan bentuk potongan & pengolahan komoditas.',
    placeholder: 'Contoh: Fillet Skinless',
    empty: 'Belum ada bentuk olahan.',
  },
  {
    kind: 'grade',
    title: 'Mutu / Grade Standar',
    description: 'Pilihan kelas mutu komoditas standar ekspor.',
    placeholder: 'Contoh: Grade A (Export Quality)',
    empty: 'Belum ada grade standar.',
  },
  {
    kind: 'packaging_inner',
    title: 'Kemasan Primer (Inner Pack)',
    description: 'Pilihan kemasan dalam komoditas (polybag, pouch, block).',
    placeholder: 'Contoh: 10×1kg Polybag',
    empty: 'Belum ada opsi kemasan primer.',
  },
  {
    kind: 'packaging_master',
    title: 'Master / Outer Box',
    description: 'Pilihan ukuran dan jenis master carton kemasan luar.',
    placeholder: 'Contoh: 10kg Master Carton',
    empty: 'Belum ada opsi master box.',
  },
];

export function ManageProductOptionsModal({
  open,
  onOpenChange,
  initialOptions,
  onOptionsChange,
}: ManageProductOptionsModalProps) {
  const [options, setOptions] = useState<ProductOptionItem[]>(initialOptions);
  const [drafts, setDrafts] = useState<Record<string, string>>({
    form: '',
    grade: '',
    packaging_inner: '',
    packaging_master: '',
  });
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  // Keep local options in sync when initialOptions changes
  React.useEffect(() => {
    setOptions(initialOptions);
  }, [initialOptions]);

  const handleAdd = (kind: ProductOptionKind) => {
    const value = drafts[kind].trim();
    if (value.length < 2) {
      setError('Nama pilihan minimal 2 karakter.');
      return;
    }

    if (
      options.some(
        (o) => o.kind === kind && o.value.toLowerCase() === value.toLowerCase()
      )
    ) {
      setError('Pilihan ini sudah terdaftar.');
      return;
    }

    setError(null);
    startTransition(async () => {
      const result = await createProductOptionAction(kind, value);
      if (!result.success) {
        setError(result.error);
        return;
      }

      setOptions((prev) => {
        const updated = [...prev, result.option];
        onOptionsChange?.(updated);
        return updated;
      });
      setDrafts((prev) => ({ ...prev, [kind]: '' }));
    });
  };

  const handleDelete = (id: string) => {
    setError(null);
    setDeletingId(id);
    startTransition(async () => {
      const result = await deleteProductOptionAction(id);
      setDeletingId(null);

      if (!result.success) {
        setError(result.error);
        return;
      }

      setOptions((prev) => {
        const updated = prev.filter((opt) => opt.id !== id);
        onOptionsChange?.(updated);
        return updated;
      });
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
            Pengaturan Master Katalog
          </div>
          <DialogTitle className="text-base sm:text-lg font-bold text-slate-900">
            Kelola Pilihan Olahan &amp; Mutu Grade
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-600">
            Daftar opsi ini tampil otomatis pada dropdown saat pendaftaran komoditas baru. Hapus pilihan lama atau yang salah ketik agar katalog tetap rapi.
          </DialogDescription>
        </DialogHeader>

        {error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs text-rose-800">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          {SECTIONS.map((section) => {
            const items = options
              .filter((opt) => opt.kind === section.kind)
              .sort((a, b) => a.order - b.order || a.value.localeCompare(b.value));

            return (
              <div
                key={section.kind}
                className="rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900">
                      {section.title}
                    </span>
                    <span className="text-[10px] font-semibold text-slate-500 bg-white px-2 py-0.5 rounded-full border border-slate-200">
                      {items.length} opsi
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 leading-snug">
                    {section.description}
                  </p>
                </div>

                {/* Form Tambah */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleAdd(section.kind);
                  }}
                  className="space-y-1.5"
                >
                  <Label
                    htmlFor={`modal-${section.kind}-input`}
                    className="text-[11px] font-semibold text-slate-700"
                  >
                    Tambah pilihan
                  </Label>
                  <div className="flex gap-1.5">
                    <Input
                      id={`modal-${section.kind}-input`}
                      value={drafts[section.kind]}
                      onChange={(e) =>
                        setDrafts((prev) => ({
                          ...prev,
                          [section.kind]: e.target.value,
                        }))
                      }
                      placeholder={section.placeholder}
                      maxLength={80}
                      className="text-xs h-8 bg-white flex-1"
                    />
                    <Button
                      type="submit"
                      disabled={isPending || !drafts[section.kind].trim()}
                      className="bg-[var(--ocean-600)] hover:bg-[var(--ocean-700)] text-white text-xs font-semibold h-8 px-3 shrink-0"
                    >
                      <PlusIcon size={13} className="mr-1" />
                      Tambah
                    </Button>
                  </div>
                </form>

                {/* List Items */}
                <div className="space-y-1">
                  <Label className="text-[11px] font-semibold text-slate-700">
                    Daftar aktif:
                  </Label>
                  {items.length === 0 ? (
                    <p className="rounded-lg border border-dashed border-slate-200 bg-white px-3 py-4 text-center text-[11px] text-slate-400">
                      {section.empty}
                    </p>
                  ) : (
                    <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white max-h-48 overflow-y-auto">
                      {items.map((opt) => (
                        <li
                          key={opt.id}
                          className="flex items-center justify-between gap-2 px-3 py-1.5"
                        >
                          <span className="text-xs text-slate-800 font-medium truncate">
                            {opt.value}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleDelete(opt.id)}
                            disabled={isPending && deletingId === opt.id}
                            title="Hapus opsi ini"
                            className="text-slate-400 hover:text-rose-600 hover:bg-rose-50 p-1 rounded-md transition-colors disabled:opacity-50 shrink-0"
                          >
                            <TrashIcon size={13} />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
          <span>Menghapus opsi tidak mempengaruhi komoditas yang sudah tersimpan.</span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onOpenChange(false)}
            className="text-xs h-8 px-3 border-slate-200"
          >
            Selesai
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
