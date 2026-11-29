import React from 'react';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import {
  ChevronRightIcon,
  ClockIcon,
  FileTextIcon,
  PackageIcon,
  SearchIcon,
  ShieldCheckIcon,
  CheckIcon,
  FilterIcon,
  SendIcon,
} from '@fisherytrade/ui/icons';
import { COMMODITIES } from '../../../lib/commodities';
import { asLocale, href, site } from '../../../lib/site';
import { formatDate, formatDateTime, formatIdr, formatKg } from '../../../lib/format';
import {
  getProducts,
  getWarehouses,
  latestStockUpdate,
  stockByWarehouse,
  warehouseSlug,
} from '../../../server/catalog';
import { buildFaq } from '../../../server/faq';
import { getBanners } from '../../../server/banners';
import { ProductCard } from '../../../components/ProductCard';
import { HeroBannerSlider } from '../../../components/HeroBannerSlider';
import { ProductImage } from '../../../components/ProductImage';
import { WarehouseCard } from '../../../components/WarehouseCard';
import { FaqList } from '../../../components/FaqList';
import { JsonLd } from '../../../components/JsonLd';
import { Container, Notice, SectionTitle } from '../../../components/PageShell';

export const revalidate = 60;

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const loc = asLocale(locale);
  const isEn = loc === 'en';

  const t = await getTranslations({ locale: loc, namespace: 'Home' });
  const tc = await getTranslations({ locale: loc, namespace: 'Common' });
  const tn = await getTranslations({ locale: loc, namespace: 'Nav' });
  const ts = await getTranslations({ locale: loc, namespace: 'Steps' });

  const [productsRes, warehousesRes, banners] = await Promise.all([
    getProducts(),
    getWarehouses(),
    getBanners({ onlyActive: true }),
  ]);
  const products = productsRes.data;
  const warehouses = warehousesRes.data;
  const loadFailed = !productsRes.ok || !warehousesRes.ok;

  const updatedAt = latestStockUpdate(products);
  const totalStock = products.reduce((acc, p) => acc + p.totalStockKg, 0);

  const stockRows = products
    .flatMap((p) =>
      p.stocks
        .filter((s) => s.availableStockKg > 0)
        .map((s) => ({ product: p, warehouse: s.warehouse, kg: s.availableStockKg }))
    )
    .sort((a, b) => b.kg - a.kg)
    .slice(0, 6);

  const featured = [...products].sort((a, b) => b.totalStockKg - a.totalStockKg).slice(0, 8);

  const steps = ts.raw('short') as Array<{ title: string; desc: string }>;
  const faq = await buildFaq(loc, ['moq', 'price', 'pay', 'docs', 'where', 'seller'], { products, warehouses });

  const websiteSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: site.name,
    url: site.url,
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${site.url}/${loc}/produk?q={search_term_string}`,
      },
      'query-input': 'required name=search_term_string',
    },
  };

  const itemListSchema = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: isEn ? 'Featured Frozen Seafood Products' : 'Produk Unggulan Hasil Laut Beku',
    itemListElement: featured.map((p, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      url: `${site.url}/${loc}/produk/${p.slug}`,
      name: isEn ? p.nameEn : p.nameId,
    })),
  };

  const howToSchema = {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name: isEn ? 'How to Buy Frozen Seafood from FisheryTrade' : 'Cara Membeli Hasil Laut Beku di FisheryTrade',
    step: steps.map((s, idx) => ({
      '@type': 'HowToStep',
      position: idx + 1,
      name: s.title,
      text: s.desc,
    })),
  };

  return (
    <>
      <JsonLd data={[websiteSchema, itemListSchema, howToSchema]} />

      <div className="w-full bg-slate-50/60 min-h-screen py-4 sm:py-6">
        <Container className="space-y-6 sm:space-y-8">
          {/* ========================================================
             1. HERO PROMO BANNER 16:9 (Satu Gambar Utama)
             ======================================================== */}
          {banners.length > 0 ? (
            <HeroBannerSlider banners={banners} locale={loc} />
          ) : (
            <section
              aria-label="Banner Promo Ekspor"
              className="relative overflow-hidden rounded-2xl sm:rounded-3xl border border-slate-200/90 bg-gradient-to-br from-slate-900 via-slate-900 to-ocean-900 px-5 py-9 sm:px-10 sm:py-14"
            >
              <div className="max-w-xl space-y-3">
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-ocean-300">
                  {isEn ? 'Frozen seafood from Indonesia' : 'Hasil laut beku Indonesia'}
                </p>
                <h1 className="text-xl sm:text-3xl font-bold leading-snug text-white">
                  {isEn
                    ? 'Single seller, cold chain from our own warehouses'
                    : 'Penjual tunggal, rantai dingin dari gudang kami sendiri'}
                </h1>
                <p className="text-xs sm:text-sm leading-relaxed text-slate-300">
                  {products.length > 0
                    ? isEn
                      ? 'Every product listed is stocked by us. Final price and volume are agreed in the negotiation chat.'
                      : 'Setiap produk yang tampil adalah stok kami. Harga dan volume final disepakati di ruang negosiasi.'
                    : isEn
                      ? 'The catalog is being prepared. Register a buyer account to be contacted when stock is available.'
                      : 'Katalog sedang disiapkan. Daftar akun pembeli agar dihubungi saat stok tersedia.'}
                </p>
                <Link
                  href={products.length > 0 ? href(loc, '/produk') : href(loc, '/daftar')}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-white px-4 text-sm font-semibold text-slate-900 transition-colors hover:bg-slate-100"
                >
                  <span>{products.length > 0 ? tn('catalogAll') : tc('registerBuyer')}</span>
                  <ChevronRightIcon size={16} aria-hidden="true" />
                </Link>
              </div>
            </section>
          )}

          {/* ========================================================
             2. BAR PENCARIAN & CHIPS FILTER KOMODITAS (Persis Mockup HP)
             ======================================================== */}
          <section aria-label={tn('search')} className="space-y-3">
            <form action={href(loc, '/produk')} method="get" role="search">
              <div className="relative flex items-center rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xs focus-within:border-ocean-600 focus-within:ring-2 focus-within:ring-ocean-600/20 transition-all">
                <SearchIcon size={18} aria-hidden="true" className="ml-3 text-slate-400 shrink-0" />
                <input
                  name="q"
                  type="search"
                  placeholder={tn('searchPlaceholder')}
                  className="h-10 sm:h-11 min-w-0 flex-1 bg-transparent px-3 text-xs sm:text-sm text-slate-900 outline-none placeholder:text-slate-400"
                />
                <a
                  href="#filter-chips"
                  className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 mr-1 text-xs font-semibold text-slate-600 hover:text-ocean-700 hover:bg-slate-50 rounded-lg transition-colors border border-slate-200"
                  aria-label="Filter"
                >
                  <FilterIcon size={14} aria-hidden="true" />
                  <span>Filter</span>
                </a>
                <button
                  type="submit"
                  className="inline-flex h-10 sm:h-11 items-center justify-center rounded-xl bg-ocean-600 px-5 text-xs sm:text-sm font-semibold text-white shadow-2xs hover:bg-ocean-700 transition-colors shrink-0"
                >
                  {t('searchButton')}
                </button>
              </div>
            </form>

            {/* Quick Commodity Chips â€” hanya tampil bila katalog sudah berisi produk */}
            <div
              id="filter-chips"
              className={`items-center gap-2 overflow-x-auto no-scrollbar py-1 ${products.length > 0 ? 'flex' : 'hidden'}`}
            >
              <Link
                href={href(loc, '/produk')}
                className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:border-ocean-600 hover:text-ocean-700 transition-colors shadow-2xs"
              >
                <span>{isEn ? 'All Products' : 'Semua Produk'}</span>
              </Link>
              {COMMODITIES.map((c) => (
                <Link
                  key={c.slug}
                  href={href(loc, `/komoditas/${c.slug}`)}
                  className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-700 hover:border-ocean-600 hover:text-ocean-700 transition-colors shadow-2xs"
                >
                  <span>{c.name[loc]}</span>
                </Link>
              ))}
            </div>
          </section>

          {/* ========================================================
             3. PRODUK UNGGULAN (KATALOG PRIORITAS - Persis Mockup HP)
             ======================================================== */}
          <section aria-labelledby="produk-unggulan" className="space-y-3 sm:space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2
                  id="produk-unggulan"
                  className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2 leading-tight"
                >
                  <span>{isEn ? 'Featured Products' : 'Produk Unggulan'}</span>
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  {isEn
                    ? 'Ready stock ready to ship from our certified warehouses'
                    : 'Stok siap ekspor langsung dari cold storage berizin'}
                </p>
              </div>

              <Link
                href={href(loc, '/produk')}
                className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-ocean-700 hover:text-ocean-800 transition-colors pt-0.5 shrink-0"
              >
                <span>{isEn ? 'View All' : 'Lihat Semua'}</span>
                <ChevronRightIcon size={14} aria-hidden="true" />
              </Link>
            </div>

            {featured.length === 0 && (
              <EmptySection
                title={isEn ? 'No products in the catalog yet' : 'Belum ada produk di katalog'}
                desc={
                  isEn
                    ? 'Our team is preparing the first stock list. Register a buyer account and we will contact you as soon as stock is available.'
                    : 'Tim kami sedang menyiapkan daftar stok pertama. Daftar akun pembeli agar dihubungi begitu stok tersedia.'
                }
                action={{ href: href(loc, '/daftar'), label: tc('registerBuyer') }}
              />
            )}

            {/* Mobile: Horizontal Swipe Gallery (Aligned to 16px Grid, Clean Spaced Layout) */}
            <div
              className={`lg:hidden overflow-x-auto no-scrollbar gap-3.5 pb-2 pt-1 snap-x snap-mandatory ${
                featured.length > 0 ? 'flex' : 'hidden'
              }`}
            >
              {featured.map((p) => {
                const photo = p.photo?.src ?? null;
                const name = isEn ? p.nameEn : p.nameId;
                const warehousesWithStock = p.stocks.filter((s) => s.availableStockKg > 0).length;

                return (
                  <div
                    key={p.id}
                    className="w-[204px] sm:w-[224px] shrink-0 snap-start rounded-2xl border border-slate-200/90 bg-white p-3 shadow-2xs hover:border-ocean-600 hover:shadow-md transition-all flex flex-col justify-between"
                  >
                    <div>
                      {/* Media container 16:9 (clean without text overlay) */}
                      <div className="aspect-[16/9] rounded-xl overflow-hidden bg-slate-50 border border-slate-100 relative">
                        <ProductImage
                          src={photo}
                          alt={name}
                          missingLabel={tc('photoMissing')}
                          className="object-cover w-full h-full"
                        />
                      </div>

                      {/* Product Name (2 lines, never truncates with ugly ellipsis) */}
                      <h3 className="mt-2 font-bold text-slate-900 text-xs sm:text-sm leading-snug line-clamp-2 min-h-[2.25rem]">
                        <Link href={href(loc, `/produk/${p.slug}`)} className="hover:text-ocean-700 transition-colors">
                          {name}
                        </Link>
                      </h3>

                      {/* Form, Grade & Warehouse Location */}
                      <p className="text-[11px] text-slate-500 truncate mt-0.5">
                        {p.grade ? `${p.grade} Â· ` : ''}{p.form}{warehousesWithStock > 0 ? (isEn ? ` Â· In ${warehousesWithStock} warehouses` : ` Â· Di ${warehousesWithStock} gudang`) : ''}
                      </p>

                      {/* MOQ & Total Stock Available */}
                      <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-600 font-medium border-t border-slate-100 pt-1.5">
                        <span>MOQ {formatKg(p.minOrderKg, loc)}</span>
                        <span className="text-slate-300">Â·</span>
                        <span className="text-emerald-700 font-bold">{formatKg(p.totalStockKg, loc)}</span>
                      </div>
                    </div>

                    {/* Price and Full-Width CTA Button (No more tumpuk-tumpuk) */}
                    <div className="mt-2 pt-2 border-t border-slate-100 flex flex-col gap-1.5">
                      <div className="flex items-baseline justify-between">
                        <span className="text-[10px] text-slate-400 font-medium">
                          {isEn ? 'Ref. Price' : 'Harga acuan'}
                        </span>
                        <span className="text-xs sm:text-sm font-extrabold text-slate-900 tabular-nums whitespace-nowrap">
                          {formatIdr(p.refPriceIdr, loc)}<span className="text-[10px] font-normal text-slate-500">/kg</span>
                        </span>
                      </div>

                      <Link
                        href={href(loc, `/produk/${p.slug}`)}
                        className="inline-flex h-8 w-full items-center justify-center rounded-lg bg-ocean-600 text-xs font-semibold text-white shadow-2xs hover:bg-ocean-700 active:scale-[0.98] transition-all"
                      >
                        {isEn ? 'Request Quote' : 'Minta Penawaran'}
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop: 4-Column Clean Grid */}
            <div className={featured.length > 0 ? 'hidden lg:grid grid-cols-4 gap-5' : 'hidden'}>
              {featured.map((p) => (
                <ProductCard key={p.id} product={p} locale={loc} />
              ))}
            </div>
          </section>

          {/* ========================================================
             4. ALUR TRANSAKSI & PENGIRIMAN
             ======================================================== */}
          <section aria-labelledby="alur-transaksi" className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-7 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-4">
              <div>
                <h2 id="alur-transaksi" className="text-sm sm:text-base font-bold uppercase tracking-wider text-slate-900">
                  {isEn ? 'Direct Transaction Workflow' : 'Alur Transaksi & Pengiriman'}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {isEn
                    ? 'Simple, transparent, and legally binding export process'
                    : 'Proses pengadaan komoditas terintegrasi dari negosiasi hingga kontainer berlayar'}
                </p>
              </div>

              <Link
                href={href(loc, '/cara-membeli')}
                className="text-xs font-bold text-ocean-700 hover:underline"
              >
                {isEn ? 'Full Guide â†’' : 'Panduan Lengkap â†’'}
              </Link>
            </div>

            {/* Step Progress Line */}
            <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                {
                  step: '01',
                  title: isEn ? 'Check Stock' : '1. Cek Ketersediaan',
                  desc: isEn ? 'Select fish specs & cold storage origin' : 'Pilih jenis ikan, grade, dan gudang asal',
                },
                {
                  step: '02',
                  title: isEn ? 'Negotiate Deal' : '2. Chat Negosiasi',
                  desc: isEn ? 'Direct pricing & volume deal with sales' : 'Sepakati harga acuan dan kuantitas di chat',
                },
                {
                  step: '03',
                  title: isEn ? 'Lock & Invoice' : '3. Kunci & Tagihan',
                  desc: isEn ? 'Admin issues official proforma invoice' : 'Admin terbitkan invoice resmi QRIS/Transfer',
                },
                {
                  step: '04',
                  title: isEn ? 'Cold Logistics' : '4. Kirim Kontainer',
                  desc: isEn ? 'Reefer loading directly to destination port' : 'Pemuatan reefer dari gudang ke pelabuhan',
                },
              ].map((s) => (
                <div key={s.step} className="relative rounded-xl border border-slate-100 bg-slate-50/70 p-4">
                  <span className="text-[11px] font-black text-ocean-700 uppercase tracking-widest block">
                    {s.step}
                  </span>
                  <h3 className="mt-1 font-bold text-slate-900 text-xs sm:text-sm">
                    {s.title}
                  </h3>
                  <p className="mt-1 text-[11px] sm:text-xs text-slate-500 leading-relaxed">
                    {s.desc}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* ========================================================
             5. GUDANG COLD STORAGE & TELEMETRI STOK
             ======================================================== */}
          <section aria-labelledby="gudang-title" className="space-y-3 sm:space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2
                  id="gudang-title"
                  className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2 leading-tight uppercase tracking-tight"
                >
                  <span>{isEn ? 'Cold Storage Network' : 'Fasilitas Cold Storage'}</span>
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  {isEn
                    ? 'Strategic inventory points across Indonesia near export ports'
                    : 'Titik simpan strategis dekat pelabuhan ekspor'}
                </p>
              </div>

              <Link
                href={href(loc, '/gudang')}
                className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-ocean-700 hover:text-ocean-800 transition-colors pt-0.5 shrink-0"
              >
                <span>{isEn ? 'All Warehouses' : 'Semua Gudang'}</span>
                <ChevronRightIcon size={14} aria-hidden="true" />
              </Link>
            </div>

            {warehouses.length === 0 && (
              <EmptySection
                title={isEn ? 'No warehouses registered yet' : 'Belum ada gudang terdaftar'}
                desc={
                  isEn
                    ? 'Cold storage facilities will appear here once they are added by our team.'
                    : 'Fasilitas cold storage akan tampil di sini setelah ditambahkan oleh tim kami.'
                }
              />
            )}

            {/* Mobile: satu baris yang bisa digeser. Tablet/desktop: grid. */}
            <div
              className={`no-scrollbar -mx-4 snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-4 sm:overflow-visible sm:px-0 lg:grid-cols-4 lg:gap-5 ${
                warehouses.length > 0 ? 'flex' : 'hidden'
              }`}
            >
              {warehouses.map((w) => (
                <div
                  key={w.id}
                  className="w-[78vw] max-w-[300px] shrink-0 snap-start sm:w-auto sm:max-w-none"
                >
                  <WarehouseCard
                    warehouse={w}
                    products={products}
                    locale={loc}
                  />
                </div>
              ))}
            </div>
          </section>

          {/* ========================================================
             6. FAQ RINGKAS PEMBELI
             ======================================================== */}
          <section aria-labelledby="faq-title" className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-7 shadow-xs">
            <div className="max-w-2xl">
              <h2 id="faq-title" className="text-base sm:text-lg font-black tracking-tight text-slate-900 uppercase">
                {isEn ? 'Frequently Asked Questions' : 'Pertanyaan Umum Pembeli'}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {isEn ? 'Important facts regarding MOQ, payment, and export compliance' : 'Ketentuan penting seputar minimum pemesanan, pembayaran manual, dan dokumen ekspor'}
              </p>
            </div>

            <div className="mt-5">
              <FaqList items={faq.slice(0, 4)} />
            </div>

            <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
              <p className="text-xs text-slate-500">
                {isEn ? 'Have custom inquiries?' : 'Punya spesifikasi pesanan khusus?'}
              </p>
              <Link href={href(loc, '/faq')} className="text-xs font-bold text-ocean-700 hover:underline">
                {isEn ? 'View all FAQ â†’' : 'Lihat semua FAQ â†’'}
              </Link>
            </div>
          </section>
        </Container>
      </div>
    </>
  );
}

function EmptySection({
  title,
  desc,
  action,
}: {
  title: string;
  desc: string;
  action?: { href: string; label: string };
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center">
      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-400">
        <PackageIcon size={20} aria-hidden="true" />
      </span>
      <p className="text-sm font-semibold text-slate-900">{title}</p>
      <p className="max-w-sm text-xs leading-relaxed text-slate-500">{desc}</p>
      {action && (
        <Link
          href={action.href}
          className="mt-2 inline-flex min-h-9 items-center justify-center rounded-lg bg-ocean-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-ocean-700"
        >
          {action.label}
        </Link>
      )}
    </div>
  );
}
