import React from 'react';
import { api } from '@/trpc/server';
import { BuyersClient, BuyerItem } from './BuyersClient';

export default async function BuyersPage() {
  let buyers: BuyerItem[] = [];
  try {
    buyers = (await api.buyer.list()) as BuyerItem[];
  } catch (err) {
    console.error('Error fetching buyers via tRPC:', err);
  }

  return <BuyersClient initialBuyers={buyers} />;
}
