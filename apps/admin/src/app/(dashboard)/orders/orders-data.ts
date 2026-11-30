export interface OrderItemCommodity {
  id: string;
  productId: string;
  warehouseId: string;
  quantityKg: number;
  pricePerKg: number;
  subtotal: number;
  product: {
    id?: string;
    sku: string;
    nameId: string;
    nameEn?: string | null;
    form?: string | null;
    packaging?: string | null;
    grade?: string | null;
    species?: string | null;
  };
  warehouse: {
    code: string;
    name: string;
    city: string;
    province?: string | null;
  };
}

export interface PaymentProofData {
  id: string;
  invoiceId: string;
  fileUrl: string;
  fileType: string;
  fileSize?: number | null;
  status: 'PENDING' | 'VERIFIED' | 'REJECTED';
  rejectionReason?: string | null;
  createdAt: string | Date;
}

export interface InvoiceData {
  id: string;
  invoiceNumber: string;
  orderId: string;
  amount: number;
  uniqueCode: number;
  totalAmount: number;
  currency: string;
  paymentMethod: 'BANK_TRANSFER' | 'QRIS_STATIC';
  status: 'UNPAID' | 'PAID' | 'CANCELLED' | 'EXPIRED';
  issuedAt: string | Date;
  dueAt?: string | Date | null;
  paidAt?: string | Date | null;
  notes?: string | null;
  paymentProofs?: PaymentProofData[];
}

export interface OrderItemData {
  id: string;
  orderNumber: string;
  buyerId?: string;
  status: 'DRAFT' | 'AWAITING_PAYMENT' | 'PAID' | 'PREPARING' | 'SHIPPED' | 'COMPLETED' | 'CANCELLED';
  totalAmount: number;
  currency: string;
  notes?: string | null;
  shippingAddress?: string | null;
  createdAt: string | Date;
  buyer: {
    id?: string;
    name: string;
    email: string;
    company?: {
      id?: string;
      name: string;
      country: string;
      businessType?: string | null;
      address?: string | null;
      phone?: string | null;
    } | null;
  };
  items: OrderItemCommodity[];
  invoice?: InvoiceData | null;
}

export const CATALOG_COMMODITIES = [
  {
    sku: 'SKU-TUNA-LOIN-AAA',
    nameId: 'Tuna Loin Beku Grade AAA',
    nameEn: 'Frozen Yellowfin Tuna Loin Grade AAA',
    species: 'Thunnus albacares',
    form: 'Loin (Skinless, Boneless)',
    grade: 'Grade AAA (Sashimi Quality)',
    packaging: 'IVP 10kg master carton',
    minOrderKg: 100,
    refPriceIdr: 125000,
    defaultWarehouseCode: 'JKT-01',
    hsCode: 'HS 0303.42.00',
  },
  {
    sku: 'SKU-VANAME-HL-2630',
    nameId: 'Udang Vaname Headless Size 26/30',
    nameEn: 'Frozen Vannamei Shrimp Headless Size 26/30',
    species: 'Litopenaeus vannamei',
    form: 'Headless Shell-On (HLSO)',
    grade: 'Grade A',
    packaging: 'Block frozen 1.8kg x 6 inner carton',
    minOrderKg: 200,
    refPriceIdr: 95000,
    defaultWarehouseCode: 'LMG-01',
    hsCode: 'HS 0306.17.21',
  },
  {
    sku: 'SKU-CAKALANG-WR-1-2',
    nameId: 'Cakalang Beku Whole Round 1-2 kg',
    nameEn: 'Frozen Skipjack Tuna Whole Round 1-2 kg',
    species: 'Katsuwonus pelamis',
    form: 'Whole Round',
    grade: 'Grade A (Canning / Tataki)',
    packaging: 'Bulk blast frozen 25kg woven bag',
    minOrderKg: 500,
    refPriceIdr: 32000,
    defaultWarehouseCode: 'BTG-01',
    hsCode: 'HS 0303.43.00',
  },
  {
    sku: 'SKU-OCTOPUS-BALL-500',
    nameId: 'Gurita Beku Ball Type 500-1000g',
    nameEn: 'Frozen Octopus Ball Type 500-1000g',
    species: 'Octopus cyanea',
    form: 'Gutted, Beak off, Eyes off (Ball shape)',
    grade: 'Grade A',
    packaging: 'IQF 10kg master carton',
    minOrderKg: 100,
    refPriceIdr: 78000,
    defaultWarehouseCode: 'DPS-01',
    hsCode: 'HS 0307.52.00',
  },
];

export const WAREHOUSE_LIST = [
  { code: 'JKT-01', name: 'Cold Storage Muara Baru', city: 'Jakarta Utara', province: 'DKI Jakarta' },
  { code: 'LMG-01', name: 'Cold Storage Lamongan', city: 'Lamongan', province: 'Jawa Timur' },
  { code: 'DPS-01', name: 'Cold Storage Benoa', city: 'Denpasar', province: 'Bali' },
  { code: 'BTG-01', name: 'Cold Storage Bitung', city: 'Bitung', province: 'Sulawesi Utara' },
];

export const REGISTERED_BUYERS = [
  {
    name: 'Kenji Takahashi',
    email: 'buyer.tokyo@marinetrading.jp',
    company: 'Tokyo Marine Trading Co., Ltd.',
    country: 'JP',
    address: 'Chuo City, Tsukiji 4-chome, Tokyo 104-0045, Japan',
    phone: '+81-3-5555-0199',
    taxId: 'JP-9010401020304',
  },
  {
    name: 'David Miller',
    email: 'david@pacificseafood.com',
    company: 'Pacific Seafood Corp.',
    country: 'US',
    address: '16797 SE 130th Ave, Clackamas, OR 97015, United States',
    phone: '+1-503-555-0142',
    taxId: 'US-93-0182741',
  },
  {
    name: 'Chen Wei',
    email: 'chen@shanghaiocean.cn',
    company: 'Shanghai Ocean Star Co., Ltd.',
    country: 'CN',
    address: 'Yangpu District, Jungong Road, Shanghai 200093, China',
    phone: '+86-21-6555-8833',
    taxId: 'CN-91310000771829',
  },
  {
    name: 'Michael Tan',
    email: 'michael@sgfreshfish.sg',
    company: 'Singapore Fresh Fish Hub Pte Ltd',
    country: 'SG',
    address: 'Jurong Fishery Port Road, Singapore 619742',
    phone: '+65-6777-3321',
    taxId: 'SG-201938291K',
  },
  {
    name: 'Hendra Wijaya',
    email: 'hendra@samuderabahari.co.id',
    company: 'PT Samudera Bahari Nusantara',
    country: 'ID',
    address: 'Jl. Ikan Kakap No. 18, Pelabuhan Benoa, Denpasar Selatan, Bali 80222',
    phone: '+62-361-720199',
    taxId: '01.892.482.1-904.000',
  },
];

export const DEFAULT_DEMO_ORDERS: OrderItemData[] = [
  {
    id: 'ord-demo-01',
    orderNumber: 'ORD-202611-0012',
    status: 'DRAFT',
    totalAmount: 312500000,
    currency: 'IDR',
    notes: 'Kesepakatan harga FOB Cold Storage Muara Baru. Menunggu penerbitan invoice resmi.',
    shippingAddress: 'Kawasan Pelabuhan Muara Baru, Jakarta Utara (Siap Stuffing Reefer Container)',
    createdAt: new Date('2026-11-24T08:30:00Z'),
    buyer: {
      name: 'Kenji Takahashi',
      email: 'buyer.tokyo@marinetrading.jp',
      company: {
        name: 'Tokyo Marine Trading Co., Ltd.',
        country: 'JP',
        address: 'Chuo City, Tsukiji 4-chome, Tokyo 104-0045, Japan',
        phone: '+81-3-5555-0199',
      },
    },
    items: [
      {
        id: 'item-01',
        productId: 'prod-tuna',
        warehouseId: 'wh-jkt',
        quantityKg: 2500,
        pricePerKg: 125000,
        subtotal: 312500000,
        product: {
          sku: 'SKU-TUNA-LOIN-AAA',
          nameId: 'Tuna Loin Beku Grade AAA',
          nameEn: 'Frozen Yellowfin Tuna Loin Grade AAA',
          species: 'Thunnus albacares',
          form: 'Loin (Skinless, Boneless)',
          grade: 'Grade AAA (Sashimi Quality)',
          packaging: 'IVP 10kg master carton',
        },
        warehouse: {
          code: 'JKT-01',
          name: 'Cold Storage Muara Baru',
          city: 'Jakarta Utara',
          province: 'DKI Jakarta',
        },
      },
    ],
    invoice: null,
  },
  {
    id: 'ord-demo-02',
    orderNumber: 'ORD-202611-0010',
    status: 'AWAITING_PAYMENT',
    totalAmount: 475000000,
    currency: 'IDR',
    notes: 'Pengiriman via Pelabuhan Tanjung Perak Surabaya. Pembayaran transfer escrow Mandiri.',
    shippingAddress: 'Depo Reefer Lamongan, Jawa Timur',
    createdAt: new Date('2026-11-23T14:15:00Z'),
    buyer: {
      name: 'David Miller',
      email: 'david@pacificseafood.com',
      company: {
        name: 'Pacific Seafood Corp.',
        country: 'US',
        address: '16797 SE 130th Ave, Clackamas, OR 97015, United States',
        phone: '+1-503-555-0142',
      },
    },
    items: [
      {
        id: 'item-02',
        productId: 'prod-vaname',
        warehouseId: 'wh-lmg',
        quantityKg: 5000,
        pricePerKg: 95000,
        subtotal: 475000000,
        product: {
          sku: 'SKU-VANAME-HL-2630',
          nameId: 'Udang Vaname Headless Size 26/30',
          nameEn: 'Frozen Vannamei Shrimp Headless Size 26/30',
          species: 'Litopenaeus vannamei',
          form: 'Headless Shell-On (HLSO)',
          grade: 'Grade A',
          packaging: 'Block frozen 1.8kg x 6 inner carton',
        },
        warehouse: {
          code: 'LMG-01',
          name: 'Cold Storage Lamongan',
          city: 'Lamongan',
          province: 'Jawa Timur',
        },
      },
    ],
    invoice: {
      id: 'inv-demo-02',
      invoiceNumber: 'INV-202611-3829',
      orderId: 'ord-demo-02',
      amount: 475000000,
      uniqueCode: 482,
      totalAmount: 475000482,
      currency: 'IDR',
      paymentMethod: 'BANK_TRANSFER',
      status: 'UNPAID',
      issuedAt: new Date('2026-11-23T14:30:00Z'),
      dueAt: new Date('2026-11-26T23:59:59Z'),
      notes: 'Pembayaran wajib transfer tepat Rp 475.000.482 dengan kode unik 482 ke Rekening Mandiri Escrow.',
      paymentProofs: [
        {
          id: 'proof-01',
          invoiceId: 'inv-demo-02',
          fileUrl: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&q=80&w=800',
          fileType: 'image/jpeg',
          status: 'PENDING',
          createdAt: new Date('2026-11-24T07:20:00Z'),
        },
      ],
    },
  },
  {
    id: 'ord-demo-03',
    orderNumber: 'ORD-202611-0008',
    status: 'PAID',
    totalAmount: 448000000,
    currency: 'IDR',
    notes: 'Stuffing 1x20 FCL Reefer selesai. Lunas terverifikasi.',
    shippingAddress: 'Pelabuhan Samudera Bitung, Sulawesi Utara',
    createdAt: new Date('2026-11-21T10:00:00Z'),
    buyer: {
      name: 'Chen Wei',
      email: 'chen@shanghaiocean.cn',
      company: {
        name: 'Shanghai Ocean Star Co., Ltd.',
        country: 'CN',
        address: 'Yangpu District, Jungong Road, Shanghai 200093, China',
        phone: '+86-21-6555-8833',
      },
    },
    items: [
      {
        id: 'item-03',
        productId: 'prod-cakalang',
        warehouseId: 'wh-btg',
        quantityKg: 14000,
        pricePerKg: 32000,
        subtotal: 448000000,
        product: {
          sku: 'SKU-CAKALANG-WR-1-2',
          nameId: 'Cakalang Beku Whole Round 1-2 kg',
          nameEn: 'Frozen Skipjack Tuna Whole Round 1-2 kg',
          species: 'Katsuwonus pelamis',
          form: 'Whole Round',
          grade: 'Grade A (Canning / Tataki)',
          packaging: 'Bulk blast frozen 25kg woven bag',
        },
        warehouse: {
          code: 'BTG-01',
          name: 'Cold Storage Bitung',
          city: 'Bitung',
          province: 'Sulawesi Utara',
        },
      },
    ],
    invoice: {
      id: 'inv-demo-03',
      invoiceNumber: 'INV-202611-1904',
      orderId: 'ord-demo-03',
      amount: 448000000,
      uniqueCode: 125,
      totalAmount: 448000125,
      currency: 'IDR',
      paymentMethod: 'BANK_TRANSFER',
      status: 'PAID',
      issuedAt: new Date('2026-11-21T10:30:00Z'),
      dueAt: new Date('2026-11-24T23:59:59Z'),
      paidAt: new Date('2026-11-22T09:12:00Z'),
      notes: 'Lunas penuh via Bank Mandiri Escrow. Stok fisik Cold Storage Bitung otomatis dipotong 14.000 kg.',
      paymentProofs: [
        {
          id: 'proof-02',
          invoiceId: 'inv-demo-03',
          fileUrl: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&q=80&w=800',
          fileType: 'image/jpeg',
          status: 'VERIFIED',
          createdAt: new Date('2026-11-22T08:50:00Z'),
        },
      ],
    },
  },
  {
    id: 'ord-demo-04',
    orderNumber: 'ORD-202611-0005',
    status: 'DRAFT',
    totalAmount: 93600000,
    currency: 'IDR',
    notes: 'Pengiriman via Benoa Bali. Menunggu penerbitan invoice proforma.',
    shippingAddress: 'Pelabuhan Benoa, Denpasar Selatan, Bali',
    createdAt: new Date('2026-11-24T09:00:00Z'),
    buyer: {
      name: 'Michael Tan',
      email: 'michael@sgfreshfish.sg',
      company: {
        name: 'Singapore Fresh Fish Hub Pte Ltd',
        country: 'SG',
        address: 'Jurong Fishery Port Road, Singapore 619742',
        phone: '+65-6777-3321',
      },
    },
    items: [
      {
        id: 'item-04',
        productId: 'prod-octopus',
        warehouseId: 'wh-dps',
        quantityKg: 1200,
        pricePerKg: 78000,
        subtotal: 93600000,
        product: {
          sku: 'SKU-OCTOPUS-BALL-500',
          nameId: 'Gurita Beku Ball Type 500-1000g',
          nameEn: 'Frozen Octopus Ball Type 500-1000g',
          species: 'Octopus cyanea',
          form: 'Gutted, Beak off, Eyes off (Ball shape)',
          grade: 'Grade A',
          packaging: 'IQF 10kg master carton',
        },
        warehouse: {
          code: 'DPS-01',
          name: 'Cold Storage Benoa',
          city: 'Denpasar',
          province: 'Bali',
        },
      },
    ],
    invoice: null,
  },
];

export function generateNewInvoiceNumber(): string {
  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, '0');
  const dd = String(today.getDate()).padStart(2, '0');
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `INV-${yyyy}${mm}${dd}-${rand}`;
}

export function generateUniqueCode(): number {
  return Math.floor(100 + Math.random() * 900);
}

const STORAGE_KEY = 'fisherytrade_orders_state_v1';

export function getStoredOrders(): OrderItemData[] {
  if (typeof window === 'undefined') return DEFAULT_DEMO_ORDERS;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_DEMO_ORDERS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_DEMO_ORDERS;
  } catch {
    return DEFAULT_DEMO_ORDERS;
  }
}

export function saveStoredOrders(orders: OrderItemData[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(orders));
  } catch (err) {
    console.error('Failed to save orders in localStorage:', err);
  }
}

export function terbilang(nominal: number): string {
  const clean = Math.floor(Math.max(0, Number(nominal) || 0));
  if (clean === 0) return 'Nol';

  const bilangan = [
    '', 'Satu', 'Dua', 'Tiga', 'Empat', 'Lima',
    'Enam', 'Tujuh', 'Delapan', 'Sembilan', 'Sepuluh', 'Sebelas'
  ];

  const convert = (n: number): string => {
    if (n === 0) return '';
    if (n < 12) return bilangan[n];
    if (n < 20) return `${convert(n - 10)} Belas`.trim();
    if (n < 100) return `${convert(Math.floor(n / 10))} Puluh ${convert(n % 10)}`.trim();
    if (n < 200) return `Seratus ${convert(n - 100)}`.trim();
    if (n < 1000) return `${convert(Math.floor(n / 100))} Ratus ${convert(n % 100)}`.trim();
    if (n < 2000) return `Seribu ${convert(n - 1000)}`.trim();
    if (n < 1000000) return `${convert(Math.floor(n / 1000))} Ribu ${convert(n % 1000)}`.trim();
    if (n < 1000000000) return `${convert(Math.floor(n / 1000000))} Juta ${convert(n % 1000000)}`.trim();
    if (n < 1000000000000) return `${convert(Math.floor(n / 1000000000))} Miliar ${convert(n % 1000000000)}`.trim();
    return 'Nominal Terlalu Besar';
  };

  return convert(clean);
}
