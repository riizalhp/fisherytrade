import React from 'react';
import type { Metadata, Viewport } from 'next';
import { notFound } from 'next/navigation';
import localFont from 'next/font/local';
import NextTopLoader from 'nextjs-toploader';
import { getMessages, getTranslations } from 'next-intl/server';
import { NextIntlClientProvider } from 'next-intl';
import { routing } from '../../i18n/routing';
import { Header } from '../../components/Header';
import { Footer } from '../../components/Footer';
import { BuyerHeader } from '../../components/account/BuyerHeader';
import { BuyerFooter } from '../../components/account/BuyerFooter';
import { MobileBottomNav } from '../../components/MobileBottomNav';
import { StorefrontShell } from '../../components/StorefrontShell';
import { JsonLd } from '../../components/JsonLd';
import { COMMODITIES } from '../../lib/commodities';
import { alternates, asLocale, site } from '../../lib/site';
import { getProducts } from '../../server/catalog';
import { getSiteProfile } from '../../server/landing-page';
import { getCurrentAccount, getSession } from '../../trpc/server';
import '../../styles/globals.css';

const inter = localFont({
  src: '../../fonts/inter-latin.woff2',
  weight: '100 900',
  style: 'normal',
  display: 'swap',
  variable: '--font-inter',
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale: asLocale(locale), namespace: 'Meta' });
  return {
    metadataBase: new URL(site.url),
    title: { default: t('siteTitle'), template: '%s | FisheryTrade' },
    description: t('siteDescription'),
    alternates: alternates(locale),
    openGraph: {
      siteName: site.name,
      type: 'website',
      locale: locale === 'en' ? 'en_US' : 'id_ID',
      images: ['/images/products/08-yellowfin-tuna-loin-beku.webp'],
    },
    icons: { icon: '/logo.png', shortcut: '/logo.png', apple: '/logo.png' },
  };
}

async function headerUser() {
  const session = await getSession();
  if (!session?.user) return null;
  const me = await getCurrentAccount();
  return { name: session.user.name || session.user.email, company: me?.company?.name ?? null };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!routing.locales.includes(locale as any)) notFound();

  const loc = asLocale(locale);
  const [messages, user, productsRes, siteProfile] = await Promise.all([
    getMessages(),
    headerUser(),
    getProducts(),
    getSiteProfile(),
  ]);
  const commodities = productsRes.data.length > 0
    ? COMMODITIES.map((c) => ({ slug: c.slug, label: c.name[loc] }))
    : [];

  const legalName = siteProfile.legalName || site.legalName;
  const email = siteProfile.email || site.email;
  const phone = siteProfile.phone || site.phone;
  const address = siteProfile.address || site.address;
  const linkedin = siteProfile.linkedinUrl || site.linkedin;

  const organization: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: siteProfile.brandName || site.name,
    url: site.url,
    logo: `${site.url}/logo-tulisan.png`,
    description:
      loc === 'en'
        ? 'Single seller of frozen Indonesian seafood for business buyers. Not a multi-vendor marketplace.'
        : 'Penjual tunggal hasil laut beku Indonesia untuk pembeli bisnis. Bukan marketplace dengan banyak penjual.',
  };
  if (legalName) organization.legalName = legalName;
  if (email) organization.email = email;
  if (phone) organization.telephone = phone;
  if (address) organization.address = { '@type': 'PostalAddress', streetAddress: address, addressCountry: 'ID' };
  if (linkedin) organization.sameAs = [linkedin];

  return (
    <html lang={loc} className={`${inter.variable} ${inter.className} scroll-smooth`}>
      <body className="flex min-h-screen flex-col bg-white text-slate-900 antialiased font-sans">
        <NextTopLoader color="#107080" showSpinner={false} shadow="0 0 10px #108090,0 0 5px #108090" height={3} />
        <JsonLd data={organization} />
        <NextIntlClientProvider messages={messages} locale={loc}>
          <StorefrontShell
            isLoggedIn={Boolean(user)}
            header={
              <Header
                locale={loc}
                user={user}
                commodities={commodities}
              />
            }
            buyerHeader={<BuyerHeader locale={loc} user={user} />}
            buyerFooter={<BuyerFooter locale={loc} />}
            footer={<Footer locale={loc} />}
            mobileBottomNav={<MobileBottomNav locale={loc} />}
          >
            {children}
          </StorefrontShell>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
