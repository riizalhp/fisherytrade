import React from 'react';
import { api } from '@/trpc/server';
import { NewStockClient } from './NewStockClient';

export const metadata = {
  title: 'Catat Stok Masuk (Inbound) | FisheryTrade Admin',
  description: 'Penerimaan dan penambahan saldo stok komoditas perikanan ke fasilitas cold storage.',
};

export default async function NewStockPage({
  searchParams,
}: {
  searchParams: Promise<{ warehouseId?: string }>;
}) {
  const { warehouseId } = await searchParams;
  let products: any[] = [];
  let warehouses: any[] = [];
  let stocks: any[] = [];

  try {
    const [fetchedProducts, fetchedWarehouses, fetchedStocks] = await Promise.all([
      api.product.list({ isActive: true }),
      api.warehouse.list(),
      api.warehouse.stocks(),
    ]);
    products = fetchedProducts;
    warehouses = fetchedWarehouses;
    stocks = fetchedStocks;
  } catch (err) {
    console.error('Error fetching data for NewStockPage:', err);
  }

  return (
    <NewStockClient
      initialProducts={products}
      initialWarehouses={warehouses}
      initialStocks={stocks}
      defaultWarehouseId={warehouseId}
    />
  );
}
