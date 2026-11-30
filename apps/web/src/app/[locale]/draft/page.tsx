import React from 'react';
import type { Metadata } from 'next';
import { asLocale, site } from '../../../lib/site';
import { getCompanyHero } from '../../../server/company-hero';
import { DraftView } from './DraftView';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const loc = asLocale(locale);
  const isEn = loc === 'en';

  return {
    title: isEn ? 'Draft Purchase Order · FisheryTrade' : 'Draft Penawaran Pesanan · FisheryTrade',
    description: isEn
      ? 'Review your selected commodities, determine volume requirements, and send instant quotation requests to FisheryTrade WhatsApp sales.'
      : 'Tinjau daftar komoditas perikanan, tentukan tonase volume, dan kirim permintaan penawaran resmi langsung ke WhatsApp sales FisheryTrade.',
  };
}

export default async function DraftPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const loc = asLocale(locale);
  const heroData = await getCompanyHero();
  const waNumber = heroData.settings.whatsappNumber || site.whatsapp;

  return <DraftView locale={loc} whatsappNumber={waNumber} />;
}
