'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  Badge,
} from '@fisherytrade/ui';
import {
  WarehouseIcon,
  PackageIcon,
  ChevronRightIcon,
  PlusIcon,
} from '@fisherytrade/ui/icons';

export interface ProductStockItem {
  id: string;
  sku: string;
  nameId: string;
  nameEn?: string;
  species?: string;
  form?: string;
  refPriceIdr: number;
  stocks?: {
    id: string;
    warehouseId: string;
    availableStockKg: number;
    warehouse?: {
      id: string;
      code: string;
      name: string;
      city: string;
    };
  }[];
}

export interface WarehouseItem {
  id: string;
  code: string;
  name: string;
  city: string;
  province?: string;
}

export interface OrderItem {
  id: string;
  orderNumber: string;
  status: string;
  totalAmount: number;
  createdAt: Date | string;
}

export interface DashboardChartsProps {
  products: ProductStockItem[];
  warehouses: WarehouseItem[];
  orders: OrderItem[];
}

const CATEGORY_PALETTE: Record<string, { fill: string; bg: string; lightBg: string; text: string; border: string }> = {
  Tuna: { fill: '#086C72', bg: 'bg-[#086C72]', lightBg: 'bg-[#E6F4F4]', text: 'text-[#086C72]', border: 'border-[#086C72]/20' },
  Cakalang: { fill: '#0284C7', bg: 'bg-sky-600', lightBg: 'bg-sky-50', text: 'text-sky-700', border: 'border-sky-200' },
  Udang: { fill: '#059669', bg: 'bg-emerald-600', lightBg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200' },
  Gurita: { fill: '#D97706', bg: 'bg-amber-600', lightBg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200' },
  Kerapu: { fill: '#6366F1', bg: 'bg-indigo-600', lightBg: 'bg-indigo-50', text: 'text-indigo-700', border: 'border-indigo-200' },
  Cumi: { fill: '#8B5CF6', bg: 'bg-purple-600', lightBg: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-200' },
  Lainnya: { fill: '#64748B', bg: 'bg-slate-500', lightBg: 'bg-slate-100', text: 'text-slate-700', border: 'border-slate-200' },
};

export function DashboardCharts({
  products = [],
  warehouses = [],
  orders = [],
}: DashboardChartsProps) {
  const [viewMetric, setViewMetric] = useState<'volume' | 'value'>('volume');
  const [chartTab, setChartTab] = useState<'species' | 'treemap' | 'topSku'>('species');
  const [hoveredSpecies, setHoveredSpecies] = useState<string | null>(null);
  const [hoveredWarehouseIndex, setHoveredWarehouseIndex] = useState<number | null>(null);

  // 1. Process Product & Commodity Breakdown
  const { productStats, totalStockKg, totalValuationIdr } = useMemo(() => {
    let stockSum = 0;
    let valuationSum = 0;

    const list = products.map((p) => {
      const kg = (p.stocks || []).reduce((acc, s) => acc + (s.availableStockKg || 0), 0);
      const val = kg * (p.refPriceIdr || 0);
      stockSum += kg;
      valuationSum += val;

      return {
        id: p.id,
        sku: p.sku,
        name: p.nameId || p.sku,
        species: p.species || 'Lainnya',
        form: p.form || 'Komoditas Beku',
        refPriceIdr: p.refPriceIdr || 0,
        totalKg: kg,
        totalValuation: val,
      };
    });

    return {
      productStats: list,
      totalStockKg: stockSum,
      totalValuationIdr: valuationSum,
    };
  }, [products]);

  // 2. Hierarchical Species Rollup
  const speciesStats = useMemo(() => {
    const groups: Record<
      string,
      {
        name: string;
        skuCount: number;
        totalKg: number;
        totalValuation: number;
        products: typeof productStats;
      }
    > = {};

    productStats.forEach((p) => {
      const raw = p.species.toLowerCase();
      let spKey = 'Lainnya';
      if (raw.includes('tuna')) spKey = 'Tuna';
      else if (raw.includes('cakalang')) spKey = 'Cakalang';
      else if (raw.includes('udang') || raw.includes('vannamei')) spKey = 'Udang';
      else if (raw.includes('gurita') || raw.includes('octopus')) spKey = 'Gurita';
      else if (raw.includes('kerapu')) spKey = 'Kerapu';
      else if (raw.includes('cumi')) spKey = 'Cumi';

      if (!groups[spKey]) {
        groups[spKey] = {
          name: spKey,
          skuCount: 0,
          totalKg: 0,
          totalValuation: 0,
          products: [],
        };
      }

      groups[spKey].skuCount += 1;
      groups[spKey].totalKg += p.totalKg;
      groups[spKey].totalValuation += p.totalValuation;
      groups[spKey].products.push(p);
    });

    const list = Object.values(groups).map((group) => {
      const percentage =
        viewMetric === 'volume'
          ? totalStockKg > 0 ? (group.totalKg / totalStockKg) * 100 : 0
          : totalValuationIdr > 0 ? (group.totalValuation / totalValuationIdr) * 100 : 0;

      const theme = CATEGORY_PALETTE[group.name] || CATEGORY_PALETTE['Lainnya'];

      group.products.sort((a, b) =>
        viewMetric === 'volume' ? b.totalKg - a.totalKg : b.totalValuation - a.totalValuation
      );

      return {
        ...group,
        percentage,
        theme,
      };
    });

    list.sort((a, b) =>
      viewMetric === 'volume' ? b.totalKg - a.totalKg : b.totalValuation - a.totalValuation
    );

    return list;
  }, [productStats, viewMetric, totalStockKg, totalValuationIdr]);

  // 3. Top SKU List
  const topSkuList = useMemo(() => {
    const sorted = [...productStats].sort((a, b) =>
      viewMetric === 'volume' ? b.totalKg - a.totalKg : b.totalValuation - a.totalValuation
    );
    return sorted.slice(0, 6);
  }, [productStats, viewMetric]);

  // 4. Warehouse Capacity Breakdown
  const { warehouseStats, maxWarehouseKg } = useMemo(() => {
    let maxKg = 1;

    const list = warehouses.map((wh) => {
      let whKg = 0;
      const commodities: { name: string; kg: number }[] = [];

      products.forEach((p) => {
        const prodWhStocks = (p.stocks || []).filter((s) => s.warehouseId === wh.id);
        const kg = prodWhStocks.reduce((sum, s) => sum + (s.availableStockKg || 0), 0);
        if (kg > 0) {
          whKg += kg;
          commodities.push({
            name: p.nameId,
            kg,
          });
        }
      });

      commodities.sort((a, b) => b.kg - a.kg);
      if (whKg > maxKg) maxKg = whKg;

      return {
        id: wh.id,
        code: wh.code,
        name: wh.name,
        city: wh.city,
        totalKg: whKg,
        percentage: totalStockKg > 0 ? (whKg / totalStockKg) * 100 : 0,
        commodities,
      };
    });

    list.sort((a, b) => b.totalKg - a.totalKg);

    return {
      warehouseStats: list,
      maxWarehouseKg: maxKg,
    };
  }, [warehouses, products, totalStockKg]);

  // 5. Order Pipeline Summary
  const orderStats = useMemo(() => {
    const totalGmv = orders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);
    const paidOrders = orders.filter((o) => o.status === 'PAID');
    const paidAmount = paidOrders.reduce((sum, o) => sum + o.totalAmount, 0);

    return {
      totalOrders: orders.length,
      totalGmv,
      paidCount: paidOrders.length,
      paidAmount,
      realizationRate: totalGmv > 0 ? Math.round((paidAmount / totalGmv) * 100) : 0,
    };
  }, [orders]);

  const hasProducts = products.length > 0;
  const hasWarehouses = warehouses.length > 0;

  return (
    <div className="space-y-6">
      {/* 2-Column Responsive Operational Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* ======================================================== */}
        {/* CHART 1: Distribusi Stok per Cold Storage                 */}
        {/* ======================================================== */}
        <Card className="flex flex-col h-full overflow-hidden border-slate-200 shadow-xs hover:border-slate-300 transition-colors">
          <CardHeader className="p-5 pb-3 border-b border-slate-100 flex flex-row items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-md bg-ocean-50 text-ocean-600">
                  <WarehouseIcon size={16} />
                </div>
                <CardTitle className="text-sm font-bold text-slate-900">
                  Distribusi Stok per Cold Storage
                </CardTitle>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Ketersediaan tonase fisik di fasilitas pendingin nasional
              </p>
            </div>
            <Badge variant="outline" className="font-semibold text-xs tabular-nums border-slate-200 bg-slate-50 shrink-0">
              {totalStockKg.toLocaleString('id-ID')} kg Total
            </Badge>
          </CardHeader>

          <CardContent className="p-5 flex-1 flex flex-col justify-between space-y-5">
            {/* Quick Summary Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-3 rounded-lg bg-slate-50/80 border border-slate-100 text-xs">
              <div>
                <span className="text-[11px] text-slate-500 block">Hub Terbesar</span>
                <span className="font-bold text-slate-800 truncate block mt-0.5">
                  {warehouseStats[0]?.totalKg > 0
                    ? `${warehouseStats[0]?.city} (${warehouseStats[0]?.code})`
                    : hasWarehouses
                    ? `${warehouses[0]?.city} (${warehouses[0]?.code})`
                    : 'Belum terdaftar'}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-slate-500 block">Fasilitas Aktif</span>
                <span className="font-bold text-slate-800 block mt-0.5">
                  {hasWarehouses ? `${warehouses.length} Gudang Pendingin` : '0 Gudang'}
                </span>
              </div>
              <div className="col-span-2 sm:col-span-1">
                <span className="text-[11px] text-slate-500 block">Rata-rata / Hub</span>
                <span className="font-bold text-ocean-800 tabular-nums block mt-0.5">
                  {warehouses.length > 0
                    ? Math.round(totalStockKg / warehouses.length).toLocaleString('id-ID')
                    : 0}{' '}
                  kg
                </span>
              </div>
            </div>

            {/* Warehouse Content Area / Empty State */}
            {!hasWarehouses ? (
              <div className="my-auto py-10 flex flex-col items-center justify-center text-center px-4 rounded-xl border border-dashed border-slate-200 bg-slate-50/50">
                <div className="p-3 rounded-xl bg-slate-100 text-slate-500 mb-3">
                  <WarehouseIcon size={24} />
                </div>
                <h3 className="text-xs font-bold text-slate-800">
                  Belum Ada Fasilitas Cold Storage
                </h3>
                <p className="text-[11px] text-slate-500 max-w-[280px] mt-1 leading-relaxed">
                  Daftar fasilitas cold storage operasional akan ditampilkan otomatis setelah data titik inventori dikonfigurasi.
                </p>
                <Link
                  href="/warehouses/new"
                  className="mt-4 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-all shadow-2xs"
                >
                  <span>Tambah Data Gudang</span>
                  <ChevronRightIcon size={12} />
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {warehouseStats.slice(0, 4).map((wh, idx) => {
                  const isHovered = hoveredWarehouseIndex === idx;
                  const ratio = maxWarehouseKg > 0 ? (wh.totalKg / maxWarehouseKg) * 100 : 0;

                  return (
                    <div
                      key={wh.id}
                      className="group transition-all"
                      onMouseEnter={() => setHoveredWarehouseIndex(idx)}
                      onMouseLeave={() => setHoveredWarehouseIndex(null)}
                    >
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="px-1.5 py-0.5 rounded font-mono font-bold text-[10px] bg-slate-100 text-slate-700 border border-slate-200 shrink-0">
                            {wh.code}
                          </span>
                          <span className="font-semibold text-slate-800 truncate">
                            {wh.name}
                          </span>
                          <span className="text-slate-400 text-[11px] hidden sm:inline truncate">
                            · {wh.city}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0 tabular-nums text-right">
                          <span className="font-extrabold text-slate-900">
                            {wh.totalKg.toLocaleString('id-ID')}{' '}
                            <span className="font-medium text-slate-500 text-[11px]">kg</span>
                          </span>
                          <span className="text-[11px] font-semibold text-slate-400 w-12 text-right">
                            {wh.percentage.toFixed(1)}%
                          </span>
                        </div>
                      </div>

                      {/* Capacity Bar */}
                      <div className="h-3 w-full rounded-full bg-slate-100 overflow-hidden relative border border-slate-200/60 flex">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            isHovered
                              ? 'bg-ocean-600 shadow-xs'
                              : idx === 0
                              ? 'bg-ocean-700'
                              : idx === 1
                              ? 'bg-ocean-600'
                              : idx === 2
                              ? 'bg-sky-600'
                              : 'bg-teal-600'
                          }`}
                          style={{ width: `${Math.max(ratio, wh.totalKg > 0 ? 4 : 0)}%` }}
                        />
                      </div>

                      {/* Micro Commodity Tag Summary */}
                      {wh.commodities.length > 0 ? (
                        <div className="flex items-center gap-1.5 mt-1 text-[11px] text-slate-500 truncate flex-wrap">
                          <span className="text-[10px] text-slate-400">Komoditas:</span>
                          {wh.commodities.slice(0, 2).map((c, cIdx) => (
                            <span key={cIdx} className="inline-flex items-center gap-1">
                              <span className="text-slate-700 font-medium">{c.name}</span>
                              <span className="text-slate-400 text-[10px]">
                                ({c.kg.toLocaleString('id-ID')}kg)
                              </span>
                              {cIdx === 0 && wh.commodities.length > 1 && (
                                <span className="text-slate-300">·</span>
                              )}
                            </span>
                          ))}
                          {wh.commodities.length > 2 && (
                            <span className="px-1.5 py-0.2 rounded bg-slate-100 text-slate-600 text-[10px] font-medium border border-slate-200/60">
                              +{wh.commodities.length - 2} komoditas lain
                            </span>
                          )}
                        </div>
                      ) : (
                        <div className="mt-1 text-[11px] text-slate-400 italic">
                          Belum ada stok komoditas di cold storage ini
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Footer */}
            <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
              <span className="text-slate-400">Pembaruan otomatis dari mutasi stok</span>
              <Link
                href="/stocks"
                className="font-semibold text-ocean-600 hover:text-ocean-700 hover:underline inline-flex items-center gap-1"
              >
                {warehouses.length > 4 ? `Lihat Semua ${warehouses.length} Gudang` : 'Rincian Saldo Gudang'} <ChevronRightIcon size={14} />
              </Link>
            </div>
          </CardContent>
        </Card>

        {/* ======================================================== */}
        {/* CHART 2: Komposisi Komoditas & Valuasi (TANPA DONUT)      */}
        {/* ======================================================== */}
        <Card className="flex flex-col h-full overflow-hidden border-slate-200 shadow-xs hover:border-slate-300 transition-colors">
          <CardHeader className="p-5 pb-3 border-b border-slate-100 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-md bg-emerald-50 text-emerald-600">
                  <PackageIcon size={16} />
                </div>
                <CardTitle className="text-sm font-bold text-slate-900">
                  Komposisi Komoditas & Valuasi Aset
                </CardTitle>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                {hasProducts
                  ? `Portofolio stok ${products.length} SKU teragregasi per famili spesies`
                  : 'Belum ada komoditas aktif yang terdaftar di etalase'}
              </p>
            </div>

            {/* Controls (Hanya muncul jika ada data produk untuk menghindari Zombie Controls) */}
            {hasProducts ? (
              <div className="flex items-center gap-2 flex-wrap">
                {/* Tab Selector */}
                <div className="flex items-center rounded-lg bg-slate-100 p-0.5 border border-slate-200/80 text-xs shrink-0">
                  <button
                    type="button"
                    onClick={() => setChartTab('species')}
                    className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-all ${
                      chartTab === 'species'
                        ? 'bg-white text-ocean-800 shadow-2xs font-bold'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Kategori Spesies
                  </button>
                  <button
                    type="button"
                    onClick={() => setChartTab('treemap')}
                    className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-all ${
                      chartTab === 'treemap'
                        ? 'bg-white text-ocean-800 shadow-2xs font-bold'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Peta Blok
                  </button>
                  <button
                    type="button"
                    onClick={() => setChartTab('topSku')}
                    className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-all ${
                      chartTab === 'topSku'
                        ? 'bg-white text-ocean-800 shadow-2xs font-bold'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Top SKU
                  </button>
                </div>

                {/* Metric Toggle */}
                <div className="flex items-center rounded-lg bg-slate-100 p-0.5 border border-slate-200/80 text-xs shrink-0">
                  <button
                    type="button"
                    onClick={() => setViewMetric('volume')}
                    className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-all ${
                      viewMetric === 'volume'
                        ? 'bg-white text-emerald-800 shadow-2xs font-bold'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Kg
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMetric('value')}
                    className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-all ${
                      viewMetric === 'value'
                        ? 'bg-white text-emerald-800 shadow-2xs font-bold'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Rp
                  </button>
                </div>
              </div>
            ) : (
              <Badge variant="outline" className="text-[11px] font-medium text-slate-400 border-slate-200 bg-slate-50 shrink-0">
                Katalog Kosong
              </Badge>
            )}
          </CardHeader>

          <CardContent className="p-5 flex-1 flex flex-col justify-between space-y-4">
            {/* Actionable Empty State jika produk 0 */}
            {!hasProducts ? (
              <div className="my-auto py-10 flex flex-col items-center justify-center text-center px-4 rounded-xl border border-dashed border-slate-200 bg-slate-50/50">
                <div className="p-3 rounded-xl bg-ocean-50 text-ocean-600 mb-3 border border-ocean-100">
                  <PackageIcon size={24} />
                </div>
                <h3 className="text-xs font-bold text-slate-800">
                  Belum Ada Komoditas di Katalog
                </h3>
                <p className="text-[11px] text-slate-500 max-w-[320px] mt-1 leading-relaxed">
                  Tambahkan produk komoditas perikanan baru ke katalog agar analitik famili spesies, peta blok, dan valuasi stok dapat terbentuk.
                </p>
                <Link
                  href="/products"
                  className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-ocean-600 hover:bg-ocean-700 text-white text-xs font-bold transition-all shadow-xs active:scale-98"
                >
                  <PlusIcon size={14} />
                  <span>Tambah Produk Pertama</span>
                </Link>
              </div>
            ) : (
              <>
                {/* VIEW 1: KATEGORI SPESIES */}
                {chartTab === 'species' && (
                  <div className="space-y-3">
                    {speciesStats.slice(0, 4).map((item) => {
                      const isHovered = hoveredSpecies === item.name;
                      const valueLabel =
                        viewMetric === 'volume'
                          ? `${item.totalKg.toLocaleString('id-ID')} kg`
                          : `Rp ${(item.totalValuation / 1_000_000).toFixed(1)} Jt`;

                      return (
                        <div
                          key={item.name}
                          className={`p-3 rounded-lg border transition-all ${
                            isHovered
                              ? 'bg-slate-50/80 border-slate-300 shadow-2xs'
                              : 'bg-white border-slate-100 hover:border-slate-200'
                          }`}
                          onMouseEnter={() => setHoveredSpecies(item.name)}
                          onMouseLeave={() => setHoveredSpecies(null)}
                        >
                          <div className="flex items-center justify-between text-xs mb-1.5">
                            <div className="flex items-center gap-2 min-w-0">
                              <span
                                className="w-2.5 h-2.5 rounded-full shrink-0"
                                style={{ backgroundColor: item.theme.fill }}
                              />
                              <span className="font-bold text-slate-900">
                                Famili {item.name}
                              </span>
                              <span className="text-[11px] px-1.5 py-0.2 rounded bg-slate-100 text-slate-500 font-medium">
                                {item.skuCount} SKU
                              </span>
                            </div>

                            <div className="flex items-center gap-2 tabular-nums shrink-0">
                              <span className="font-extrabold text-slate-900">
                                {valueLabel}
                              </span>
                              <span className="text-[11px] font-bold text-slate-500 w-12 text-right">
                                {item.percentage.toFixed(1)}%
                              </span>
                            </div>
                          </div>

                          <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden relative">
                            <div
                              className="h-full rounded-full transition-all duration-300"
                              style={{
                                width: `${Math.max(item.percentage, item.totalKg > 0 ? 3 : 0)}%`,
                                backgroundColor: item.theme.fill,
                              }}
                            />
                          </div>

                          <div className="mt-2 pt-1.5 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                            <span className="truncate max-w-[280px]">
                              Varian: {item.products.slice(0, 2).map((p) => p.name).join(', ')}
                              {item.products.length > 2 && ` (+${item.products.length - 2} SKU lagi)`}
                            </span>
                            <span className="font-medium text-slate-400 shrink-0">
                              {item.totalKg > 0 ? 'Siap Muat' : 'Stok Kosong'}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* VIEW 2: PETA BLOK (TREEMAP) */}
                {chartTab === 'treemap' && (
                  <div className="space-y-3">
                    <div className="text-[11px] text-slate-500 flex items-center justify-between">
                      <span>Luas blok merepresentasikan proporsi {viewMetric === 'volume' ? 'tonase (kg)' : 'nilai aset (Rp)'}</span>
                      <span className="font-semibold text-slate-700">{products.length} SKU Total</span>
                    </div>

                    <div className="grid grid-cols-12 gap-2 h-56 w-full rounded-xl p-2 bg-slate-50 border border-slate-200">
                      {speciesStats.map((item, idx) => {
                        const colSpan = Math.max(Math.round((item.percentage / 100) * 12), 2);
                        const isDominant = idx === 0;

                        return (
                          <div
                            key={item.name}
                            className={`rounded-lg p-3 flex flex-col justify-between transition-all cursor-pointer relative overflow-hidden border ${item.theme.border} ${item.theme.lightBg} hover:shadow-xs hover:scale-[1.01]`}
                            style={{
                              gridColumn: `span ${colSpan} / span ${colSpan}`,
                            }}
                          >
                            <div className="flex items-start justify-between gap-1">
                              <div>
                                <span className={`font-bold block truncate leading-tight ${item.theme.text} ${isDominant ? 'text-sm' : 'text-xs'}`}>
                                  {item.name}
                                </span>
                                <span className="text-[10px] text-slate-500 block">
                                  {item.skuCount} SKU
                                </span>
                              </div>
                              <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded bg-white/80 shadow-2xs ${item.theme.text}`}>
                                {item.percentage.toFixed(0)}%
                              </span>
                            </div>

                            <div className="mt-2 tabular-nums">
                              <span className={`font-extrabold block leading-tight ${isDominant ? 'text-base' : 'text-xs'} text-slate-900`}>
                                {viewMetric === 'volume'
                                  ? `${item.totalKg.toLocaleString('id-ID')} kg`
                                  : `Rp ${(item.totalValuation / 1_000_000).toFixed(1)}M`}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* VIEW 3: TOP SKU */}
                {chartTab === 'topSku' && (
                  <div className="space-y-2.5">
                    {topSkuList.slice(0, 5).map((sku, rank) => {
                      const valLabel =
                        viewMetric === 'volume'
                          ? `${sku.totalKg.toLocaleString('id-ID')} kg`
                          : `Rp ${(sku.totalValuation / 1_000_000).toFixed(1)} Jt`;

                      return (
                        <div
                          key={sku.id}
                          className="flex items-center justify-between p-2.5 rounded-lg border border-slate-100 hover:border-slate-200 hover:bg-slate-50/70 transition-all text-xs"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-100 font-bold text-[10px] text-slate-700 shrink-0">
                              #{rank + 1}
                            </span>
                            <div className="min-w-0">
                              <span className="font-bold text-slate-800 truncate block">
                                {sku.name}
                              </span>
                              <span className="text-[10px] text-slate-400 truncate block">
                                {sku.sku} · {sku.form} · Rp {sku.refPriceIdr.toLocaleString('id-ID')}/kg
                              </span>
                            </div>
                          </div>

                          <div className="text-right shrink-0 tabular-nums">
                            <span className="font-extrabold text-slate-900 block">
                              {valLabel}
                            </span>
                            <span className="text-[10px] font-medium text-emerald-600 block">
                              {sku.totalKg > 0 ? 'Tersedia' : 'Kosong'}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            )}

            {/* Footer Summary & Link to Product Master */}
            <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
              <span className="text-slate-500">
                Total Aset: <strong className="text-slate-900 font-bold tabular-nums">Rp {totalValuationIdr.toLocaleString('id-ID')}</strong> ({totalStockKg.toLocaleString('id-ID')} kg)
              </span>
              <Link
                href="/products"
                className="font-semibold text-ocean-600 hover:text-ocean-700 hover:underline inline-flex items-center gap-1"
              >
                {hasProducts ? (
                  <>
                    <span>Katalog Lengkap {products.length} SKU</span>
                    <ChevronRightIcon size={14} />
                  </>
                ) : (
                  <>
                    <span>Buka Master Produk</span>
                    <ChevronRightIcon size={14} />
                  </>
                )}
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Mini Order Pipeline Summary Strip */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5">
            <div className={`h-2 w-2 rounded-full ${orderStats.totalOrders > 0 ? 'bg-emerald-500 animate-pulse' : 'bg-slate-300'}`} />
            <span className="font-bold text-slate-800">
              Pipeline Transaksi B2B
            </span>
            <span className="text-slate-400">·</span>
            <span className="text-slate-500">
              {orderStats.totalOrders > 0
                ? `${orderStats.totalOrders} Pesanan Tercatat (${orderStats.paidCount} Terbayar)`
                : 'Belum ada pesanan aktif dari buyer'}
            </span>
          </div>

          <div className="flex items-center gap-4 text-xs tabular-nums">
            <div>
              <span className="text-slate-400">Total GMV: </span>
              <span className="font-extrabold text-slate-900">
                Rp {orderStats.totalGmv.toLocaleString('id-ID')}
              </span>
            </div>
            {orderStats.totalGmv > 0 && (
              <div>
                <span className="text-slate-400">Realisasi Bayar: </span>
                <span className="font-extrabold text-emerald-600">
                  {orderStats.realizationRate}%
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
