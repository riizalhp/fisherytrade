import React from 'react';
import { api } from '@/trpc/server';
import { WarehousesClient, type WarehouseAdminItem } from './WarehousesClient';

export const metadata = {
  title: 'Manajemen Data Gudang | FisheryTrade Admin',
  description:
    'Kelola master fasilitas cold storage, tambah titik gudang baru, dan pantau status operasional.',
};

export default async function WarehousesPage() {
  let warehouses: WarehouseAdminItem[] = [];

  try {
    const data = await api.warehouse.listAll();
    warehouses = (data || []) as WarehouseAdminItem[];
  } catch (err) {
    console.error('Error fetching warehouses list:', err);
  }

  return <WarehousesClient initialWarehouses={warehouses} />;
}
