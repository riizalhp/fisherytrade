import React from 'react';
import { DEFAULT_STORAGE_TYPES, normalizeStorageTypes } from '@fisherytrade/api/storage-types';
import { api as trpcServer } from '@/trpc/server';
import { NewProductClient } from './NewProductClient';

export const metadata = {
  title: 'Tambah Komoditas Baru | FisheryTrade Admin',
  description: 'Pendaftaran komoditas ekspor perikanan baru ke master data katalog.',
};

export default async function NewProductPage() {
  let formOptions: string[] = [];
  let gradeOptions: string[] = [];
  let innerOptions: string[] = [];
  let masterOptions: string[] = [];
  let storageTypeOptions: string[] = [...DEFAULT_STORAGE_TYPES];

  try {
    const options = await trpcServer.productOption.list();
    formOptions = options.filter((option) => option.kind === 'form').map((option) => option.value);
    gradeOptions = options.filter((option) => option.kind === 'grade').map((option) => option.value);
    innerOptions = options
      .filter((option) => option.kind === 'packaging_inner')
      .map((option) => option.value);
    masterOptions = options
      .filter((option) => option.kind === 'packaging_master')
      .map((option) => option.value);
    const dbStorageTypes = options
      .filter((option) => option.kind === 'storage_type')
      .map((option) => option.value);
    if (dbStorageTypes.length > 0) {
      storageTypeOptions = normalizeStorageTypes([...dbStorageTypes, ...DEFAULT_STORAGE_TYPES]);
    }
  } catch (err) {
    console.error('Error fetching product options:', err);
  }

  return (
    <NewProductClient
      formOptions={formOptions}
      gradeOptions={gradeOptions}
      initialInnerOptions={innerOptions}
      initialMasterOptions={masterOptions}
      storageTypeOptions={storageTypeOptions}
    />
  );
}
