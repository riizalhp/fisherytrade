import 'server-only';
import { cache } from 'react';
import { api } from '../trpc/server';
import type { CompanyHeroData, CompanyHeroSettings } from '@fisherytrade/api';

const FALLBACK_SETTINGS: CompanyHeroSettings = {
  id: 'default',
  titleId: 'Hasil Laut Beku Indonesia. Langsung dari Cold Storage Kami.',
  titleEn: 'Indonesian Seafood. Direct from Our Cold Storage.',
  subtitleId:
    'Telusuri katalog hasil laut beku kami dan terhubung langsung dengan tim sales untuk kebutuhan grosir maupun ekspor.',
  subtitleEn:
    'Explore our frozen seafood products and connect directly with our sales team for your wholesale and export requirements.',
  showPrimaryBtn: true,
  primaryBtnLabelId: 'Lihat Produk',
  primaryBtnLabelEn: 'Explore Products',
  primaryBtnUrl: '/produk',
  showSecondaryBtn: true,
  secondaryBtnLabelId: 'Hubungi Sales',
  secondaryBtnLabelEn: 'Contact Sales',
  secondaryBtnUrl: '#inquiry',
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
