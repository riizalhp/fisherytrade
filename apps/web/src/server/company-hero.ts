import 'server-only';
import { cache } from 'react';
import { api } from '../trpc/server';
import type { CompanyHeroData, CompanyHeroSettings } from '@fisherytrade/api';

const FALLBACK_SETTINGS: CompanyHeroSettings = {
  id: 'default',
  titleId: 'Hasil laut beku Indonesia, dikirim langsung dari cold storage kami',
  titleEn: 'Frozen Indonesian seafood, shipped directly from our own cold storage',
  subtitleId:
    'FisheryTrade membeli, membekukan, menyimpan, dan mengirim sendiri produk yang dijual. Satu penjual, stok milik sendiri, satu rantai pengawasan dari pendaratan sampai pelabuhan ekspor.',
  subtitleEn:
    'FisheryTrade buys, freezes, stores, and ships the seafood it sells. One seller, own stock, one chain of custody from landing to export port.',
  showPrimaryBtn: true,
  primaryBtnLabelId: 'Lihat katalog',
  primaryBtnLabelEn: 'Browse the catalog',
  primaryBtnUrl: '/produk',
  showSecondaryBtn: true,
  secondaryBtnLabelId: 'Daftar sebagai buyer',
  secondaryBtnLabelEn: 'Register as a buyer',
  secondaryBtnUrl: '/daftar',
  slideIntervalSec: 6,
  maxActiveSlides: 5,
  whatsappNumber: '6282241114959',
  updatedAt: new Date(0).toISOString(),
};

export const getCompanyHero = cache(
  async (options?: { preview?: boolean }): Promise<CompanyHeroData> => {
    try {
      return options?.preview
        ? await api.companyHero.getPreview()
        : await api.companyHero.get();
    } catch (err) {
      console.error('Gagal memuat pengaturan hero perusahaan:', err);
      return {
        settings: FALLBACK_SETTINGS,
        slides: [],
      };
    }
  }
);
