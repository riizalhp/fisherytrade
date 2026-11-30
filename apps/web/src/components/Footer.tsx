import React from 'react';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { COMMODITIES } from '../lib/commodities';
import { asLocale, href, site } from '../lib/site';
import { getProducts } from '../server/catalog';
import { getSiteProfile } from '../server/landing-page';

export async function Footer({ locale }: { locale: string }) {
  const loc = asLocale(locale);
  const t = await getTranslations({ locale: loc, namespace: 'Footer' });
  const nav = await getTranslations({ locale: loc, namespace: 'Nav' });
  const common = await getTranslations({ locale: loc, namespace: 'Common' });
  // Tautan komoditas hanya ditampilkan bila produknya ada di katalog.
  const [productsRes, siteProfile] = await Promise.all([getProducts(), getSiteProfile()]);
  const commodities = productsRes.data.length > 0 ? COMMODITIES : [];
  const brandName = siteProfile.brandName || site.name;
  const legalName = siteProfile.legalName || site.legalName;
  const address = siteProfile.address || site.address;
  const email = siteProfile.email || site.email;
  const phone = siteProfile.phone || site.phone;
  const linkedin = siteProfile.linkedinUrl || site.linkedin;

  const linkClass =
    'inline-flex min-h-11 sm:min-h-8 items-center text-sm text-brand-mist hover:text-white rounded-sm transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-aqua focus-visible:ring-offset-2 focus-visible:ring-offset-brand-deep';

  return (
    <footer className="border-t border-brand-navy bg-brand-deep text-brand-mist">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <Link
              href={href(loc, '/perusahaan')}
              className="inline-block rounded-sm transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-aqua focus-visible:ring-offset-2 focus-visible:ring-offset-brand-deep"
              aria-label={brandName}
            >
              <img
                src="/logo-tulisan-white.png"
                alt={brandName}
                className="h-8 w-auto object-contain select-none"
                draggable={false}
                width={92}
                height={32}
              />
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-6 text-brand-mist text-pretty">{t('positioning')}</p>
            <address className="mt-4 space-y-1 text-sm not-italic text-brand-mist/90">
              {legalName && <p className="font-medium text-white">{legalName}</p>}
              {address && <p>{address}</p>}
              {email && (
                <p>
                  <a
                    href={`mailto:${email}`}
                    className="inline-flex min-h-11 sm:min-h-auto items-center underline underline-offset-4 hover:text-white transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-aqua rounded-sm"
                  >
                    {email}
                  </a>
                </p>
              )}
              {phone && <p>{phone}</p>}
            </address>
          </div>

          <div>
            <h2 className="text-sm font-semibold text-white">{t('products')}</h2>
            <ul className="mt-3 space-y-1">
              {commodities.map((c) => (
                <li key={c.slug}>
                  <Link href={href(loc, `/komoditas/${c.slug}`)} className={linkClass}>
                    {c.name[loc]}
                  </Link>
                </li>
              ))}
              <li>
                <Link href={href(loc, '/produk')} className={linkClass}>
                  {t('catalogAll')}
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-sm font-semibold text-white">{t('buyers')}</h2>
            <ul className="mt-3 space-y-1">
              <li><Link href={href(loc, '/cara-membeli')} className={linkClass}>{nav('howToBuy')}</Link></li>
              <li><Link href={href(loc, '/daftar')} className={linkClass}>{common('registerBuyer')}</Link></li>
              <li><Link href={href(loc, '/masuk')} className={linkClass}>{common('login')}</Link></li>
              <li><Link href={href(loc, '/faq')} className={linkClass}>{nav('faq')}</Link></li>
              <li><Link href={href(loc, '/alat/kalkulator-kontainer')} className={linkClass}>{nav('calculator')}</Link></li>
            </ul>
          </div>

          <div>
            <h2 className="text-sm font-semibold text-white">{t('companyCol')}</h2>
            <ul className="mt-3 space-y-1">
              <li><Link href={href(loc, '/perusahaan')} className={linkClass}>{nav('about')}</Link></li>
              <li><Link href={href(loc, '/beranda')} className={linkClass}>{loc === 'en' ? 'Storefront & Live Stock' : 'Etalase & Stok Live'}</Link></li>
              <li><Link href={href(loc, '/perusahaan#vision-mission')} className={linkClass}>{loc === 'en' ? 'Vision & Mission' : 'Visi & Misi'}</Link></li>
              <li><Link href={href(loc, '/mutu')} className={linkClass}>{nav('quality')}</Link></li>
              <li><Link href={href(loc, '/gudang')} className={linkClass}>{nav('warehouses')}</Link></li>
              <li><Link href={href(loc, '/kontak')} className={linkClass}>{nav('contact')}</Link></li>
              {linkedin && (
                <li>
                  <a href={linkedin} rel="noopener noreferrer" target="_blank" className={linkClass}>
                    LinkedIn
                  </a>
                </li>
              )}
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-brand-navy pt-6 text-xs text-brand-mist/80 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} {legalName || brandName}. {t('rights')}
          </p>
          <div className="flex items-center gap-4">
            <a
              href="/llms.txt"
              className="inline-flex min-h-11 sm:min-h-8 items-center text-brand-mist/70 hover:text-white transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-aqua rounded-sm"
            >
              llms.txt
            </a>
            {site.adminUrl && (
              <a
                href={site.adminUrl}
                rel="noopener noreferrer"
                className="inline-flex min-h-11 sm:min-h-8 items-center text-brand-mist/70 hover:text-white transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-aqua rounded-sm"
              >
                {t('staffPortal')}
              </a>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
}
