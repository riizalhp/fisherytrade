'use client';

import React, { useEffect, useRef, useState, useTransition } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  Button,
  Input,
  Label,
} from '@fisherytrade/ui';
import { CheckIcon, CloseIcon, EditIcon, PlusIcon, TrashIcon } from '@fisherytrade/ui/icons';
import {
  createProductOptionAction,
  deleteProductOptionAction,
  updateProductOptionAction,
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
  tabLabel: string;
  title: string;
  description: string;
  placeholder: string;
  empty: string;
}> = [
  {
    kind: 'form',
    tabLabel: 'Bentuk Olahan',
    title: 'Bentuk Olahan',
    description: 'Pilihan potongan & pengolahan komoditas pada dropdown produk.',
    placeholder: 'Contoh: Fillet Skinless',
    empty: 'Belum ada bentuk olahan.',
  },
  {
    kind: 'grade',
    tabLabel: 'Mutu / Grade',
    title: 'Mutu / Grade Standar',
    description: 'Pilihan kelas mutu komoditas standar ekspor.',
    placeholder: 'Contoh: Grade A (Export)',
    empty: 'Belum ada mutu/grade standar.',
  },
  {
    kind: 'packaging_inner',
    tabLabel: 'Kemasan Primer',
    title: 'Kemasan Primer (Inner Pack)',
    description: 'Pilihan kemasan dalam komoditas (polybag, pouch, block).',
    placeholder: 'Contoh: 10×1kg Polybag',
    empty: 'Belum ada opsi kemasan primer.',
  },
  {
    kind: 'packaging_master',
    tabLabel: 'Master Box',
    title: 'Master / Outer Box',
    description: 'Pilihan ukuran dan jenis karton kemasan luar.',
    placeholder: 'Contoh: 10kg Master Carton',
    empty: 'Belum ada opsi master box.',
  },
  {
    kind: 'storage_type',
    tabLabel: 'Penyimpanan',
    title: 'Jenis Penyimpanan (Storage)',
    description: 'Pilihan jenis penyimpanan untuk gudang dan produk (Cold Storage, Dry Storage, atau custom).',
    placeholder: 'Contoh: Chilled Storage',
    empty: 'Belum ada opsi jenis penyimpanan.',
  },
];

export function ManageProductOptionsModal({
  open,
  onOpenChange,
  initialOptions,
  onOptionsChange,
}: ManageProductOptionsModalProps) {
  const [options, setOptions] = useState<ProductOptionItem[]>(initialOptions);
  const [activeKind, setActiveKind] = useState<ProductOptionKind>('form');
  const [drafts, setDrafts] = useState<Record<string, string>>({
    form: '',
    grade: '',
    packaging_inner: '',
    packaging_master: '',
    storage_type: '',
  });
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>('Tersimpan otomatis');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingValue, setEditingValue] = useState<string>('');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [lastDeleted, setLastDeleted] = useState<{
    kind: ProductOptionKind;
    value: string;
  } | null>(null);
  const [isPending, startTransition] = useTransition();

  const addInputRef = useRef<HTMLInputElement>(null);
  const editInputRef = useRef<HTMLInputElement>(null);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  useEffect(() => {
    setOptions(initialOptions);
  }, [initialOptions]);

  useEffect(() => {
    if (editingId) {
      editInputRef.current?.focus();
      editInputRef.current?.select();
    }
  }, [editingId]);

  useEffect(() => {
    if (!open) {
      setError(null);
      setEditingId(null);
      setEditingValue('');
      setLastDeleted(null);
      setStatusMessage('Tersimpan otomatis');
    }
  }, [open]);

  const activeSection = SECTIONS.find((s) => s.kind === activeKind) ?? SECTIONS[0];
  const activeItems = options
    .filter((opt) => opt.kind === activeSection.kind)
    .sort((a, b) => a.order - b.order || a.value.localeCompare(b.value));

  const switchTab = (kind: ProductOptionKind) => {
    setActiveKind(kind);
    setError(null);
    setEditingId(null);
    setEditingValue('');
  };

  const handleTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    let nextIndex = index;
    if (e.key === 'ArrowRight') nextIndex = (index + 1) % SECTIONS.length;
    else if (e.key === 'ArrowLeft') nextIndex = (index - 1 + SECTIONS.length) % SECTIONS.length;
    else if (e.key === 'Home') nextIndex = 0;
    else if (e.key === 'End') nextIndex = SECTIONS.length - 1;
    else return;

    e.preventDefault();
    const target = SECTIONS[nextIndex];
    switchTab(target.kind);
    tabRefs.current[nextIndex]?.focus();
  };

  const handleAdd = (kind: ProductOptionKind) => {
    const value = drafts[kind].trim();
    if (value.length < 2) {
      setError('Nama pilihan minimal 2 karakter.');
      addInputRef.current?.focus();
      return;
    }

    if (
      options.some((o) => o.kind === kind && o.value.toLowerCase() === value.toLowerCase())
    ) {
      setError('Pilihan ini sudah terdaftar.');
      addInputRef.current?.focus();
      return;
    }

    setError(null);
    setLastDeleted(null);
    setStatusMessage('Menyimpan...');
    startTransition(async () => {
      const result = await createProductOptionAction(kind, value);
      if (!result.success) {
        setError(result.error);
        setStatusMessage('Tersimpan otomatis');
        return;
      }

      setOptions((prev) => {
        const updated = [...prev, result.option];
        onOptionsChange?.(updated);
        return updated;
      });
      setDrafts((prev) => ({ ...prev, [kind]: '' }));
      setStatusMessage(`"${result.option.value}" ditambahkan`);
    });
  };

  const startEdit = (opt: ProductOptionItem) => {
    setError(null);
    setEditingId(opt.id);
    setEditingValue(opt.value);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditingValue('');
    setError(null);
  };

  const handleSaveEdit = (opt: ProductOptionItem) => {
    const trimmed = editingValue.trim();
    if (trimmed.length < 2) {
      setError('Nama pilihan minimal 2 karakter.');
      editInputRef.current?.focus();
      return;
    }

    if (trimmed === opt.value) {
      cancelEdit();
      return;
    }

    if (
      options.some(
        (o) =>
          o.kind === opt.kind &&
          o.id !== opt.id &&
          o.value.toLowerCase() === trimmed.toLowerCase()
      )
    ) {
      setError('Pilihan dengan nama ini sudah ada.');
      editInputRef.current?.focus();
      return;
    }

    setError(null);
    setStatusMessage('Menyimpan...');
    startTransition(async () => {
      const result = await updateProductOptionAction(opt.id, trimmed);
      if (!result.success) {
        setError(result.error);
        setStatusMessage('Tersimpan otomatis');
        return;
      }

      setOptions((prev) => {
        const updated = prev.map((item) => (item.id === opt.id ? result.option : item));
        onOptionsChange?.(updated);
        return updated;
      });
      setEditingId(null);
      setEditingValue('');
      setStatusMessage(`Diperbarui ke "${result.option.value}"`);
    });
  };

  const handleDelete = (opt: ProductOptionItem) => {
    setError(null);
    setDeletingId(opt.id);
    if (editingId === opt.id) {
      setEditingId(null);
      setEditingValue('');
    }
    setStatusMessage('Menghapus...');

    startTransition(async () => {
      const result = await deleteProductOptionAction(opt.id);
      setDeletingId(null);

      if (!result.success) {
        setError(result.error);
        setStatusMessage('Tersimpan otomatis');
        return;
      }

      setOptions((prev) => {
        const updated = prev.filter((item) => item.id !== opt.id);
        onOptionsChange?.(updated);
        return updated;
      });
      setLastDeleted({
        kind: opt.kind as ProductOptionKind,
        value: opt.value,
      });
      setStatusMessage(`"${opt.value}" dihapus`);
    });
  };

  const handleUndoDelete = () => {
    if (!lastDeleted) return;
    const deleted = lastDeleted;
    setError(null);
    setStatusMessage('Memulihkan...');

    startTransition(async () => {
      const result = await createProductOptionAction(deleted.kind, deleted.value);
      if (!result.success) {
        setError(result.error);
        setStatusMessage('Tersimpan otomatis');
        return;
      }

      setOptions((prev) => {
        const updated = [...prev, result.option];
        onOptionsChange?.(updated);
        return updated;
      });
      setLastDeleted(null);
      setActiveKind(deleted.kind);
      setStatusMessage(`"${result.option.value}" dipulihkan`);
    });
  };

  const currentDraft = drafts[activeSection.kind] ?? '';
  const canAdd = currentDraft.trim().length > 0 && !isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        closeLabel="Tutup"
        onEscapeKeyDown={(e) => {
          if (editingId) {
            e.preventDefault();
            cancelEdit();
          }
        }}
        className="max-w-2xl w-[calc(100%-2rem)] h-[580px] max-h-[85vh] flex flex-col gap-0 p-0 overflow-hidden"
      >
        <DialogHeader className="px-5 pt-5 pb-0 sm:px-6 sm:pt-6 border-b border-slate-200 text-left space-y-3 shrink-0">
          <div className="pr-10 space-y-1">
            <DialogTitle className="text-lg font-bold text-slate-900">
              Kelola Opsi Master Katalog
            </DialogTitle>
            <DialogDescription className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Opsi aktif tampil pada dropdown form komoditas. Setiap perubahan langsung tersimpan.
            </DialogDescription>
          </div>

          <div
            role="tablist"
            aria-label="Kategori opsi katalog"
            className="flex flex-wrap items-center gap-x-1 gap-y-1 -mb-px"
          >
            {SECTIONS.map((section, idx) => {
              const count = options.filter((opt) => opt.kind === section.kind).length;
              const isSelected = activeSection.kind === section.kind;

              return (
                <button
                  key={section.kind}
                  ref={(el) => {
                    tabRefs.current[idx] = el;
                  }}
                  type="button"
                  role="tab"
                  id={`tab-${section.kind}`}
                  aria-selected={isSelected}
                  aria-controls={`panel-${section.kind}`}
                  tabIndex={isSelected ? 0 : -1}
                  onClick={() => switchTab(section.kind)}
                  onKeyDown={(e) => handleTabKeyDown(e, idx)}
                  className={`min-h-[44px] px-3 py-2 border-b-2 text-xs sm:text-[13px] whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#086C72] focus-visible:rounded-t-md inline-flex items-center gap-2 cursor-pointer ${
                    isSelected
                      ? 'border-[#086C72] text-[#086C72] font-semibold'
                      : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300 font-medium'
                  }`}
                >
                  <span>{section.tabLabel}</span>
                  <span
                    className={`text-[11px] tabular-nums px-1.5 py-0.5 rounded-md ${
                      isSelected
                        ? 'bg-[#DCF2EF] text-[#104E52] font-semibold'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </DialogHeader>

        <div
          role="tabpanel"
          id={`panel-${activeSection.kind}`}
          aria-labelledby={`tab-${activeSection.kind}`}
          className="flex-1 min-h-0 flex flex-col px-5 pt-4 pb-3 sm:px-6 gap-3.5"
        >
          <div className="shrink-0 space-y-3">
            <p className="text-xs text-slate-600">{activeSection.description}</p>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleAdd(activeSection.kind);
              }}
              className="space-y-1.5"
            >
              <Label
                htmlFor={`modal-${activeSection.kind}-input`}
                className="text-xs font-semibold text-slate-800"
              >
                Tambah {activeSection.tabLabel.toLowerCase()}
              </Label>
              <div className="flex gap-2">
                <Input
                  ref={addInputRef}
                  id={`modal-${activeSection.kind}-input`}
                  value={currentDraft}
                  onChange={(e) => {
                    if (error) setError(null);
                    setDrafts((prev) => ({
                      ...prev,
                      [activeSection.kind]: e.target.value,
                    }));
                  }}
                  placeholder={activeSection.placeholder}
                  maxLength={80}
                  aria-invalid={!!error}
                  aria-describedby={error ? 'modal-option-error' : undefined}
                  className="text-sm h-11 sm:h-10 bg-white flex-1 border-slate-300 text-slate-900 placeholder:text-slate-400"
                />
                <Button
                  type="submit"
                  disabled={!canAdd}
                  className="h-11 sm:h-10 px-4 text-xs sm:text-sm font-semibold shrink-0 bg-[#086C72] hover:bg-[#06575C] text-white disabled:bg-slate-200 disabled:text-slate-600 disabled:opacity-100"
                >
                  <PlusIcon size={15} className="mr-1.5" />
                  Tambah
                </Button>
              </div>
              {error && (
                <p
                  id="modal-option-error"
                  role="alert"
                  className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-md px-3 py-2"
                >
                  {error}
                </p>
              )}
            </form>

            {lastDeleted && (
              <div
                role="status"
                className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs text-slate-700"
              >
                <span className="truncate">
                  <strong className="font-semibold text-slate-900">{lastDeleted.value}</strong>{' '}
                  dihapus.
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleUndoDelete}
                    disabled={isPending}
                    className="font-semibold text-[#086C72] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#086C72] rounded px-1.5 py-1 cursor-pointer"
                  >
                    Urungkan
                  </button>
                  <button
                    type="button"
                    onClick={() => setLastDeleted(null)}
                    aria-label="Tutup pemberitahuan"
                    className="text-slate-500 hover:text-slate-800 p-1 rounded cursor-pointer"
                  >
                    <CloseIcon size={14} />
                  </button>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-800">
                Daftar aktif ({activeItems.length})
              </span>
              {activeItems.length > 0 && (
                <span className="text-[11px] text-slate-500">
                  Klik ikon pensil untuk ubah nama
                </span>
              )}
            </div>
          </div>

          {/* Single scrollable list region inside fixed-height modal */}
          <div className="flex-1 min-h-0 overflow-y-auto">
            {activeItems.length === 0 ? (
              <div className="h-full min-h-[140px] rounded-lg border border-dashed border-slate-300 bg-slate-50/70 px-4 py-6 flex flex-col items-center justify-center text-center space-y-1">
                <p className="text-sm font-medium text-slate-700">{activeSection.empty}</p>
                <p className="text-xs text-slate-500">
                  Ketik nama pilihan pada kolom di atas lalu tekan Enter.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white">
                {activeItems.map((opt) => {
                  const isEditing = editingId === opt.id;
                  const isDeleting = isPending && deletingId === opt.id;

                  return (
                    <li
                      key={opt.id}
                      className="flex items-center justify-between gap-2 px-3 py-2 min-h-[44px]"
                    >
                      {isEditing ? (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            handleSaveEdit(opt);
                          }}
                          className="flex items-center gap-2 flex-1"
                        >
                          <Input
                            ref={editInputRef}
                            value={editingValue}
                            onChange={(e) => setEditingValue(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Escape') {
                                e.preventDefault();
                                e.stopPropagation();
                                cancelEdit();
                              }
                            }}
                            maxLength={80}
                            aria-label={`Ubah nama ${opt.value}`}
                            className="h-9 text-sm flex-1 border-[#086C72]"
                          />
                          <Button
                            type="submit"
                            size="sm"
                            disabled={isPending || editingValue.trim().length < 2}
                            aria-label="Simpan perubahan"
                            className="h-9 px-3 bg-[#086C72] hover:bg-[#06575C] text-white text-xs font-semibold shrink-0"
                          >
                            <CheckIcon size={14} className="mr-1" />
                            Simpan
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={cancelEdit}
                            aria-label="Batal ubah"
                            className="h-9 px-2.5 text-xs shrink-0"
                          >
                            Batal
                          </Button>
                        </form>
                      ) : (
                        <>
                          <span className="text-sm text-slate-900 font-medium truncate">
                            {opt.value}
                          </span>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => startEdit(opt)}
                              disabled={isPending}
                              aria-label={`Ubah ${opt.value}`}
                              title="Ubah nama"
                              className="inline-flex h-9 w-9 items-center justify-center rounded-md text-slate-500 hover:text-[#086C72] hover:bg-[#DCF2EF]/60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#086C72] disabled:opacity-50 cursor-pointer"
                            >
                              <EditIcon size={15} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(opt)}
                              disabled={isDeleting || isPending}
                              aria-label={`Hapus ${opt.value}`}
                              title="Hapus opsi"
                              className="inline-flex h-9 w-9 items-center justify-center rounded-md text-slate-500 hover:text-rose-700 hover:bg-rose-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600 disabled:opacity-50 cursor-pointer"
                            >
                              <TrashIcon size={15} />
                            </button>
                          </div>
                        </>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>

        <div className="px-5 py-3.5 sm:px-6 border-t border-slate-200 bg-slate-50/70 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-2.5 text-xs text-slate-600 shrink-0">
          <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2 min-w-0">
            <span className="font-medium text-slate-700 truncate">{statusMessage}</span>
            <span className="hidden sm:inline text-slate-300">·</span>
            <span className="text-slate-500">Hapus tidak mengubah produk yang sudah ada.</span>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="min-h-[44px] sm:min-h-9 sm:h-9 px-4 text-xs font-semibold border-slate-300 text-slate-800 hover:bg-slate-100 shrink-0"
          >
            Selesai
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
