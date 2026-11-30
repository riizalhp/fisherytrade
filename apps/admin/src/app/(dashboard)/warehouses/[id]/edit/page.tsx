import React from 'react';
import { notFound } from 'next/navigation';
import { api } from '@/trpc/server';
import { NewWarehouseClient } from '../../new/NewWarehouseClient';

export const metadata = {
  title: 'Edit Data Gudang | FisheryTrade Admin',
  description: 'Perbarui informasi fasilitas cold storage pada jaringan logistik FisheryTrade.',
};

export default async function EditWarehousePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  let warehouse: any = null;
  let existingCodes: string[] = [];

  try {
    const [fetchedWarehouse, allWarehouses] = await Promise.all([
      api.warehouse.byId({ id }),
      api.warehouse.listAll(),
    ]);
    warehouse = fetchedWarehouse;
    existingCodes = (allWarehouses || [])
      .filter((w) => w.id !== id)
      .map((w) => w.code);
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
      initialWarehouse={{
        id: warehouse.id,
        code: warehouse.code,
        name: warehouse.name,
        city: warehouse.city,
        province: warehouse.province,
        address: warehouse.address,
        imageUrl: warehouse.imageUrl,
        images: warehouse.images ?? [],
        isActive: warehouse.isActive,
      }}
    />
  );
}
