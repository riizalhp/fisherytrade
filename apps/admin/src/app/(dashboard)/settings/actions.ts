'use server';

import { api } from '@/trpc/server';
import { revalidatePath } from 'next/cache';

export type ProductOptionKind =
  | 'form'
  | 'grade'
  | 'packaging_inner'
  | 'packaging_master'
  | 'packaging_method'
  | 'storage_type';

export async function createProductOptionAction(kind: ProductOptionKind, value: string) {
  try {
    const option = await api.productOption.create({ kind, value });
    revalidatePath('/settings');
    revalidatePath('/products/new');
    revalidatePath('/products');
    revalidatePath('/warehouses');
    revalidatePath('/warehouses/new');
    revalidatePath('/stocks');
    revalidatePath('/stocks/new');
    return { success: true as const, option };
  } catch (err: any) {
    return {
      success: false as const,
      error: err?.message || 'Gagal menambahkan pilihan.',
    };
  }
}

export async function updateProductOptionAction(id: string, value: string) {
  try {
    const option = await api.productOption.update({ id, value });
    revalidatePath('/settings');
    revalidatePath('/products/new');
    revalidatePath('/products');
    revalidatePath('/warehouses');
    revalidatePath('/warehouses/new');
    revalidatePath('/stocks');
    revalidatePath('/stocks/new');
    return { success: true as const, option };
  } catch (err: any) {
    return {
      success: false as const,
      error: err?.message || 'Gagal memperbarui pilihan.',
    };
  }
}

export async function deleteProductOptionAction(id: string) {
  try {
    await api.productOption.delete({ id });
    revalidatePath('/settings');
    revalidatePath('/products/new');
    revalidatePath('/products');
    revalidatePath('/warehouses');
    revalidatePath('/warehouses/new');
    revalidatePath('/stocks');
    revalidatePath('/stocks/new');
    return { success: true as const };
  } catch (err: any) {
    return {
      success: false as const,
      error: err?.message || 'Gagal menghapus pilihan.',
    };
  }
}
