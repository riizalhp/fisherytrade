import React from 'react';
import { isSeaweedEnabled } from '@fisherytrade/api';
import { api } from '@/trpc/server';
import { BannersAdminClient } from './BannersAdminClient';
import type { Metadata } from 'next';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Banner & Gambar Hero | Admin FisheryTrade',
  description: 'Upload gambar banner utama, sesuaikan crop 16:9, dan pratinjau sebelum tayang di beranda.',
};

export default async function BannersAdminPage() {
  let banners: any[] = [];
  const defaultImageUrl = isSeaweedEnabled()
    ? '/api/media/banners/banner-hero-16-9.webp'
    : '/images/banner-hero-16-9.webp';

  try {
    banners = await api.banner.list();
  } catch (err) {
    console.error('Error fetching banners in admin:', err);
  }

  // Jika database belum memiliki banner sama sekali, otomatis daftarkan banner hero default pertama
  if (banners.length === 0) {
    try {
      const defaultBanner = await api.banner.create({
        titleId: 'Hasil Laut Beku Berkualitas Ekspor',
        titleEn: 'Export Quality Frozen Seafood',
        imageUrl: defaultImageUrl,
        targetUrl: '',
        isActive: true,
        order: 1,
      });
      banners = [defaultBanner];
    } catch (e) {
      console.error('Could not auto-seed default hero banner:', e);
    }
  }

  return (
    <BannersAdminClient
      initialBanners={banners}
      initialImageUrl={defaultImageUrl}
    />
  );
}
