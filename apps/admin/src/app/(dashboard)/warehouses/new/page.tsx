import React from 'react';
import { api } from '@/trpc/server';
import { NewWarehouseClient } from './NewWarehouseClient';

export const metadata = {
  title: 'Tambah Gudang Baru | FisheryTrade Admin',
  description: 'Daftarkan fasilitas cold storage baru ke jaringan logistik FisheryTrade.',
};

export default async function NewWarehousePage() {
  let existingCodes: string[] = [];

  try {
    const warehouses = await api.warehouse.listAll();
    existingCodes = (warehouses || []).map((w) => w.code);
  } catch (err) {
    console.error('Error loading existing warehouse codes:', err);
  }

  return <NewWarehouseClient existingCodes={existingCodes} />;
}
