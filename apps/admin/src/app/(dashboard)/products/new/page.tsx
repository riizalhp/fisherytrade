import React from 'react';
import { api } from '@/trpc/server';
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

  try {
    const options = await api.productOption.list();
    formOptions = options.filter((option) => option.kind === 'form').map((option) => option.value);
    gradeOptions = options.filter((option) => option.kind === 'grade').map((option) => option.value);
    innerOptions = options
      .filter((option) => option.kind === 'packaging_inner')
      .map((option) => option.value);
    masterOptions = options
      .filter((option) => option.kind === 'packaging_master')
      .map((option) => option.value);
  } catch (err) {
    console.error('Error fetching product options:', err);
  }

  return (
    <NewProductClient
      formOptions={formOptions}
      gradeOptions={gradeOptions}
      initialInnerOptions={innerOptions}
      initialMasterOptions={masterOptions}
    />
  );
}
