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
    });

    revalidatePath('/products');
    return { success: true, product };
  } catch (err: any) {
    console.error('Failed to create product in DB:', err);
    return {
      success: false,
      error: err?.message || 'Gagal mendaftarkan komoditas perikanan baru ke katalog.',
    };
  }
}
