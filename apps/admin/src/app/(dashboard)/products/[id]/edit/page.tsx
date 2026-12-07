import React from 'react';
import { notFound } from 'next/navigation';
import { DEFAULT_STORAGE_TYPES, normalizeStorageTypes } from '@fisherytrade/api/storage-types';
import { api } from '@/trpc/server';
import { NewProductClient } from '../../new/NewProductClient';

export const metadata = {
  title: 'Edit Komoditas | FisheryTrade Admin',
  description: 'Perbarui data komoditas ekspor perikanan pada master katalog.',
};

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  let product: any = null;
  let formOptions: string[] = [];
  let gradeOptions: string[] = [];
  let innerOptions: string[] = [];
  let masterOptions: string[] = [];
  let storageTypeOptions: string[] = [...DEFAULT_STORAGE_TYPES];

  try {
    const [fetchedProduct, options] = await Promise.all([
      api.product.byId({ id }),
      api.productOption.list(),
    ]);

    product = fetchedProduct;
    formOptions = options.filter((o) => o.kind === 'form').map((o) => o.value);
    gradeOptions = options.filter((o) => o.kind === 'grade').map((o) => o.value);
    innerOptions = options.filter((o) => o.kind === 'packaging_inner').map((o) => o.value);
    masterOptions = options.filter((o) => o.kind === 'packaging_master').map((o) => o.value);
    const dbStorageTypes = options.filter((o) => o.kind === 'storage_type').map((o) => o.value);
    if (dbStorageTypes.length > 0) {
      storageTypeOptions = normalizeStorageTypes([...dbStorageTypes, ...DEFAULT_STORAGE_TYPES]);
    }
  } catch (err) {
    console.error('Error fetching product for edit:', err);
  }

  if (!product) {
    notFound();
  }

  return (
    <NewProductClient
      mode="edit"
      initialProduct={{
        id: product.id,
        sku: product.sku,
        nameId: product.nameId,
        nameEn: product.nameEn,
        species: product.species,
        scientificName: product.scientificName,
        form: product.form,
        grade: product.grade,
        packaging: product.packaging,
        minOrderKg: product.minOrderKg,
        refPriceIdr: product.refPriceIdr,
        refPriceUsd: product.refPriceUsd,
        images: product.images,
        descriptionId: product.descriptionId,
        descriptionEn: product.descriptionEn,
        storageType: product.storageType,
        storageRequirement: product.storageRequirement,
        isActive: product.isActive,
      }}
      formOptions={formOptions}
      gradeOptions={gradeOptions}
      initialInnerOptions={innerOptions}
      initialMasterOptions={masterOptions}
      storageTypeOptions={storageTypeOptions}
    />
  );
}
