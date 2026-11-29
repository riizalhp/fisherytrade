import React from 'react';
import Link from 'next/link';
import { getLocale, getTranslations } from 'next-intl/server';
import { asLocale, href } from '../../lib/site';
import { Container } from '../../components/PageShell';

export default async function NotFound() {
  const loc = asLocale(await getLocale());
  const t = await getTranslations({ locale: loc, namespace: 'NotFound' });
  const tc = await getTranslations({ locale: loc, namespace: 'Common' });
  return (
    <Container className="py-16">
      <h1 className="text-3xl font-bold text-slate-900">{t('title')}</h1>
      <p className="mt-3 max-w-[65ch] text-base text-slate-600">{t('text')}</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link href={href(loc, '/produk')} className="inline-flex min-h-11 items-center rounded-md bg-ocean-600 px-4 text-sm font-semibold text-white hover:bg-ocean-700">
          {tc('viewAll')}
        </Link>
        <Link href={href(loc)} className="inline-flex min-h-11 items-center px-2 text-sm font-semibold text-ocean-700 underline underline-offset-4">
          {tc('backHome')}
        </Link>
      </div>
    </Container>
  );
}
