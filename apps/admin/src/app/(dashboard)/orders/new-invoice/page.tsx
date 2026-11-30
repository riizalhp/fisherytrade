import React from 'react';
import { api } from '@/trpc/server';
import {
  CATALOG_COMMODITIES,
  DEFAULT_DEMO_ORDERS,
  OrderItemData,
  REGISTERED_BUYERS,
  WAREHOUSE_LIST,
} from '../orders-data';
import { NewInvoiceClient } from './NewInvoiceClient';
import type {
  InvoiceBuyerDirectoryItem,
  InvoiceCommodityCatalogItem,
  InvoiceStockMapItem,
  InvoiceWarehouseItem,
} from './types';

function inferHsCode(species: string, form: string): string {
  const s = `${species} ${form}`.toLowerCase();
  if (s.includes('litopenaeus') || s.includes('udang') || s.includes('shrimp')) return 'HS 0306.17.21';
  if (s.includes('katsuwonus') || s.includes('cakalang') || s.includes('skipjack')) return 'HS 0303.43.00';
  if (s.includes('octopus') || s.includes('gurita')) return 'HS 0307.52.00';
  if (s.includes('thunnus') || s.includes('tuna')) return 'HS 0303.42.00';
  return 'HS 0303.89.00';
}

export default async function NewInvoicePage({
  searchParams,
}: {
  searchParams: Promise<{ orderId?: string }>;
}) {
  const resolvedParams = await searchParams;

  let orders: OrderItemData[] = [];
  let buyers: InvoiceBuyerDirectoryItem[] = [];
  let commodities: InvoiceCommodityCatalogItem[] = [];
  let warehouses: InvoiceWarehouseItem[] = [];
  let stockEntries: InvoiceStockMapItem[] = [];

  try {
    const [dbOrders, dbBuyers, dbProducts, dbWarehouses, dbStocks] = await Promise.all([
      api.order.list().catch(() => []),
      api.buyer.list().catch(() => []),
      api.product.list({ isActive: true }).catch(() => []),
      api.warehouse.list().catch(() => []),
      api.warehouse.stocks().catch(() => []),
    ]);

    if (Array.isArray(dbOrders) && dbOrders.length > 0) {
      orders = dbOrders as unknown as OrderItemData[];
    }

    if (Array.isArray(dbWarehouses) && dbWarehouses.length > 0) {
      warehouses = dbWarehouses.map((w: any) => ({
        id: w.id,
        code: w.code,
        name: w.name,
        city: w.city,
        province: w.province,
      }));
    }

    if (Array.isArray(dbProducts) && dbProducts.length > 0) {
      commodities = dbProducts.map((p: any) => {
        const firstStockWarehouse = p.stocks?.[0]?.warehouse?.code;
        const totalAvailable = Array.isArray(p.stocks)
          ? p.stocks.reduce((acc: number, s: any) => acc + (Number(s.availableStockKg) || 0), 0)
          : 0;
        return {
          id: p.id,
          sku: p.sku,
          nameId: p.nameId,
          nameEn: p.nameEn || p.nameId,
          species: p.species || '',
          form: p.form || 'Olahan Beku',
          grade: p.grade || 'Grade A',
          packaging: p.packaging || 'Master Carton',
          minOrderKg: Number(p.minOrderKg) || 100,
          refPriceIdr: Number(p.refPriceIdr) || 50000,
          defaultWarehouseCode: firstStockWarehouse || warehouses[0]?.code || 'JKT-01',
          hsCode: inferHsCode(p.species || '', p.form || ''),
          totalAvailableKg: totalAvailable,
        };
      });
    }

    if (Array.isArray(dbBuyers) && dbBuyers.length > 0) {
      buyers = dbBuyers.map((c: any) => {
        const primaryUser = Array.isArray(c.users) && c.users.length > 0 ? c.users[0] : null;
        return {
          id: c.id,
          company: c.name,
          name: primaryUser?.name || c.name,
          email: primaryUser?.email || '',
          phone: c.phone || '',
          address: c.address || '',
          country: c.country || 'ID',
          businessType: c.businessType || 'Importer',
          orderCount: Array.isArray(primaryUser?.orders) ? primaryUser.orders.length : 0,
        };
      });
    }

    if (Array.isArray(dbStocks) && dbStocks.length > 0) {
      stockEntries = dbStocks.map((s: any) => ({
        productId: s.productId,
        sku: s.product?.sku || '',
        warehouseId: s.warehouseId,
        warehouseCode: s.warehouse?.code || '',
        availableStockKg: Number(s.availableStockKg) || 0,
        reservedStockKg: Number(s.reservedStockKg) || 0,
      }));
    }
  } catch (err) {
    console.error('Error loading master data for NewInvoicePage:', err);
  }

  // Fallback aman jika database belum berisi master data tertentu
  const finalOrders = orders.length > 0 ? orders : DEFAULT_DEMO_ORDERS;
  const finalWarehouses: InvoiceWarehouseItem[] =
    warehouses.length > 0
      ? warehouses
      : WAREHOUSE_LIST.map((w) => ({
          id: w.code,
          code: w.code,
          name: w.name,
          city: w.city,
          province: w.province,
        }));

  const finalCommodities: InvoiceCommodityCatalogItem[] =
    commodities.length > 0
      ? commodities
      : CATALOG_COMMODITIES.map((c) => ({
          id: c.sku,
          sku: c.sku,
          nameId: c.nameId,
          nameEn: c.nameEn,
          species: c.species,
          form: c.form,
          grade: c.grade,
          packaging: c.packaging,
          minOrderKg: c.minOrderKg,
          refPriceIdr: c.refPriceIdr,
          defaultWarehouseCode: c.defaultWarehouseCode,
          hsCode: c.hsCode,
        }));

  const finalBuyers: InvoiceBuyerDirectoryItem[] =
    buyers.length > 0
      ? buyers
      : REGISTERED_BUYERS.map((b, i) => ({
          id: `demo-buyer-${i}`,
          company: b.company,
          name: b.name,
          email: b.email,
          phone: b.phone,
          address: b.address,
          country: b.country,
          taxId: b.taxId,
          businessType: 'Seafood Importer',
        }));

  return (
    <NewInvoiceClient
      initialOrderId={resolvedParams?.orderId}
      initialOrders={finalOrders}
      initialBuyers={finalBuyers}
      initialCommodities={finalCommodities}
      initialWarehouses={finalWarehouses}
      initialStocks={stockEntries}
    />
  );
}
