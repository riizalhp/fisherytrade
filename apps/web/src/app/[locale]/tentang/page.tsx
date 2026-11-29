import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { alternates, asLocale, href, site } from '../../../lib/site';
import { getProducts, getWarehouses } from '../../../server/catalog';
import { Breadcrumbs } from '../../../components/Breadcrumbs';
import { Container, PageHeader, SectionTitle } from '../../../components/PageShell';
import { CheckIcon, ChevronRightIcon, PackageIcon, WarehouseIcon } from '@fisherytrade/ui/icons';

export const revalidate = 3600;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale: asLocale(locale), namespace: 'Meta' });
  return { title: t('aboutTitle'), description: t('aboutDescription'), alternates: alternates(locale, '/tentang') };
}

export default async function AboutPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const loc = asLocale(locale);
  const t = await getTranslations({ locale: loc, namespace: 'About' });
  const tc = await getTranslations({ locale: loc, namespace: 'Common' });
  const tn = await getTranslations({ locale: loc, namespace: 'Nav' });
  const how = t.raw('how') as string[];

  const [products, warehouses] = await Promise.all([getProducts(), getWarehouses()]);
  const hasCounts = products.ok && warehouses.ok && products.data.length > 0;

  return (
    <>
      <PageHeader title={t('title')} intro={t('p1')}>
        <Breadcrumbs
          items={[
            { label: tc('home'), href: href(loc) },
            { label: t('title'), href: href(loc, '/tentang') },
          ]}
        />
      </PageHeader>
      <Container className="grid gap-10 py-10 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <p className="max-w-[65ch] text-base leading-7 text-brand-mutedText text-pretty">{t('p2')}</p>
          {hasCounts && (
            <p className="max-w-[65ch] text-base leading-7 text-brand-mutedText text-pretty">
              {t('p3', {
                products: tc('productCount', { count: products.data.length }),
                warehouses: tc('warehouseCount', { count: warehouses.data.length }),
              })}
            </p>
          )}

          <div className="space-y-4 pt-2">
            <SectionTitle title={t('howTitle')} />
            <ul className="space-y-3 text-base leading-7 text-slate-700">
              {how.map((h) => (
                <li key={h} className="flex items-start gap-3 text-pretty">
                  <span className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-ocean-100 text-ocean-700">
                    <CheckIcon size={12} className="stroke-[3]" aria-hidden="true" />
                  </span>
                  <span>{h}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Primary Action Button */}
          <div className="pt-2 flex flex-wrap items-center gap-3">
            <Link
              href={href(loc, '/produk')}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-brand-teal px-6 py-2.5 text-sm font-semibold text-white shadow-xs transition-all hover:bg-ocean-700 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ocean-600 focus-visible:ring-offset-2"
            >
              {t('exploreCatalog')}
              <ChevronRightIcon size={16} aria-hidden="true" />
            </Link>
            <Link
              href={href(loc, '/kontak')}
              className="inline-flex min-h-11 items-center justify-center rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 shadow-xs transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ocean-600 focus-visible:ring-offset-2"
            >
              {tn('contact')}
            </Link>
          </div>

          {/* Touch-Friendly Operational Workflow Chips (Min-H 44px) */}
          <div className="border-t border-slate-200 pt-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
              {t('processNavigation')}
            </p>
            <div className="flex flex-wrap gap-2.5">
              <Link
                href={href(loc, '/cara-membeli')}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-ocean-700 shadow-xs transition-colors hover:border-ocean-300 hover:bg-ocean-50/50 hover:text-ocean-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ocean-600"
              >
                {tn('howToBuy')}
                <span aria-hidden="true" className="text-ocean-400">→</span>
              </Link>
              <Link
                href={href(loc, '/gudang')}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-ocean-700 shadow-xs transition-colors hover:border-ocean-300 hover:bg-ocean-50/50 hover:text-ocean-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ocean-600"
              >
                {tn('warehouses')}
                <span aria-hidden="true" className="text-ocean-400">→</span>
              </Link>
              <Link
                href={href(loc, '/mutu')}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-ocean-700 shadow-xs transition-colors hover:border-ocean-300 hover:bg-ocean-50/50 hover:text-ocean-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ocean-600"
              >
                {tn('quality')}
                <span aria-hidden="true" className="text-ocean-400">→</span>
              </Link>
            </div>
          </div>
        </div>

        {/* Aside / Operational Credibility Card (Always Balanced on Desktop) */}
        <aside className="lg:col-span-5 space-y-6">
          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-6 shadow-xs">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-ocean-100 text-ocean-700">
                <PackageIcon size={18} aria-hidden="true" />
              </span>
              <h2 className="text-base font-bold text-brand-navy">{t('operationsTitle')}</h2>
            </div>
            <p className="mt-3 text-sm leading-6 text-brand-mutedText text-pretty">
              {t('operationsDesc')}
            </p>

            <div className="mt-5 space-y-3 border-t border-slate-200/80 pt-4 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">{t('singleSellerBadge')}</span>
                <span className="font-semibold text-emerald-700 flex items-center gap-1">
                  <CheckIcon size={14} className="stroke-[3]" aria-hidden="true" />
                  100% Direct
                </span>
              </div>
              {hasCounts && (
                <>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">{tc('productCount', { count: products.data.length })}</span>
                    <span className="font-medium text-slate-900 flex items-center gap-1">
                      <PackageIcon size={14} className="text-slate-400" aria-hidden="true" />
                      {products.data.length} SKU
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">{tc('warehouseCount', { count: warehouses.data.length })}</span>
                    <span className="font-medium text-slate-900 flex items-center gap-1">
                      <WarehouseIcon size={14} className="text-slate-400" aria-hidden="true" />
                      {warehouses.data.length} Hub
                    </span>
                  </div>
                </>
              )}
            </div>

            {(site.legalName || site.address) && (
              <div className="mt-5 border-t border-slate-200/80 pt-4">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">{t('companyTitle')}</h3>
                <dl className="mt-2.5 space-y-2 text-sm">
                  {site.legalName && (
                    <div>
                      <dt className="text-slate-500">{t('legalName')}</dt>
                      <dd className="font-medium text-slate-900">{site.legalName}</dd>
                    </div>
                  )}
                  {site.address && (
                    <div>
                      <dt className="text-slate-500">{t('address')}</dt>
                      <dd className="text-slate-900">{site.address}</dd>
                    </div>
                  )}
                </dl>
              </div>
            )}
          </div>
        </aside>
      </Container>
    </>
  );
}
