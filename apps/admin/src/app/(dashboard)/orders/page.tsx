import React from 'react';
import { api } from '@/trpc/server';
import { OrdersClient } from './OrdersClient';
import { OrderItemData } from './orders-data';

export default async function OrdersAndInvoicesPage() {
  let orders: OrderItemData[] = [];
  try {
    orders = (await api.order.list()) as any;
  } catch (err) {
    console.error('Error fetching orders from DB:', err);
  }

  return <OrdersClient initialOrders={orders} />;
}
