import React from 'react';
import Link from 'next/link';
import {
  CheckIcon,
  ChevronRightIcon,
  PackageIcon,
  ShieldCheckIcon,
  SnowflakeIcon,
  WarehouseIcon,
} from '@fisherytrade/ui/icons';
import type {
  LandingIconName,
  LandingPageDocument,
  LandingSectionKey,
  SiteProfileData,
} from '@fisherytrade/api';
import { formatPhone, href, site, whatsappUrl } from '../lib/site';
import { CompanyHeroSection } from './CompanyHeroSection';
import { CompanyInquiryForm } from './CompanyInquiryForm';
import { Container } from './PageShell';

export const LANDING_SECTION_ANCHORS: Record<LandingSectionKey, string> = {
  hero: 'about-hero',
  whoWeAre: 'who-we-are',
  ourDifference: 'our-difference',
  featuredCatalog: 'featured-catalog',
  ourJourney: 'our-journey',
  visionMission: 'vision-mission',
  digitalApproach: 'digital-approach',
  ourCommitment: 'our-commitment',
  contactCta: 'contact-cta',
};

function HandshakeIcon({ className = '', size = 20 }: { className?: string; size?: number }) {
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
      <path d="m11 17 2 2a1 1 0 0 0 1.4 0l4.3-4.3a1 1 0 0 0 0-1.4L16 11" />
      <path d="m18 10 1-1a2 2 0 0 0 0-2.8l-1.4-1.4a2 2 0 0 0-2.8 0l-1 1" />
      <path d="m2 14 3.3 3.3a2 2 0 0 0 2.8 0L14 11l-3-3-5.9 5.9a2 2 0 0 1-2.8 0L2 14Z" />
      <path d="M7 11 12 6l2.1 2.1" />
    </svg>
  );
}

function MessagesSquareIcon({ className = '', size = 20 }: { className?: string; size?: number }) {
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
      <path d="M14 9a2 2 0 0 1-2 2H6l-4 4V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2z" />
      <path d="M18 9h2a2 2 0 0 1 2 2v11l-4-4h-6a2 2 0 0 1-2-2v-1" />
    </svg>
  );
}

function TruckIcon({ className = '', size = 20 }: { className?: string; size?: number }) {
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
      <path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2" />
      <path d="M15 18H9" />
      <path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14" />
      <circle cx="17" cy="18" r="2" />
      <circle cx="7" cy="18" r="2" />
    </svg>
  );
}

function renderLandingIcon(icon: LandingIconName, size = 20) {
  switch (icon) {
    case 'handshake':
      return <HandshakeIcon size={size} />;
    case 'warehouse':
      return <WarehouseIcon size={size} aria-hidden="true" />;
    case 'snowflake':
      return <SnowflakeIcon size={size} aria-hidden="true" />;
    case 'messages':
      return <MessagesSquareIcon size={size} />;
    case 'shield':
      return <ShieldCheckIcon size={size} aria-hidden="true" />;
    case 'truck':
      return <TruckIcon size={size} />;
    case 'check':
      return <CheckIcon size={size} aria-hidden="true" />;
    case 'package':
    default:
      return <PackageIcon size={size} aria-hidden="true" />;
  }
}

function resolveHeroHref(loc: 'id' | 'en', rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed || /^(javascript|data|vbscript):/i.test(trimmed)) return href(loc, '/produk');
  if (trimmed === '#inquiry') return '#contact-cta';
  if (trimmed.startsWith('#') || /^https?:\/\//i.test(trimmed)) return trimmed;
  return href(loc, trimmed.startsWith('/') ? trimmed : `/${trimmed}`);
}

function pick(loc: 'id' | 'en', text: { id: string; en: string }): string {
  return loc === 'en' ? text.en || text.id : text.id || text.en;
}

export interface LandingPageLabels {
  catalogAll: string;
  ctaWhatsappMessage: string;
  legalNameLabel: string;
  addressLabel: string;
  emailLabel: string;
  inquiryTitle: string;
  inquiryIntro: string;
  inquiryCompany: string;
  inquiryCompanyPlaceholder: string;
  inquiryEmail: string;
  inquiryEmailPlaceholder: string;
  inquiryCountry: string;
  inquiryCountryPlaceholder: string;
  inquiryProduct: string;
  inquiryProductPlaceholder: string;
  inquiryGrade: string;
  inquiryGradePlaceholder: string;
  inquiryVolume: string;
  inquiryVolumePlaceholder: string;
  inquiryMessage: string;
  inquiryMessagePlaceholder: string;
  inquirySendWhatsapp: string;
  inquirySendEmail: string;
  inquiryRegister: string;
  inquiryErrRequired: string;
  inquiryErrEmail: string;
  inquiryErrVolume: string;
}

export interface LandingPageViewProps {
  locale: 'id' | 'en';
  isPreview?: boolean;
  doc: LandingPageDocument;
  profile: SiteProfileData;
  countsReady: boolean;
  warehousesCount: number;
  productsCount: number;
  productSuggestions: string[];
  labels: LandingPageLabels;
  featuredCatalogProductsSlot?: React.ReactNode;
  featuredCatalogWarehousesSlot?: React.ReactNode;
}

export function LandingPageView({
  locale,
  isPreview = false,
  doc,
  profile,
  countsReady,
  warehousesCount,
  productsCount,
  productSuggestions,
  labels,
  featuredCatalogProductsSlot,
  featuredCatalogWarehousesSlot,
}: LandingPageViewProps) {
  const waNumber = profile.whatsappNumber || site.whatsapp;
  const legalName = profile.legalName || site.legalName;
  const address = profile.address || site.address;
  const contactEmail = profile.email || site.email;

  const hero = doc.hero;
  const activeHeroSlides = hero.slides
    .filter((s) => s.isActive)
    .slice(0, hero.maxActiveSlides);

  const sectionNodes: Record<LandingSectionKey, React.ReactNode> = {
    hero: hero.enabled ? (
      <CompanyHeroSection
        key="hero"
        locale={locale}
        isPreview={isPreview}
        eyebrow={pick(locale, hero.eyebrow)}
        mediaMode={hero.mediaMode}
        videoUrl={hero.videoUrl}
        posterUrl={hero.posterUrl}
        slides={activeHeroSlides}
        intervalSec={hero.slideIntervalSec}
        title={pick(locale, hero.title)}
        subtitle={pick(locale, hero.subtitle)}
        showPrimaryBtn={hero.showPrimaryBtn}
        primaryBtnLabel={pick(locale, hero.primaryBtnLabel)}
        primaryBtnHref={resolveHeroHref(locale, hero.primaryBtnUrl)}
        showSecondaryBtn={hero.showSecondaryBtn}
        secondaryBtnLabel={pick(locale, hero.secondaryBtnLabel)}
        secondaryBtnHref={resolveHeroHref(locale, hero.secondaryBtnUrl)}
        showStats={hero.showStats}
        countsReady={countsReady}
        warehousesCount={warehousesCount}
        productsCount={productsCount}
        statWarehousesLabel={pick(locale, hero.statWarehousesLabel)}
        statProductsLabel={pick(locale, hero.statProductsLabel)}
        statOwnStockLabel={pick(locale, hero.statModelLabel)}
        statDirectValue={pick(locale, hero.statModelValue)}
      />
    ) : null,

    whoWeAre: doc.whoWeAre.enabled ? (
      <section
        key="whoWeAre"
        id="who-we-are"
        aria-labelledby="who-title"
        className="scroll-mt-20 border-b border-slate-200 bg-white py-16 sm:py-24"
      >
        <Container>
          <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-16">
            <div className="lg:col-span-5">
              <figure className="group relative overflow-hidden rounded-[10px] border border-slate-200 bg-slate-100 shadow-sm">
                <div className="aspect-[4/5] w-full overflow-hidden">
                  <img
                    src={doc.whoWeAre.imageUrl}
                    alt={pick(locale, doc.whoWeAre.imageAlt)}
                    className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.02]"
                    loading="lazy"
                  />
                </div>
                {pick(locale, doc.whoWeAre.imageCaption) && (
                  <figcaption className="border-t border-slate-200/80 bg-slate-50/90 px-4 py-3 text-xs leading-5 text-slate-600">
                    {pick(locale, doc.whoWeAre.imageCaption)}
                  </figcaption>
                )}
              </figure>
            </div>

            <div className="space-y-6 lg:col-span-7">
              <div>
                {pick(locale, doc.whoWeAre.eyebrow) && (
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-ocean-700">
                    {pick(locale, doc.whoWeAre.eyebrow)}
                  </p>
                )}
                <h2
                  id="who-title"
                  className="mt-2 text-2xl font-extrabold tracking-tight text-brand-navy sm:text-3xl lg:text-4xl text-balance"
                >
                  {pick(locale, doc.whoWeAre.title)}
                </h2>
              </div>

              <div className="space-y-4 text-base leading-relaxed text-slate-600 sm:text-lg">
                {doc.whoWeAre.paragraphs.map((paragraph, index) => {
                  const isLast = index === doc.whoWeAre.paragraphs.length - 1 && doc.whoWeAre.paragraphs.length > 1;
                  return (
                    <p
                      key={index}
                      className={
                        isLast
                          ? 'text-pretty font-medium text-slate-900 border-l-2 border-ocean-600 pl-4'
                          : 'text-pretty'
                      }
                    >
                      {pick(locale, paragraph)}
                    </p>
                  );
                })}
              </div>

              <div className="pt-2 flex flex-wrap gap-4">
                <Link
                  href={resolveHeroHref(locale, doc.whoWeAre.primaryBtnUrl)}
                  className="inline-flex min-h-11 items-center gap-2 rounded-[10px] bg-brand-teal px-6 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-ocean-700 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ocean-600 focus-visible:ring-offset-2"
                >
                  {pick(locale, doc.whoWeAre.primaryBtnLabel)}
                  <ChevronRightIcon size={16} aria-hidden="true" />
                </Link>
                <a
                  href={resolveHeroHref(locale, doc.whoWeAre.secondaryBtnUrl)}
                  className="inline-flex min-h-11 items-center rounded-[10px] border border-slate-300 bg-white px-6 text-sm font-semibold text-slate-700 shadow-sm transition-colors hover:bg-slate-50 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ocean-600"
                >
                  {pick(locale, doc.whoWeAre.secondaryBtnLabel)}
                </a>
              </div>
            </div>
          </div>
        </Container>
      </section>
    ) : null,

    ourDifference: doc.ourDifference.enabled ? (
      <section
        key="ourDifference"
        id="our-difference"
        aria-labelledby="difference-title"
        className="scroll-mt-20 border-b border-slate-200 bg-brand-muted/40 py-16 sm:py-24"
      >
        <Container>
          <div className="max-w-3xl">
            {pick(locale, doc.ourDifference.eyebrow) && (
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-ocean-700">
                {pick(locale, doc.ourDifference.eyebrow)}
              </p>
            )}
            <h2
              id="difference-title"
              className="mt-2 text-2xl font-extrabold tracking-tight text-brand-navy sm:text-3xl lg:text-4xl text-balance"
            >
              {pick(locale, doc.ourDifference.title)}
            </h2>
            {pick(locale, doc.ourDifference.intro) && (
              <p className="mt-3 text-base leading-relaxed text-slate-600 text-pretty sm:text-lg">
                {pick(locale, doc.ourDifference.intro)}
              </p>
            )}
          </div>

          <div className="mt-12 grid gap-px overflow-hidden rounded-[10px] border border-slate-200 bg-slate-200 sm:grid-cols-2">
            {doc.ourDifference.items.map((item) => (
              <div key={item.id} className="flex flex-col bg-white p-8 transition-colors hover:bg-slate-50/60">
                <span className="flex h-11 w-11 items-center justify-center rounded-[10px] bg-ocean-50 text-ocean-700 border border-ocean-100">
                  {renderLandingIcon(item.icon, 22)}
                </span>
                <h3 className="mt-5 text-lg font-bold text-brand-navy">{pick(locale, item.title)}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 text-pretty">
                  {pick(locale, item.desc)}
                </p>
              </div>
            ))}
          </div>
        </Container>
      </section>
    ) : null,

    featuredCatalog: doc.featuredCatalog.enabled ? (
      <section
        key="featuredCatalog"
        id="featured-catalog"
        aria-labelledby="featured-catalog-title"
        className="scroll-mt-20 border-b border-slate-200 bg-white py-16 sm:py-24"
      >
        <Container>
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-2xl">
              {pick(locale, doc.featuredCatalog.eyebrow) && (
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-ocean-700">
                  {pick(locale, doc.featuredCatalog.eyebrow)}
                </p>
              )}
              <h2
                id="featured-catalog-title"
                className="mt-2 text-2xl font-extrabold tracking-tight text-brand-navy sm:text-3xl lg:text-4xl text-balance"
              >
                {pick(locale, doc.featuredCatalog.title)}
              </h2>
              {pick(locale, doc.featuredCatalog.intro) && (
                <p className="mt-3 text-base leading-relaxed text-slate-600 text-pretty">
                  {pick(locale, doc.featuredCatalog.intro)}
                </p>
              )}
            </div>

            <Link
              href={href(locale, '/produk')}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-[10px] border border-slate-300 bg-white px-5 text-sm font-semibold text-ocean-700 transition-colors hover:border-ocean-400 hover:bg-ocean-50/50"
            >
              {labels.catalogAll}
              <ChevronRightIcon size={14} aria-hidden="true" />
            </Link>
          </div>

          {featuredCatalogProductsSlot}
          {doc.featuredCatalog.showWarehouses && featuredCatalogWarehousesSlot}
        </Container>
      </section>
    ) : null,

    ourJourney: doc.ourJourney.enabled ? (
      <section
        key="ourJourney"
        id="our-journey"
        aria-labelledby="journey-title"
        className="scroll-mt-20 border-b border-slate-200 bg-white py-16 sm:py-24"
      >
        <Container>
          <div className="max-w-3xl">
            {pick(locale, doc.ourJourney.eyebrow) && (
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-ocean-700">
                {pick(locale, doc.ourJourney.eyebrow)}
              </p>
            )}
            <h2
              id="journey-title"
              className="mt-2 text-2xl font-extrabold tracking-tight text-brand-navy sm:text-3xl lg:text-4xl text-balance"
            >
              {pick(locale, doc.ourJourney.title)}
            </h2>
            {pick(locale, doc.ourJourney.intro) && (
              <p className="mt-3 text-base leading-relaxed text-slate-600 text-pretty sm:text-lg">
                {pick(locale, doc.ourJourney.intro)}
              </p>
            )}
          </div>

          <div className="mt-14 space-y-14 sm:space-y-20">
            {doc.ourJourney.steps.map((step, idx) => {
              const isEven = idx % 2 === 1;
              return (
                <div
                  key={step.id}
                  className={`grid items-center gap-8 lg:grid-cols-12 lg:gap-14 ${
                    isEven ? 'lg:grid-flow-dense' : ''
                  }`}
                >
                  <div className={`lg:col-span-6 ${isEven ? 'lg:col-start-7' : ''}`}>
                    <div className="relative aspect-[16/10] overflow-hidden rounded-[10px] border border-slate-200 bg-slate-100 shadow-sm">
                      <img
                        src={step.imageUrl}
                        alt={pick(locale, step.imageAlt)}
                        className="h-full w-full object-cover transition-transform duration-500 hover:scale-[1.02]"
                        loading="lazy"
                      />
                    </div>
                  </div>

                  <div className={`space-y-3 lg:col-span-6 ${isEven ? 'lg:col-start-1' : ''}`}>
                    <span className="text-xs font-black tracking-widest text-ocean-700">
                      PROCESS {step.num}
                    </span>
                    <h3 className="text-xl font-bold text-brand-navy sm:text-2xl">
                      {pick(locale, step.title)}
                    </h3>
                    <p className="text-base leading-relaxed text-slate-600 text-pretty">
                      {pick(locale, step.desc)}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </Container>
      </section>
    ) : null,

    visionMission: doc.visionMission.enabled ? (
      <section
        key="visionMission"
        id="vision-mission"
        aria-labelledby="vision-title"
        className="scroll-mt-20 bg-brand-navy py-16 sm:py-24 text-white"
      >
        <Container>
          <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
            <div className="lg:col-span-5">
              {pick(locale, doc.visionMission.visionEyebrow) && (
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-aqua">
                  {pick(locale, doc.visionMission.visionEyebrow)}
                </p>
              )}
              <h2
                id="vision-title"
                className="mt-3 text-2xl font-extrabold tracking-tight text-white sm:text-3xl lg:text-4xl text-balance"
              >
                {pick(locale, doc.visionMission.visionTitle)}
              </h2>
              <blockquote className="mt-6 border-l-2 border-brand-aqua pl-5 text-base sm:text-lg leading-relaxed text-white/90 font-medium text-pretty">
                &ldquo;{pick(locale, doc.visionMission.visionQuote)}&rdquo;
              </blockquote>
            </div>

            <div className="lg:col-span-7 lg:border-l lg:border-white/15 lg:pl-12">
              {pick(locale, doc.visionMission.missionEyebrow) && (
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-aqua">
                  {pick(locale, doc.visionMission.missionEyebrow)}
                </p>
              )}
              <ol className="mt-6 space-y-5">
                {doc.visionMission.missions.map((item, index) => (
                  <li key={item.id} className="flex items-start gap-4">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[10px] bg-white/10 text-xs font-black text-brand-aqua border border-white/20">
                      0{index + 1}
                    </span>
                    <p className="text-sm sm:text-base leading-relaxed text-white/90 text-pretty pt-0.5">
                      {pick(locale, item.text)}
                    </p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </Container>
      </section>
    ) : null,

    digitalApproach: doc.digitalApproach.enabled ? (
      <section
        key="digitalApproach"
        id="digital-approach"
        aria-labelledby="digital-title"
        className="scroll-mt-20 border-b border-slate-200 bg-brand-muted/40 py-16 sm:py-24"
      >
        <Container>
          <div className="max-w-3xl">
            {pick(locale, doc.digitalApproach.eyebrow) && (
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-ocean-700">
                {pick(locale, doc.digitalApproach.eyebrow)}
              </p>
            )}
            <h2
              id="digital-title"
              className="mt-2 text-2xl font-extrabold tracking-tight text-brand-navy sm:text-3xl lg:text-4xl text-balance"
            >
              {pick(locale, doc.digitalApproach.title)}
            </h2>
            <div className="mt-3 space-y-2 text-base leading-relaxed text-slate-600 sm:text-lg text-pretty">
              {doc.digitalApproach.bodies.map((body, idx) => (
                <p key={idx}>{pick(locale, body)}</p>
              ))}
            </div>
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {doc.digitalApproach.cards.map((card) => (
              <div key={card.id} className="rounded-[10px] border border-slate-200 bg-white p-6 shadow-sm">
                <span className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-ocean-50 text-ocean-700 border border-ocean-100">
                  {renderLandingIcon(card.icon, 20)}
                </span>
                <h3 className="mt-4 text-base font-bold text-brand-navy">{pick(locale, card.title)}</h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-600 text-pretty">
                  {pick(locale, card.desc)}
                </p>
              </div>
            ))}
          </div>
        </Container>
      </section>
    ) : null,

    ourCommitment: doc.ourCommitment.enabled ? (
      <section
        key="ourCommitment"
        id="our-commitment"
        aria-labelledby="commitment-title"
        className="scroll-mt-20 border-b border-slate-200 bg-white py-16 sm:py-24"
      >
        <Container>
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-2xl">
              {pick(locale, doc.ourCommitment.eyebrow) && (
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-ocean-700">
                  {pick(locale, doc.ourCommitment.eyebrow)}
                </p>
              )}
              <h2
                id="commitment-title"
                className="mt-2 text-2xl font-extrabold tracking-tight text-brand-navy sm:text-3xl lg:text-4xl text-balance"
              >
                {pick(locale, doc.ourCommitment.title)}
              </h2>
            </div>

            <Link
              href={resolveHeroHref(locale, doc.ourCommitment.qualityLinkUrl)}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-[10px] border border-slate-300 bg-white px-5 text-sm font-semibold text-ocean-700 transition-colors hover:border-ocean-400 hover:bg-ocean-50/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ocean-600"
            >
              {pick(locale, doc.ourCommitment.qualityLinkLabel)}
              <ChevronRightIcon size={14} aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {doc.ourCommitment.pillars.map((pillar, idx) => (
              <div
                key={pillar.id}
                className={`flex flex-col ${
                  idx === 2 && doc.ourCommitment.pillars.length === 3 ? 'sm:col-span-2 lg:col-span-1' : ''
                }`}
              >
                <div className="aspect-[4/3] overflow-hidden rounded-[10px] border border-slate-200 bg-slate-100">
                  <img
                    src={pillar.imageUrl}
                    alt={pick(locale, pillar.imageAlt)}
                    className="h-full w-full object-cover transition-transform duration-500 hover:scale-[1.02]"
                    loading="lazy"
                  />
                </div>
                <h3 className="mt-4 text-lg font-bold text-brand-navy">{pick(locale, pillar.title)}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 text-pretty">
                  {pick(locale, pillar.desc)}
                </p>
              </div>
            ))}
          </div>
        </Container>
      </section>
    ) : null,

    contactCta: doc.contactCta.enabled ? (
      <section
        key="contactCta"
        id="contact-cta"
        aria-labelledby="final-cta-title"
        className="scroll-mt-20 bg-brand-navy py-16 sm:py-24 text-white"
      >
        <Container>
          <div className="grid gap-12 lg:grid-cols-12 lg:items-start lg:gap-14">
            <div className={doc.contactCta.showInquiryForm ? 'lg:col-span-5' : 'lg:col-span-8'}>
              {pick(locale, doc.contactCta.eyebrow) && (
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-aqua">
                  {pick(locale, doc.contactCta.eyebrow)}
                </p>
              )}
              <h2
                id="final-cta-title"
                className="mt-3 text-2xl font-extrabold tracking-tight text-white sm:text-3xl lg:text-4xl text-balance"
              >
                {pick(locale, doc.contactCta.title)}
              </h2>
              {pick(locale, doc.contactCta.desc) && (
                <p className="mt-4 text-base leading-relaxed text-brand-mist text-pretty">
                  {pick(locale, doc.contactCta.desc)}
                </p>
              )}

              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                <Link
                  href={resolveHeroHref(locale, doc.contactCta.primaryBtnUrl)}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-[10px] bg-brand-aqua px-6 text-sm font-bold text-brand-ink transition-colors hover:bg-ocean-300 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-aqua focus-visible:ring-offset-2 focus-visible:ring-offset-brand-navy"
                >
                  {pick(locale, doc.contactCta.primaryBtnLabel)}
                  <ChevronRightIcon size={16} aria-hidden="true" />
                </Link>
                <Link
                  href={resolveHeroHref(locale, doc.contactCta.secondaryBtnUrl)}
                  className="inline-flex min-h-11 items-center justify-center rounded-[10px] border border-white/35 bg-white/5 px-6 text-sm font-semibold text-white transition-colors hover:bg-white/15 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-aqua focus-visible:ring-offset-2 focus-visible:ring-offset-brand-navy"
                >
                  {pick(locale, doc.contactCta.secondaryBtnLabel)}
                </Link>
              </div>

              <div className="mt-6">
                <a
                  href={whatsappUrl(pick(locale, doc.contactCta.whatsappPrefill) || labels.ctaWhatsappMessage, waNumber)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-2 rounded-[10px] border border-white/20 bg-white/10 px-5 text-xs sm:text-sm font-medium text-white transition-colors hover:bg-white/20 active:scale-[0.98]"
                >
                  <span className="flex h-2 w-2 rounded-full bg-emerald-400" />
                  {pick(locale, doc.contactCta.whatsappBtnLabel)} · {formatPhone(waNumber)}
                </a>
              </div>

              {(legalName || address || contactEmail) && (
                <dl className="mt-10 space-y-3 border-t border-white/15 pt-6 text-sm">
                  {legalName && (
                    <div>
                      <dt className="text-[11px] font-semibold uppercase tracking-wider text-brand-mist">
                        {labels.legalNameLabel}
                      </dt>
                      <dd className="mt-0.5 font-medium text-white">{legalName}</dd>
                    </div>
                  )}
                  {address && (
                    <div>
                      <dt className="text-[11px] font-semibold uppercase tracking-wider text-brand-mist">
                        {labels.addressLabel}
                      </dt>
                      <dd className="mt-0.5 text-white/90">{address}</dd>
                    </div>
                  )}
                  {contactEmail && (
                    <div>
                      <dt className="text-[11px] font-semibold uppercase tracking-wider text-brand-mist">
                        {labels.emailLabel}
                      </dt>
                      <dd className="mt-0.5">
                        <a
                          href={`mailto:${contactEmail}`}
                          className="font-medium text-brand-aqua underline underline-offset-4 hover:text-white"
                        >
                          {contactEmail}
                        </a>
                      </dd>
                    </div>
                  )}
                </dl>
              )}
            </div>

            {doc.contactCta.showInquiryForm && (
              <div className="lg:col-span-7 rounded-[10px] border border-white/10 bg-slate-900/60 p-6 sm:p-8 backdrop-blur-sm">
                <CompanyInquiryForm
                  locale={locale}
                  whatsappNumber={waNumber}
                  salesEmail={contactEmail || undefined}
                  productSuggestions={productSuggestions}
                  labels={{
                    title: pick(locale, doc.contactCta.inquiryTitle) || labels.inquiryTitle,
                    intro: pick(locale, doc.contactCta.inquiryIntro) || labels.inquiryIntro,
                    company: labels.inquiryCompany,
                    companyPlaceholder: labels.inquiryCompanyPlaceholder,
                    email: labels.inquiryEmail,
                    emailPlaceholder: labels.inquiryEmailPlaceholder,
                    country: labels.inquiryCountry,
                    countryPlaceholder: labels.inquiryCountryPlaceholder,
                    product: labels.inquiryProduct,
                    productPlaceholder: labels.inquiryProductPlaceholder,
                    grade: labels.inquiryGrade,
                    gradePlaceholder: labels.inquiryGradePlaceholder,
                    volume: labels.inquiryVolume,
                    volumePlaceholder: labels.inquiryVolumePlaceholder,
                    message: labels.inquiryMessage,
                    messagePlaceholder: labels.inquiryMessagePlaceholder,
                    sendWhatsapp: labels.inquirySendWhatsapp,
                    sendEmail: labels.inquirySendEmail,
                    register: labels.inquiryRegister,
                    errRequired: labels.inquiryErrRequired,
                    errEmail: labels.inquiryErrEmail,
                    errVolume: labels.inquiryErrVolume,
                  }}
                />
              </div>
            )}
          </div>
        </Container>
      </section>
    ) : null,
  };

  return (
    <div className="bg-white text-slate-900">
      {doc.announcement.enabled && pick(locale, doc.announcement.text) && (
        <div className="border-b border-ocean-800/30 bg-brand-deep px-4 py-2.5 text-center text-xs font-medium text-white">
          <span>{pick(locale, doc.announcement.text)}</span>
          {doc.announcement.linkUrl && pick(locale, doc.announcement.linkLabel) && (
            <>
              {' '}
              <Link
                href={resolveHeroHref(locale, doc.announcement.linkUrl)}
                className="font-semibold text-brand-aqua underline underline-offset-4 hover:text-white"
              >
                {pick(locale, doc.announcement.linkLabel)}
              </Link>
            </>
          )}
        </div>
      )}
      {doc.sectionsOrder.map((key) => sectionNodes[key])}
    </div>
  );
}
