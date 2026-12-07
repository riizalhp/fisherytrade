import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { alternates, asLocale, href } from '../../../../lib/site';
import { formatDateTime } from '../../../../lib/format';
import { getProducts, getWarehouses, stockByWarehouse, warehouseSlug } from '../../../../server/catalog';
import { Breadcrumbs } from '../../../../components/Breadcrumbs';
import { DetailImageGallery } from '../../../../components/DetailImageGallery';
import { ProductCard } from '../../../../components/ProductCard';
import { Container, Notice, PageHeader } from '../../../../components/PageShell';

export const revalidate = 60;

type Params = Promise<{ locale: string; kode: string }>;

async function findWarehouse(kode: string) {
  const res = await getWarehouses();
  return { ok: res.ok, warehouse: res.data.find((w) => warehouseSlug(w.code) === kode.toLowerCase()) ?? null };
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale, kode } = await params;
  const { warehouse } = await findWarehouse(kode);
  if (!warehouse) return { robots: { index: false, follow: true } };
  const t = await getTranslations({ locale: asLocale(locale), namespace: 'Meta' });
  const values = { name: warehouse.name, city: warehouse.city, province: warehouse.province };
  return {
    title: t('warehouseTitle', values),
    description: t('warehouseDescription', values),
    alternates: alternates(locale, `/gudang/${warehouseSlug(warehouse.code)}`),
  };
}

export default async function WarehouseDetailPage({ params }: { params: Params }) {
  const { locale, kode } = await params;
  const loc = asLocale(locale);
  const t = await getTranslations({ locale: loc, namespace: 'Warehouses' });
  const tc = await getTranslations({ locale: loc, namespace: 'Common' });

  const { ok, warehouse } = await findWarehouse(kode);
  if (!warehouse) {
    if (ok) notFound();
    return (
      <Container className="py-12">
        <Notice tone="warning">{tc('loadError')}</Notice>
      </Container>
    );
  }

  const productsRes = await getProducts();
  const rows = stockByWarehouse(productsRes.data, warehouse.id)
    .filter((r) => r.availableStockKg > 0)
    .sort((a, b) => b.availableStockKg - a.availableStockKg);
  const updated = rows.reduce<string | null>((l, r) => (!l || r.updatedAt > l ? r.updatedAt : l), null);

  return (
    <>
      <PageHeader
        title={warehouse.name}
        eyebrow={`${warehouse.city}, ${warehouse.province} · ${warehouse.code}`}
        intro={t('detailIntro', { name: warehouse.name, city: warehouse.city, province: warehouse.province })}
      >
        <Breadcrumbs
          items={[
            { label: tc('home'), href: href(loc) },
            { label: t('title'), href: href(loc, '/gudang') },
            { label: warehouse.name, href: href(loc, `/gudang/${warehouseSlug(warehouse.code)}`) },
          ]}
        />
      </PageHeader>

      <Container className="py-10">
        {(warehouse.images?.length || warehouse.image) && (
          <div className="mb-8">
            <DetailImageGallery
              images={
                warehouse.images?.length
                  ? warehouse.images
                  : warehouse.image
                    ? [warehouse.image]
                    : []
              }
              alt={warehouse.name}
              missingLabel={tc('photoMissing')}
              aspectClassName="aspect-[21/9] sm:aspect-[24/8]"
              frameClassName="rounded-2xl border border-slate-200/90 bg-slate-100 shadow-xs"
              overlay={
                <>
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/70 via-slate-950/20 to-transparent" />
                  <div className="pointer-events-none absolute bottom-4 left-4 right-4 sm:bottom-6 sm:left-6 sm:right-6 flex flex-wrap items-end justify-between gap-3 text-white">
                    <div>
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-slate-900/80 px-2.5 py-0.5 text-xs font-semibold backdrop-blur-md mb-2">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                        {warehouse.storageCondition || warehouse.storageTypes?.join(' · ') || warehouse.tag || 'Cold Storage'}
                      </span>
                      <p className="text-xs sm:text-sm text-slate-200">
                        {warehouse.address || `${warehouse.city}, ${warehouse.province}`}
                      </p>
                    </div>
                    <span className="rounded-lg bg-white/90 backdrop-blur-xs px-2.5 py-1 text-xs font-black uppercase tracking-wider text-slate-900">
                      {warehouse.code}
                    </span>
                  </div>
                </>
              }
            />
          </div>
        )}

        {warehouse.address && (
          <p className="text-sm text-slate-600">
            <span className="font-medium text-slate-900">{t('address')}:</span> {warehouse.address}
          </p>
        )}
        {!productsRes.ok && (
          <div className="mt-6">
            <Notice tone="warning">{tc('loadError')}</Notice>
          </div>
        )}

        <div className="mt-8 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-slate-900">{t('stockTitle')}</h2>
            <p className="text-xs text-slate-500 mt-1">
              {loc === 'en'
                ? `Available physical products ready for dispatch at ${warehouse.name}`
                : `Daftar komoditas siap muat dan kirim langsung dari ${warehouse.name}`}
            </p>
          </div>
          {updated && <p className="text-xs sm:text-sm tabular-nums text-slate-500">{tc('updated', { time: formatDateTime(updated, loc) })}</p>}
        </div>

        {rows.length > 0 ? (
          <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {rows.map(({ product, availableStockKg }) => (
              <ProductCard
                key={product.id}
                product={product}
                locale={loc}
                warehouseContext={{
                  warehouseCode: warehouse.code,
                  warehouseName: warehouse.name,
                  availableStockKg,
                }}
              />
            ))}
          </div>
        ) : (
          productsRes.ok && <p className="mt-4 text-slate-600">{t('stockEmpty')}</p>
        )}
      </Container>
    </>
  );
}
