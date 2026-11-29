import React from 'react';
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { alternates, asLocale, href } from '../../../../lib/site';
import { Breadcrumbs } from '../../../../components/Breadcrumbs';
import { Container, PageHeader } from '../../../../components/PageShell';
import { ReeferCalculator } from '../../../../components/ReeferCalculator';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale: asLocale(locale), namespace: 'Meta' });
  return {
    title: t('calculatorTitle'),
    description: t('calculatorDescription'),
    alternates: alternates(locale, '/alat/kalkulator-kontainer'),
  };
}

export default async function CalculatorPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const loc = asLocale(locale);
  const t = await getTranslations({ locale: loc, namespace: 'Calculator' });
  const tc = await getTranslations({ locale: loc, namespace: 'Common' });

  return (
    <>
      <PageHeader title={t('title')} intro={t('intro')}>
        <Breadcrumbs
          items={[
            { label: tc('home'), href: href(loc) },
            { label: t('title'), href: href(loc, '/alat/kalkulator-kontainer') },
          ]}
        />
      </PageHeader>
      <Container className="py-10">
        <ReeferCalculator locale={loc} />
      </Container>
    </>
  );
}
