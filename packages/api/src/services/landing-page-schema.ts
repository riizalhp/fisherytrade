import { z } from 'zod';

export const LANDING_SECTION_KEYS = [
  'hero',
  'whoWeAre',
  'ourDifference',
  'featuredCatalog',
  'ourJourney',
  'visionMission',
  'digitalApproach',
  'ourCommitment',
  'contactCta',
] as const;

export type LandingSectionKey = (typeof LANDING_SECTION_KEYS)[number];

export const LANDING_ICON_NAMES = [
  'handshake',
  'warehouse',
  'snowflake',
  'messages',
  'package',
  'shield',
  'truck',
  'check',
] as const;

export type LandingIconName = (typeof LANDING_ICON_NAMES)[number];

const UNSAFE_SCHEME_RE = /^\s*(javascript|data|vbscript):/i;
const SAFE_URL_RE = /^(#|\/(?!\/)|https?:\/\/)/i;

export function isSafeHref(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (UNSAFE_SCHEME_RE.test(trimmed)) return false;
  return SAFE_URL_RE.test(trimmed);
}

export function sanitizeHref(value: string, fallback = '/produk'): string {
  const trimmed = value.trim();
  return isSafeHref(trimmed) ? trimmed : fallback;
}

export function normalizeWhatsappNumber(raw?: string): string {
  const digits = (raw ?? '').replace(/\D/g, '');
  if (!digits) return '6282241114959';
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  return digits;
}

export const localizedTextSchema = (maxLen = 400) =>
  z.object({
    id: z.string().trim().max(maxLen),
    en: z.string().trim().max(maxLen),
  });

export const requiredLocalizedTextSchema = (maxLen = 400) =>
  z.object({
    id: z.string().trim().min(1, 'Teks Indonesia wajib diisi').max(maxLen),
    en: z.string().trim().min(1, 'Teks Inggris wajib diisi').max(maxLen),
  });

export const safeHrefSchema = z
  .string()
  .trim()
  .min(1, 'URL tujuan wajib diisi')
  .max(300)
  .refine(isSafeHref, 'URL harus diawali /, #, http://, atau https://');

export const safeMediaUrlSchema = z
  .string()
  .trim()
  .min(1, 'Path gambar/media wajib diisi')
  .max(500)
  .refine(
    (val) => !UNSAFE_SCHEME_RE.test(val) && (/^\/(?!\/)/.test(val) || /^https?:\/\//i.test(val)),
    'URL media tidak valid'
  );

export const landingHeroSlideSchema = z.object({
  id: z.string().trim().min(1).max(120),
  imageUrl: safeMediaUrlSchema,
  altText: z.string().trim().max(240).optional(),
  isActive: z.boolean(),
  order: z.number().int().min(0),
});

export const landingPillarItemSchema = z.object({
  id: z.string().trim().min(1).max(100),
  icon: z.enum(LANDING_ICON_NAMES).default('package'),
  title: requiredLocalizedTextSchema(120),
  desc: requiredLocalizedTextSchema(400),
});

export const landingJourneyStepSchema = z.object({
  id: z.string().trim().min(1).max(100),
  num: z.string().trim().min(1).max(12),
  title: requiredLocalizedTextSchema(120),
  desc: requiredLocalizedTextSchema(400),
  imageUrl: safeMediaUrlSchema,
  imageAlt: localizedTextSchema(240),
});

export const landingCommitmentPillarSchema = z.object({
  id: z.string().trim().min(1).max(100),
  title: requiredLocalizedTextSchema(120),
  desc: requiredLocalizedTextSchema(400),
  imageUrl: safeMediaUrlSchema,
  imageAlt: localizedTextSchema(240),
});

export const landingMissionItemSchema = z.object({
  id: z.string().trim().min(1).max(100),
  text: requiredLocalizedTextSchema(300),
});

export const landingPageDocumentSchema = z.object({
  schemaVersion: z.literal(1).default(1),
  sectionsOrder: z.array(z.enum(LANDING_SECTION_KEYS)).min(1),
  announcement: z.object({
    enabled: z.boolean(),
    text: localizedTextSchema(220),
    linkLabel: localizedTextSchema(60),
    linkUrl: safeHrefSchema.or(z.literal('')),
  }),
  seo: z.object({
    title: requiredLocalizedTextSchema(160),
    description: requiredLocalizedTextSchema(320),
    ogImageUrl: safeMediaUrlSchema,
  }),
  hero: z.object({
    enabled: z.boolean(),
    mediaMode: z.enum(['slideshow', 'video']),
    videoUrl: safeMediaUrlSchema,
    posterUrl: safeMediaUrlSchema,
    eyebrow: localizedTextSchema(80),
    title: requiredLocalizedTextSchema(200),
    subtitle: requiredLocalizedTextSchema(600),
    showPrimaryBtn: z.boolean(),
    primaryBtnLabel: requiredLocalizedTextSchema(80),
    primaryBtnUrl: safeHrefSchema,
    showSecondaryBtn: z.boolean(),
    secondaryBtnLabel: requiredLocalizedTextSchema(80),
    secondaryBtnUrl: safeHrefSchema,
    showStats: z.boolean(),
    statWarehousesLabel: requiredLocalizedTextSchema(80),
    statProductsLabel: requiredLocalizedTextSchema(80),
    statModelLabel: requiredLocalizedTextSchema(80),
    statModelValue: requiredLocalizedTextSchema(80),
    slideIntervalSec: z.number().int().min(2).max(30),
    maxActiveSlides: z.number().int().min(1).max(50),
    slides: z.array(landingHeroSlideSchema),
  }),
  whoWeAre: z.object({
    enabled: z.boolean(),
    eyebrow: localizedTextSchema(80),
    title: requiredLocalizedTextSchema(160),
    paragraphs: z.array(requiredLocalizedTextSchema(500)).min(1).max(5),
    imageUrl: safeMediaUrlSchema,
    imageAlt: localizedTextSchema(240),
    imageCaption: localizedTextSchema(240),
    primaryBtnLabel: requiredLocalizedTextSchema(80),
    primaryBtnUrl: safeHrefSchema,
    secondaryBtnLabel: requiredLocalizedTextSchema(80),
    secondaryBtnUrl: safeHrefSchema,
  }),
  ourDifference: z.object({
    enabled: z.boolean(),
    eyebrow: localizedTextSchema(80),
    title: requiredLocalizedTextSchema(160),
    intro: localizedTextSchema(400),
    items: z.array(landingPillarItemSchema).min(1).max(6),
  }),
  featuredCatalog: z.object({
    enabled: z.boolean(),
    eyebrow: localizedTextSchema(80),
    title: requiredLocalizedTextSchema(160),
    intro: localizedTextSchema(400),
    maxItems: z.number().int().min(2).max(8),
    showWarehouses: z.boolean(),
  }),
  ourJourney: z.object({
    enabled: z.boolean(),
    eyebrow: localizedTextSchema(80),
    title: requiredLocalizedTextSchema(160),
    intro: localizedTextSchema(400),
    steps: z.array(landingJourneyStepSchema).min(1).max(8),
  }),
  visionMission: z.object({
    enabled: z.boolean(),
    visionEyebrow: localizedTextSchema(80),
    visionTitle: requiredLocalizedTextSchema(160),
    visionQuote: requiredLocalizedTextSchema(400),
    missionEyebrow: localizedTextSchema(80),
    missions: z.array(landingMissionItemSchema).min(1).max(8),
  }),
  digitalApproach: z.object({
    enabled: z.boolean(),
    eyebrow: localizedTextSchema(80),
    title: requiredLocalizedTextSchema(160),
    bodies: z.array(requiredLocalizedTextSchema(400)).min(1).max(4),
    cards: z.array(landingPillarItemSchema).min(1).max(6),
  }),
  ourCommitment: z.object({
    enabled: z.boolean(),
    eyebrow: localizedTextSchema(80),
    title: requiredLocalizedTextSchema(160),
    qualityLinkLabel: requiredLocalizedTextSchema(100),
    qualityLinkUrl: safeHrefSchema,
    pillars: z.array(landingCommitmentPillarSchema).min(1).max(6),
  }),
  contactCta: z.object({
    enabled: z.boolean(),
    eyebrow: localizedTextSchema(80),
    title: requiredLocalizedTextSchema(160),
    desc: localizedTextSchema(400),
    primaryBtnLabel: requiredLocalizedTextSchema(80),
    primaryBtnUrl: safeHrefSchema,
    secondaryBtnLabel: requiredLocalizedTextSchema(80),
    secondaryBtnUrl: safeHrefSchema,
    whatsappBtnLabel: requiredLocalizedTextSchema(80),
    whatsappPrefill: localizedTextSchema(300),
    showInquiryForm: z.boolean(),
    inquiryTitle: requiredLocalizedTextSchema(120),
    inquiryIntro: localizedTextSchema(300),
  }),
});

export type LandingPageDocument = z.infer<typeof landingPageDocumentSchema>;
export type LandingHeroSlide = z.infer<typeof landingHeroSlideSchema>;

export const siteProfileInputSchema = z.object({
  brandName: z.string().trim().min(1, 'Nama brand wajib diisi').max(100),
  legalName: z.string().trim().max(160).default(''),
  email: z
    .string()
    .trim()
    .max(160)
    .refine((v) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), 'Format email tidak valid')
    .default(''),
  phone: z.string().trim().max(40).default(''),
  whatsappNumber: z.string().trim().min(6, 'Nomor WhatsApp tidak valid').max(24),
  address: z.string().trim().max(400).default(''),
  linkedinUrl: z
    .string()
    .trim()
    .max(300)
    .refine((v) => !v || /^https?:\/\//i.test(v), 'URL LinkedIn harus diawali http:// atau https://')
    .default(''),
});

export type UpdateSiteProfileInput = z.infer<typeof siteProfileInputSchema>;

export interface SiteProfileData extends UpdateSiteProfileInput {
  id: string;
  updatedAt: string;
}

export const DEFAULT_SITE_PROFILE: SiteProfileData = {
  id: 'default',
  brandName: 'FisheryTrade',
  legalName: '',
  email: '',
  phone: '',
  whatsappNumber: '6282241114959',
  address: '',
  linkedinUrl: '',
  updatedAt: new Date(0).toISOString(),
};

export const DEFAULT_LANDING_PAGE_DOCUMENT: LandingPageDocument = {
  schemaVersion: 1,
  sectionsOrder: [...LANDING_SECTION_KEYS],
  announcement: {
    enabled: false,
    text: {
      id: 'Stok hasil laut beku terbaru tersedia di jaringan cold storage kami.',
      en: 'Fresh frozen seafood inventory is available across our cold storage network.',
    },
    linkLabel: {
      id: 'Lihat katalog',
      en: 'Browse catalog',
    },
    linkUrl: '/produk',
  },
  seo: {
    title: {
      id: 'Tentang FisheryTrade | Supplier Hasil Laut Beku Indonesia',
      en: 'About FisheryTrade | Indonesian Seafood Supplier',
    },
    description: {
      id: 'Mengenal FisheryTrade, supplier hasil laut beku Indonesia yang menghubungkan pembeli global dengan pasokan langsung, cold storage, dan perdagangan B2B transparan.',
      en: 'Discover FisheryTrade, an Indonesian seafood supplier connecting global buyers with direct sourcing, cold storage, and transparent B2B seafood trade.',
    },
    ogImageUrl: '/images/products/08-yellowfin-tuna-loin-beku.webp',
  },
  hero: {
    enabled: true,
    mediaMode: 'slideshow',
    videoUrl: '/videos/hero-video.webm',
    posterUrl: '/videos/hero-poster.jpg',
    eyebrow: {
      id: 'TENTANG FISHERYTRADE',
      en: 'ABOUT FISHERYTRADE',
    },
    title: {
      id: 'Berakar di Perairan Indonesia.\nTerhubung ke Pasar Global.',
      en: 'Rooted in Indonesian Waters.\nConnected to Global Markets.',
    },
    subtitle: {
      id: 'Menghubungkan kekayaan sumber daya laut Indonesia dengan pembeli global melalui pasokan langsung, operasional rantai dingin yang andal, dan perdagangan transparan.',
      en: "Connecting Indonesia's rich marine resources with global seafood buyers through direct sourcing, reliable cold chain operations, and transparent trade.",
    },
    showPrimaryBtn: true,
    primaryBtnLabel: {
      id: 'Lihat Produk',
      en: 'Explore Products',
    },
    primaryBtnUrl: '/produk',
    showSecondaryBtn: true,
    secondaryBtnLabel: {
      id: 'Minta Dokumen',
      en: 'Request Documents',
    },
    secondaryBtnUrl: '#contact-cta',
    showStats: true,
    statWarehousesLabel: {
      id: 'Titik cold storage aktif',
      en: 'Active cold storages',
    },
    statProductsLabel: {
      id: 'Produk di katalog',
      en: 'Catalog products',
    },
    statModelLabel: {
      id: 'Model transaksi',
      en: 'Trading model',
    },
    statModelValue: {
      id: 'Penjual Tunggal',
      en: 'Single Seller',
    },
    slideIntervalSec: 6,
    maxActiveSlides: 5,
    slides: [],
  },
  whoWeAre: {
    enabled: true,
    eyebrow: {
      id: 'SIAPA KAMI',
      en: 'WHO WE ARE',
    },
    title: {
      id: 'Lebih dari Sekadar Pemasok Hasil Laut.',
      en: 'More Than a Seafood Supplier.',
    },
    paragraphs: [
      {
        id: 'FisheryTrade adalah pemasok hasil laut Indonesia yang berfokus menghubungkan produk laut berkualitas dengan pasar internasional.',
        en: 'FisheryTrade is an Indonesian seafood supplier focused on connecting quality marine products with international markets.',
      },
      {
        id: 'Dari penangkapan dan penanganan hingga cold storage dan distribusi ekspor, kami menyatukan proses rantai pasok penting untuk mempermudah pengadaan internasional.',
        en: 'From sourcing and handling to cold storage and export distribution, we bring essential seafood supply chain processes together to simplify international procurement.',
      },
      {
        id: 'Kami beroperasi sebagai pemasok langsung, bukan marketplace, sehingga pembeli dapat berkomunikasi, bernegosiasi, dan bertransaksi langsung dengan kami.',
        en: 'We operate as a direct supplier, not a marketplace, allowing buyers to communicate, negotiate, and purchase directly from us.',
      },
    ],
    imageUrl: '/images/hero-processing-room.webp',
    imageAlt: {
      id: 'Pekerja menyortir dan memeriksa ikan secara manual di fasilitas pengolahan hasil laut',
      en: 'Workers manually sorting and inspecting fish in a seafood handling facility',
    },
    imageCaption: {
      id: 'Penyortiran dan pemeriksaan mutu hasil tangkapan di fasilitas pesisir Indonesia',
      en: 'Manual catch sorting and inspection at Indonesian coastal handling facility',
    },
    primaryBtnLabel: {
      id: 'Lihat Produk',
      en: 'Explore Products',
    },
    primaryBtnUrl: '/produk',
    secondaryBtnLabel: {
      id: 'OPERASIONAL KAMI ↓',
      en: 'OUR OPERATIONS ↓',
    },
    secondaryBtnUrl: '#our-journey',
  },
  ourDifference: {
    enabled: true,
    eyebrow: {
      id: 'KEUNGGULAN KAMI',
      en: 'OUR DIFFERENCE',
    },
    title: {
      id: 'Pasokan Langsung. Lebih Ramping. Lebih Transparan.',
      en: 'Direct Supply. Fewer Layers. Greater Transparency.',
    },
    intro: {
      id: 'Pendekatan kami dirancang untuk mempermudah pengadaan hasil laut dengan menghubungkan pembeli langsung ke pasokan dan operasional kami.',
      en: 'Our approach is built around simplifying seafood procurement by connecting buyers directly with our supply and operations.',
    },
    items: [
      {
        id: 'diff-1',
        icon: 'handshake',
        title: { id: 'Pemasok Langsung', en: 'Direct Supplier' },
        desc: {
          id: 'Bekerja sama langsung dengan tim kami tanpa perantara marketplace pihak ketiga.',
          en: 'Work directly with our team without unnecessary marketplace intermediaries.',
        },
      },
      {
        id: 'diff-2',
        icon: 'warehouse',
        title: { id: 'Pasokan Berbasis Inventori', en: 'Inventory-Based Supply' },
        desc: {
          id: 'Ketahui ketersediaan produk dan informasi stok aktual sebelum mengambil keputusan pembelian.',
          en: 'Explore product availability and inventory information before making purchasing decisions.',
        },
      },
      {
        id: 'diff-3',
        icon: 'snowflake',
        title: { id: 'Manajemen Rantai Dingin', en: 'Cold Chain Management' },
        desc: {
          id: 'Menjaga kualitas produk melalui penanganan tepat, pembekuan standar, penyimpanan teratur, dan distribusi berpendingin.',
          en: 'Preserve product quality through appropriate handling, freezing, storage, and distribution.',
        },
      },
      {
        id: 'diff-4',
        icon: 'messages',
        title: { id: 'Transaksi Transparan', en: 'Transparent Transactions' },
        desc: {
          id: 'Berkomunikasi langsung, negosiasi ketentuan komersial, dan kelola pesanan melalui platform digital kami.',
          en: 'Communicate directly, negotiate commercial terms, and manage orders through our digital platform.',
        },
      },
    ],
  },
  featuredCatalog: {
    enabled: false,
    eyebrow: {
      id: 'KATALOG PRODUK',
      en: 'PRODUCT CATALOG',
    },
    title: {
      id: 'Stok Unggulan Siap Ekspor',
      en: 'Featured Export-Ready Stock',
    },
    intro: {
      id: 'Spesifikasi produk, MOQ, harga acuan, dan ketersediaan stok per gudang langsung dari sistem inventori kami.',
      en: 'Live product specifications, MOQ, reference pricing, and warehouse availability directly from our inventory.',
    },
    maxItems: 4,
    showWarehouses: true,
  },
  ourJourney: {
    enabled: true,
    eyebrow: {
      id: 'OPERASIONAL KAMI',
      en: 'OUR OPERATIONS',
    },
    title: {
      id: 'Setiap Produk Memiliki Perjalanan.',
      en: 'Every Product Has a Journey.',
    },
    intro: {
      id: 'Di balik setiap pengiriman terdapat rangkaian proses penting yang menghubungkan sumber daya laut Indonesia dengan pembeli di seluruh dunia.',
      en: "Behind every shipment is a series of essential processes, connecting Indonesia's marine resources with seafood buyers around the world.",
    },
    steps: [
      {
        id: 'step-1',
        num: '01',
        title: { id: 'Penangkapan & Pasokan', en: 'Fishing & Sourcing' },
        desc: {
          id: 'Memasok hasil laut melalui komunitas nelayan dan jaringan perikanan Indonesia.',
          en: "Sourcing seafood through Indonesia's fishing communities and supply networks.",
        },
        imageUrl: '/images/auth/sunrise-catch-fishing-deck.webp',
        imageAlt: {
          id: 'Nelayan Indonesia bekerja di atas kapal penangkap ikan tradisional',
          en: 'Indonesian fishermen working aboard a traditional fishing vessel',
        },
      },
      {
        id: 'step-2',
        num: '02',
        title: { id: 'Penyortiran & Pengolahan', en: 'Sorting & Processing' },
        desc: {
          id: 'Penimbangan teliti, penyortiran manual, grading mutu, dan penyiapan sesuai spesifikasi produk.',
          en: 'Careful weighing, manual sorting, grading, and preparation according to product specifications.',
        },
        imageUrl: '/images/auth/busy-fish-market-silver-catch.webp',
        imageAlt: {
          id: 'Pekerja menimbang, menyortir, dan melakukan grading mutu hasil laut secara manual',
          en: 'Workers manually weighing, sorting, and grading seafood catch',
        },
      },
      {
        id: 'step-3',
        num: '03',
        title: { id: 'Pembekuan & Cold Storage', en: 'Freezing & Cold Storage' },
        desc: {
          id: 'Penyimpanan terkontrol suhu untuk menjaga kondisi produk dan menjamin ketersediaan stok.',
          en: 'Temperature-controlled storage to maintain product condition and support inventory availability.',
        },
        imageUrl: '/images/auth/seafood-processing-in-action.webp',
        imageAlt: {
          id: 'Pekerja menata karton hasil laut beku di dalam gudang cold storage',
          en: 'Workers organizing frozen seafood cartons inside cold storage warehouse',
        },
      },
      {
        id: 'step-4',
        num: '04',
        title: { id: 'Ekspor & Distribusi', en: 'Export & Distribution' },
        desc: {
          id: 'Mengkoordinasikan penyiapan produk, dokumen ekspor, dan transportasi berpendingin ke pasar tujuan.',
          en: 'Coordinating product preparation, export documentation, and refrigerated transportation to destination markets.',
        },
        imageUrl: '/images/auth/seafood-team-loading-truck.webp',
        imageAlt: {
          id: 'Pekerja memuat karton hasil laut ke armada truk berpendingin',
          en: 'Workers loading seafood cartons into refrigerated transport',
        },
      },
    ],
  },
  visionMission: {
    enabled: true,
    visionEyebrow: { id: 'VISI KAMI', en: 'OUR VISION' },
    visionTitle: {
      id: 'Membawa Hasil Laut Indonesia ke Pasar Global.',
      en: 'Bringing Indonesian Seafood to the World.',
    },
    visionQuote: {
      id: 'Menjadi pemasok hasil laut Indonesia tepercaya yang diakui atas mutu produk, keandalan pasokan, dan perdagangan internasional yang transparan.',
      en: 'To become a trusted Indonesian seafood supplier, recognized for product quality, dependable supply, and transparent international trade.',
    },
    missionEyebrow: { id: 'MISI KAMI', en: 'OUR MISSION' },
    missions: [
      {
        id: 'm-1',
        text: {
          id: 'Menghubungkan sumber daya hasil laut Indonesia dengan kebutuhan pasar internasional.',
          en: 'Connect Indonesian seafood resources with international market demand.',
        },
      },
      {
        id: 'm-2',
        text: {
          id: 'Menjaga kualitas produk di seluruh rantai pasokan.',
          en: 'Maintain product quality throughout the supply chain.',
        },
      },
      {
        id: 'm-3',
        text: {
          id: 'Mempermudah pengadaan hasil laut B2B melalui teknologi digital.',
          en: 'Simplify B2B seafood procurement through digital technology.',
        },
      },
      {
        id: 'm-4',
        text: {
          id: 'Membangun kemitraan jangka panjang dengan pembeli dan mitra pasokan.',
          en: 'Build long-term relationships with buyers and supply partners.',
        },
      },
      {
        id: 'm-5',
        text: {
          id: 'Mendukung perdagangan hasil laut yang bertanggung jawab dan berkelanjutan.',
          en: 'Support responsible and sustainable seafood trade.',
        },
      },
    ],
  },
  digitalApproach: {
    enabled: true,
    eyebrow: { id: 'PENDEKATAN DIGITAL KAMI', en: 'OUR DIGITAL APPROACH' },
    title: {
      id: 'Industri Tradisional. Perdagangan Modern.',
      en: 'Traditional Industry. Modern Trading.',
    },
    bodies: [
      {
        id: 'Kami percaya pengadaan hasil laut seharusnya lebih sederhana, jelas, dan mudah diakses.',
        en: 'We believe seafood procurement should be simpler, clearer, and more accessible.',
      },
      {
        id: 'Platform digital kami menghubungkan pembeli langsung dengan spesifikasi produk, informasi stok, negosiasi harga, dan pelacakan pesanan.',
        en: 'Our digital platform connects buyers directly with product specifications, inventory information, price negotiations, and order management.',
      },
    ],
    cards: [
      {
        id: 'dig-1',
        icon: 'package',
        title: { id: 'Visibilitas Stok', en: 'Stock Visibility' },
        desc: {
          id: 'Telusuri spesifikasi produk dan ketersediaan stok nyata.',
          en: 'Browse product specifications and available inventory.',
        },
      },
      {
        id: 'dig-2',
        icon: 'messages',
        title: { id: 'Negosiasi Langsung', en: 'Direct Negotiation' },
        desc: {
          id: 'Diskusikan harga, volume, dan ketentuan komersial langsung dengan tim sales kami.',
          en: 'Discuss prices, volume, and commercial terms with our sales team.',
        },
      },
      {
        id: 'dig-3',
        icon: 'shield',
        title: { id: 'Faktur Digital', en: 'Digital Invoicing' },
        desc: {
          id: 'Akses faktur dan dokumen transaksi langsung melalui alur pembelian.',
          en: 'Access transaction invoices through the purchasing workflow.',
        },
      },
      {
        id: 'dig-4',
        icon: 'warehouse',
        title: { id: 'Pelacakan Pesanan', en: 'Order Tracking' },
        desc: {
          id: 'Pantau tahapan dan kemajuan pesanan Anda secara transparan.',
          en: 'Follow the progress of your orders.',
        },
      },
    ],
  },
  ourCommitment: {
    enabled: true,
    eyebrow: { id: 'KOMITMEN KAMI', en: 'OUR COMMITMENT' },
    title: {
      id: 'Dibangun di Atas Mutu, Keandalan, dan Kepercayaan.',
      en: 'Built on Quality, Reliability, and Trust.',
    },
    qualityLinkLabel: {
      id: 'Pelajari Standar Mutu & Sertifikasi',
      en: 'Explore Quality Standards & Certifications',
    },
    qualityLinkUrl: '/mutu',
    pillars: [
      {
        id: 'com-1',
        title: { id: 'Mutu Produk', en: 'Product Quality' },
        desc: {
          id: 'Pemilihan produk yang cermat, grading mutu, dan penanganan higienis sesuai spesifikasi yang disepakati.',
          en: 'Careful product selection, grading, and handling to meet agreed buyer specifications.',
        },
        imageUrl: '/images/hero-processing-room.webp',
        imageAlt: {
          id: 'Pemeriksaan mutu produk dan grading secara cermat',
          en: 'Product quality inspection and careful grading',
        },
      },
      {
        id: 'com-2',
        title: { id: 'Keandalan Pasokan', en: 'Supply Reliability' },
        desc: {
          id: 'Pasokan terkoordinasi, pengelolaan stok teratur, dan rantai dingin tanpa putus.',
          en: 'Coordinated sourcing, inventory management, and cold chain operations.',
        },
        imageUrl: '/images/warehouses/cold-storage-benoa.webp',
        imageAlt: {
          id: 'Fasilitas cold storage terkontrol suhu dan manajemen inventori',
          en: 'Temperature-controlled cold storage facilities and inventory management',
        },
      },
      {
        id: 'com-3',
        title: { id: 'Integritas Bisnis', en: 'Business Integrity' },
        desc: {
          id: 'Komunikasi terbuka, ketentuan komersial transparan, dan kemitraan bisnis jangka panjang.',
          en: 'Clear communication, transparent commercial terms, and long-term business relationships.',
        },
        imageUrl: '/images/auth/seafood-team-loading-truck.webp',
        imageAlt: {
          id: 'Staf operasional dan logistik mengkoordinasikan pesanan buyer',
          en: 'Operations and logistics staff coordinating order requirements',
        },
      },
    ],
  },
  contactCta: {
    enabled: true,
    eyebrow: { id: 'Minta Dokumen', en: 'Request Documents' },
    title: {
      id: 'Mari Bangun Rantai Pasok Hasil Laut yang Lebih Baik.',
      en: "Let's Build a Better Seafood Supply Chain.",
    },
    desc: {
      id: 'Mencari pemasok hasil laut beku Indonesia yang andal? Hubungi tim kami dan ketahui bagaimana kami dapat mendukung bisnis Anda.',
      en: 'Looking for a reliable Indonesian seafood supplier? Connect with our team and discover how we can support your business.',
    },
    primaryBtnLabel: { id: 'Lihat Produk', en: 'Explore Products' },
    primaryBtnUrl: '/produk',
    secondaryBtnLabel: { id: 'Hubungi Sales', en: 'Contact Sales' },
    secondaryBtnUrl: '/kontak',
    whatsappBtnLabel: {
      id: 'Tanya Langsung via WhatsApp',
      en: 'Direct WhatsApp Inquiry',
    },
    whatsappPrefill: {
      id: 'Halo FisheryTrade, saya tertarik untuk memesan hasil laut beku Indonesia untuk bisnis saya.',
      en: 'Hello FisheryTrade, I am interested in sourcing Indonesian frozen seafood for my business.',
    },
    showInquiryForm: true,
    inquiryTitle: {
      id: 'Formulir Permintaan Sales',
      en: 'Direct Sales Inquiry',
    },
    inquiryIntro: {
      id: 'Kirim spesifikasi kebutuhan Anda ke tim sales via WhatsApp atau email—tanpa perlu membuat akun terlebih dahulu.',
      en: 'Send structured requirements directly to our sales team via WhatsApp or email—no account required.',
    },
  },
};

export function normalizeSectionOrder(order: readonly LandingSectionKey[]): LandingSectionKey[] {
  const allowed = new Set<LandingSectionKey>(LANDING_SECTION_KEYS);
  const seen = new Set<LandingSectionKey>();
  const result: LandingSectionKey[] = [];

  for (const key of order) {
    if (allowed.has(key) && !seen.has(key)) {
      seen.add(key);
      result.push(key);
    }
  }

  for (const fallbackKey of LANDING_SECTION_KEYS) {
    if (!seen.has(fallbackKey)) {
      seen.add(fallbackKey);
      result.push(fallbackKey);
    }
  }

  return result;
}

export function normalizeLandingPageDocument(input: LandingPageDocument): LandingPageDocument {
  const maxActive = Math.max(1, Math.min(50, input.hero.maxActiveSlides || 5));
  let activeCount = 0;

  const slides: LandingHeroSlide[] = input.hero.slides.map((slide, idx) => {
    let isActive = slide.isActive;
    if (isActive) {
      if (activeCount < maxActive) {
        activeCount += 1;
      } else {
        isActive = false;
      }
    }
    return {
      id: slide.id,
      imageUrl: slide.imageUrl,
      altText: slide.altText || undefined,
      isActive,
      order: idx + 1,
    };
  });

  return {
    ...input,
    schemaVersion: 1,
    sectionsOrder: normalizeSectionOrder(input.sectionsOrder),
    announcement: {
      ...input.announcement,
      linkUrl: input.announcement.linkUrl ? sanitizeHref(input.announcement.linkUrl, '/produk') : '',
    },
    hero: {
      ...input.hero,
      primaryBtnUrl: sanitizeHref(input.hero.primaryBtnUrl, '/produk'),
      secondaryBtnUrl: sanitizeHref(input.hero.secondaryBtnUrl, '#contact-cta'),
      slideIntervalSec: Math.max(2, Math.min(30, input.hero.slideIntervalSec || 6)),
      maxActiveSlides: maxActive,
      slides,
    },
    whoWeAre: {
      ...input.whoWeAre,
      primaryBtnUrl: sanitizeHref(input.whoWeAre.primaryBtnUrl, '/produk'),
      secondaryBtnUrl: sanitizeHref(input.whoWeAre.secondaryBtnUrl, '#our-journey'),
    },
    featuredCatalog: {
      ...input.featuredCatalog,
      maxItems: Math.max(2, Math.min(8, input.featuredCatalog.maxItems || 4)),
    },
    ourCommitment: {
      ...input.ourCommitment,
      qualityLinkUrl: sanitizeHref(input.ourCommitment.qualityLinkUrl, '/mutu'),
    },
    contactCta: {
      ...input.contactCta,
      primaryBtnUrl: sanitizeHref(input.contactCta.primaryBtnUrl, '/produk'),
      secondaryBtnUrl: sanitizeHref(input.contactCta.secondaryBtnUrl, '/kontak'),
    },
  };
}

export function parseLandingPageDocument(raw: unknown): LandingPageDocument | null {
  if (!raw) return null;
  let candidate: unknown = raw;
  if (typeof raw === 'string') {
    try {
      candidate = JSON.parse(raw);
    } catch {
      return null;
    }
  }
  const parsed = landingPageDocumentSchema.safeParse(candidate);
  if (!parsed.success) return null;
  return normalizeLandingPageDocument(parsed.data);
}

/**
 * Menggabungkan pengaturan legacy CompanyHeroSetting/Slide ke dokumen default
 * ketika LandingPageConfig belum pernah disimpan di DB.
 */
export function buildDefaultLandingDocumentFromHero(
  heroSettings?: {
    titleId: string;
    titleEn: string;
    subtitleId: string;
    subtitleEn: string;
    showPrimaryBtn: boolean;
    primaryBtnLabelId: string;
    primaryBtnLabelEn: string;
    primaryBtnUrl: string;
    showSecondaryBtn: boolean;
    secondaryBtnLabelId: string;
    secondaryBtnLabelEn: string;
    secondaryBtnUrl: string;
    slideIntervalSec: number;
    maxActiveSlides: number;
  } | null,
  heroSlides?: LandingHeroSlide[]
): LandingPageDocument {
  const base = structuredClone(DEFAULT_LANDING_PAGE_DOCUMENT);

  if (heroSettings) {
    base.hero.title = {
      id: heroSettings.titleId || base.hero.title.id,
      en: heroSettings.titleEn || base.hero.title.en,
    };
    base.hero.subtitle = {
      id: heroSettings.subtitleId || base.hero.subtitle.id,
      en: heroSettings.subtitleEn || base.hero.subtitle.en,
    };
    base.hero.showPrimaryBtn = heroSettings.showPrimaryBtn;
    base.hero.primaryBtnLabel = {
      id: heroSettings.primaryBtnLabelId || base.hero.primaryBtnLabel.id,
      en: heroSettings.primaryBtnLabelEn || base.hero.primaryBtnLabel.en,
    };
    base.hero.primaryBtnUrl = sanitizeHref(heroSettings.primaryBtnUrl, '/produk');
    base.hero.showSecondaryBtn = heroSettings.showSecondaryBtn;
    base.hero.secondaryBtnLabel = {
      id: heroSettings.secondaryBtnLabelId || base.hero.secondaryBtnLabel.id,
      en: heroSettings.secondaryBtnLabelEn || base.hero.secondaryBtnLabel.en,
    };
    base.hero.secondaryBtnUrl = sanitizeHref(heroSettings.secondaryBtnUrl, '#contact-cta');
    base.hero.slideIntervalSec = heroSettings.slideIntervalSec;
    base.hero.maxActiveSlides = heroSettings.maxActiveSlides;
  }

  if (heroSlides && heroSlides.length > 0) {
    base.hero.slides = heroSlides.map((s, idx) => ({
      id: s.id,
      imageUrl: s.imageUrl,
      altText: s.altText,
      isActive: s.isActive,
      order: s.order ?? idx + 1,
    }));
  }

  return normalizeLandingPageDocument(base);
}

/**
 * Mengumpulkan seluruh URL media SeaweedFS (`/api/media/...`) yang direferensikan dokumen.
 */
export function collectLandingMediaUrls(doc: LandingPageDocument | null | undefined): Set<string> {
  const urls = new Set<string>();
  if (!doc) return urls;

  const candidates: Array<string | undefined> = [
    doc.seo.ogImageUrl,
    doc.hero.videoUrl,
    doc.hero.posterUrl,
    doc.whoWeAre.imageUrl,
    ...doc.hero.slides.map((s) => s.imageUrl),
    ...doc.ourJourney.steps.map((s) => s.imageUrl),
    ...doc.ourCommitment.pillars.map((p) => p.imageUrl),
  ];

  for (const url of candidates) {
    if (url && url.startsWith('/api/media/')) {
      urls.add(url);
    }
  }

  return urls;
}
