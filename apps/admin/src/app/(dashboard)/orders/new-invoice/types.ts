export interface InvoiceCommodityCatalogItem {
  id: string;
  sku: string;
  nameId: string;
  nameEn: string;
  species: string;
  form: string;
  grade: string;
  packaging: string;
  minOrderKg: number;
  refPriceIdr: number;
  defaultWarehouseCode: string;
  hsCode: string;
  totalAvailableKg?: number;
}

export interface InvoiceWarehouseItem {
  id: string;
  code: string;
  name: string;
  city: string;
  province: string;
}

export interface InvoiceStockMapItem {
  productId: string;
  sku: string;
  warehouseId: string;
  warehouseCode: string;
  availableStockKg: number;
  reservedStockKg: number;
}

export interface InvoiceBuyerDirectoryItem {
  id: string;
  company: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  country: string;
  businessType?: string;
  taxId?: string;
  orderCount?: number;
}

export interface InvoiceLineItem {
  id: string;
  sku: string;
  nameId: string;
  nameEn: string;
  species: string;
  form: string;
  grade: string;
  packaging: string;
  hsCode: string;
  warehouseCode: string;
  quantityKg: number;
  pricePerKg: number;
}
