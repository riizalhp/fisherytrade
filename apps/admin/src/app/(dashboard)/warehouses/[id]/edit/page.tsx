import React from 'react';
import { notFound } from 'next/navigation';
import { DEFAULT_STORAGE_TYPES, normalizeStorageTypes } from '@fisherytrade/api/storage-types';
import { api } from '@/trpc/server';
import { NewWarehouseClient } from '../../new/NewWarehouseClient';

export const metadata = {
  title: 'Edit Data Gudang | FisheryTrade Admin',
  description: 'Perbarui informasi fasilitas gudang pada jaringan logistik FisheryTrade.',
};

export default async function EditWarehousePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  let warehouse: any = null;
  let existingCodes: string[] = [];
  let storageTypeOptions: string[] = [...DEFAULT_STORAGE_TYPES];

  try {
    const [fetchedWarehouse, allWarehouses, options] = await Promise.all([
      api.warehouse.byId({ id }),
      api.warehouse.listAll(),
      api.productOption.list({ kind: 'storage_type' }),
    ]);
    warehouse = fetchedWarehouse;
    existingCodes = (allWarehouses || [])
      .filter((w) => w.id !== id)
      .map((w) => w.code);
    const dbTypes = (options || []).map((o) => o.value);
    if (dbTypes.length > 0) {
      storageTypeOptions = normalizeStorageTypes([...dbTypes, ...DEFAULT_STORAGE_TYPES]);
    }
  } catch (err) {
    console.error('Error loading warehouse for edit:', err);
  }

  if (!warehouse) {
    notFound();
  }

  return (
    <NewWarehouseClient
      mode="edit"
      existingCodes={existingCodes}
      storageTypeOptions={storageTypeOptions}
      initialWarehouse={{
        id: warehouse.id,
        code: warehouse.code,
        name: warehouse.name,
        city: warehouse.city,
        province: warehouse.province,
        address: warehouse.address,
        imageUrl: warehouse.imageUrl,
        images: warehouse.images ?? [],
        storageTypes: warehouse.storageTypes ?? [DEFAULT_STORAGE_TYPES[0]],
        storageCondition: warehouse.storageCondition ?? '',
        capacityKg: warehouse.capacityKg ?? null,
        isActive: warehouse.isActive,
      }}
    />
  );
}
