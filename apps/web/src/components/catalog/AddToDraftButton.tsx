'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ShoppingCartIcon, CheckIcon, PlusIcon } from '@fisherytrade/ui/icons';
import { addDraftItem } from '../../lib/draft-store';
import { href } from '../../lib/site';

interface AddToDraftButtonProps {
  product: {
    slug: string;
    name: string;
    nameEn?: string;
    form: string;
    grade?: string | null;
    minOrderKg: number;
    indicativePricePerKg?: number;
    imageSrc?: string;
    stocks?: Array<{ warehouse: { code: string; name: string }; availableStockKg: number }>;
  };
  locale: string;
  selectedWarehouseCode?: string;
  className?: string;
  variant?: 'button' | 'sticky';
}

export function AddToDraftButton({
  product,
  locale,
  selectedWarehouseCode,
  className = '',
  variant = 'button',
}: AddToDraftButtonProps) {
  const router = useRouter();
  const isEn = locale === 'en';
  const [added, setAdded] = useState(false);

  const handleAdd = () => {
    const warehouse = product.stocks?.find((s) => s.warehouse.code === selectedWarehouseCode)?.warehouse;

    addDraftItem({
      slug: product.slug,
      name: product.name,
      nameEn: product.nameEn,
      form: product.form,
      grade: product.grade || undefined,
      warehouseCode: warehouse?.code || selectedWarehouseCode,
      warehouseName: warehouse?.name,
      quantityKg: Math.max(product.minOrderKg || 100, 100),
      minOrderKg: product.minOrderKg,
      indicativePricePerKg: product.indicativePricePerKg,
      imageSrc: product.imageSrc,
    });

    setAdded(true);
    setTimeout(() => {
      setAdded(false);
    }, 2500);
  };

  const handleGoToDraft = () => {
    router.push(href(locale, '/draft'));
  };

  if (variant === 'sticky') {
    return (
      <div className="flex items-center gap-2">
        {added ? (
          <button
            type="button"
            onClick={handleGoToDraft}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-bold text-white shadow-sm hover:bg-emerald-700 active:scale-95 transition-all"
          >
            <CheckIcon size={18} className="text-white" />
            {isEn ? 'View Draft (Added)' : 'Lihat Draft (Tersimpan)'}
          </button>
        ) : (
          <button
            type="button"
            onClick={handleAdd}
            className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-ocean-700 px-5 text-sm font-bold text-white shadow-sm hover:bg-ocean-800 active:scale-95 transition-all ${className}`}
          >
            <ShoppingCartIcon size={18} className="text-white" />
            {isEn ? '+ Add to Draft' : '+ Tambah ke Draft'}
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col sm:flex-row gap-2 w-full">
      {added ? (
        <button
          type="button"
          onClick={handleGoToDraft}
          className="w-full inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 text-sm font-bold text-white shadow-xs hover:bg-emerald-700 active:scale-95 transition-all"
        >
          <CheckIcon size={18} className="text-white" />
          {isEn ? 'Added to Draft! Go to Draft →' : 'Tersimpan di Draft! Buka Draft →'}
        </button>
      ) : (
        <button
          type="button"
          onClick={handleAdd}
          className={`w-full inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-ocean-700 px-6 text-sm font-bold text-white shadow-xs hover:bg-ocean-800 active:scale-95 transition-all cursor-pointer ${className}`}
        >
          <ShoppingCartIcon size={18} className="text-white" />
          {isEn ? '+ Add to Draft Order' : '+ Tambah ke Draft Penawaran'}
        </button>
      )}
    </div>
  );
}
