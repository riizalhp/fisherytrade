import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { COMMODITIES, commodityBySlug, glossaryFor } from '../../../../lib/commodities';
import { absoluteUrl, alternates, asLocale, href } from '../../../../lib/site';
import { formatDateTime, formatKg, formatList } from '../../../../lib/format';
import { getProducts, latestStockUpdate, warehouseSlug } from '../../../../server/catalog';
import { Breadcrumbs } from '../../../../components/Breadcrumbs';
import { FaqList } from '../../../../components/FaqList';
import { JsonLd } from '../../../../components/JsonLd';
import { ProductCard } from '../../../../components/ProductCard';
import { Container, Notice, PageHeader, SectionTitle } from '../../../../components/PageShell';

export const revalidate = 60;

type Params = Promise<{ locale: string; slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale, slug } = await params;
  const loc = asLocale(locale);
  const commodity = commodityBySlug(slug);
  if (!commodity) return {};
  const t = await getTranslations({ locale: loc, namespace: 'Meta' });
  const products = (await getProducts()).data.filter((p) => p.commodity?.slug === slug);
  const name = commodity.name[loc];
  return {
    title: t('commodityTitle', { name }),
    description: t('commodityDescription', { name: name.toLowerCase() }),
    alternates: alternates(locale, `/komoditas/${slug}`),
    // Halaman tanpa produk tidak diindeks agar tidak menjadi halaman tipis.
    robots: products.length === 0 ? { index: false, follow: true } : undefined,
  };
}

export default async function CommodityPage({ params }: { params: Params }) {
  const { locale, slug } = await params;
  const loc = asLocale(locale);
  const commodity = commodityBySlug(slug);
  if (!commodity) notFound();

  const t = await getTranslations({ locale: loc, namespace: 'Commodity' });
  const tm = await getTranslations({ locale: loc, namespace: 'Meta' });
  const tc = await getTranslations({ locale: loc, namespace: 'Common' });
  const tn = await getTranslations({ locale: loc, namespace: 'Nav' });

  const res = await getProducts();
  const products = res.data
    .filter((p) => p.commodity?.slug === slug)
    .sort((a, b) => b.totalStockKg - a.totalStockKg);
  const name = commodity.name[loc];
  const lowerName = name.toLowerCase();

  const forms = Array.from(new Set(products.map((p) => p.form)));
  const warehouseMap = new Map<string, { code: string; name: string; city: string; kg: number }>();
  for (const p of products) {
    for (const s of p.stocks) {
      if (s.availableStockKg <= 0) continue;
      const prev = warehouseMap.get(s.warehouse.code);
      warehouseMap.set(s.warehouse.code, {
        code: s.warehouse.code,
        name: s.warehouse.name,
        city: s.warehouse.city,
        kg: (prev?.kg ?? 0) + s.availableStockKg,
      });
    }
  }
  const warehouses = Array.from(warehouseMap.values()).sort((a, b) => b.kg - a.kg);
  const minMoq = products.length ? Math.min(...products.map((p) => p.minOrderKg)) : 0;
  const updatedAt = latestStockUpdate(products);

  const intro =
    products.length === 0
      ? t('empty', { name: lowerName })
      : t(warehouses.length ? 'intro' : 'introNoStock', {
          count: products.length,
          name: lowerName,
          forms: formatList(forms, loc),
          warehouses: formatList(warehouses.map((w) => `${w.name} (${w.city})`), loc),
          moq: formatKg(minMoq, loc),
        });

  // Tabel bentuk olahan × grade: dari data produk.
  const formRows = forms.map((form) => {
    const items = products.filter((p) => p.form === form);
    return {
      form,
      grades: Array.from(new Set(items.map((p) => p.grade).filter(Boolean))) as string[],
      count: items.length,
    };
  });

  const terms = glossaryFor(products.flatMap((p) => [p.form, p.packaging, p.nameEn]));
  const faq =
    products.length === 0
      ? []
      : [
          { q: t('faqFormsQ', { name: lowerName }), a: t('faqFormsA', { forms: formatList(forms, loc) }) },
          { q: t('faqMoqQ', { name: lowerName }), a: t('faqMoqA', { name: lowerName, moq: formatKg(minMoq, loc) }) },
          ...(warehouses.length && updatedAt
            ? [
                {
                  q: t('faqWhereQ', { name: lowerName }),
                  a: t('faqWhereA', {
                    name: lowerName,
                    time: formatDateTime(updatedAt, loc),
                    list: formatList(warehouses.map((w) => `${w.name}, ${w.city} (${formatKg(w.kg, loc)})`), loc),
                  }),
                },
              ]
            : []),
        ];

  return (
    <>
      <PageHeader title={tm('commodityTitle', { name })} eyebrow={`${t('eyebrow')} · ${commodity.scientific}`} intro={intro}>
        <Breadcrumbs
          items={[
            { label: tc('home'), href: href(loc) },
            { label: tn('catalog'), href: href(loc, '/produk') },
            { label: name, href: href(loc, `/komoditas/${slug}`) },
          ]}
        />
      </PageHeader>

      <Container className="py-10">
        {!res.ok && (
          <div className="mb-6">
            <Notice tone="warning">{tc('loadError')}</Notice>
          </div>
        )}
        <p className="max-w-[65ch] text-base leading-6 text-slate-700">{commodity.about[loc]}</p>

        {products.length > 0 && (
          <section aria-labelledby="produk" className="mt-10">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <SectionTitle id="produk" title={t('productsTitle', { name })} />
              {updatedAt && <p className="text-sm tabular-nums text-slate-500">{tc('updated', { time: formatDateTime(updatedAt, loc) })}</p>}
            </div>
            <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {products.map((p) => (
                <ProductCard key={p.id} product={p} locale={loc} />
              ))}
            </div>
          </section>
        )}

        {formRows.length > 0 && (
          <section aria-labelledby="bentuk" className="mt-12">
            <SectionTitle id="bentuk" title={t('formsTitle')} />
            <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full min-w-[28rem] text-sm">
                <thead className="bg-slate-50 text-left text-slate-600">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-semibold">{t('colForm')}</th>
                    <th scope="col" className="px-4 py-3 font-semibold">{t('colGrade')}</th>
                    <th scope="col" className="px-4 py-3 text-right font-semibold">{t('colProducts')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {formRows.map((r) => (
                    <tr key={r.form}>
                      <td className="px-4 py-3 font-medium text-slate-900">{r.form}</td>
                      <td className="px-4 py-3 text-slate-600">{r.grades.join(', ') || '-'}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{r.count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {warehouses.length > 0 && (
          <section aria-labelledby="gudang" className="mt-12">
            <SectionTitle id="gudang" title={t('warehousesTitle', { name: lowerName })} />
            <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {warehouses.map((w) => (
                <li key={w.code} className="rounded-lg border border-slate-200 p-4">
                  <Link href={href(loc, `/gudang/${warehouseSlug(w.code)}`)} className="font-semibold text-slate-900 underline-offset-4 hover:underline">
                    {w.name}
                  </Link>
                  <p className="text-sm text-slate-600">{w.city}</p>
                  <p className="mt-1 text-sm font-semibold tabular-nums text-slate-900">{formatKg(w.kg, loc)}</p>
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className="mt-12 grid gap-10 lg:grid-cols-12">
          {faq.length > 0 && (
            <section aria-labelledby="faq" className="lg:col-span-7">
              <SectionTitle id="faq" title={tc('faqTitle')} />
              <div className="mt-4">
                <FaqList items={faq} />
              </div>
            </section>
          )}
          {terms.length > 0 && (
            <section aria-labelledby="istilah" className="lg:col-span-5">
              <SectionTitle id="istilah" title={tc('termsTitle')} />
              <dl className="mt-4 space-y-3">
                {terms.map((g) => (
                  <div key={g.term} className="rounded-lg border border-slate-200 p-4">
                    <dt className="font-semibold text-slate-900">{g.term}</dt>
                    <dd className="mt-1 text-sm leading-6 text-slate-600">{g.definition[loc]}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
        </div>

        <nav aria-labelledby="lain" className="mt-12 border-t border-slate-200 pt-6">
          <h2 id="lain" className="text-base font-semibold text-slate-900">{t('otherCommodities')}</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {COMMODITIES.filter((c) => c.slug !== slug).map((c) => (
              <li key={c.slug}>
                <Link href={href(loc, `/komoditas/${c.slug}`)} className="inline-flex min-h-11 items-center rounded-md border border-slate-200 px-4 text-sm font-medium text-slate-800 hover:bg-slate-50">
                  {c.name[loc]}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </Container>

      {products.length > 0 && (
        <JsonLd
          data={{
            '@context': 'https://schema.org',
            '@type': 'ItemList',
            name: tm('commodityTitle', { name }),
            itemListElement: products.map((p, i) => ({
              '@type': 'ListItem',
              position: i + 1,
              url: absoluteUrl(href(loc, `/produk/${p.slug}`)),
              name: loc === 'en' ? p.nameEn : p.nameId,
            })),
          }}
        />
      )}
    </>
  );
}
