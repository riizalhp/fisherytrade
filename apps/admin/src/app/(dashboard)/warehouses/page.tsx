import React from 'react';
import { DEFAULT_STORAGE_TYPES, normalizeStorageTypes } from '@fisherytrade/api/storage-types';
import { api } from '@/trpc/server';
import { WarehousesClient, type WarehouseAdminItem } from './WarehousesClient';

export const metadata = {
  title: 'Manajemen Data Gudang | FisheryTrade Admin',
  description:
    'Kelola master fasilitas gudang (cold & dry storage), tambah titik gudang baru, dan pantau status operasional.',
};

export default async function WarehousesPage() {
  let warehouses: WarehouseAdminItem[] = [];
  let storageTypeOptions: string[] = [...DEFAULT_STORAGE_TYPES];

  try {
    const [data, options] = await Promise.all([
      api.warehouse.listAll(),
      api.productOption.list({ kind: 'storage_type' }),
    ]);
    warehouses = (data || []) as WarehouseAdminItem[];
    const dbTypes = (options || []).map((o) => o.value);
    if (dbTypes.length > 0) {
      storageTypeOptions = normalizeStorageTypes([...dbTypes, ...DEFAULT_STORAGE_TYPES]);
    }
  } catch (err) {
    console.error('Error fetching warehouses list:', err);
  }

  return <WarehousesClient initialWarehouses={warehouses} storageTypeOptions={storageTypeOptions} />;
}
