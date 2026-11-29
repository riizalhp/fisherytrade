import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import {
  CheckIcon,
  ChevronRightIcon,
  FileTextIcon,
  PackageIcon,
  ShieldCheckIcon,
  WarehouseIcon,
} from '@fisherytrade/ui/icons';
import { alternates, asLocale, formatPhone, href, site, whatsappUrl } from '../../../lib/site';
import { getProducts, getWarehouses, warehouseSlug } from '../../../server/catalog';
import { Breadcrumbs } from '../../../components/Breadcrumbs';
import { Container, SectionTitle } from '../../../components/PageShell';

export const revalidate = 3600;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale: asLocale(locale), namespace: 'Company' });
  return {
    title: t('metaTitle'),
    description: t('metaDescription'),
    alternates: alternates(locale, '/perusahaan'),
  };
}

export default async function CompanyLandingPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const loc = asLocale(locale);
  const isEn = loc === 'en';

  const t = await getTranslations({ locale: loc, namespace: 'Company' });
  const ta = await getTranslations({ locale: loc, namespace: 'About' });
  const tc = await getTranslations({ locale: loc, namespace: 'Common' });

  const [productsRes, warehousesRes] = await Promise.all([getProducts(), getWarehouses()]);
  const products = productsRes.data;
  const warehouses = warehousesRes.data.slice(0, 4);
  const countsReady = productsRes.ok && warehousesRes.ok && warehouses.length > 0;

  const pillars = [
    {
      icon: <WarehouseIcon size={20} aria-hidden="true" />,
      title: t('pillar1Title'),
      desc: t('pillar1Desc'),
      link: href(loc, '/gudang'),
      linkLabel: t('pillar1Link'),
    },
    {
      icon: <ShieldCheckIcon size={20} aria-hidden="true" />,
      title: t('pillar2Title'),
      desc: t('pillar2Desc'),
      link: href(loc, '/mutu'),
      linkLabel: t('pillar2Link'),
    },
    {
      icon: <FileTextIcon size={20} aria-hidden="true" />,
      title: t('pillar3Title'),
      desc: t('pillar3Desc'),
      link: href(loc, '/cara-membeli'),
      linkLabel: t('pillar3Link'),
    },
  ];

  const steps = [
    { title: t('step1Title'), desc: t('step1Desc') },
    { title: t('step2Title'), desc: t('step2Desc') },
    { title: t('step3Title'), desc: t('step3Desc') },
    { title: t('step4Title'), desc: t('step4Desc') },
  ];

  const aboutPoints = [
    { title: t('aboutPoint1Title'), desc: t('aboutPoint1Desc') },
    { title: t('aboutPoint2Title'), desc: t('aboutPoint2Desc') },
    { title: t('aboutPoint3Title'), desc: t('aboutPoint3Desc') },
  ];

  return (
    <>
      {/* ============================================================
          HERO — foto perairan Indonesia + overlay navy agar teks terbaca
          ============================================================ */}
      <section className="relative isolate overflow-hidden bg-brand-navy text-white">
        <img
          src="/videos/hero-poster.jpg"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 -z-10 h-full w-full object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-gradient-to-br from-brand-navy/95 via-brand-navy/85 to-brand-navy/55"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-gradient-to-t from-brand-navy/90 via-brand-navy/10 to-brand-navy/40"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 -bottom-24 -z-10 h-48 opacity-30"
          style={{
            background:
              'radial-gradient(120% 100% at 50% 100%, rgba(113,214,209,0.35) 0%, rgba(113,214,209,0) 60%)',
          }}
        />
        <Container className="relative z-10 py-10 sm:py-14 lg:py-16">
          <Breadcrumbs
            items={[
              { label: tc('home'), href: href(loc, '/beranda') },
              { label: t('eyebrow'), href: href(loc, '/perusahaan') },
            ]}
          />

          <div className="mt-8 max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-brand-aqua backdrop-blur-sm">
              <span className="h-1.5 w-1.5 rounded-full bg-brand-aqua" aria-hidden="true" />
              {t('eyebrow')}
            </span>

            <h1 className="mt-5 text-3xl font-extrabold leading-tight tracking-tight text-white text-balance sm:text-4xl lg:text-5xl">
              {t('heroTitle')}
            </h1>
            <p className="mt-4 max-w-[62ch] text-sm leading-7 text-brand-mist text-pretty sm:text-base">
              {t('heroIntro')}
            </p>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Link
                href={href(loc, '/produk')}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-[10px] bg-brand-aqua px-6 text-sm font-bold text-brand-ink transition-colors hover:bg-ocean-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-aqua focus-visible:ring-offset-2 focus-visible:ring-offset-brand-navy"
              >
                {t('heroCtaPrimary')}
                <ChevronRightIcon size={16} aria-hidden="true" />
              </Link>
              <Link
                href={href(loc, '/daftar')}
                className="inline-flex min-h-11 items-center justify-center rounded-[10px] border border-white/30 px-6 text-sm font-semibold text-white transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-aqua focus-visible:ring-offset-2 focus-visible:ring-offset-brand-navy"
              >
                {t('heroCtaSecondary')}
              </Link>
            </div>
          </div>

          {countsReady && (
            <dl className="mt-10 grid max-w-2xl grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-[10px] border border-white/15 bg-white/5 px-4 py-3 backdrop-blur-sm">
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-brand-mist">{t('statWarehouses')}</dt>
                <dd className="mt-1 text-2xl font-extrabold tabular-nums text-white">{warehouses.length}</dd>
              </div>
              <div className="rounded-[10px] border border-white/15 bg-white/5 px-4 py-3 backdrop-blur-sm">
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-brand-mist">{t('statProducts')}</dt>
                <dd className="mt-1 text-2xl font-extrabold tabular-nums text-white">{products.length}</dd>
              </div>
              <div className="rounded-[10px] border border-white/15 bg-white/5 px-4 py-3 backdrop-blur-sm">
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-brand-mist">{t('statOwnStock')}</dt>
                <dd className="mt-1 text-2xl font-extrabold text-white">100%</dd>
              </div>
            </dl>
          )}
        </Container>
      </section>

      {/* ============================================================
          TENTANG — gambar + tiga nilai operasi
          ============================================================ */}
      <section aria-labelledby="perusahaan-tentang" className="bg-white py-12 sm:py-16">
        <Container className="grid items-center gap-10 lg:grid-cols-12 lg:gap-14">
          <div className="lg:col-span-5">
            <div className="relative overflow-hidden rounded-[10px] border border-slate-200 bg-slate-100 shadow-sm">
              <img
                src="/images/hero-processing-room.webp"
                alt={isEn ? 'Seafood processing room with cold storage racks' : 'Ruang pengolahan hasil laut dengan rak cold storage'}
                className="aspect-[4/3] w-full object-cover"
                loading="lazy"
              />
              <div className="absolute bottom-3 left-3 right-3 rounded-[10px] border border-slate-200 bg-white/95 px-4 py-3 backdrop-blur-sm">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-ocean-700">
                  {t('imageBadgeLabel')}
                </p>
                <p className="mt-0.5 text-sm font-bold text-brand-navy">{t('imageBadgeTitle')}</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <SectionTitle id="perusahaan-tentang" title={ta('title')} intro={ta('p1')} />
            <p className="mt-3 max-w-[65ch] text-sm leading-7 text-brand-mutedText text-pretty">{ta('p2')}</p>

            <ul className="mt-6 space-y-4">
              {aboutPoints.map((point) => (
                <li key={point.title} className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-[10px] bg-ocean-100 text-ocean-700">
                    <CheckIcon size={14} className="stroke-[3]" aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">{point.title}</h3>
                    <p className="mt-0.5 text-sm leading-6 text-slate-600 text-pretty">{point.desc}</p>
                  </div>
                </li>
              ))}
            </ul>

            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                href={href(loc, '/tentang')}
                className="inline-flex min-h-11 items-center gap-2 rounded-[10px] bg-brand-teal px-5 text-sm font-semibold text-white transition-colors hover:bg-ocean-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ocean-600 focus-visible:ring-offset-2"
              >
                {ta('exploreCatalog')}
                <ChevronRightIcon size={16} aria-hidden="true" />
              </Link>
              <Link
                href={href(loc, '/kontak')}
                className="inline-flex min-h-11 items-center rounded-[10px] border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ocean-600 focus-visible:ring-offset-2"
              >
                {t('contactTeam')}
              </Link>
            </div>
          </div>
        </Container>
      </section>

      {/* ============================================================
          PILAR OPERASI
          ============================================================ */}
      <section aria-labelledby="perusahaan-pilar" className="border-y border-slate-200 bg-slate-50/70 py-12 sm:py-16">
        <Container>
          <SectionTitle id="perusahaan-pilar" title={t('pillarsTitle')} intro={t('pillarsIntro')} />

          <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {pillars.map((pillar) => (
              <article
                key={pillar.title}
                className="flex flex-col rounded-[10px] border border-slate-200 bg-white p-5 shadow-xs transition-colors hover:border-ocean-300"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-ocean-50 text-ocean-700">
                  {pillar.icon}
                </span>
                <h3 className="mt-4 text-base font-bold text-brand-navy">{pillar.title}</h3>
                <p className="mt-1.5 flex-1 text-sm leading-6 text-slate-600 text-pretty">{pillar.desc}</p>
                <Link
                  href={pillar.link}
                  className="mt-4 inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-ocean-700 hover:text-ocean-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ocean-600 focus-visible:ring-offset-2 rounded-[10px]"
                >
                  {pillar.linkLabel}
                  <ChevronRightIcon size={14} aria-hidden="true" />
                </Link>
              </article>
            ))}
          </div>
        </Container>
      </section>

      {/* ============================================================
          JARINGAN COLD STORAGE (data nyata dari database)
          ============================================================ */}
      <section aria-labelledby="perusahaan-gudang" className="bg-white py-12 sm:py-16">
        <Container>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <SectionTitle id="perusahaan-gudang" title={t('warehousesTitle')} intro={t('warehousesIntro')} />
            <Link
              href={href(loc, '/gudang')}
              className="inline-flex min-h-11 items-center gap-1 rounded-[10px] text-sm font-semibold text-ocean-700 hover:text-ocean-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ocean-600"
            >
              {t('warehousesAll')}
              <ChevronRightIcon size={14} aria-hidden="true" />
            </Link>
          </div>

          {warehouses.length === 0 ? (
            <p className="mt-6 rounded-[10px] border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
              {t('warehousesEmpty')}
            </p>
          ) : (
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {warehouses.map((warehouse) => (
                <article
                  key={warehouse.id}
                  className="group flex flex-col overflow-hidden rounded-[10px] border border-slate-200 bg-white shadow-xs transition-all hover:-translate-y-0.5 hover:border-ocean-300 hover:shadow-md"
                >
                  <div className="relative aspect-[16/10] overflow-hidden bg-slate-100">
                    <img
                      src={warehouse.image || '/images/hero-processing-room.webp'}
                      alt={`${warehouse.name}, ${warehouse.city}`}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      loading="lazy"
                    />
                    <span className="absolute left-3 top-3 rounded-[10px] bg-slate-900/80 px-2 py-1 font-mono text-[10px] font-bold text-white backdrop-blur-sm">
                      {warehouse.code}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col p-4">
                    <p className="text-[11px] font-medium text-slate-500">
                      {warehouse.city}, {warehouse.province}
                    </p>
                    <h3 className="mt-1 text-sm font-bold leading-snug text-brand-navy">
                      <Link href={href(loc, `/gudang/${warehouseSlug(warehouse.code)}`)} className="hover:text-ocean-700">
                        {warehouse.name}
                      </Link>
                    </h3>
                    <p className="mt-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      {t('seaportLabel')}
                    </p>
                    <p className="text-xs text-slate-600">{warehouse.seaport}</p>

                    <Link
                      href={href(loc, `/gudang/${warehouseSlug(warehouse.code)}`)}
                      className="mt-3 inline-flex min-h-11 items-center gap-1 text-xs font-semibold text-ocean-700 hover:text-ocean-800"
                    >
                      {t('warehouseLink')}
                      <ChevronRightIcon size={12} aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </Container>
      </section>

      {/* ============================================================
          ALUR OPERASI
          ============================================================ */}
      <section aria-labelledby="perusahaan-alur" className="border-y border-slate-200 bg-brand-muted/60 py-12 sm:py-16">
        <Container>
          <SectionTitle id="perusahaan-alur" title={t('stepsTitle')} intro={t('stepsIntro')} />

          <ol className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((step, index) => (
              <li key={step.title} className="rounded-[10px] border border-slate-200 bg-white p-5">
                <span className="text-[11px] font-black uppercase tracking-widest text-ocean-700">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <h3 className="mt-1.5 text-sm font-bold text-brand-navy">{step.title}</h3>
                <p className="mt-1 text-sm leading-6 text-slate-600 text-pretty">{step.desc}</p>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      {/* ============================================================
          AJAKAN AKHIR
          ============================================================ */}
      <section aria-labelledby="perusahaan-cta" className="bg-white py-12 sm:py-16">
        <Container>
          <div className="rounded-[10px] bg-brand-navy px-6 py-8 text-white sm:px-10 sm:py-10">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
              <div className="max-w-xl">
                <h2 id="perusahaan-cta" className="text-xl font-extrabold tracking-tight text-white text-balance sm:text-2xl">
                  {t('ctaTitle')}
                </h2>
                <p className="mt-2 text-sm leading-6 text-brand-mist text-pretty">{t('ctaIntro')}</p>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row lg:shrink-0">
                <a
                  href={whatsappUrl(t('ctaWhatsappMessage'))}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-[10px] bg-emerald-500 px-5 text-sm font-bold text-emerald-950 transition-colors hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-brand-navy"
                >
                  {t('ctaWhatsapp')} · {formatPhone(site.whatsapp)}
                </a>
                <Link
                  href={href(loc, '/kontak')}
                  className="inline-flex min-h-11 items-center justify-center rounded-[10px] border border-white/30 px-5 text-sm font-semibold text-white transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-aqua focus-visible:ring-offset-2 focus-visible:ring-offset-brand-navy"
                >
                  {t('ctaContact')}
                </Link>
              </div>
            </div>

            {(site.legalName || site.address || site.email) && (
              <dl className="mt-8 grid gap-4 border-t border-white/15 pt-6 text-sm sm:grid-cols-3">
                {site.legalName && (
                  <div>
                    <dt className="text-[11px] font-semibold uppercase tracking-wider text-brand-mist">{t('legalNameLabel')}</dt>
                    <dd className="mt-1 font-medium text-white">{site.legalName}</dd>
                  </div>
                )}
                {site.address && (
                  <div>
                    <dt className="text-[11px] font-semibold uppercase tracking-wider text-brand-mist">{t('addressLabel')}</dt>
                    <dd className="mt-1 text-white/90">{site.address}</dd>
                  </div>
                )}
                {site.email && (
                  <div>
                    <dt className="text-[11px] font-semibold uppercase tracking-wider text-brand-mist">{t('emailLabel')}</dt>
                    <dd className="mt-1">
                      <a href={`mailto:${site.email}`} className="font-medium text-white underline underline-offset-4">
                        {site.email}
                      </a>
                    </dd>
                  </div>
                )}
              </dl>
            )}
          </div>

          <p className="mt-6 flex items-center gap-2 text-xs text-slate-500">
            <PackageIcon size={14} aria-hidden="true" />
            {isEn ? 'Stock and reference prices are updated from our warehouse system.' : 'Stok dan harga acuan diperbarui dari sistem gudang kami.'}
          </p>
        </Container>
      </section>
    </>
  );
}
