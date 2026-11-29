import React from 'react';
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { alternates, asLocale, href } from '../../../lib/site';
import { getProducts, getWarehouses } from '../../../server/catalog';
import { buildFaq } from '../../../server/faq';
import { Breadcrumbs } from '../../../components/Breadcrumbs';
import { FaqList } from '../../../components/FaqList';
import { Container, PageHeader } from '../../../components/PageShell';

export const revalidate = 3600;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale: asLocale(locale), namespace: 'Meta' });
  return { title: t('faqTitle'), description: t('faqDescription'), alternates: alternates(locale, '/faq') };
}

export default async function FaqPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const loc = asLocale(locale);
  const t = await getTranslations({ locale: loc, namespace: 'Faq' });
  const tc = await getTranslations({ locale: loc, namespace: 'Common' });
  const [products, warehouses] = await Promise.all([getProducts(), getWarehouses()]);
  const items = await buildFaq(loc, ['seller', 'account', 'moq', 'price', 'pay', 'stock', 'docs', 'where'], {
    products: products.data,
    warehouses: warehouses.data,
  });

  return (
    <>
      <PageHeader title={t('title')} intro={t('intro')}>
        <Breadcrumbs
          items={[
            { label: tc('home'), href: href(loc) },
            { label: t('title'), href: href(loc, '/faq') },
          ]}
        />
      </PageHeader>
      <Container className="py-10">
        <div className="max-w-3xl">
          <FaqList items={items} />
        </div>
      </Container>
    </>
  );
}
