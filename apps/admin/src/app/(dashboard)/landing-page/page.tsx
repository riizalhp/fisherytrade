import React from 'react';
import type { Metadata } from 'next';
import { api } from '@/trpc/server';
import { LandingPageStudioClient } from './LandingPageStudioClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Landing Page Studio | Admin FisheryTrade',
  description: 'Kelola urutan section, teks, foto, SEO, dan kontak halaman perusahaan.',
};

export default async function LandingPageAdminPage() {
  const initialData = await api.landingPage.getAdmin();
  const webBaseUrl =
    process.env.NEXT_PUBLIC_WEB_URL?.trim().replace(/\/+$/, '') || 'http://localhost:4001';

  return <LandingPageStudioClient initialData={initialData} webBaseUrl={webBaseUrl} />;
}
