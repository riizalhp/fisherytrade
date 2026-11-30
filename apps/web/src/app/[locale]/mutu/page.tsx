import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import {
  ChevronRightIcon,
  FileTextIcon,
  ShieldCheckIcon,
  SnowflakeIcon,
  SearchIcon,
  CheckIcon,
} from '@fisherytrade/ui/icons';
import { alternates, asLocale, href, site } from '../../../lib/site';
import { formatDate } from '../../../lib/format';
import {
  COMPANY_LEGALITY_OVERRIDES,
  verifiedCertifications,
} from '../../../content/certifications';
import { getProducts } from '../../../server/catalog';
import { Breadcrumbs } from '../../../components/Breadcrumbs';
import { FaqList } from '../../../components/FaqList';
import { Container } from '../../../components/PageShell';
import { QualityDocSelectButton } from '../../../components/QualityDocSelectButton';
import {
  QualityDocumentRequestForm,
  type QualityDocOption,
} from '../../../components/QualityDocumentRequestForm';

export const dynamic = 'force-dynamic';

function FileCheckOutlineIcon({
  className = '',
  size = 20,
}: {
  className?: string;
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />
      <path d="M14 2v4a2 2 0 0 0 2 2h4" />
      <path d="m9 15 2 2 4-4" />
    </svg>
  );
}

function ClipboardListOutlineIcon({
  className = '',
  size = 20,
}: {
  className?: string;
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect width="8" height="4" x="8" y="2" rx="1" ry="1" />
      <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
      <path d="M12 11h4" />
      <path d="M12 16h4" />
      <path d="M8 11h.01" />
      <path d="M8 16h.01" />
    </svg>
  );
}

function TagBatchOutlineIcon({
  className = '',
  size = 20,
}: {
  className?: string;
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z" />
      <circle cx="7.5" cy="7.5" r=".5" fill="currentColor" />
    </svg>
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const loc = asLocale(locale);
  const [tm, tq] = await Promise.all([
    getTranslations({ locale: loc, namespace: 'Meta' }),
    getTranslations({ locale: loc, namespace: 'Quality' }),
  ]);

  return {
    title: tm('qualityTitle'),
    description: tm('qualityDescription'),
    alternates: alternates(locale, '/mutu'),
    openGraph: {
      title: tq('ogTitle'),
      description: tq('ogDescription'),
      images: ['/images/hero-processing-room.webp'],
    },
  };
}

export default async function QualityPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const loc = asLocale(locale);
  const isEn = loc === 'en';

  const [t, tc, productsRes] = await Promise.all([
    getTranslations({ locale: loc, namespace: 'Quality' }),
    getTranslations({ locale: loc, namespace: 'Common' }),
    getProducts(),
  ]);

  const certs = verifiedCertifications();
  const productSuggestions = productsRes.data.map((p) => (isEn ? p.nameEn : p.nameId));

  const commitPrinciples = t.raw('commitPrinciples') as Array<{
    key: string;
    title: string;
    desc: string;
  }>;

  const processStepsRaw = t.raw('processSteps') as Array<{
    num: string;
    title: string;
    desc: string;
    alt: string;
  }>;

  const processImages = [
    '/images/auth/sunrise-catch-fishing-deck.webp',
    '/images/auth/busy-fish-market-silver-catch.webp',
    '/images/warehouses/cold-storage-benoa.webp',
    '/images/hero-processing-room.webp',
    '/images/auth/seafood-team-loading-truck.webp',
  ];

  const processSteps = processStepsRaw.map((step, i) => ({
    ...step,
    image: processImages[i] ?? '/images/hero-processing-room.webp',
  }));

  const standards = t.raw('standards') as Array<{
    code: string;
    name: string;
    desc: string;
  }>;

  const exportDocs = t.raw('docs') as Array<{
    key: string;
    name: string;
    desc: string;
  }>;

  const traceAreas = t.raw('traceAreas') as string[];
  const formDocOptions = t.raw('formDocOptions') as QualityDocOption[];
  const faqs = t.raw('faqs') as Array<{ q: string; a: string }>;

  const legalityRows = [
    site.legalName && { label: t('legalityRegisteredName'), value: site.legalName },
    COMPANY_LEGALITY_OVERRIDES.nib && {
      label: t('legalityNib'),
      value: COMPANY_LEGALITY_OVERRIDES.nib,
    },
    site.address && { label: t('legalityAddress'), value: site.address },
    COMPANY_LEGALITY_OVERRIDES.businessActivities && {
      label: t('legalityActivities'),
      value: COMPANY_LEGALITY_OVERRIDES.businessActivities,
    },
    COMPANY_LEGALITY_OVERRIDES.exportRegistration && {
      label: t('legalityExportApproval'),
      value: COMPANY_LEGALITY_OVERRIDES.exportRegistration,
    },
    site.email && { label: t('legalityEmail'), value: site.email },
    site.phone && { label: t('legalityPhone'), value: site.phone },
  ].filter(Boolean) as Array<{ label: string; value: string }>;

  const renderPrincipleIcon = (key: string) => {
    switch (key) {
      case 'food-safety':
        return <ShieldCheckIcon size={20} aria-hidden="true" />;
      case 'temperature':
        return <SnowflakeIcon size={20} aria-hidden="true" />;
      case 'inspection':
        return <SearchIcon size={20} aria-hidden="true" />;
      default:
        return <FileCheckOutlineIcon size={20} />;
    }
  };

  const renderTraceIcon = (idx: number) => {
    switch (idx) {
      case 0:
        return <SnowflakeIcon size={18} aria-hidden="true" />;
      case 1:
        return <TagBatchOutlineIcon size={18} />;
      case 2:
        return <ClipboardListOutlineIcon size={18} />;
      default:
        return <FileTextIcon size={18} aria-hidden="true" />;
    }
  };

  return (
    <div className="bg-white text-slate-900">
      {/* Breadcrumb bar matching site pattern */}
      <div className="border-b border-slate-200 bg-slate-50/90">
        <Container className="py-2 sm:py-3">
          <Breadcrumbs
            items={[
              { label: tc('home'), href: href(loc) },
              { label: t('breadcrumbCompany'), href: href(loc, '/perusahaan') },
              { label: t('breadcrumbQuality'), href: href(loc, '/mutu') },
            ]}
          />
        </Container>
      </div>

      {/* ============================================================
          01 HERO SECTION — Anchor: #quality-hero
          ============================================================ */}
      <section
        id="quality-hero"
        aria-labelledby="quality-hero-title"
        className="relative isolate overflow-hidden bg-brand-navy text-white"
      >
        {/* Mobile visual placed above text so image crop and contrast never compete */}
        <div className="aspect-[16/9] w-full overflow-hidden bg-slate-900 md:hidden">
          <img
            src="/images/hero-processing-room.webp"
            alt={t('heroImageAlt')}
            className="h-full w-full object-cover object-center"
            fetchPriority="high"
          />
        </div>

        {/* Desktop documentary background with dark navy editorial scrim */}
        <div className="pointer-events-none absolute inset-0 -z-10 hidden md:block">
          <img
            src="/images/hero-processing-room.webp"
            alt=""
            aria-hidden="true"
            className="h-full w-full object-cover object-center"
            fetchPriority="high"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-brand-navy via-brand-navy/85 to-brand-navy/45"
          />
        </div>

        <Container className="pt-6 pb-9 sm:py-16 md:py-24 lg:py-28">
          <div className="max-w-3xl">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-aqua">
              {t('heroEyebrow')}
            </p>
            <h1
              id="quality-hero-title"
              className="mt-3 text-3xl font-extrabold leading-tight tracking-tight text-white text-balance sm:text-4xl lg:text-5xl"
            >
              <span className="block">{t('heroTitleLine1')}</span>
              <span className="block">{t('heroTitleLine2')}</span>
            </h1>
            <p className="mt-5 max-w-[62ch] text-base leading-7 text-white/90 text-pretty sm:text-lg">
              {t('heroDesc')}
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <a
                href="#certifications"
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-[10px] bg-brand-aqua px-6 text-sm font-bold text-brand-ink transition-colors hover:bg-ocean-300 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-aqua focus-visible:ring-offset-2 focus-visible:ring-offset-brand-navy"
              >
                {t('heroPrimaryCta')}
                <ChevronRightIcon size={16} aria-hidden="true" />
              </a>
              <a
                href="#request-documents"
                className="inline-flex min-h-11 items-center justify-center rounded-[10px] border border-white/35 bg-white/10 px-6 text-sm font-semibold text-white transition-colors hover:bg-white/20 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-aqua focus-visible:ring-offset-2 focus-visible:ring-offset-brand-navy"
              >
                {t('heroSecondaryCta')}
              </a>
            </div>
          </div>
        </Container>
      </section>

      {/* ============================================================
          02 OUR QUALITY COMMITMENT — Anchor: #quality-commitment
          ============================================================ */}
      <section
        id="quality-commitment"
        aria-labelledby="commitment-title"
        className="scroll-mt-20 border-b border-slate-200 bg-white py-16 sm:py-24"
      >
        <Container>
          <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-16">
            {/* Tall documentary photo (3:4) */}
            <div className="lg:col-span-5">
              <figure className="overflow-hidden rounded-[10px] border border-slate-200 bg-slate-100">
                <div className="aspect-[3/4] w-full overflow-hidden">
                  <img
                    src="/images/auth/seafood-processing-in-action.webp"
                    alt={t('commitImageAlt')}
                    className="h-full w-full object-cover object-center"
                    loading="lazy"
                  />
                </div>
                <figcaption className="border-t border-slate-200 bg-slate-50 px-4 py-3 text-xs leading-5 text-slate-600">
                  {t('commitImageCaption')}
                </figcaption>
              </figure>
            </div>

            {/* Editorial copy + 2-column list of 4 principles */}
            <div className="lg:col-span-7">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-ocean-700">
                {t('commitEyebrow')}
              </p>
              <h2
                id="commitment-title"
                className="mt-2 text-2xl font-extrabold tracking-tight text-brand-navy sm:text-3xl lg:text-4xl text-balance"
              >
                {t('commitTitle')}
              </h2>

              <div className="mt-5 max-w-[65ch] space-y-4 text-base leading-relaxed text-slate-600">
                <p className="text-pretty">{t('commitBody1')}</p>
                <p className="text-pretty">{t('commitBody2')}</p>
              </div>

              <dl className="mt-8 grid gap-x-8 gap-y-6 border-t border-slate-200 pt-8 sm:grid-cols-2">
                {commitPrinciples.map((item) => (
                  <div key={item.key} className="flex items-start gap-3.5">
                    <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-ocean-50 text-ocean-700">
                      {renderPrincipleIcon(item.key)}
                    </span>
                    <div>
                      <dt className="text-base font-bold text-brand-navy">{item.title}</dt>
                      <dd className="mt-1 text-sm leading-6 text-slate-600 text-pretty">
                        {item.desc}
                      </dd>
                    </div>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </Container>
      </section>

      {/* ============================================================
          03 QUALITY CONTROL PROCESS — Anchor: #quality-process
          ============================================================ */}
      <section
        id="quality-process"
        aria-labelledby="process-title"
        className="scroll-mt-20 border-b border-slate-200 bg-brand-muted/40 py-16 sm:py-24"
      >
        <Container>
          <div className="max-w-3xl">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-ocean-700">
              {t('processEyebrow')}
            </p>
            <h2
              id="process-title"
              className="mt-2 text-2xl font-extrabold tracking-tight text-brand-navy sm:text-3xl lg:text-4xl text-balance"
            >
              {t('processTitle')}
            </h2>
            <p className="mt-3 max-w-[65ch] text-base leading-relaxed text-slate-600 text-pretty">
              {t('processIntro')}
            </p>
          </div>

          <div className="mt-12 divide-y divide-slate-200 border-t border-b border-slate-200">
            {processSteps.map((step, idx) => {
              const isEven = idx % 2 === 1;
              return (
                <article
                  key={step.num}
                  className="grid items-center gap-8 py-10 sm:py-12 lg:grid-cols-12 lg:gap-12"
                >
                  <div className={`lg:col-span-6 ${isEven ? 'lg:order-2' : ''}`}>
                    <div className="aspect-[4/3] overflow-hidden rounded-[10px] border border-slate-200 bg-slate-100">
                      <img
                        src={step.image}
                        alt={step.alt}
                        className="h-full w-full object-cover"
                        loading="lazy"
                      />
                    </div>
                  </div>

                  <div className={`space-y-3 lg:col-span-6 ${isEven ? 'lg:order-1' : ''}`}>
                    <p className="text-xs font-bold uppercase tracking-[0.16em] text-ocean-700 tabular-nums">
                      {t('processStepPrefix')} {step.num}
                    </p>
                    <h3 className="text-xl font-bold text-brand-navy sm:text-2xl">
                      {step.title}
                    </h3>
                    <p className="max-w-[60ch] text-base leading-relaxed text-slate-600 text-pretty">
                      {step.desc}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        </Container>
      </section>

      {/* ============================================================
          04 CERTIFICATIONS & COMPLIANCE — Anchor: #certifications
          ============================================================ */}
      <section
        id="certifications"
        aria-labelledby="certifications-title"
        className="scroll-mt-20 border-b border-slate-200 bg-white py-16 sm:py-24"
      >
        <Container>
          <div className="max-w-3xl">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-ocean-700">
              {t('certEyebrow')}
            </p>
            <h2
              id="certifications-title"
              className="mt-2 text-2xl font-extrabold tracking-tight text-brand-navy sm:text-3xl lg:text-4xl text-balance"
            >
              {t('certTitle')}
            </h2>
            <p className="mt-3 max-w-[65ch] text-base leading-relaxed text-slate-600 text-pretty">
              {t('certIntro')}
            </p>
          </div>

          {/* Part A: Verified Certificates OR Neutral Empty State */}
          <div className="mt-10">
            {certs.length > 0 ? (
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700">
                  {t('certVerifiedHeading')}
                </h3>
                <ul className="mt-4 divide-y divide-slate-200 overflow-hidden rounded-[10px] border border-slate-200 bg-white">
                  {certs.map((c) => (
                    <li key={c.id} className="p-5 sm:p-6">
                      <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
                        <div className="flex-1 space-y-3">
                          <div className="flex flex-wrap items-center gap-3">
                            <h4 className="text-lg font-bold text-brand-navy">{c.name}</h4>
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 border border-emerald-200">
                              <CheckIcon size={12} aria-hidden="true" />
                              {t('certStatusActive')}
                            </span>
                          </div>

                          <dl className="grid gap-x-8 gap-y-2.5 text-sm sm:grid-cols-2 lg:grid-cols-3">
                            <div>
                              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                                {t('certHolder')}
                              </dt>
                              <dd className="mt-0.5 font-medium text-slate-900">{c.holderName}</dd>
                            </div>
                            <div>
                              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                                {t('certNumber')}
                              </dt>
                              <dd className="mt-0.5 font-mono text-slate-900">{c.number}</dd>
                            </div>
                            <div>
                              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                                {t('certIssuer')}
                              </dt>
                              <dd className="mt-0.5 text-slate-800">{c.issuer}</dd>
                            </div>
                            {c.facilityName && (
                              <div>
                                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                                  {t('certFacility')}
                                </dt>
                                <dd className="mt-0.5 text-slate-800">{c.facilityName}</dd>
                              </div>
                            )}
                            {c.scope && (
                              <div>
                                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                                  {t('certScope')}
                                </dt>
                                <dd className="mt-0.5 text-slate-800">{c.scope}</dd>
                              </div>
                            )}
                            {c.issuedAt && (
                              <div>
                                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                                  {t('certIssued')}
                                </dt>
                                <dd className="mt-0.5 tabular-nums text-slate-800">
                                  {formatDate(c.issuedAt, loc)}
                                </dd>
                              </div>
                            )}
                            {c.validUntil && (
                              <div>
                                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                                  {t('certValid', { date: formatDate(c.validUntil, loc) })}
                                </dt>
                              </div>
                            )}
                          </dl>
                        </div>

                        <div className="flex flex-wrap items-center gap-3 shrink-0">
                          {c.publicDocumentApproved && c.publicDocumentUrl ? (
                            <>
                              <a
                                href={c.publicDocumentUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex min-h-11 items-center justify-center rounded-[10px] border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50"
                              >
                                {t('certView')} ({c.name})
                              </a>
                              <a
                                href={c.publicDocumentUrl}
                                download
                                className="inline-flex min-h-11 items-center justify-center rounded-[10px] bg-brand-teal px-4 text-sm font-semibold text-white transition-colors hover:bg-ocean-700"
                              >
                                {t('certDownload')}
                              </a>
                            </>
                          ) : (
                            <a
                              href="#request-documents"
                              className="inline-flex min-h-11 items-center justify-center rounded-[10px] border border-slate-300 bg-white px-4 text-sm font-semibold text-ocean-700 transition-colors hover:bg-ocean-50"
                            >
                              {t('certRequestFallback')}
                            </a>
                          )}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <div className="flex flex-col gap-4 rounded-[10px] border border-slate-200 bg-slate-50 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
                <div className="flex items-start gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] border border-slate-200 bg-white text-ocean-700">
                    <ShieldCheckIcon size={22} aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-brand-navy">{t('certEmptyTitle')}</h3>
                    <p className="mt-1 max-w-[60ch] text-sm leading-6 text-slate-600">
                      {t('certEmpty')}
                    </p>
                  </div>
                </div>
                <a
                  href="#request-documents"
                  className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-[10px] bg-brand-teal px-5 text-sm font-semibold text-white transition-colors hover:bg-ocean-700 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-teal focus-visible:ring-offset-2"
                >
                  {t('certEmptyCta')}
                  <ChevronRightIcon size={16} aria-hidden="true" />
                </a>
              </div>
            )}
          </div>

          {/* Part B: Reference Documentation Standards (explicitly separate from verified records) */}
          <div className="mt-12">
            <h3 className="text-lg font-bold text-brand-navy">{t('standardsTitle')}</h3>
            <p className="mt-2 max-w-[68ch] text-sm leading-6 text-slate-600">
              {t('standardsNote')}
            </p>

            <div className="mt-6 overflow-hidden rounded-[10px] border border-slate-200">
              <table className="w-full border-collapse text-left text-sm">
                <tbody className="divide-y divide-slate-200 bg-white">
                  {standards.map((std) => (
                    <tr key={std.code} className="flex flex-col sm:table-row">
                      <th
                        scope="row"
                        className="w-full bg-slate-50/70 px-5 py-3.5 font-bold text-brand-navy sm:w-44 sm:bg-white sm:py-4 sm:align-top"
                      >
                        {std.code}
                      </th>
                      <td className="px-5 py-2 font-semibold text-slate-900 sm:w-72 sm:py-4 sm:align-top">
                        {std.name}
                      </td>
                      <td className="px-5 pb-4 pt-1 leading-6 text-slate-600 sm:py-4 sm:align-top">
                        {std.desc}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </Container>
      </section>

      {/* ============================================================
          05 COMPANY LEGALITY — Anchor: #company-legality
          ============================================================ */}
      <section
        id="company-legality"
        aria-labelledby="legality-title"
        className="scroll-mt-20 border-b border-slate-200 bg-brand-muted/40 py-16 sm:py-24"
      >
        <Container>
          <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
            <div className="lg:col-span-5">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-ocean-700">
                {t('legalityEyebrow')}
              </p>
              <h2
                id="legality-title"
                className="mt-2 text-2xl font-extrabold tracking-tight text-brand-navy sm:text-3xl lg:text-4xl text-balance"
              >
                {t('legalityTitle')}
              </h2>
              <p className="mt-4 max-w-[60ch] text-base leading-relaxed text-slate-600 text-pretty">
                {t('legalityBody')}
              </p>
            </div>

            <div className="lg:col-span-7">
              <div className="overflow-hidden rounded-[10px] border border-slate-200 bg-white">
                <dl className="divide-y divide-slate-200">
                  <div className="px-5 py-4 sm:grid sm:grid-cols-12 sm:gap-4 sm:px-6">
                    <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500 sm:col-span-4 sm:pt-0.5">
                      {t('legalityBrandLabel')}
                    </dt>
                    <dd className="mt-1 text-sm font-bold text-brand-navy sm:col-span-8 sm:mt-0">
                      {t('legalityBrandValue')}
                    </dd>
                  </div>

                  {legalityRows.map((row) => (
                    <div
                      key={row.label}
                      className="px-5 py-4 sm:grid sm:grid-cols-12 sm:gap-4 sm:px-6"
                    >
                      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500 sm:col-span-4 sm:pt-0.5">
                        {row.label}
                      </dt>
                      <dd className="mt-1 break-words text-sm text-slate-900 sm:col-span-8 sm:mt-0">
                        {row.value}
                      </dd>
                    </div>
                  ))}
                </dl>

                <div className="flex flex-col gap-3 border-t border-slate-200 bg-slate-50 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                  <div>
                    <p className="text-sm font-semibold text-brand-navy">
                      {t('legalityFallback')}
                    </p>
                    <p className="mt-0.5 text-xs leading-5 text-slate-600">
                      {t('legalityFallbackNote')}
                    </p>
                  </div>
                  <Link
                    href={href(loc, '/kontak')}
                    className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-[10px] border border-slate-300 bg-white px-4 text-sm font-semibold text-ocean-700 transition-colors hover:bg-ocean-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-teal"
                  >
                    {t('legalityCta')}
                    <ChevronRightIcon size={14} aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* ============================================================
          06 EXPORT DOCUMENTATION — Anchor: #export-documents
          ============================================================ */}
      <section
        id="export-documents"
        aria-labelledby="export-docs-title"
        className="scroll-mt-20 border-b border-slate-200 bg-white py-16 sm:py-24"
      >
        <Container>
          <div className="max-w-3xl">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-ocean-700">
              {t('docsEyebrow')}
            </p>
            <h2
              id="export-docs-title"
              className="mt-2 text-2xl font-extrabold tracking-tight text-brand-navy sm:text-3xl lg:text-4xl text-balance"
            >
              {t('docsTitle')}
            </h2>
            <p className="mt-3 max-w-[65ch] text-base leading-relaxed text-slate-600 text-pretty">
              {t('docsIntro')}
            </p>
          </div>

          <dl className="mt-10 grid gap-4 md:grid-cols-2">
            {exportDocs.map((doc) => (
              <div
                key={doc.name}
                className="flex items-start gap-4 rounded-[10px] border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-ocean-50 text-ocean-700">
                  <FileTextIcon size={18} aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                  <dt className="text-base font-bold text-brand-navy">{doc.name}</dt>
                  <dd className="mt-1 text-sm leading-6 text-slate-600 text-pretty">{doc.desc}</dd>
                  <QualityDocSelectButton
                    docKey={doc.key}
                    docTitle={doc.name}
                    label={t('docsSelectAction')}
                  />
                </div>
              </div>
            ))}
          </dl>
        </Container>
      </section>

      {/* ============================================================
          07 COLD CHAIN & TRACEABILITY — Anchor: #traceability
          ============================================================ */}
      <section
        id="traceability"
        aria-labelledby="traceability-title"
        className="scroll-mt-20 bg-brand-navy py-16 sm:py-24 text-white"
      >
        <Container>
          <div className="overflow-hidden rounded-[10px] border border-white/15 bg-slate-950">
            <div className="aspect-[16/9] sm:aspect-[21/9] w-full overflow-hidden">
              <img
                src="/images/warehouses/cold-storage-muara-baru.webp"
                alt={t('traceImageAlt')}
                className="h-full w-full object-cover object-center"
                loading="lazy"
              />
            </div>
            <p className="border-t border-white/15 bg-slate-950/90 px-4 py-2.5 text-xs text-brand-mist">
              {t('traceImageCaption')}
            </p>
          </div>

          <div className="mt-10 grid gap-10 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-6">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-aqua">
                {t('traceEyebrow')}
              </p>
              <h2
                id="traceability-title"
                className="mt-2 text-2xl font-extrabold tracking-tight text-white sm:text-3xl lg:text-4xl text-balance"
              >
                {t('traceTitle')}
              </h2>
              <p className="mt-4 max-w-[60ch] text-base leading-relaxed text-brand-mist text-pretty">
                {t('traceBody')}
              </p>
            </div>

            <div className="lg:col-span-6">
              <ul className="grid gap-3 sm:grid-cols-2">
                {traceAreas.map((area, idx) => (
                  <li
                    key={area}
                    className="flex items-center gap-3 rounded-[10px] border border-white/15 bg-white/5 px-4 py-3.5 text-sm font-semibold text-white"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-white/10 text-brand-aqua">
                      {renderTraceIcon(idx)}
                    </span>
                    <span>{area}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Container>
      </section>

      {/* ============================================================
          08 REQUEST DOCUMENTS — Anchor: #request-documents
          ============================================================ */}
      <section
        id="request-documents"
        aria-labelledby="request-docs-title"
        className="scroll-mt-20 border-b border-slate-200 bg-brand-muted/40 py-16 sm:py-24"
      >
        <Container>
          <div className="max-w-3xl">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-ocean-700">
              {t('formEyebrow')}
            </p>
            <h2
              id="request-docs-title"
              className="mt-2 text-2xl font-extrabold tracking-tight text-brand-navy sm:text-3xl lg:text-4xl text-balance"
            >
              {t('formTitle')}
            </h2>
            <p className="mt-3 max-w-[65ch] text-base leading-relaxed text-slate-600 text-pretty">
              {t('formDesc')}
            </p>
          </div>

          <div className="mt-8">
            <QualityDocumentRequestForm
              locale={loc}
              whatsappNumber={site.whatsapp}
              salesEmail={site.email || undefined}
              contactHref={href(loc, '/kontak')}
              productSuggestions={productSuggestions}
              docOptions={formDocOptions}
              labels={{
                company: t('formCompany'),
                companyPlaceholder: t('formCompanyPlaceholder'),
                email: t('formEmail'),
                emailPlaceholder: t('formEmailPlaceholder'),
                country: t('formCountry'),
                countryPlaceholder: t('formCountryPlaceholder'),
                product: t('formProduct'),
                productPlaceholder: t('formProductPlaceholder'),
                docsLegend: t('formDocsLegend'),
                docsHint: t('formDocsHint'),
                otherLabel: t('formOtherLabel'),
                otherPlaceholder: t('formOtherPlaceholder'),
                notes: t('formNotes'),
                notesPlaceholder: t('formNotesPlaceholder'),
                submitWhatsapp: t('formSubmitWhatsapp'),
                submitEmail: t('formSubmitEmail'),
                directSales: t('formDirectSales'),
                privacy: t('formPrivacy'),
                channelNote: t('formChannelNote'),
                preparedNotice: t('formPreparedNotice', { channel: '__CHANNEL__' }),
                channelWhatsapp: t('formChannelWhatsapp'),
                channelEmail: t('formChannelEmail'),
                errCompany: t('formErrCompany'),
                errEmail: t('formErrEmail'),
                errCountry: t('formErrCountry'),
                errProduct: t('formErrProduct'),
                errDocs: t('formErrDocs'),
                errOther: t('formErrOther'),
                errFail: t('formErrFail'),
                preselectedNotice: t('formPreselectedNotice', { doc: '__DOC__' }),
              }}
            />
          </div>
        </Container>
      </section>

      {/* ============================================================
          09 FREQUENTLY ASKED QUESTIONS — Anchor: #quality-faq
          ============================================================ */}
      <section
        id="quality-faq"
        aria-labelledby="quality-faq-title"
        className="scroll-mt-20 border-b border-slate-200 bg-white py-16 sm:py-24"
      >
        <Container>
          <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
            <div className="lg:col-span-4">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-ocean-700">
                {t('faqEyebrow')}
              </p>
              <h2
                id="quality-faq-title"
                className="mt-2 text-2xl font-extrabold tracking-tight text-brand-navy sm:text-3xl text-balance"
              >
                {t('faqTitle')}
              </h2>
            </div>

            <div className="lg:col-span-8">
              <FaqList items={faqs} withSchema={true} />
            </div>
          </div>
        </Container>
      </section>

      {/* ============================================================
          10 FINAL CTA — Anchor: #contact-cta
          ============================================================ */}
      <section
        id="contact-cta"
        aria-labelledby="quality-final-cta-title"
        className="scroll-mt-20 bg-brand-navy py-16 sm:py-24 text-white"
      >
        <Container>
          <div className="max-w-3xl">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-aqua">
              {t('finalEyebrow')}
            </p>
            <h2
              id="quality-final-cta-title"
              className="mt-3 text-2xl font-extrabold tracking-tight text-white sm:text-3xl lg:text-4xl text-balance"
            >
              {t('finalTitle')}
            </h2>
            <p className="mt-4 max-w-[60ch] text-base leading-relaxed text-brand-mist text-pretty">
              {t('finalBody')}
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <Link
                href={href(loc, '/kontak')}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-[10px] bg-brand-aqua px-6 text-sm font-bold text-brand-ink transition-colors hover:bg-ocean-300 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-aqua focus-visible:ring-offset-2 focus-visible:ring-offset-brand-navy"
              >
                {t('finalPrimaryCta')}
                <ChevronRightIcon size={16} aria-hidden="true" />
              </Link>
              <Link
                href={href(loc, '/produk')}
                className="inline-flex min-h-11 items-center justify-center rounded-[10px] border border-white/35 bg-white/10 px-6 text-sm font-semibold text-white transition-colors hover:bg-white/20 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-aqua focus-visible:ring-offset-2 focus-visible:ring-offset-brand-navy"
              >
                {t('finalSecondaryCta')}
              </Link>
            </div>
          </div>
        </Container>
      </section>
    </div>
  );
}
