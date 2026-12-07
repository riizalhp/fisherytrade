'use server';

import { api } from '@/trpc/server';
import { revalidatePath } from 'next/cache';

export interface InboundStockInput {
  productId: string;
  warehouseId: string;
  quantityKg: number;
  referenceNumber?: string;
  batchNumber?: string;
  storageTemp?: string;
  allowMismatch?: boolean;
  notes: string;
}

export async function inboundStockAction(input: InboundStockInput) {
  try {
    const stock = await api.warehouse.inbound({
      productId: input.productId,
      warehouseId: input.warehouseId,
      quantityKg: Math.max(1, Math.round(Number(input.quantityKg))),
      referenceNumber: input.referenceNumber?.trim() || undefined,
      batchNumber: input.batchNumber?.trim() || undefined,
      storageTemp: input.storageTemp?.trim() || undefined,
      allowMismatch: Boolean(input.allowMismatch),
      notes: input.notes.trim(),
    });

    revalidatePath('/stocks');
    revalidatePath('/warehouses');
    return { success: true, stock };
  } catch (err: any) {
    console.error('Failed to record inbound stock:', err);
    return {
      success: false,
      error: err?.message || 'Gagal mencatat penerimaan stok ke sistem WMS.',
    };
  }
}
