import React from 'react';
import { NewInvoiceClient } from './NewInvoiceClient';

export default async function NewInvoicePage({
  searchParams,
}: {
  searchParams: Promise<{ orderId?: string }>;
}) {
  const resolvedParams = await searchParams;
  return <NewInvoiceClient initialOrderId={resolvedParams?.orderId} />;
}
