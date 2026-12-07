import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import {
  ChevronRightIcon,
  ShieldCheckIcon,
  WarehouseIcon,
  PackageIcon,
  ClockIcon,
  CheckIcon,
} from '@fisherytrade/ui/icons';
import { DEFAULT_STORAGE_TYPES, matchesStorageFilter, normalizeStorageTypes } from '@fisherytrade/api/storage-types';
import { alternates, asLocale, href } from '../../../lib/site';
import { formatKg } from '../../../lib/format';
import { getProducts, getWarehouses } from '../../../server/catalog';
import { Breadcrumbs } from '../../../components/Breadcrumbs';
import { WarehouseCard } from '../../../components/WarehouseCard';
import { Container, Notice } from '../../../components/PageShell';

export const revalidate = 60;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale: asLocale(locale), namespace: 'Meta' });
  return { title: t('warehousesTitle'), description: t('warehousesDescription'), alternates: alternates(locale, '/gudang') };
}

export default async function WarehousesPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ penyimpanan?: string | string[] }>;
}) {
  const [{ locale }, sp] = await Promise.all([params, searchParams]);
  const loc = asLocale(locale);
  const isEn = loc === 'en';
  const rawStorage = Array.isArray(sp.penyimpanan) ? sp.penyimpanan[0] : sp.penyimpanan;
  const selectedStorage = rawStorage?.trim() || 'ALL';

  const t = await getTranslations({ locale: loc, namespace: 'Warehouses' });
  const tc = await getTranslations({ locale: loc, namespace: 'Common' });

  const [productsRes, warehousesRes] = await Promise.all([getProducts(), getWarehouses()]);
  const products = productsRes.data;
  const warehouses = warehousesRes.data;
  const storageFilterOptions = normalizeStorageTypes([
    ...DEFAULT_STORAGE_TYPES,
    ...warehouses.flatMap((w) => w.storageTypes ?? []),
  ]);
  const filteredWarehouses = warehouses.filter((w) =>
    matchesStorageFilter(w.storageTypes, selectedStorage)
  );
  const totalStockKg = products.reduce((acc, p) => acc + p.totalStockKg, 0);

  const warehouseCountLabel = warehousesRes.ok && warehouses.length > 0 ? String(warehouses.length) : '—';

  const stats = [
    {
      label: t('statsFacilities'),
      value: warehousesRes.ok && warehouses.length > 0
        ? (isEn ? `${warehouses.length} Facilities` : `${warehouses.length} Fasilitas`)
        : '—',
      sub: isEn ? 'Active cold & dry hubs' : 'Titik cold & dry storage aktif',
      icon: WarehouseIcon,
    },
    {
      label: t('statsTemp'),
      value: t('statsTempVal'),
      sub: isEn ? 'Controlled temperature & humidity' : 'Suhu beku & ruang kering terjaga',
      icon: ClockIcon,
    },
    {
      label: t('statsStock'),
      value: productsRes.ok ? formatKg(totalStockKg, loc) : '—',
      sub: warehousesRes.ok && warehouses.length > 0
        ? (isEn ? `Across ${warehouses.length} storage points` : `Tersebar di ${warehouses.length} titik simpan`)
        : (isEn ? 'From warehouse stock system' : 'Dari sistem stok gudang'),
      icon: PackageIcon,
    },
    {
      label: t('statsPorts'),
      value: warehouseCountLabel === '—'
        ? '—'
        : (isEn ? `${warehouseCountLabel} Port Corridors` : `${warehouseCountLabel} Koridor Pelabuhan`),
      sub: isEn ? 'Direct maritime & air routes' : 'Akses laut & kargo udara',
      icon: ShieldCheckIcon,
    },
  ];

  const corridors = [
    {
      code: 'BTG-01',
      name: isEn ? 'Bitung Ocean Fishing Port' : 'Pelabuhan Perikanan Samudera (PPS) Bitung',
      region: isEn ? 'North Sulawesi' : 'Sulawesi Utara',
      hubType: isEn ? 'Pacific Ocean Hub' : 'Hub Samudra Pasifik',
      commodities: isEn ? 'Skipjack Tuna, Yellowfin Tuna (-40°C IQF)' : 'Cakalang & Yellowfin Tuna (-40°C IQF)',
      routes: isEn ? 'Direct freight to Japan, Korea, and North America' : 'Direct sea freight ke Jepang, Korsel, & Pasifik',
      desc: isEn
        ? 'Indonesia’s frontline deep-sea fishing port facing the Pacific. Equipped with ultra-low -40°C Air Blast Freezing (IQF) right next to major fishing grounds.'
        : 'Pelabuhan samudera terdepan Indonesia yang menghadap Samudra Pasifik. Dilengkapi fasilitas -40°C Air Blast Freezer & IQF tepat di samping fishing ground WPPNRI 716.',
    },
    {
      code: 'DPS-01',
      name: isEn ? 'Benoa Seaport & DPS Airport' : 'Pelabuhan Benoa & Bandara DPS',
      region: isEn ? 'Denpasar, Bali' : 'Denpasar, Bali',
      hubType: isEn ? 'Air Freight & High-Grade Hub' : 'Hub Kargo Udara & Tuna Sashimi',
      commodities: isEn ? 'Sashimi Grade AAA Tuna Loins & Fresh Frozen' : 'Tuna Loin Sashimi Grade AAA & Fresh Frozen',
      routes: isEn ? 'Fast air cargo via DPS Airport to Tokyo, Sydney, US' : 'Kargo udara via Bandara Ngurah Rai ke Tokyo, Sydney, AS',
      desc: isEn
        ? 'Specialized in premium-grade yellowfin and bigeye tuna loins. Seamless link to DPS International Airport cargo terminals for time-sensitive global shipments.'
        : 'Spesialis penanganan tuna loin kualitas premium (Grade AAA). Terintegrasi dengan kargo Bandara Internasional Ngurah Rai untuk pengiriman udara super cepat.',
    },
    {
      code: 'JKT-01',
      name: isEn ? 'Muara Baru & Tanjung Priok Port' : 'Muara Baru & Pelabuhan Tanjung Priok',
      region: isEn ? 'North Jakarta, DKI' : 'Jakarta Utara, DKI Jakarta',
      hubType: isEn ? 'Main National Export Hub' : 'Hub Ekspor Utama Nasional',
      commodities: isEn ? 'Multi-Commodity: Tuna, Squid, Vannamei, Octopus' : 'Multikomoditas: Tuna, Cumi, Udang, Gurita',
      routes: isEn ? 'Weekly 20ft/40ft reefer liners to Europe & Middle East' : 'Kontainer reefer 20/40ft ke Eropa, Timur Tengah, & Asia',
      desc: isEn
        ? 'Indonesia’s busiest international maritime gateway. Daily reefer container services offering reliable transit times to major transshipment ports worldwide.'
        : 'Gerbang maritim ekspor kontainer reefer terbesar di Indonesia. Konektivitas pelayaran rutin ke pelabuhan transshipment dunia dengan jadwal kapal harian.',
    },
    {
      code: 'LMG-01',
      name: isEn ? 'Lamongan & Tanjung Perak Port' : 'Lamongan & Pelabuhan Tanjung Perak',
      region: isEn ? 'East Java' : 'Jawa Timur',
      hubType: isEn ? 'Integrated Processing Center' : 'Sentra Pengolahan & Budidaya',
      commodities: isEn ? 'Vannamei Shrimp, Loligo Squid, White Meat Fish' : 'Udang Vaname, Cumi Loligo, Ikan Dasar',
      routes: isEn ? 'Direct export via Tanjung Perak Port Surabaya' : 'Pengapalan via Pelabuhan Tanjung Perak Surabaya',
      desc: isEn
        ? 'Positioned in East Java’s coastal aquaculture belt with direct access to Surabaya’s port. Features blast freezing and export packing lines.'
        : 'Berada di sentra budidaya tambak pesisir utara Jawa Timur dan dekat Pelabuhan Tanjung Perak Surabaya. Mengoperasikan fasilitas blast freezing dan pengemasan ekspor.',
    },
  ];

  const standards = [
    {
      title: isEn ? '24/7 Precision Temperature Logging' : 'Pemantauan Suhu Real-Time 24/7',
      desc: isEn
        ? 'Automated temperature sensors in every cold room log core temperatures continuously (-25°C to -40°C) to prevent thermal degradation.'
        : 'Sensor digital otomatis di setiap cold room merekam suhu secara kontinu (-25°C hingga -40°C) guna mencegah fluktuasi termal.',
    },
    {
      title: isEn ? 'Reefer Container Pre-Cooling Protocol' : 'Prosedur Pre-Cooling Kontainer Reefer',
      desc: isEn
        ? 'All 20ft and 40ft reefer boxes are pre-cooled to target transport temperatures prior to stuffing to protect frozen cargo integrity.'
        : 'Setiap kontainer reefer 20ft dan 40ft didinginkan terlebih dahulu hingga suhu target sebelum proses pemuatan (stuffing) dimulai.',
    },
    {
      title: isEn ? 'Documented Grading & Hygienic Handling' : 'Grading & Penanganan Higienis Terdokumentasi',
      desc: isEn
        ? 'Every batch is sorted by grade, glazed, and packed into labeled master cartons. Facility and product certificates are provided upon request.'
        : 'Setiap batch disortir berdasarkan grade, diberi glazing, dan dikemas dalam master carton berlabel. Dokumen sertifikat fasilitas tersedia berdasarkan permintaan.',
    },
    {
      title: isEn ? 'Export Documentation & Quarantine Prep' : 'Persiapan Dokumen Ekspor & Karantina',
      desc: isEn
        ? 'Required shipment documents—including Health Certificate, Certificate of Origin, and Packing List—are prepared per destination country rules.'
        : 'Dokumen pengiriman termasuk Health Certificate, Certificate of Origin, dan Packing List disiapkan sesuai ketentuan negara tujuan.',
    },
  ];

  return (
    <div className="w-full bg-slate-50/70 min-h-screen py-4 sm:py-6">
      <Container className="space-y-6 sm:space-y-8">
        {/* ========================================================
           1. BREADCRUMBS & PAGE HEADER TITLE (Dalam Kontainer 1280px)
           ======================================================== */}
        <section aria-label="Judul Halaman" className="space-y-2">
          <Breadcrumbs
            items={[
              { label: tc('home'), href: href(loc) },
              { label: t('title'), href: href(loc, '/gudang') },
            ]}
          />

          <div className="pt-1">
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-slate-900 tracking-tight leading-tight">
              {t('title')}
            </h1>
            <p className="mt-2 text-xs sm:text-sm text-slate-600 max-w-3xl leading-relaxed">
              {t('intro')}
            </p>
          </div>
        </section>

        {/* ========================================================
           2. QUICK METRIC BENTO STATS (Padat & Rapi Seperti Shopee)
           ======================================================== */}
        <section aria-label="Statistik Gudang Cold Storage">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {stats.map((item, idx) => {
              const Icon = item.icon;
              return (
                <div
                  key={idx}
                  className="rounded-2xl border border-slate-200/90 bg-white p-3 sm:p-4 shadow-2xs hover:border-ocean-500/40 transition-colors flex items-center sm:items-start gap-2.5 sm:gap-3"
                >
                  <div className="h-8 w-8 sm:h-10 sm:w-10 rounded-xl bg-ocean-50 text-ocean-700 flex items-center justify-center shrink-0">
                    <Icon size={16} aria-hidden="true" className="sm:hidden" />
                    <Icon size={18} aria-hidden="true" className="hidden sm:block" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] sm:text-xs font-medium text-slate-500 uppercase tracking-wider line-clamp-1">
                      {item.label}
                    </p>
                    <p className="text-xs sm:text-base lg:text-lg font-extrabold text-slate-900 leading-tight mt-0.5 whitespace-normal sm:truncate">
                      {item.value}
                    </p>
                    <p className="text-[10px] sm:text-xs text-slate-400 truncate mt-0.5 hidden sm:block">
                      {item.sub}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* ========================================================
           3. DAFTAR KARTU GUDANG (COLD & DRY STORAGE)
           ======================================================== */}
        <section aria-labelledby="daftar-gudang" className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <h2 id="daftar-gudang" className="text-base sm:text-lg font-bold text-slate-900 leading-tight">
                {isEn ? 'Active Storage Facilities' : 'Fasilitas Gudang Aktif'}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {isEn
                  ? 'Filter by storage mode or click a facility to inspect available export stock'
                  : 'Saring berdasarkan jenis penyimpanan atau klik fasilitas untuk melihat stok siap kirim'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={isEn ? 'Filter storage type' : 'Filter jenis penyimpanan'}>
              <Link
                href={href(loc, '/gudang')}
                scroll={false}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  selectedStorage === 'ALL'
                    ? 'bg-ocean-700 text-white shadow-2xs'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {isEn ? 'All' : 'Semua'}
              </Link>
              {storageFilterOptions.map((st) => {
                const active = selectedStorage.toLowerCase() === st.toLowerCase();
                return (
                  <Link
                    key={st}
                    href={`${href(loc, '/gudang')}?penyimpanan=${encodeURIComponent(st)}`}
                    scroll={false}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-ocean-700 text-white shadow-2xs'
                        : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {st}
                  </Link>
                );
              })}
            </div>
          </div>

          {(!productsRes.ok || !warehousesRes.ok) && (
            <div className="mb-4">
              <Notice tone="warning">{tc('loadError')}</Notice>
            </div>
          )}

          {warehousesRes.ok && filteredWarehouses.length === 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
              <p className="text-sm text-slate-600">{t('empty')}</p>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            {filteredWarehouses.map((w) => (
              <WarehouseCard
                key={w.id}
                warehouse={w}
                products={products}
                locale={loc}
              />
            ))}
          </div>
        </section>

        {/* ========================================================
           4. KORIDOR LOGISTIK MARITIM & PELABUHAN EKSPOR STRATEGIS
           ======================================================== */}
        <section aria-labelledby="koridor-logistik" className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-7 shadow-2xs space-y-5">
          <div className="border-b border-slate-100 pb-4">
            <h2 id="koridor-logistik" className="text-base sm:text-lg font-bold text-slate-900">
              {t('corridorsTitle')}
            </h2>
            <p className="text-xs text-slate-500 mt-1 max-w-2xl leading-relaxed">
              {t('corridorsSubtitle')}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
            {corridors.map((c) => (
              <div
                key={c.code}
                className="rounded-xl border border-slate-100 bg-slate-50/70 p-4 sm:p-5 hover:bg-slate-50 hover:border-ocean-300 transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-ocean-100/80 px-2.5 py-0.5 text-[10px] font-bold text-ocean-800">
                      <span className="h-1.5 w-1.5 rounded-full bg-ocean-600" aria-hidden="true" />
                      <span>{c.hubType}</span>
                    </span>
                    <span className="text-[10px] font-extrabold uppercase text-slate-400">
                      {c.code}
                    </span>
                  </div>

                  <h3 className="mt-2 text-sm sm:text-base font-bold text-slate-900">
                    {c.name}
                  </h3>
                  <p className="text-[11px] font-medium text-slate-500">
                    {c.region}
                  </p>

                  <p className="mt-2 text-xs text-slate-600 leading-relaxed">
                    {c.desc}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-200/70 space-y-1 text-xs">
                  <div className="flex items-start gap-1.5 text-slate-700">
                    <span className="font-semibold text-slate-900 shrink-0 text-[11px]">
                      {isEn ? 'Key Focus:' : 'Fokus Utama:'}
                    </span>
                    <span className="text-[11px] text-slate-600">{c.commodities}</span>
                  </div>
                  <div className="flex items-start gap-1.5 text-slate-700">
                    <span className="font-semibold text-slate-900 shrink-0 text-[11px]">
                      {isEn ? 'Shipping Routes:' : 'Rute Muat:'}
                    </span>
                    <span className="text-[11px] text-ocean-700 font-medium">{c.routes}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ========================================================
           5. STANDAR RANTAI DINGIN & KEPATUHAN EKSPOR RESMI
           ======================================================== */}
        <section aria-labelledby="standar-mutu" className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-7 shadow-2xs space-y-5">
          <div className="border-b border-slate-100 pb-4">
            <h2 id="standar-mutu" className="text-base sm:text-lg font-bold text-slate-900">
              {t('standardsTitle')}
            </h2>
            <p className="text-xs text-slate-500 mt-1 max-w-2xl leading-relaxed">
              {t('standardsSubtitle')}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {standards.map((s, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-slate-100 bg-white p-4 shadow-2xs hover:border-ocean-300 transition-colors flex flex-col justify-between"
              >
                <div>
                  <div className="h-8 w-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
                    <CheckIcon size={16} aria-hidden="true" />
                  </div>
                  <h3 className="mt-3 text-xs sm:text-sm font-bold text-slate-900 leading-snug">
                    {s.title}
                  </h3>
                  <p className="mt-1.5 text-[11px] sm:text-xs text-slate-500 leading-relaxed">
                    {s.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ========================================================
           6. CALL-TO-ACTION BANNER: KALKULATOR REEFER & KATALOG
           ======================================================== */}
        <section aria-label="Kalkulator Kontainer Banner">
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-ocean-950 via-ocean-900 to-ocean-800 p-6 sm:p-8 text-white shadow-md">
            <div className="relative z-10 max-w-2xl space-y-3">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-0.5 text-xs font-semibold text-white backdrop-blur-xs">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
                <span>{isEn ? 'B2B Reefer Estimation Tool' : 'Kalkulator Kontainer B2B'}</span>
              </span>

              <h2 className="text-lg sm:text-2xl font-bold tracking-tight text-white leading-tight">
                {t('ctaCalcTitle')}
              </h2>

              <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                {t('ctaCalcDesc')}
              </p>

              <div className="pt-2 flex flex-wrap items-center gap-3">
                <Link
                  href={href(loc, '/alat/kalkulator-kontainer')}
                  className="inline-flex min-h-10 items-center justify-center rounded-xl bg-white px-5 text-xs sm:text-sm font-bold text-ocean-900 shadow-sm hover:bg-slate-100 active:scale-[0.98] transition-all"
                >
                  <span>{t('ctaCalcButton')}</span>
                  <ChevronRightIcon size={16} aria-hidden="true" className="ml-1 text-ocean-700" />
                </Link>

                <Link
                  href={href(loc, '/produk')}
                  className="inline-flex min-h-10 items-center justify-center rounded-xl border border-white/30 bg-white/10 px-4 text-xs sm:text-sm font-semibold text-white hover:bg-white/20 active:scale-[0.98] transition-all backdrop-blur-xs"
                >
                  <span>{t('ctaCatalogButton')}</span>
                </Link>
              </div>
            </div>

            {/* Background subtle geometric glow */}
            <div
              className="absolute -right-12 -top-12 h-64 w-64 rounded-full bg-ocean-400/10 blur-3xl pointer-events-none"
              aria-hidden="true"
            />
          </div>
        </section>
      </Container>
    </div>
  );
}
