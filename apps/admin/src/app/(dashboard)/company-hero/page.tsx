import React from 'react';
import type { Metadata } from 'next';
import { api } from '@/trpc/server';
import { CompanyHeroAdminClient } from './CompanyHeroAdminClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Hero Perusahaan | Admin FisheryTrade',
  description: 'Atur konten, tombol, foto latar, dan pratinjau halaman profil perusahaan sebelum diterbitkan.',
};

export default async function CompanyHeroAdminPage() {
  let data = await api.companyHero.getAdmin();

  if (data.published.slides.length === 0 && !data.draft) {
    try {
      await api.companyHero.addSlide({
        imageUrl: '/videos/hero-poster.jpg',
        altText: 'Perairan Indonesia dan kapal nelayan FisheryTrade',
        isActive: true,
        order: 1,
      });
      data = await api.companyHero.getAdmin();
    } catch (err) {
      console.error('Could not auto-seed default company hero slide:', err);
    }
  }

  const webBaseUrl =
    process.env.NEXT_PUBLIC_WEB_URL?.trim().replace(/\/+$/, '') || 'http://localhost:4001';

  return (
    <CompanyHeroAdminClient
      initialData={data}
      webBaseUrl={webBaseUrl}
    />
  );
}
