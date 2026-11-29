import React from 'react';
import { api } from '@/trpc/server';
import { SettingsClient, type ProductOptionItem } from './SettingsClient';

export const metadata = {
  title: 'Pengaturan Katalog | FisheryTrade Admin',
  description: 'Kelola pilihan master bentuk olahan dan grade untuk form komoditas.',
};

export default async function SettingsPage() {
  let options: ProductOptionItem[] = [];
  try {
    options = await api.productOption.list();
  } catch (err) {
    console.error('Error fetching product options:', err);
  }

  return <SettingsClient initialOptions={options} />;
}
