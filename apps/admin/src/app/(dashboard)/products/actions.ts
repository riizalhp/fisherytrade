'use server';

import { api } from '@/trpc/server';
import { revalidatePath } from 'next/cache';

export interface CreateProductInput {
  sku: string;
  slug?: string;
  nameId: string;
  nameEn?: string;
  species: string;
  scientificName?: string;
  form: string;
  grade?: string;
  packaging: string;
  minOrderKg: number;
  refPriceIdr: number;
  refPriceUsd?: number;
  images?: string[];
  descriptionId?: string;
  descriptionEn?: string;
  storageType?: string;
  storageRequirement?: string;
}

export interface UpdateProductInput {
  id: string;
  sku?: string;
  nameId?: string;
  nameEn?: string;
  species?: string;
  scientificName?: string | null;
  form?: string;
  grade?: string | null;
  packaging?: string;
  minOrderKg?: number;
  refPriceIdr?: number;
  refPriceUsd?: number | null;
  images?: string[];
  descriptionId?: string | null;
  descriptionEn?: string | null;
  storageType?: string;
  storageRequirement?: string | null;
  isActive?: boolean;
}

function formatActionError(err: unknown, defaultMsg: string): string {
  const msg =
    err instanceof Error
      ? err.message
      : typeof (err as any)?.message === 'string'
        ? (err as any).message
        : '';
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

function revalidateProductPaths() {
  revalidatePath('/products');
  revalidatePath('/stocks');
  revalidatePath('/stocks/new');
  revalidatePath('/');
}

export async function createProductAction(input: CreateProductInput) {
  try {
    const rawSlug = input.slug?.trim() || input.nameId;
    const baseSlug = rawSlug
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)+/g, '');
    const slug = `${baseSlug}-${Date.now().toString(36)}`;

    const product = await api.product.create({
      sku: input.sku.trim().toUpperCase(),
      slug,
      nameId: input.nameId.trim(),
      nameEn: input.nameEn?.trim() || input.nameId.trim(),
      species: input.species.trim(),
      scientificName: input.scientificName?.trim() || undefined,
      form: input.form.trim(),
      grade: input.grade?.trim() || 'Grade A',
      packaging: input.packaging.trim(),
      minOrderKg: Math.max(1, Math.round(Number(input.minOrderKg) || 100)),
      refPriceIdr: Math.max(1000, Math.round(Number(input.refPriceIdr) || 50000)),
      refPriceUsd: input.refPriceUsd ? Number(input.refPriceUsd) : undefined,
      images: input.images && input.images.length > 0 ? input.images : [],
      descriptionId: input.descriptionId?.trim() || undefined,
      descriptionEn: input.descriptionEn?.trim() || undefined,
      storageType: input.storageType?.trim() || 'Cold Storage',
      storageRequirement: input.storageRequirement?.trim() || undefined,
    });

    revalidateProductPaths();
    return { success: true as const, product };
  } catch (err) {
    console.error('Failed to create product in DB:', err);
    return {
      success: false as const,
      error: formatActionError(err, 'Gagal mendaftarkan komoditas perikanan baru ke katalog.'),
    };
  }
}

export async function updateProductAction(input: UpdateProductInput) {
  try {
    const product = await api.product.update({
      id: input.id,
      data: {
        sku: input.sku !== undefined ? input.sku.trim().toUpperCase() : undefined,
        nameId: input.nameId !== undefined ? input.nameId.trim() : undefined,
        nameEn: input.nameEn !== undefined ? input.nameEn.trim() : undefined,
        species: input.species !== undefined ? input.species.trim() : undefined,
        scientificName:
          input.scientificName !== undefined ? input.scientificName?.trim() || null : undefined,
        form: input.form !== undefined ? input.form.trim() : undefined,
        grade: input.grade !== undefined ? input.grade?.trim() || null : undefined,
        packaging: input.packaging !== undefined ? input.packaging.trim() : undefined,
        minOrderKg:
          input.minOrderKg !== undefined
            ? Math.max(1, Math.round(Number(input.minOrderKg) || 100))
            : undefined,
        refPriceIdr:
          input.refPriceIdr !== undefined
            ? Math.max(1, Math.round(Number(input.refPriceIdr) || 1))
            : undefined,
        refPriceUsd:
          input.refPriceUsd !== undefined
            ? input.refPriceUsd !== null && Number(input.refPriceUsd) > 0
              ? Number(input.refPriceUsd)
              : null
            : undefined,
        images: input.images,
        descriptionId:
          input.descriptionId !== undefined ? input.descriptionId?.trim() || null : undefined,
        descriptionEn:
          input.descriptionEn !== undefined ? input.descriptionEn?.trim() || null : undefined,
        storageType: input.storageType !== undefined ? input.storageType.trim() : undefined,
        storageRequirement:
          input.storageRequirement !== undefined
            ? input.storageRequirement?.trim() || null
            : undefined,
        isActive: input.isActive,
      },
    });

    revalidateProductPaths();
    return { success: true as const, product };
  } catch (err) {
    console.error('Failed to update product:', err);
    return {
      success: false as const,
      error: formatActionError(err, 'Gagal memperbarui data produk.'),
    };
  }
}

export async function toggleProductStatusAction(id: string, isActive: boolean) {
  return updateProductAction({ id, isActive });
}

export async function deleteProductAction(id: string) {
  try {
    const result = await api.product.delete({ id });
    revalidateProductPaths();
    return { success: true as const, id: result.id };
  } catch (err) {
    console.error('Failed to delete product:', err);
    return {
      success: false as const,
      error: formatActionError(err, 'Gagal menghapus data produk.'),
    };
  }
}
