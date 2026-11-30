import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { ChevronRightIcon } from '@fisherytrade/ui/icons';
import { alternates, asLocale, href } from '../../../lib/site';
import { getProducts, getWarehouses } from '../../../server/catalog';
import { getLandingPage } from '../../../server/landing-page';
import { LandingPageView, type LandingPageLabels } from '../../../components/LandingPageView';
import { LandingPagePreviewBridge } from '../../../components/LandingPagePreviewBridge';
import { ProductCard } from '../../../components/ProductCard';
import { WarehouseCard } from '../../../components/WarehouseCard';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const loc = asLocale(locale);
  const [t, landing] = await Promise.all([
    getTranslations({ locale: loc, namespace: 'Company' }),
    getLandingPage(),
  ]);
  const seo = landing.document.seo;
  const title = (loc === 'en' ? seo.title.en : seo.title.id) || t('metaTitle');
  const description = (loc === 'en' ? seo.description.en : seo.description.id) || t('metaDescription');
  return {
    title,
    description,
    alternates: alternates(locale, '/perusahaan'),
    openGraph: seo.ogImageUrl ? { images: [seo.ogImageUrl] } : undefined,
  };
}

export default async function AboutUsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ preview?: string; token?: string }>;
}) {
  const [{ locale }, { preview, token }] = await Promise.all([params, searchParams]);
  const loc = asLocale(locale);
  const isEn = loc === 'en';
  const isPreview = preview === '1' || preview === 'draft';

  const [t, productsRes, warehousesRes, landing] = await Promise.all([
    getTranslations({ locale: loc, namespace: 'Company' }),
    getProducts(),
    getWarehouses(),
    getLandingPage({ preview, token }),
  ]);

  const doc = landing.document;
  const products = productsRes.data;
  const warehouses = warehousesRes.data;
  const countsReady =
    productsRes.ok && warehousesRes.ok && warehouses.length > 0 && products.length > 0;
  const productSuggestions = products.map((p) => (isEn ? p.nameEn : p.nameId));

  const featuredProducts = [...products]
    .sort((a, b) => b.totalStockKg - a.totalStockKg)
    .slice(0, doc.featuredCatalog.maxItems);

  const featuredCatalogProductsSlot =
    featuredProducts.length > 0 ? (
      <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {featuredProducts.map((p) => (
          <ProductCard key={p.id} product={p} locale={loc} />
        ))}
      </div>
    ) : null;

  const featuredCatalogWarehousesSlot =
    warehouses.length > 0 ? (
      <div className="mt-12 pt-10 border-t border-slate-200">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <h3 className="text-lg font-bold text-brand-navy">{t('warehousesTitle')}</h3>
          <Link
            href={href(loc, '/gudang')}
            className="inline-flex items-center gap-1 text-sm font-semibold text-ocean-700 hover:text-ocean-800"
          >
            <span>{t('warehousesAll')}</span>
            <ChevronRightIcon size={14} aria-hidden="true" />
          </Link>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {warehouses.slice(0, 4).map((w) => (
            <WarehouseCard key={w.id} warehouse={w} products={products} locale={loc} />
          ))}
        </div>
      </div>
    ) : null;

  const labels: LandingPageLabels = {
    catalogAll: t('catalogAll'),
    ctaWhatsappMessage: t('ctaWhatsappMessage'),
    legalNameLabel: t('legalNameLabel'),
    addressLabel: t('addressLabel'),
    emailLabel: t('emailLabel'),
    inquiryTitle: t('inquiryTitle'),
    inquiryIntro: t('inquiryIntro'),
    inquiryCompany: t('inquiryCompany'),
    inquiryCompanyPlaceholder: t('inquiryCompanyPlaceholder'),
    inquiryEmail: t('inquiryEmail'),
    inquiryEmailPlaceholder: t('inquiryEmailPlaceholder'),
    inquiryCountry: t('inquiryCountry'),
    inquiryCountryPlaceholder: t('inquiryCountryPlaceholder'),
    inquiryProduct: t('inquiryProduct'),
    inquiryProductPlaceholder: t('inquiryProductPlaceholder'),
    inquiryGrade: t('inquiryGrade'),
    inquiryGradePlaceholder: t('inquiryGradePlaceholder'),
    inquiryVolume: t('inquiryVolume'),
    inquiryVolumePlaceholder: t('inquiryVolumePlaceholder'),
    inquiryMessage: t('inquiryMessage'),
    inquiryMessagePlaceholder: t('inquiryMessagePlaceholder'),
    inquirySendWhatsapp: t('inquirySendWhatsapp'),
    inquirySendEmail: t('inquirySendEmail'),
    inquiryRegister: t('inquiryRegister'),
    inquiryErrRequired: t('inquiryErrRequired'),
    inquiryErrEmail: t('inquiryErrEmail'),
    inquiryErrVolume: t('inquiryErrVolume'),
  };

  const viewProps = {
    locale: loc,
    isPreview,
    doc,
    profile: landing.siteProfile,
    countsReady,
    warehousesCount: warehouses.length,
    productsCount: products.length,
    productSuggestions,
    labels,
    featuredCatalogProductsSlot,
    featuredCatalogWarehousesSlot,
  };

  if (isPreview) {
    return <LandingPagePreviewBridge {...viewProps} />;
  }

  return <LandingPageView {...viewProps} />;
}
