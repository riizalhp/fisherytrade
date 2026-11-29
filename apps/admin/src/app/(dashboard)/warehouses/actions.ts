'use server';

import { api } from '@/trpc/server';
import { revalidatePath } from 'next/cache';

export interface CreateWarehouseInput {
  code: string;
  name: string;
  city: string;
  province: string;
  address?: string;
  isActive?: boolean;
}

export interface UpdateWarehouseInput {
  id: string;
  code?: string;
  name?: string;
  city?: string;
  province?: string;
  address?: string | null;
  isActive?: boolean;
}

function formatActionError(err: unknown, defaultMsg: string): string {
  const msg = err instanceof Error ? err.message : typeof (err as any)?.message === 'string' ? (err as any).message : '';
  if (
    msg.includes('Transaction already closed') ||
    msg.includes('timeout') ||
    msg.includes('expired transaction')
  ) {
    return 'Waktu transaksi database habis (timeout). Silakan periksa koneksi tunnel database dan coba lagi.';
  }
  if (
    msg.includes("Can't reach database server") ||
    msg.includes('Connection reset') ||
    msg.includes('ECONNREFUSED')
  ) {
    return 'Koneksi database terputus (tunnel SSH reset/terputus). Pastikan perintah pnpm db:tunnel berjalan.';
  }
  return msg || defaultMsg;
}

function revalidateWarehousePaths() {
  revalidatePath('/warehouses');
  revalidatePath('/stocks');
  revalidatePath('/stocks/new');
  revalidatePath('/');
}

export async function createWarehouseAction(input: CreateWarehouseInput) {
  try {
    const warehouse = await api.warehouse.create({
      code: input.code.trim().toUpperCase(),
      name: input.name.trim(),
      city: input.city.trim(),
      province: input.province.trim(),
      address: input.address?.trim() || undefined,
      isActive: input.isActive ?? true,
    });

    revalidateWarehousePaths();
    return { success: true as const, warehouse };
  } catch (err) {
    console.error('Failed to create warehouse:', err);
    return {
      success: false as const,
      error: formatActionError(err, 'Gagal menambahkan data gudang baru.'),
    };
  }
}

export async function updateWarehouseAction(input: UpdateWarehouseInput) {
  try {
    const warehouse = await api.warehouse.update({
      id: input.id,
      data: {
        code: input.code !== undefined ? input.code.trim().toUpperCase() : undefined,
        name: input.name !== undefined ? input.name.trim() : undefined,
        city: input.city !== undefined ? input.city.trim() : undefined,
        province: input.province !== undefined ? input.province.trim() : undefined,
        address: input.address !== undefined ? (input.address?.trim() || null) : undefined,
        isActive: input.isActive,
      },
    });

    revalidateWarehousePaths();
    return { success: true as const, warehouse };
  } catch (err) {
    console.error('Failed to update warehouse:', err);
    return {
      success: false as const,
      error: formatActionError(err, 'Gagal memperbarui data gudang.'),
    };
  }
}

export async function toggleWarehouseStatusAction(id: string, isActive: boolean) {
  return updateWarehouseAction({ id, isActive });
}

export async function deleteWarehouseAction(id: string) {
  try {
    const result = await api.warehouse.delete({ id });
    revalidateWarehousePaths();
    return { success: true as const, id: result.id };
  } catch (err) {
    console.error('Failed to delete warehouse:', err);
    return {
      success: false as const,
      error: formatActionError(err, 'Gagal menghapus data gudang.'),
    };
  }
}
