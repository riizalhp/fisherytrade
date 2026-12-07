import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { SendIcon } from '@fisherytrade/ui/icons';
import { glossaryFor } from '../../../../lib/commodities';
import { absoluteUrl, alternates, asLocale, href } from '../../../../lib/site';
import { formatDateTime, formatIdr, formatKg, formatList, formatUsd } from '../../../../lib/format';
import { getProductBySlug, getProducts, warehouseSlug } from '../../../../server/catalog';
import { Breadcrumbs } from '../../../../components/Breadcrumbs';
import { FaqList } from '../../../../components/FaqList';
import { JsonLd } from '../../../../components/JsonLd';
import { ProductCard, isLowStock } from '../../../../components/ProductCard';
import { DetailImageGallery } from '../../../../components/DetailImageGallery';
import { Container, Notice, SectionTitle } from '../../../../components/PageShell';
import { AddToDraftButton } from '../../../../components/catalog/AddToDraftButton';

export const revalidate = 60;

type Params = Promise<{ locale: string; slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale, slug } = await params;
  const loc = asLocale(locale);
  const { product } = await getProductBySlug(slug);
  if (!product) return { robots: { index: false, follow: true } };
  const name = loc === 'en' ? product.nameEn : product.nameId;
  const tc = await getTranslations({ locale: loc, namespace: 'Common' });
  const description = [
    `${name}. ${tc('form')}: ${product.form}.`,
    product.grade ? `${tc('grade')}: ${product.grade}.` : '',
    `${tc('moq')}: ${formatKg(product.minOrderKg, loc)}.`,
    `${tc('refPrice')}: ${formatIdr(product.refPriceIdr, loc)}${tc('perKg')}.`,
  ]
    .filter(Boolean)
    .join(' ');
  return {
    title: name,
    description,
    alternates: alternates(locale, `/produk/${slug}`),
    openGraph: { title: name, description, images: product.images[0] ? [product.images[0]] : undefined },
  };
}

export default async function ProductDetailPage({ params }: { params: Params }) {
  const { locale, slug } = await params;
  const loc = asLocale(locale);
  const t = await getTranslations({ locale: loc, namespace: 'Product' });
  const tc = await getTranslations({ locale: loc, namespace: 'Common' });

  const { ok, product } = await getProductBySlug(slug);
  if (!product) {
    if (ok) notFound();
    return (
      <Container className="py-12">
        <Notice tone="warning">{tc('loadError')}</Notice>
      </Container>
    );
  }

  const name = loc === 'en' ? product.nameEn : product.nameId;
  const description = loc === 'en' ? product.descriptionEn : product.descriptionId;
  const inStock = product.stocks.filter((s) => s.availableStockKg > 0);
  const startUrl = (code?: string) =>
    `${href(loc, '/akun/negosiasi/mulai')}?produk=${encodeURIComponent(product.slug)}${code ? `&gudang=${encodeURIComponent(code)}` : ''}`;

  const all = await getProducts();
  const related = product.commodity
    ? all.data.filter((p) => p.commodity?.slug === product.commodity?.slug && p.id !== product.id).slice(0, 4)
    : [];
  const terms = glossaryFor([product.form, product.packaging, product.nameEn]);

  const price = formatIdr(product.refPriceIdr, loc);
  const faq = [
    { q: t('faq1q', { name }), a: t('faq1a', { name, moq: formatKg(product.minOrderKg, loc), packaging: product.packaging }) },
    {
      q: t('faq2q', { name }),
      a:
        inStock.length > 0 && product.stockUpdatedAt
          ? t('faq2a', {
              time: formatDateTime(product.stockUpdatedAt, loc),
              list: formatList(
                inStock.map((s) => `${s.warehouse.name}, ${s.warehouse.city} (${formatKg(s.availableStockKg, loc)})`),
                loc
              ),
            })
          : t('faq2aNone', { name }),
    },
    { q: t('faq3q', { name }), a: t('faq3a', { name, price }) },
  ];

  const crumbs = [
    { label: tc('home'), href: href(loc) },
    { label: t('breadcrumbCatalog'), href: href(loc, '/produk') },
    ...(product.commodity
      ? [{ label: product.commodity.name[loc], href: href(loc, `/komoditas/${product.commodity.slug}`) }]
      : []),
    { label: name, href: href(loc, `/produk/${product.slug}`) },
  ];

  const productSchema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name,
    sku: product.sku,
    url: absoluteUrl(href(loc, `/produk/${product.slug}`)),
    description: description || `${name}, ${product.form}, ${product.packaging}`,
    brand: { '@type': 'Brand', name: 'FisheryTrade' },
    additionalProperty: [
      { '@type': 'PropertyValue', name: tc('species'), value: product.scientificName || product.species },
      { '@type': 'PropertyValue', name: tc('form'), value: product.form },
      ...(product.grade ? [{ '@type': 'PropertyValue', name: tc('grade'), value: product.grade }] : []),
      { '@type': 'PropertyValue', name: tc('packaging'), value: product.packaging },
      { '@type': 'PropertyValue', name: tc('storageType'), value: product.storageType },
      ...(product.storageRequirement
        ? [{ '@type': 'PropertyValue', name: tc('storageCondition'), value: product.storageRequirement }]
        : []),
    ],
    offers: {
      '@type': 'Offer',
      priceCurrency: 'IDR',
      price: product.refPriceIdr,
      priceSpecification: {
        '@type': 'UnitPriceSpecification',
        price: product.refPriceIdr,
        priceCurrency: 'IDR',
        unitCode: 'KGM',
        referenceQuantity: { '@type': 'QuantitativeValue', value: 1, unitCode: 'KGM' },
      },
      eligibleQuantity: { '@type': 'QuantitativeValue', minValue: product.minOrderKg, unitCode: 'KGM' },
      availability: product.totalStockKg > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      seller: { '@type': 'Organization', name: 'FisheryTrade' },
      description: tc('priceNote'),
    },
  };
  if (product.images[0]) productSchema.image = absoluteUrl(product.images[0]);

  return (
    <>
      <Container className="py-6">
        <Breadcrumbs items={crumbs} />
      </Container>

      <Container className="grid gap-10 pb-12 lg:grid-cols-2">
        <figure>
          <DetailImageGallery
            images={
              product.images.length > 0
                ? product.images
                : product.photo?.src
                  ? [product.photo.src]
                  : []
            }
            alt={`${name}, ${product.form}`}
            missingLabel={tc('photoMissing')}
            aspectClassName="aspect-[4/3]"
            frameClassName="rounded-xl border border-slate-200 bg-slate-100"
            priority
          />
          <figcaption className="mt-2 text-xs text-slate-500">{tc('photoCaption')}</figcaption>
        </figure>

        <div>
          <p className="text-sm italic text-slate-500">{product.scientificName || product.species}</p>
          <h1 className="mt-1 text-3xl font-bold leading-9 tracking-tight text-slate-900 sm:text-4xl sm:leading-[2.75rem]">{name}</h1>
          {description && <p className="mt-3 max-w-[65ch] text-base leading-6 text-slate-600">{description}</p>}

          <div className="mt-6 rounded-xl border border-slate-200 p-5">
            <p className="text-sm text-slate-500">{tc('refPrice')}</p>
            <p className="mt-1 tabular-nums">
              <span className="text-3xl font-bold text-slate-900">{price}</span>
              <span className="text-base text-slate-500">{tc('perKg')}</span>
              {product.refPriceUsd != null && (
                <span className="ml-3 text-sm text-slate-500">
                  {formatUsd(product.refPriceUsd, loc)}
                  {tc('perKg')}
                </span>
              )}
            </p>
            <p className="mt-2 text-sm leading-5 text-slate-600">{tc('priceNote')}</p>

            <dl className="mt-4 grid grid-cols-2 gap-4 border-t border-slate-100 pt-4 text-sm">
              <div>
                <dt className="text-slate-500">{tc('moqLong')}</dt>
                <dd className="mt-0.5 text-base font-semibold tabular-nums text-slate-900">{formatKg(product.minOrderKg, loc)}</dd>
              </div>
              <div>
                <dt className="text-slate-500">{tc('totalStock')}</dt>
                <dd className="mt-0.5 text-base font-semibold tabular-nums text-slate-900">
                  {product.totalStockKg > 0 ? formatKg(product.totalStockKg, loc) : tc('stockOut')}
                </dd>
                {isLowStock(product) && <dd className="text-xs font-medium text-amber-800">{tc('lowStock')}</dd>}
              </div>
            </dl>

            <div className="mt-5 hidden sm:block">
              <AddToDraftButton
                product={{
                  slug: product.slug,
                  name: product.nameId,
                  nameEn: product.nameEn,
                  form: product.form,
                  grade: product.grade,
                  minOrderKg: product.minOrderKg,
                  indicativePricePerKg: product.refPriceIdr || undefined,
                  imageSrc: product.photo?.src,
                  stocks: product.stocks,
                }}
                locale={loc}
              />
              <p className="mt-2 text-center text-xs text-slate-500">{t('ctaNote')}</p>
            </div>
          </div>

          <h2 className="mt-8 text-xl font-bold text-slate-900">{t('specsTitle')}</h2>
          <dl className="mt-3 divide-y divide-slate-100 text-sm">
            {[
              [t('sku'), product.sku],
              [t('scientificName'), product.scientificName || product.species],
              [tc('form'), product.form],
              ...(product.grade ? [[tc('grade'), product.grade]] : []),
              [tc('packaging'), product.packaging],
              [tc('storageType'), product.storageType],
              ...(product.storageRequirement ? [[tc('storageCondition'), product.storageRequirement]] : []),
              [tc('moqLong'), formatKg(product.minOrderKg, loc)],
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between gap-4 py-2.5">
                <dt className="text-slate-500">{label}</dt>
                <dd className="text-right font-medium text-slate-900">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </Container>

      <section aria-labelledby="stok-gudang" className="border-t border-slate-200 bg-slate-50 py-10">
        <Container>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <SectionTitle id="stok-gudang" title={t('stockTitle')} />
            {product.stockUpdatedAt && (
              <p className="text-sm tabular-nums text-slate-500">{tc('updated', { time: formatDateTime(product.stockUpdatedAt, loc) })}</p>
            )}
          </div>
          {product.stocks.length > 0 ? (
            <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200 bg-white">
              <table className="w-full min-w-[36rem] text-sm">
                <thead className="text-left text-slate-600">
                  <tr className="border-b border-slate-200">
                    <th scope="col" className="px-4 py-3 font-semibold">{t('colWarehouse')}</th>
                    <th scope="col" className="px-4 py-3 font-semibold">{t('colCity')}</th>
                    <th scope="col" className="px-4 py-3 text-right font-semibold">{t('colStock')}</th>
                    <th scope="col" className="px-4 py-3 text-right font-semibold">{t('colAction')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {product.stocks.map((s) => (
                    <tr key={s.warehouse.id}>
                      <td className="px-4 py-3">
                        <Link href={href(loc, `/gudang/${warehouseSlug(s.warehouse.code)}`)} className="font-medium text-slate-900 underline-offset-4 hover:underline">
                          {s.warehouse.name}
                        </Link>
                        <span className="block font-mono text-xs text-slate-500">{s.warehouse.code}</span>
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {s.warehouse.city}
                        {s.warehouse.province ? `, ${s.warehouse.province}` : ''}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums text-slate-900">
                        {s.availableStockKg > 0 ? formatKg(s.availableStockKg, loc) : <span className="font-normal text-slate-500">{tc('stockOut')}</span>}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {s.availableStockKg > 0 && (
                          <Link href={startUrl(s.warehouse.code)} className="inline-flex min-h-11 items-center text-sm font-semibold text-ocean-700 underline underline-offset-4">
                            {t('requestHere')}
                          </Link>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="mt-4 text-slate-600">{t('noStock')}</p>
          )}
        </Container>
      </section>

      <Container className="grid gap-10 py-12 lg:grid-cols-12">
        <section aria-labelledby="faq-produk" className="lg:col-span-7">
          <SectionTitle id="faq-produk" title={tc('faqTitle')} />
          <div className="mt-4">
            <FaqList items={faq} />
          </div>
        </section>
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
      </Container>

      {related.length > 0 && product.commodity && (
        <section aria-labelledby="terkait" className="border-t border-slate-200 py-12">
          <Container>
            <SectionTitle id="terkait" title={t('relatedTitle', { name: product.commodity.name[loc] })} />
            <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {related.map((p) => (
                <ProductCard key={p.id} product={p} locale={loc} />
              ))}
            </div>
          </Container>
        </section>
      )}

      {/* Bilah bawah ponsel: harga dan tindakan utama tetap terlihat. */}
      <div className="sticky bottom-0 z-30 border-t border-slate-200 bg-white px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 sm:hidden">
        <div className="flex items-center justify-between gap-3">
          <p className="tabular-nums">
            <span className="block text-xs text-slate-500">{tc('refPrice')}</span>
            <span className="font-bold text-slate-900">{price}</span>
            <span className="text-sm text-slate-500">{tc('perKg')}</span>
          </p>
          <AddToDraftButton
            product={{
              slug: product.slug,
              name: product.nameId,
              nameEn: product.nameEn,
              form: product.form,
              grade: product.grade,
              minOrderKg: product.minOrderKg,
              indicativePricePerKg: product.refPriceIdr || undefined,
              imageSrc: product.photo?.src,
              stocks: product.stocks,
            }}
            locale={loc}
            variant="sticky"
          />
        </div>
      </div>

      <JsonLd data={productSchema} />
    </>
  );
}
