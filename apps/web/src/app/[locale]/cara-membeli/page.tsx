import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { CheckIcon } from '@fisherytrade/ui/icons';
import { alternates, asLocale, href } from '../../../lib/site';
import { getProducts, getWarehouses } from '../../../server/catalog';
import { buildFaq } from '../../../server/faq';
import { Breadcrumbs } from '../../../components/Breadcrumbs';
import { FaqList } from '../../../components/FaqList';
import { Container, PageHeader, SectionTitle } from '../../../components/PageShell';

export const revalidate = 3600;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale: asLocale(locale), namespace: 'Meta' });
  return { title: t('howToBuyTitle'), description: t('howToBuyDescription'), alternates: alternates(locale, '/cara-membeli') };
}

export default async function HowToBuyPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const loc = asLocale(locale);
  const t = await getTranslations({ locale: loc, namespace: 'HowToBuy' });
  const ts = await getTranslations({ locale: loc, namespace: 'Steps' });
  const tc = await getTranslations({ locale: loc, namespace: 'Common' });
  const steps = ts.raw('full') as Array<{ title: string; desc: string }>;
  const keys = t.raw('keys') as string[];

  const [products, warehouses] = await Promise.all([getProducts(), getWarehouses()]);
  const faq = await buildFaq(loc, ['price', 'pay', 'stock', 'docs'], { products: products.data, warehouses: warehouses.data });

  return (
    <>
      <PageHeader title={t('title')} intro={t('intro')}>
        <Breadcrumbs
          items={[
            { label: tc('home'), href: href(loc) },
            { label: t('title'), href: href(loc, '/cara-membeli') },
          ]}
        />
      </PageHeader>
      <Container className="grid gap-10 py-10 lg:grid-cols-12">
        <ol className="space-y-4 lg:col-span-7">
          {steps.map((s, i) => {
            const isKeyStep = i === 2 || i === 5;
            return (
              <li
                key={s.title}
                className={`flex gap-4 rounded-xl border p-5 transition-shadow shadow-sm ${
                  isKeyStep
                    ? 'border-ocean-300 bg-ocean-50/40 ring-1 ring-ocean-200'
                    : 'border-slate-200 bg-white'
                }`}
              >
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold tabular-nums shadow-sm ${
                    isKeyStep
                      ? 'bg-ocean-600 text-white'
                      : 'bg-ocean-50 text-ocean-900 border border-ocean-100'
                  }`}
                >
                  {i + 1}
                </span>
                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-semibold text-brand-navy text-balance">{s.title}</h2>
                    {isKeyStep && (
                      <span className="rounded-full bg-ocean-100 px-2.5 py-0.5 text-xs font-semibold text-ocean-800">
                        {t('keyStep')}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-base leading-6 text-brand-mutedText text-pretty">{s.desc}</p>
                </div>
              </li>
            );
          })}
        </ol>
        <aside className="space-y-6 lg:col-span-5 lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 p-5 shadow-sm">
            <h2 className="text-lg font-semibold text-emerald-950 text-balance">{t('keyTitle')}</h2>
            <ul className="mt-3 space-y-2.5">
              {keys.map((k) => (
                <li key={k} className="flex gap-2.5 text-sm leading-6 text-emerald-950 text-pretty">
                  <CheckIcon size={18} aria-hidden="true" className="mt-0.5 shrink-0 text-emerald-700" />
                  <span>{k}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-lg font-semibold text-brand-navy text-balance">{t('ctaTitle')}</h2>
            <p className="mt-1 text-sm text-brand-mutedText text-pretty">{t('ctaText')}</p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link
                href={href(loc, '/produk')}
                className="inline-flex min-h-11 items-center justify-center rounded-md bg-ocean-600 px-4 text-sm font-semibold text-white shadow-sm transition-all duration-150 hover:bg-ocean-700 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ocean-500 focus-visible:ring-offset-2"
              >
                {t('ctaCatalog')}
              </Link>
              <Link
                href={href(loc, '/daftar')}
                className="inline-flex min-h-11 items-center justify-center rounded-md px-3 text-sm font-semibold text-ocean-700 underline underline-offset-4 transition-colors hover:text-ocean-900 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ocean-500 focus-visible:ring-offset-2"
              >
                {tc('registerBuyer')}
              </Link>
            </div>
          </div>
        </aside>
      </Container>
      <Container className="pb-12">
        <SectionTitle title={tc('faqTitle')} />
        <div className="mt-4 max-w-3xl">
          <FaqList items={faq} />
        </div>
      </Container>
    </>
  );
}
