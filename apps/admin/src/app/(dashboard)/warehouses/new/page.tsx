import React from 'react';
import { DEFAULT_STORAGE_TYPES, normalizeStorageTypes } from '@fisherytrade/api/storage-types';
import { api } from '@/trpc/server';
import { NewWarehouseClient } from './NewWarehouseClient';

export const metadata = {
  title: 'Tambah Gudang Baru | FisheryTrade Admin',
  description: 'Daftarkan fasilitas gudang baru ke jaringan logistik FisheryTrade.',
};

export default async function NewWarehousePage() {
  let existingCodes: string[] = [];
  let storageTypeOptions: string[] = [...DEFAULT_STORAGE_TYPES];

  try {
    const [warehouses, options] = await Promise.all([
      api.warehouse.listAll(),
      api.productOption.list({ kind: 'storage_type' }),
    ]);
    existingCodes = (warehouses || []).map((w) => w.code);
    const dbTypes = (options || []).map((o) => o.value);
    if (dbTypes.length > 0) {
      storageTypeOptions = normalizeStorageTypes([...dbTypes, ...DEFAULT_STORAGE_TYPES]);
    }
  } catch (err) {
    console.error('Error loading existing warehouse codes:', err);
  }

  return (
    <NewWarehouseClient
      existingCodes={existingCodes}
      storageTypeOptions={storageTypeOptions}
    />
  );
}
