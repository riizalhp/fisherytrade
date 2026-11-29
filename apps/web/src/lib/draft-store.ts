'use client';

import { useSyncExternalStore } from 'react';

export interface DraftItem {
  id: string; // `${slug}-${warehouseCode || 'ALL'}-${grade || 'STD'}`
  slug: string;
  name: string;
  nameEn?: string;
  form: string;
  grade?: string;
  warehouseCode?: string;
  warehouseName?: string;
  quantityKg: number;
  minOrderKg?: number;
  indicativePricePerKg?: number;
  imageSrc?: string;
}

export interface CustomerOrderInfo {
  customerName: string;
  companyName?: string;
  shippingMethod: 'THERMO_TRUCK' | 'SELF_PICKUP';
  destinationCity?: string;
  note?: string;
}

const STORAGE_KEY = 'fisherytrade_draft_cart';
const EVENT_KEY = 'fisherytrade_draft_change';

// In-memory cache for SSR & sync
let memoryItems: DraftItem[] = [];
let isInitialized = false;

function getStoredItems(): DraftItem[] {
  if (typeof window === 'undefined') return [];
  if (!isInitialized) {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      memoryItems = raw ? JSON.parse(raw) : [];
    } catch (e) {
      memoryItems = [];
    }
    isInitialized = true;
  }
  return memoryItems;
}

function persistItems(items: DraftItem[]) {
  memoryItems = items;
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch (e) {
      console.error('Failed to save draft cart to localStorage:', e);
    }
    window.dispatchEvent(new Event(EVENT_KEY));
  }
}

// Subscriptions for useSyncExternalStore
const listeners = new Set<() => void>();

if (typeof window !== 'undefined') {
  window.addEventListener(EVENT_KEY, () => {
    listeners.forEach((listener) => listener());
  });
  window.addEventListener('storage', (e) => {
    if (e.key === STORAGE_KEY) {
      try {
        memoryItems = e.newValue ? JSON.parse(e.newValue) : [];
      } catch (err) {
        memoryItems = [];
      }
      listeners.forEach((listener) => listener());
    }
  });
}

function subscribe(callback: () => void) {
  listeners.add(callback);
  return () => {
    listeners.delete(callback);
  };
}

function getSnapshot(): DraftItem[] {
  return getStoredItems();
}

const EMPTY_ITEMS: DraftItem[] = [];

function getServerSnapshot(): DraftItem[] {
  return EMPTY_ITEMS;
}

/** Hook untuk mengambil seluruh daftar item draft secara reaktif */
export function useDraftItems(): DraftItem[] {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

/** Hook untuk mengambil jumlah total item unik di draft */
export function useDraftCount(): number {
  const items = useDraftItems();
  return items.length;
}

/** Tambah item ke draft penawaran */
export function addDraftItem(item: Omit<DraftItem, 'id'>) {
  const items = [...getStoredItems()];
  const id = `${item.slug}-${item.warehouseCode || 'ALL'}-${item.grade || 'STD'}`.toLowerCase();
  const existingIdx = items.findIndex((i) => i.id === id);

  if (existingIdx >= 0) {
    const existing = items[existingIdx];
    items[existingIdx] = {
      ...existing,
      quantityKg: existing.quantityKg + item.quantityKg,
    };
  } else {
    items.push({
      ...item,
      id,
    });
  }
  persistItems(items);
}

/** Ubah jumlah kilogram */
export function updateDraftQuantity(id: string, quantityKg: number) {
  const items = getStoredItems()
    .map((item) => {
      if (item.id === id) {
        return { ...item, quantityKg: Math.max(1, quantityKg) };
      }
      return item;
    })
    .filter((item) => item.quantityKg > 0);
  persistItems(items);
}

/** Hapus item dari draft */
export function removeDraftItem(id: string) {
  const items = getStoredItems().filter((item) => item.id !== id);
  persistItems(items);
}

/** Kosongkan draft */
export function clearDraft() {
  persistItems([]);
}

/** Format URL WhatsApp Checkout untuk multi-komoditas */
export function formatWhatsAppCheckoutUrl(
  items: DraftItem[],
  info: CustomerOrderInfo,
  locale: string = 'id',
  phoneNumber: string = '6282241114959'
): string {
  const isEn = locale === 'en';
  const totalVolume = items.reduce((acc, curr) => acc + curr.quantityKg, 0);

  let text = '';
  if (isEn) {
    text += `*PURCHASE INQUIRY (RFQ) — FISHERYTRADE*\n`;
    text += `──────────────────────────────\n`;
    text += `Hello FisheryTrade Sales Team, I would like to request a quotation for the following frozen commodities:\n\n`;
    text += `*ORDER SUMMARY (${items.length} Items · Total ${totalVolume.toLocaleString()} Kg):*\n\n`;

    items.forEach((item, idx) => {
      const name = item.nameEn || item.name;
      text += `${idx + 1}. *${name}* ${item.grade ? `(${item.grade})` : ''}\n`;
      text += `   • Volume: *${item.quantityKg.toLocaleString()} Kg*\n`;
      text += `   • Warehouse Origin: *${item.warehouseName || item.warehouseCode || 'Flexible'}*\n`;
      text += `   • Form: ${item.form}\n\n`;
    });

    text += `*LOGISTICS & DELIVERY:*\n`;
    text += `• Method: *${info.shippingMethod === 'THERMO_TRUCK' ? 'Reefer Thermo Truck (-20°C)' : 'Self Pick-up at Cold Storage'}*\n`;
    if (info.destinationCity) {
      text += `• Destination City: *${info.destinationCity}*\n`;
    }

    text += `\n*BUYER DETAILS:*\n`;
    text += `• Name / Company: *${info.customerName || 'Prospective Buyer'}${info.companyName ? ` (${info.companyName})` : ''}*\n`;
    if (info.note) {
      text += `• Notes: *${info.note}*\n`;
    }
    text += `──────────────────────────────\n`;
    text += `Please confirm stock availability and share your best wholesale price quote per Kg. Thank you!`;
  } else {
    text += `*PERMINTAAN PENAWARAN (RFQ) — FISHERYTRADE*\n`;
    text += `──────────────────────────────\n`;
    text += `Halo Tim Sales FisheryTrade, saya ingin mengajukan penawaran harga untuk komoditas berikut:\n\n`;
    text += `*RINCIAN KOMODITAS (${items.length} Komoditas · Total ${totalVolume.toLocaleString('id-ID')} Kg):*\n\n`;

    items.forEach((item, idx) => {
      text += `${idx + 1}. *${item.name}* ${item.grade ? `(${item.grade})` : ''}\n`;
      text += `   • Volume: *${item.quantityKg.toLocaleString('id-ID')} Kg*\n`;
      text += `   • Gudang Asal: *${item.warehouseName || item.warehouseCode || 'Fleksibel'}*\n`;
      text += `   • Bentuk: ${item.form}\n\n`;
    });

    text += `*PENGIRIMAN & LOGISTIK:*\n`;
    text += `• Opsi: *${info.shippingMethod === 'THERMO_TRUCK' ? 'Armada Truk Thermo (-20°C)' : 'Pengambilan Mandiri di Cold Storage'}*\n`;
    if (info.destinationCity) {
      text += `• Kota Tujuan: *${info.destinationCity}*\n`;
    }

    text += `\n*DATA PEMBELI:*\n`;
    text += `• Nama PIC: *${info.customerName || 'Calon Pembeli'}${info.companyName ? ` (${info.companyName})` : ''}*\n`;
    if (info.note) {
      text += `• Catatan: *${info.note}*\n`;
    }
    text += `──────────────────────────────\n`;
    text += `Mohon konfirmasi ketersediaan stok di gudang dan penawaran harga terbaik per kg-nya. Terima kasih!`;
  }

  return `https://wa.me/${phoneNumber}?text=${encodeURIComponent(text)}`;
}
