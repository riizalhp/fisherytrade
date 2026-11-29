import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { alternates, asLocale, href, site } from '../../../lib/site';
import { Breadcrumbs } from '../../../components/Breadcrumbs';
import { Container, PageHeader } from '../../../components/PageShell';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale: asLocale(locale), namespace: 'Meta' });
  return { title: t('contactTitle'), description: t('contactDescription'), alternates: alternates(locale, '/kontak') };
}

export default async function ContactPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const loc = asLocale(locale);
  const t = await getTranslations({ locale: loc, namespace: 'Contact' });
  const tc = await getTranslations({ locale: loc, namespace: 'Common' });

  // Hanya kontak yang diisi di environment yang ditampilkan.
  const rows = [
    site.email && { label: t('email'), value: <a href={`mailto:${site.email}`} className="text-ocean-700 underline underline-offset-4">{site.email}</a> },
    site.phone && { label: t('phone'), value: <a href={`tel:${site.phone.replace(/\s/g, '')}`} className="text-ocean-700 underline underline-offset-4">{site.phone}</a> },
    site.address && { label: t('address'), value: site.address },
    site.linkedin && { label: t('linkedin'), value: <a href={site.linkedin} rel="noopener noreferrer" target="_blank" className="text-ocean-700 underline underline-offset-4">{site.linkedin}</a> },
  ].filter(Boolean) as Array<{ label: string; value: React.ReactNode }>;

  return (
    <>
      <PageHeader title={t('title')} intro={t('intro')}>
        <Breadcrumbs
          items={[
            { label: tc('home'), href: href(loc) },
            { label: t('title'), href: href(loc, '/kontak') },
          ]}
        />
      </PageHeader>
      <Container className="grid gap-6 py-10 md:grid-cols-2">
        <div className="rounded-xl border border-slate-200 p-5">
          <h2 className="text-lg font-semibold text-slate-900">{t('chatTitle')}</h2>
          <p className="mt-1 text-base text-slate-600">{t('chatText')}</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link href={href(loc, '/daftar')} className="inline-flex min-h-11 items-center rounded-md bg-ocean-600 px-4 text-sm font-semibold text-white hover:bg-ocean-700">
              {tc('registerBuyer')}
            </Link>
            <Link href={href(loc, '/produk')} className="inline-flex min-h-11 items-center px-2 text-sm font-semibold text-ocean-700 underline underline-offset-4">
              {tc('viewAll')}
            </Link>
          </div>
        </div>
        {rows.length > 0 && (
          <dl className="space-y-4 rounded-xl border border-slate-200 p-5 text-base">
            {rows.map((r) => (
              <div key={r.label}>
                <dt className="text-sm text-slate-500">{r.label}</dt>
                <dd className="mt-0.5 break-words text-slate-900">{r.value}</dd>
              </div>
            ))}
          </dl>
        )}
      </Container>
    </>
  );
}
