import React from 'react';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { asLocale, href } from '../../../../../lib/site';
import { formatKg } from '../../../../../lib/format';
import { getProductBySlug } from '../../../../../server/catalog';
import { requireUser } from '../../../../../server/require-user';
import { startNegotiationAction } from '../../../../../server/account-actions';
import { Notice } from '../../../../../components/PageShell';

export default async function StartNegotiationPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ produk?: string; gudang?: string; error?: string }>;
}) {
  const { locale } = await params;
  const loc = asLocale(locale);
  const sp = await searchParams;
  const slug = (sp.produk ?? '').slice(0, 200);
  const code = (sp.gudang ?? '').toUpperCase().slice(0, 40);
  const self = `${href(loc, '/akun/negosiasi/mulai')}?produk=${encodeURIComponent(slug)}${code ? `&gudang=${encodeURIComponent(code)}` : ''}`;
  await requireUser(loc, self);

  const t = await getTranslations({ locale: loc, namespace: 'Account' });
  const tc = await getTranslations({ locale: loc, namespace: 'Common' });

  const { ok, product } = slug ? await getProductBySlug(slug) : { ok: true, product: null };
  if (!product) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold text-slate-900">{t('startTitle')}</h1>
        <Notice tone="warning">{ok ? t('productMissing') : tc('loadError')}</Notice>
        <Link href={href(loc, '/produk')} className="inline-flex min-h-11 items-center rounded-md bg-ocean-600 px-4 text-sm font-semibold text-white">
          {t('toCatalog')}
        </Link>
      </div>
    );
  }

  const name = loc === 'en' ? product.nameEn : product.nameId;
  const options = product.stocks.filter((s) => s.availableStockKg > 0);
  const selected = options.some((s) => s.warehouse.code === code) ? code : '';
  const field =
    'mt-1 w-full rounded-md border border-slate-300 bg-white px-3 text-base focus:border-ocean-600 focus:outline-none focus:ring-2 focus:ring-ocean-600/20';

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold text-slate-900">{t('startTitle')}</h1>
      <p className="mt-2 text-slate-600">{t('startIntro')}</p>

      {sp.error && (
        <div className="mt-4">
          <Notice tone="warning">{sp.error === 'produk' ? t('productMissing') : tc('loadError')}</Notice>
        </div>
      )}

      <form action={startNegotiationAction} className="mt-6 space-y-5">
        <input type="hidden" name="locale" value={loc} />
        <input type="hidden" name="produk" value={product.slug} />

        <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
          <p className="text-sm text-slate-500">{t('startProduct')}</p>
          <p className="font-semibold text-slate-900">{name}</p>
          <p className="text-sm tabular-nums text-slate-600">
            {product.form} · {tc('moq')} {formatKg(product.minOrderKg, loc)}
          </p>
        </div>

        <div>
          <label htmlFor="start-gudang" className="block text-sm font-medium text-slate-800">{t('startWarehouse')}</label>
          <select id="start-gudang" name="gudang" defaultValue={selected} className={`${field} h-12`}>
            <option value="">{t('anyWarehouse')}</option>
            {options.map((s) => (
              <option key={s.warehouse.code} value={s.warehouse.code}>
                {s.warehouse.name} ({s.warehouse.city}) · {formatKg(s.availableStockKg, loc)}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="start-message" className="block text-sm font-medium text-slate-800">{t('firstMessage')}</label>
          <textarea
            id="start-message"
            name="message"
            rows={5}
            maxLength={4000}
            defaultValue={t('firstMessageDefault', { product: name })}
            className={`${field} py-2`}
          />
        </div>

        <button type="submit" className="inline-flex min-h-12 items-center rounded-md bg-ocean-600 px-6 text-base font-semibold text-white hover:bg-ocean-700">
          {t('startSubmit')}
        </button>
      </form>
    </div>
  );
}
