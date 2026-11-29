import React from 'react';
import { api } from '@/trpc/server';
import { ProductsClient } from './ProductsClient';

export default async function ProductsPage() {
  let products: any[] = [];
  let productOptions: any[] = [];

  try {
    const [fetchedProducts, fetchedOptions] = await Promise.all([
      api.product.list({ isActive: true }),
      api.productOption.list(),
    ]);
    products = fetchedProducts;
    productOptions = fetchedOptions;
  } catch (err) {
    console.error('Error fetching products or options:', err);
  }

  return <ProductsClient initialProducts={products} initialOptions={productOptions} />;
}
