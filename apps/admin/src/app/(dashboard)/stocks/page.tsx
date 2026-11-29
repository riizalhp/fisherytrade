import React from 'react';
import { api } from '@/trpc/server';
import { StockManagerClient } from './StockManagerClient';

export default async function StocksPage() {
  let stocks: any[] = [];
  let warehouses: any[] = [];

  try {
    const [stocksData, warehousesData] = await Promise.all([
      api.warehouse.stocks(),
      api.warehouse.list(),
    ]);
    stocks = stocksData || [];
    warehouses = warehousesData || [];
  } catch (err) {
    console.error('Error fetching warehouse stocks:', err);
  }

  return <StockManagerClient initialStocks={stocks} initialWarehouses={warehouses} />;
}
