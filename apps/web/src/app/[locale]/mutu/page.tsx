import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { FileTextIcon, ShieldCheckIcon } from '@fisherytrade/ui/icons';
import { alternates, asLocale, href } from '../../../lib/site';
import { formatDate } from '../../../lib/format';
import { verifiedCertifications } from '../../../content/certifications';
import { Breadcrumbs } from '../../../components/Breadcrumbs';
import { Container, PageHeader, SectionTitle } from '../../../components/PageShell';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale: asLocale(locale), namespace: 'Meta' });
  return { title: t('qualityTitle'), description: t('qualityDescription'), alternates: alternates(locale, '/mutu') };
}

export default async function QualityPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const loc = asLocale(locale);
  const t = await getTranslations({ locale: loc, namespace: 'Quality' });
  const tc = await getTranslations({ locale: loc, namespace: 'Common' });
  const docs = t.raw('docs') as Array<{ name: string; desc: string }>;
  const certs = verifiedCertifications();

  return (
    <>
      <PageHeader title={t('title')} intro={t('intro')}>
        <Breadcrumbs
          items={[
            { label: tc('home'), href: href(loc) },
            { label: t('title'), href: href(loc, '/mutu') },
          ]}
        />
      </PageHeader>
      <Container className="space-y-12 py-10">
        <section aria-labelledby="sertifikat">
          <SectionTitle id="sertifikat" title={t('certTitle')} />
          {certs.length > 0 ? (
            <ul className="mt-4 grid gap-4 md:grid-cols-2">
              {certs.map((c) => (
                <li key={c.number} className="flex gap-3 rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                  <ShieldCheckIcon size={22} aria-hidden="true" className="mt-0.5 shrink-0 text-emerald-700" />
                  <div>
                    <h3 className="font-semibold text-slate-900">{c.name}</h3>
                    <dl className="mt-1 text-sm text-slate-600">
                      <div>
                        <dt className="inline">{t('certIssuer')}: </dt>
                        <dd className="inline">{c.issuer}</dd>
                      </div>
                      <div>
                        <dt className="inline">{t('certNumber')}: </dt>
                        <dd className="inline font-mono">{c.number}</dd>
                      </div>
                      {c.validUntil && (
                        <div className="text-xs text-slate-500">{t('certValid', { date: formatDate(c.validUntil, loc) })}</div>
                      )}
                    </dl>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-4 flex items-start gap-4 rounded-xl border border-slate-200 bg-slate-50/80 p-5 sm:p-6">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-ocean-700 shadow-xs">
                <ShieldCheckIcon size={22} aria-hidden="true" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-slate-900">{t('certEmptyTitle')}</h3>
                <p className="mt-1 max-w-[65ch] text-sm leading-6 text-slate-600">{t('certEmpty')}</p>
                <div className="mt-3">
                  <Link
                    href={href(loc, '/kontak')}
                    className="inline-flex min-h-11 sm:min-h-8 items-center text-sm font-semibold text-ocean-700 hover:text-ocean-800 underline underline-offset-4"
                  >
                    {t('ctaContact')} &rarr;
                  </Link>
                </div>
              </div>
            </div>
          )}
        </section>

        <section aria-labelledby="dokumen">
          <SectionTitle id="dokumen" title={t('docsTitle')} intro={t('docsIntro')} />
          <dl className="mt-6 grid gap-4 md:grid-cols-2">
            {docs.map((d) => (
              <div
                key={d.name}
                className="group flex gap-4 rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600 group-hover:bg-ocean-50 group-hover:text-ocean-700 transition-colors">
                  <FileTextIcon size={18} aria-hidden="true" />
                </div>
                <div>
                  <dt className="font-semibold text-slate-900">{d.name}</dt>
                  <dd className="mt-1 text-sm leading-6 text-slate-600">{d.desc}</dd>
                </div>
              </div>
            ))}
          </dl>
        </section>

        <section aria-label={t('ctaTitle')} className="pt-2">
          <div className="rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-50 to-white p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6 shadow-xs">
            <div className="max-w-xl">
              <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">{t('ctaTitle')}</h2>
              <p className="mt-2 text-sm leading-6 text-slate-600 max-w-[60ch]">{t('ctaText')}</p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link
                href={href(loc, '/produk')}
                className="inline-flex min-h-11 items-center justify-center rounded-md bg-ocean-600 px-5 text-sm font-semibold text-white shadow-xs hover:bg-ocean-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ocean-500 focus-visible:ring-offset-2"
              >
                {t('ctaCatalog')}
              </Link>
              <Link
                href={href(loc, '/kontak')}
                className="inline-flex min-h-11 items-center justify-center rounded-md border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2"
              >
                {t('ctaContact')}
              </Link>
            </div>
          </div>
        </section>
      </Container>
    </>
  );
}
