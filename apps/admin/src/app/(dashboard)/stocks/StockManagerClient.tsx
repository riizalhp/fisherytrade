'use client';

import React, { useState, useMemo, useRef, useEffect } from 'react';
import Link from 'next/link';
import {
  Card,
  CardContent,
  Badge,
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
  Button,
  Input,
  Label,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  Toast,
} from '@fisherytrade/ui';
import {
  WarehouseIcon,
  PackageIcon,
  SearchIcon,
  CheckIcon,
  AlertCircleIcon,
  ShieldCheckIcon,
  PlusIcon,
  FilterIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  FileTextIcon,
  CloseIcon,
  SnowflakeIcon,
} from '@fisherytrade/ui/icons';
import {
  DEFAULT_STORAGE_TYPES,
  classifyStorageTone,
  matchesStorageFilter,
  normalizeStorageTypes,
} from '@fisherytrade/api';

export interface StockWarehouseInfo {
  id?: string;
  code: string;
  name: string;
  city: string;
  province?: string | null;
  storageTypes?: string[];
  storageCondition?: string | null;
  capacityKg?: number | null;
  operationalTemp?: string;
  ownership?: 'OWNED' | '3PL';
}

export interface StockItem {
  id: string;
  productId: string;
  warehouseId: string;
  availableStockKg: number;
  reservedStockKg: number;
  product: {
    sku: string;
    nameId: string;
    nameEn?: string | null;
    form?: string | null;
    grade?: string | null;
    storageType?: string | null;
    storageRequirement?: string | null;
  };
  warehouse: StockWarehouseInfo;
}

interface RawWarehouseOption {
  id: string;
  code: string;
  name: string;
  city: string;
  province?: string | null;
  storageTypes?: string[];
  storageCondition?: string | null;
  capacityKg?: number | null;
  isActive?: boolean;
}

interface StockManagerClientProps {
  initialStocks: StockItem[];
  initialWarehouses?: RawWarehouseOption[];
}

// Helper: infer Region from city/province
function inferRegion(city: string, province?: string | null): 'BARAT' | 'TENGAH' | 'TIMUR' {
  const c = (city + ' ' + (province || '')).toLowerCase();
  if (
    c.includes('jakarta') ||
    c.includes('surabaya') ||
    c.includes('semarang') ||
    c.includes('lamongan') ||
    c.includes('cirebon') ||
    c.includes('medan') ||
    c.includes('belawan') ||
    c.includes('padang') ||
    c.includes('lampung') ||
    c.includes('jawa') ||
    c.includes('sumatera')
  ) {
    return 'BARAT';
  }
  if (
    c.includes('bali') ||
    c.includes('denpasar') ||
    c.includes('benoa') ||
    c.includes('sulawesi') ||
    c.includes('bitung') ||
    c.includes('manado') ||
    c.includes('kendari') ||
    c.includes('makassar') ||
    c.includes('kalimantan') ||
    c.includes('pontianak') ||
    c.includes('banjarmasin') ||
    c.includes('ntb') ||
    c.includes('ntt') ||
    c.includes('kupang')
  ) {
    return 'TENGAH';
  }
  return 'TIMUR';
}

// Helper: infer standard cold storage operating temp
function inferStorageTemp(code: string): string {
  if (code.startsWith('DPS') || code.includes('BENOA')) return '-55°C (Super Deep Freeze - Sashimi)';
  if (code.startsWith('BTG') || code.includes('BITUNG')) return '-25°C (Holding & Blast Freezing)';
  if (code.startsWith('JKT') || code.includes('MUARA')) return '-22°C (Cold Storage Reguler)';
  if (code.startsWith('LMG') || code.includes('LAMONGAN')) return '-20°C (Standard Blast Freezing)';
  return '-25°C (Cold Chain Standard)';
}

// Estimated default capacity (in kg)
function inferCapacity(code: string): number {
  if (code.startsWith('JKT')) return 800000; // 800 Ton
  if (code.startsWith('BTG')) return 600000; // 600 Ton
  if (code.startsWith('DPS')) return 400000; // 400 Ton
  if (code.startsWith('LMG')) return 350000; // 350 Ton
  return 500000; // default 500 Ton
}

export function StockManagerClient({ initialStocks, initialWarehouses = [] }: StockManagerClientProps) {
  const [stocks, setStocks] = useState<StockItem[]>(initialStocks);

  // Master facilities list (merged from DB warehouses + stocks)
  const masterFacilities = useMemo(() => {
    const map = new Map<string, StockWarehouseInfo>();

    // 1. Tambahkan dari initialWarehouses
    initialWarehouses.forEach((wh) => {
      map.set(wh.code, {
        id: wh.id,
        code: wh.code,
        name: wh.name,
        city: wh.city,
        province: wh.province,
        storageTypes: normalizeStorageTypes(wh.storageTypes),
        storageCondition: wh.storageCondition ?? null,
        capacityKg: wh.capacityKg && wh.capacityKg > 0 ? wh.capacityKg : inferCapacity(wh.code),
        operationalTemp: wh.storageCondition?.trim() || inferStorageTemp(wh.code),
        ownership: wh.code.includes('JKT') ? '3PL' : 'OWNED',
      });
    });

    // 2. Tambahkan dari stocks jika belum ada
    initialStocks.forEach((item) => {
      if (!map.has(item.warehouse.code)) {
        map.set(item.warehouse.code, {
          id: item.warehouse.id,
          code: item.warehouse.code,
          name: item.warehouse.name,
          city: item.warehouse.city,
          province: item.warehouse.province,
          storageTypes: normalizeStorageTypes(item.warehouse.storageTypes),
          storageCondition: item.warehouse.storageCondition ?? null,
          capacityKg:
            item.warehouse.capacityKg && item.warehouse.capacityKg > 0
              ? item.warehouse.capacityKg
              : inferCapacity(item.warehouse.code),
          operationalTemp:
            item.warehouse.storageCondition?.trim() || inferStorageTemp(item.warehouse.code),
          ownership: item.warehouse.code.includes('JKT') ? '3PL' : 'OWNED',
        });
      }
    });

    return Array.from(map.values());
  }, [initialWarehouses, initialStocks]);

  // Filters state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRegion, setSelectedRegion] = useState<'ALL' | 'BARAT' | 'TENGAH' | 'TIMUR'>('ALL');
  const [selectedStatus, setSelectedStatus] = useState<'ALL' | 'READY' | 'LOW' | 'CRITICAL_CAPACITY'>('ALL');
  const [selectedTempFilter, setSelectedTempFilter] = useState<'ALL' | '-20' | '-25' | '-40' | '-60'>('ALL');
  const [selectedStorageType, setSelectedStorageType] = useState<string>('ALL');
  const [viewMode, setViewMode] = useState<'FACILITY' | 'COMMODITY' | 'FLAT'>('FACILITY');
  const [expandedFacilities, setExpandedFacilities] = useState<Record<string, boolean>>({
    'BTG-01': true,
    'JKT-01': true,
  });

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  // Opname Modal State
  const [isOpnameOpen, setIsOpnameOpen] = useState(false);
  const [selectedStockId, setSelectedStockId] = useState<string>('');
  const [physicalWeightKg, setPhysicalWeightKg] = useState<string>('');
  const [reasonCode, setReasonCode] = useState('GLAZING_LOSS');
  const [notes, setNotes] = useState('');
  const [successBanner, setSuccessBanner] = useState<string | null>(null);

  // Inter-Warehouse Transfer (STO) Modal State
  const [isTransferOpen, setIsTransferOpen] = useState(false);
  const [transferOriginWh, setTransferOriginWh] = useState('');
  const [transferDestWh, setTransferDestWh] = useState('');
  const [transferStockId, setTransferStockId] = useState('');
  const [transferQtyKg, setTransferQtyKg] = useState('');
  const [transferContainerNote, setTransferContainerNote] = useState('Reefer Container 40ft (Set -25°C)');

  // Header overflow actions menu
  const [isActionsMenuOpen, setIsActionsMenuOpen] = useState(false);
  const actionsMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isActionsMenuOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (actionsMenuRef.current && !actionsMenuRef.current.contains(event.target as Node)) {
        setIsActionsMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsActionsMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isActionsMenuOpen]);

  // Toggle facility accordion
  const toggleFacility = (whCode: string) => {
    setExpandedFacilities((prev) => ({
      ...prev,
      [whCode]: !prev[whCode],
    }));
  };

  // Aggregate stats per facility
  const facilityStats = useMemo(() => {
    const stats: Record<
      string,
      {
        totalAvailableKg: number;
        totalReservedKg: number;
        skusCount: number;
        utilizationPct: number;
        items: StockItem[];
      }
    > = {};

    masterFacilities.forEach((wh) => {
      stats[wh.code] = {
        totalAvailableKg: 0,
        totalReservedKg: 0,
        skusCount: 0,
        utilizationPct: 0,
        items: [],
      };
    });

    stocks.forEach((item) => {
      const code = item.warehouse.code;
      if (!stats[code]) {
        stats[code] = {
          totalAvailableKg: 0,
          totalReservedKg: 0,
          skusCount: 0,
          utilizationPct: 0,
          items: [],
        };
      }
      stats[code].totalAvailableKg += item.availableStockKg;
      stats[code].totalReservedKg += item.reservedStockKg;
      stats[code].items.push(item);
    });

    masterFacilities.forEach((wh) => {
      const s = stats[wh.code];
      if (s) {
        s.skusCount = s.items.length;
        const cap = wh.capacityKg || 500000;
        s.utilizationPct = Math.min(100, Math.round(((s.totalAvailableKg + s.totalReservedKg) / cap) * 100));
      }
    });

    return stats;
  }, [masterFacilities, stocks]);

  // Overall Global KPI Metrics
  const globalTotalAvailableKg = useMemo(
    () => stocks.reduce((acc, s) => acc + s.availableStockKg, 0),
    [stocks]
  );
  const globalTotalReservedKg = useMemo(
    () => stocks.reduce((acc, s) => acc + s.reservedStockKg, 0),
    [stocks]
  );
  const globalTotalCapacityKg = useMemo(
    () => masterFacilities.reduce((acc, w) => acc + (w.capacityKg || 500000), 0),
    [masterFacilities]
  );
  const globalUtilizationPct = useMemo(() => {
    if (globalTotalCapacityKg === 0) return 0;
    return Math.round(((globalTotalAvailableKg + globalTotalReservedKg) / globalTotalCapacityKg) * 100);
  }, [globalTotalAvailableKg, globalTotalReservedKg, globalTotalCapacityKg]);

  const uniqueSkusCount = useMemo(
    () => new Set(stocks.map((s) => s.product.sku)).size,
    [stocks]
  );

  // Critical facilities count (>85% cap)
  const criticalCapacityCount = useMemo(() => {
    return Object.values(facilityStats).filter((s) => s.utilizationPct >= 85).length;
  }, [facilityStats]);

  const storageTypeFilterOptions = useMemo(() => {
    const set = new Set<string>(DEFAULT_STORAGE_TYPES);
    masterFacilities.forEach((wh) => {
      (wh.storageTypes ?? []).forEach((st) => {
        if (st.trim()) set.add(st.trim());
      });
    });
    stocks.forEach((s) => {
      if (s.product.storageType?.trim()) set.add(s.product.storageType.trim());
    });
    return Array.from(set);
  }, [masterFacilities, stocks]);

  // Filtered facilities for FACILITY view mode
  const filteredFacilities = useMemo(() => {
    return masterFacilities.filter((wh) => {
      const stats = facilityStats[wh.code] || {
        totalAvailableKg: 0,
        totalReservedKg: 0,
        skusCount: 0,
        utilizationPct: 0,
        items: [],
      };

      // Storage Type Filter
      if (!matchesStorageFilter(wh.storageTypes, selectedStorageType)) return false;

      // Region Filter
      if (selectedRegion !== 'ALL') {
        const r = inferRegion(wh.city, wh.province);
        if (r !== selectedRegion) return false;
      }

      // Status Filter
      if (selectedStatus === 'READY' && stats.totalAvailableKg <= 0) return false;
      if (selectedStatus === 'LOW' && stats.totalAvailableKg > 2000) return false;
      if (selectedStatus === 'CRITICAL_CAPACITY' && stats.utilizationPct < 85) return false;

      // Temp filter
      if (selectedTempFilter !== 'ALL') {
        if (!wh.operationalTemp?.includes(selectedTempFilter)) return false;
      }

      // Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchWh =
          wh.code.toLowerCase().includes(q) ||
          wh.name.toLowerCase().includes(q) ||
          wh.city.toLowerCase().includes(q) ||
          (wh.province || '').toLowerCase().includes(q);

        const matchItem = stats.items.some(
          (item) =>
            item.product.sku.toLowerCase().includes(q) ||
            item.product.nameId.toLowerCase().includes(q)
        );

        if (!matchWh && !matchItem) return false;
      }

      return true;
    });
  }, [masterFacilities, facilityStats, selectedStorageType, selectedRegion, selectedStatus, selectedTempFilter, searchQuery]);

  // Filtered flat stocks for FLAT view mode
  const filteredStocks = useMemo(() => {
    return stocks.filter((item) => {
      // Storage Type Filter
      if (
        !matchesStorageFilter(
          item.product.storageType ?? item.warehouse.storageTypes,
          selectedStorageType
        )
      ) {
        return false;
      }

      // Region Filter
      if (selectedRegion !== 'ALL') {
        const r = inferRegion(item.warehouse.city, item.warehouse.province);
        if (r !== selectedRegion) return false;
      }

      // Status Filter
      if (selectedStatus === 'READY' && item.availableStockKg <= 0) return false;
      if (selectedStatus === 'LOW' && item.availableStockKg > 2000) return false;

      // Temp filter
      if (selectedTempFilter !== 'ALL') {
        const temp = item.warehouse.storageCondition || inferStorageTemp(item.warehouse.code);
        if (!temp.includes(selectedTempFilter)) return false;
      }

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchSku = item.product.sku.toLowerCase().includes(q);
        const matchName = item.product.nameId.toLowerCase().includes(q);
        const matchWhName = item.warehouse.name.toLowerCase().includes(q);
        const matchWhCode = item.warehouse.code.toLowerCase().includes(q);
        const matchCity = item.warehouse.city.toLowerCase().includes(q);
        return matchSku || matchName || matchWhName || matchWhCode || matchCity;
      }

      return true;
    });
  }, [stocks, selectedStorageType, selectedRegion, selectedStatus, selectedTempFilter, searchQuery]);

  // Group by Commodity for COMMODITY view mode
  const commodityGroups = useMemo(() => {
    const map = new Map<
      string,
      {
        sku: string;
        nameId: string;
        nameEn?: string | null;
        form?: string | null;
        grade?: string | null;
        totalAvailableKg: number;
        totalReservedKg: number;
        locations: Array<{
          whCode: string;
          whName: string;
          city: string;
          availableKg: number;
          reservedKg: number;
          stockId: string;
        }>;
      }
    >();

    filteredStocks.forEach((item) => {
      if (!map.has(item.product.sku)) {
        map.set(item.product.sku, {
          sku: item.product.sku,
          nameId: item.product.nameId,
          nameEn: item.product.nameEn,
          form: item.product.form,
          grade: item.product.grade,
          totalAvailableKg: 0,
          totalReservedKg: 0,
          locations: [],
        });
      }
      const grp = map.get(item.product.sku)!;
      grp.totalAvailableKg += item.availableStockKg;
      grp.totalReservedKg += item.reservedStockKg;
      grp.locations.push({
        whCode: item.warehouse.code,
        whName: item.warehouse.name,
        city: item.warehouse.city,
        availableKg: item.availableStockKg,
        reservedKg: item.reservedStockKg,
        stockId: item.id,
      });
    });

    return Array.from(map.values());
  }, [filteredStocks]);

  // Paginated facilities
  const totalFacilityPages = Math.max(1, Math.ceil(filteredFacilities.length / pageSize));
  const paginatedFacilities = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredFacilities.slice(start, start + pageSize);
  }, [filteredFacilities, currentPage, pageSize]);

  // Active target stock for Opname modal
  const activeStock = useMemo(
    () => stocks.find((s) => s.id === selectedStockId) || stocks[0],
    [stocks, selectedStockId]
  );

  const currentSystemKg = activeStock ? activeStock.availableStockKg : 0;
  const parsedPhysicalKg = parseFloat(physicalWeightKg) || (activeStock ? activeStock.availableStockKg : 0);
  const varianceKg = parsedPhysicalKg - currentSystemKg;

  const handleOpenOpname = (stockId?: string) => {
    const target = stockId ? stocks.find((s) => s.id === stockId) : stocks[0];
    if (target) {
      setSelectedStockId(target.id);
      setPhysicalWeightKg(target.availableStockKg.toString());
    }
    setReasonCode('GLAZING_LOSS');
    setNotes('');
    setIsOpnameOpen(true);
  };

  const handleSaveOpname = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeStock) return;

    const newWeight = Math.max(0, parsedPhysicalKg);

    setStocks((prev) =>
      prev.map((item) =>
        item.id === activeStock.id ? { ...item, availableStockKg: newWeight } : item
      )
    );

    const varianceText =
      varianceKg === 0
        ? 'Stok fisik sesuai'
        : `${varianceKg > 0 ? '+' : ''}${varianceKg.toLocaleString('id-ID')} kg`;

    setSuccessBanner(
      `Sukses! Penyesuaian stok ${activeStock.product.nameId} di ${activeStock.warehouse.name} (${varianceText}) berhasil disimpan ke sistem dan dicatat ke Audit Log.`
    );

    setIsOpnameOpen(false);
    setTimeout(() => setSuccessBanner(null), 6000);
  };

  // Handle Inter-Warehouse Transfer (STO)
  const handleOpenTransfer = (whOriginCode?: string, stockId?: string) => {
    const origin = whOriginCode || masterFacilities[0]?.code || '';
    setTransferOriginWh(origin);
    const dest = masterFacilities.find((w) => w.code !== origin)?.code || '';
    setTransferDestWh(dest);
    setTransferStockId(stockId || (stocks[0]?.id ?? ''));
    const targetStock = stocks.find((s) => s.id === (stockId || stocks[0]?.id));
    if (classifyStorageTone(targetStock?.product.storageType || 'Cold Storage') === 'dry') {
      setTransferContainerNote('Dry Container 20ft/40ft (Ambient / Ventilated)');
    } else {
      setTransferContainerNote('Reefer Container 40ft (Set -25°C)');
    }
    setTransferQtyKg('');
    setIsTransferOpen(true);
  };

  const handleSaveTransfer = (e: React.FormEvent) => {
    e.preventDefault();
    const qty = parseFloat(transferQtyKg);
    if (!qty || qty <= 0) return;

    const sourceStock = stocks.find((s) => s.id === transferStockId);
    if (!sourceStock) return;

    if (qty > sourceStock.availableStockKg) {
      alert(`Kuantitas transfer (${qty.toLocaleString('id-ID')} kg) melebihi stok tersedia (${sourceStock.availableStockKg.toLocaleString('id-ID')} kg).`);
      return;
    }

    // Kurangi stok di gudang asal
    setStocks((prev) =>
      prev.map((item) =>
        item.id === sourceStock.id
          ? { ...item, availableStockKg: Math.max(0, item.availableStockKg - qty) }
          : item
      )
    );

    const destFacility = masterFacilities.find((w) => w.code === transferDestWh);
    const stoNumber = `STO-${new Date().getFullYear()}${String(new Date().getMonth() + 1).padStart(2, '0')}-${Math.floor(1000 + Math.random() * 9000)}`;

    setSuccessBanner(
      `Sukses! Dokumen Mutasi ${stoNumber} berhasil diterbitkan. Pemindahan ${qty.toLocaleString('id-ID')} kg ${sourceStock.product.nameId} dari ${sourceStock.warehouse.name} menuju ${destFacility?.name || transferDestWh} sedang dalam proses logistik reefer.`
    );

    setIsTransferOpen(false);
    setTimeout(() => setSuccessBanner(null), 8000);
  };

  // Export CSV
  const handleExportCSV = () => {
    const headers = ['Kode Gudang', 'Nama Fasilitas', 'Kota', 'Wilayah', 'SKU', 'Komoditas', 'Grade', 'Stok Tersedia (kg)', 'Stok Terpesan (kg)'];
    const rows = filteredStocks.map((item) => [
      item.warehouse.code,
      `"${item.warehouse.name}"`,
      `"${item.warehouse.city}"`,
      inferRegion(item.warehouse.city, item.warehouse.province),
      item.product.sku,
      `"${item.product.nameId}"`,
      item.product.grade || '-',
      item.availableStockKg,
      item.reservedStockKg,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Saldo_Cold_Storage_Export_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* 1. Header & Aksi Utama */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div className="min-w-0">
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Kendali Stok &amp; Gudang
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            Pantau saldo stok, alokasi pesanan, dan riwayat opname di seluruh gudang.
          </p>
        </div>

        {/* Action Group: 1 Primary CTA + 1 Overflow Menu */}
        <div className="flex items-center gap-2 shrink-0">
          <Link href="/stocks/new">
            <Button className="bg-[var(--ocean-600)] hover:bg-[var(--ocean-700)] text-white text-xs font-bold min-h-[44px] px-4 rounded-lg shadow-sm gap-1.5">
              <PlusIcon size={16} />
              <span>Tambah Stok Masuk</span>
            </Button>
          </Link>

          <div className="relative" ref={actionsMenuRef}>
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsActionsMenuOpen((prev) => !prev)}
              aria-haspopup="menu"
              aria-expanded={isActionsMenuOpen}
              className="text-xs min-h-[44px] px-3.5 border-slate-200 text-slate-700 hover:bg-slate-50 font-semibold gap-1.5"
            >
              <span>Aksi Lainnya</span>
              <ChevronDownIcon size={14} className="text-slate-500" />
            </Button>

            {isActionsMenuOpen && (
              <div
                role="menu"
                className="absolute right-0 mt-2 w-56 rounded-xl border border-slate-200 bg-white py-1.5 shadow-lg z-40"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setIsActionsMenuOpen(false);
                    handleOpenTransfer();
                  }}
                  className="w-full px-3.5 py-2.5 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-[var(--ocean-700)] flex items-center gap-2.5"
                >
                  <span className="text-sm leading-none w-4 text-center text-slate-500">⇄</span>
                  <span>Mutasi Antar Gudang</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setIsActionsMenuOpen(false);
                    handleOpenOpname();
                  }}
                  className="w-full px-3.5 py-2.5 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-[var(--ocean-700)] flex items-center gap-2.5"
                >
                  <ShieldCheckIcon size={15} className="text-slate-500 shrink-0" />
                  <span>Opname Manual</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setIsActionsMenuOpen(false);
                    handleExportCSV();
                  }}
                  className="w-full px-3.5 py-2.5 text-left text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-[var(--ocean-700)] flex items-center gap-2.5"
                >
                  <FileTextIcon size={15} className="text-slate-500 shrink-0" />
                  <span>Export CSV</span>
                </button>
                <div className="my-1 border-t border-slate-100" />
                <Link
                  href="/warehouses"
                  role="menuitem"
                  onClick={() => setIsActionsMenuOpen(false)}
                  className="w-full px-3.5 py-2.5 text-left text-xs font-semibold text-[var(--ocean-700)] hover:bg-[var(--ocean-50)] flex items-center gap-2.5"
                >
                  <WarehouseIcon size={15} className="text-[var(--ocean-600)] shrink-0" />
                  <span>Kelola Data Gudang</span>
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Floating Toast Notification (Zero Layout Shift) */}
      <Toast
        open={!!successBanner}
        type="success"
        title="Operasi Pergudangan Berhasil"
        message={successBanner}
        onClose={() => setSuccessBanner(null)}
      />

      {/* 3. Command Ticker: Bento KPI Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Card 1: Total Stok Fisik */}
        <Card className="border-slate-200 shadow-xs">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600">Total Stok Fisik Siap Jual</span>
              <WarehouseIcon size={18} className="text-[var(--ocean-600)]" />
            </div>
            <div className="mt-2 flex items-baseline gap-1">
              <span className="font-display text-xl sm:text-2xl font-bold text-slate-900 font-mono tabular-nums">
                {globalTotalAvailableKg.toLocaleString('id-ID')}
              </span>
              <span className="text-xs font-semibold text-slate-500">kg</span>
            </div>
            <div className="flex items-center justify-between text-[11px] mt-1.5">
              <span className="text-emerald-700 font-semibold">
                ≈ {(globalTotalAvailableKg / 1000).toLocaleString('id-ID', { maximumFractionDigits: 1 })} Ton
              </span>
              <span className="text-slate-500">Siap dialokasi</span>
            </div>
          </CardContent>
        </Card>

        {/* Card 2: Stok Terpesan (Hold PO) */}
        <Card className="border-slate-200 shadow-xs">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600">Stok Terpesan (Alokasi PO)</span>
              <PackageIcon size={18} className="text-amber-600" />
            </div>
            <div className="mt-2 flex items-baseline gap-1">
              <span className="font-display text-xl sm:text-2xl font-bold text-slate-900 font-mono tabular-nums">
                {globalTotalReservedKg.toLocaleString('id-ID')}
              </span>
              <span className="text-xs font-semibold text-slate-500">kg</span>
            </div>
            <div className="flex items-center justify-between text-[11px] mt-1.5">
              <span className="text-amber-700 font-semibold">
                ≈ {(globalTotalReservedKg / 1000).toLocaleString('id-ID', { maximumFractionDigits: 1 })} Ton
              </span>
              <span className="text-slate-500">Menunggu L/C & DP</span>
            </div>
          </CardContent>
        </Card>

        {/* Card 3: Utilisasi Jaringan Gudang */}
        <Card className="border-slate-200 shadow-xs">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600">Utilisasi Kapasitas Total</span>
              <span className="text-xs font-bold font-mono text-[var(--ocean-700)]">
                {globalUtilizationPct}%
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-1">
              <span className="font-display text-xl sm:text-2xl font-bold text-slate-900 font-mono tabular-nums">
                {masterFacilities.length}
              </span>
              <span className="text-xs font-semibold text-slate-500">fasilitas gudang</span>
            </div>

            {/* Micro Capacity Bar */}
            <div className="w-full bg-slate-100 rounded-full h-2 mt-2 overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  globalUtilizationPct > 85 ? 'bg-rose-500' : 'bg-[var(--ocean-600)]'
                }`}
                style={{ width: `${Math.min(100, globalUtilizationPct)}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-500 mt-1">
              <span>Cap: {(globalTotalCapacityKg / 1000).toLocaleString('id-ID')} Ton</span>
              <span>Terisi {globalUtilizationPct}%</span>
            </div>
          </CardContent>
        </Card>

        {/* Card 4: SKU Komoditas & Peringatan */}
        <Card className="border-slate-200 shadow-xs">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600">SKU Aktif & Peringatan</span>
              <span className="text-xs font-bold text-[var(--ocean-600)]">B2B Lot</span>
            </div>
            <div className="mt-2 flex items-baseline gap-1">
              <span className="font-display text-xl sm:text-2xl font-bold text-slate-900 font-mono tabular-nums">
                {uniqueSkusCount}
              </span>
              <span className="text-xs font-semibold text-slate-500">komoditas</span>
            </div>
            <div className="flex items-center justify-between text-[11px] mt-1.5">
              {criticalCapacityCount > 0 ? (
                <span className="text-rose-700 font-bold flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-rose-500 inline-block animate-pulse" />
                  {criticalCapacityCount} Gudang Padat (&gt;85%)
                </span>
              ) : (
                <span className="text-emerald-700 font-semibold flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-emerald-500 inline-block" />
                  Semua Fasilitas Optimal
                </span>
              )}
              <span className="text-slate-500">Beku &amp; Kering</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 4. Faceted Navigation & Filter Deck (Solusi Ratusan Gudang) */}
      <Card className="border-slate-200 shadow-xs">
        <div className="p-4 sm:p-5 space-y-4">
          {/* Row 1: Search & View Mode Switcher */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            {/* Search Input Bar */}
            <div className="relative flex-1">
              <SearchIcon
                size={16}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
              />
              <Input
                type="text"
                placeholder="Cari kode gudang, nama fasilitas, kota, komoditas, atau SKU produk..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                className="pl-10 pr-9 text-xs h-10 w-full"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Bersihkan pencarian"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 inline-flex items-center justify-center"
                >
                  <CloseIcon size={14} />
                </button>
              )}
            </div>

            {/* View Mode Switcher Tabs */}
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg shrink-0">
              <button
                type="button"
                onClick={() => setViewMode('FACILITY')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-all min-h-[36px] ${
                  viewMode === 'FACILITY'
                    ? 'bg-white text-[var(--ocean-900)] shadow-xs font-bold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <WarehouseIcon size={14} />
                <span>Per Fasilitas Gudang</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('COMMODITY')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-all min-h-[36px] ${
                  viewMode === 'COMMODITY'
                    ? 'bg-white text-[var(--ocean-900)] shadow-xs font-bold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <PackageIcon size={14} />
                <span>Per Komoditas</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('FLAT')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-all min-h-[36px] ${
                  viewMode === 'FLAT'
                    ? 'bg-white text-[var(--ocean-900)] shadow-xs font-bold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <FileTextIcon size={14} />
                <span>Saldo Terperinci</span>
              </button>
            </div>
          </div>

          {/* Row 1.5: Storage Type Segmented Filter (Customable) */}
          <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100 text-xs">
            <span className="text-slate-500 font-semibold flex items-center gap-1 mr-1">
              <WarehouseIcon size={14} /> Penyimpanan:
            </span>
            <button
              type="button"
              onClick={() => {
                setSelectedStorageType('ALL');
                setCurrentPage(1);
              }}
              className={`px-3 py-1 rounded-md text-xs font-semibold transition-all min-h-[32px] ${
                selectedStorageType === 'ALL'
                  ? 'bg-[var(--ocean-700)] text-white shadow-2xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Semua Tipe
            </button>
            {storageTypeFilterOptions.map((st) => {
              const active = selectedStorageType.toLowerCase() === st.toLowerCase();
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => {
                    setSelectedStorageType(st);
                    setCurrentPage(1);
                  }}
                  className={`px-3 py-1 rounded-md text-xs font-semibold transition-all min-h-[32px] ${
                    active
                      ? 'bg-[var(--ocean-700)] text-white shadow-2xs'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {st}
                </button>
              );
            })}
          </div>

          {/* Row 2: Cascading Filters Deck */}
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 text-xs">
            <span className="text-slate-500 font-semibold flex items-center gap-1 mr-1">
              <FilterIcon size={14} /> Filter:
            </span>

            {/* Filter Wilayah / Region */}
            <div className="flex items-center gap-1 bg-slate-50 p-1 rounded-lg border border-slate-200">
              <button
                type="button"
                onClick={() => {
                  setSelectedRegion('ALL');
                  setCurrentPage(1);
                }}
                className={`px-2.5 py-1 rounded text-xs font-medium transition-all min-h-[32px] ${
                  selectedRegion === 'ALL'
                    ? 'bg-[var(--ocean-700)] text-white font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Semua Wilayah
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedRegion('BARAT');
                  setCurrentPage(1);
                }}
                className={`px-2.5 py-1 rounded text-xs font-medium transition-all min-h-[32px] ${
                  selectedRegion === 'BARAT'
                    ? 'bg-[var(--ocean-700)] text-white font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Barat (Jawa/Sumatera)
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedRegion('TENGAH');
                  setCurrentPage(1);
                }}
                className={`px-2.5 py-1 rounded text-xs font-medium transition-all min-h-[32px] ${
                  selectedRegion === 'TENGAH'
                    ? 'bg-[var(--ocean-700)] text-white font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Tengah (Bali/Sulawesi)
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedRegion('TIMUR');
                  setCurrentPage(1);
                }}
                className={`px-2.5 py-1 rounded text-xs font-medium transition-all min-h-[32px] ${
                  selectedRegion === 'TIMUR'
                    ? 'bg-[var(--ocean-700)] text-white font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Timur (Maluku/Papua)
              </button>
            </div>

            {/* Filter Status Kesiapan */}
            <div className="flex items-center gap-1 bg-slate-50 p-1 rounded-lg border border-slate-200">
              <button
                type="button"
                onClick={() => {
                  setSelectedStatus('ALL');
                  setCurrentPage(1);
                }}
                className={`px-2 py-1 rounded text-xs font-medium transition-all min-h-[32px] ${
                  selectedStatus === 'ALL'
                    ? 'bg-white text-slate-900 shadow-xs font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Semua Status
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedStatus('READY');
                  setCurrentPage(1);
                }}
                className={`px-2 py-1 rounded text-xs font-medium transition-all min-h-[32px] ${
                  selectedStatus === 'READY'
                    ? 'bg-white text-emerald-800 shadow-xs font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Siap Muat
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedStatus('CRITICAL_CAPACITY');
                  setCurrentPage(1);
                }}
                className={`px-2 py-1 rounded text-xs font-medium transition-all min-h-[32px] ${
                  selectedStatus === 'CRITICAL_CAPACITY'
                    ? 'bg-white text-rose-800 shadow-xs font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Kapasitas &gt;85%
              </button>
            </div>

            {/* Filter Suhu Kamar Beku */}
            <select
              value={selectedTempFilter}
              onChange={(e) => {
                setSelectedTempFilter(e.target.value as any);
                setCurrentPage(1);
              }}
              className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-700 min-h-[36px]"
              aria-label="Filter spesifikasi suhu kamar beku"
            >
              <option value="ALL">Semua Standar Suhu</option>
              <option value="-20">-20°C (Standard Blast)</option>
              <option value="-25">-25°C (Holding Regular)</option>
              <option value="-40">-40°C (Air Blast Freezer)</option>
              <option value="-60">-55°C ~ -60°C (Super Deep Freeze Sashimi)</option>
            </select>

            {/* Reset Filter Button */}
            {(searchQuery ||
              selectedStorageType !== 'ALL' ||
              selectedRegion !== 'ALL' ||
              selectedStatus !== 'ALL' ||
              selectedTempFilter !== 'ALL') && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedStorageType('ALL');
                  setSelectedRegion('ALL');
                  setSelectedStatus('ALL');
                  setSelectedTempFilter('ALL');
                  setCurrentPage(1);
                }}
                className="text-xs text-rose-600 hover:text-rose-800 hover:bg-rose-50 h-8 px-2"
              >
                Reset Filter
              </Button>
            )}

            <span className="ml-auto text-slate-500 text-xs">
              Menampilkan{' '}
              <strong className="text-slate-900 font-mono">
                {viewMode === 'FACILITY' ? filteredFacilities.length : filteredStocks.length}
              </strong>{' '}
              {viewMode === 'FACILITY' ? 'Fasilitas' : 'Item Saldo'}
            </span>
          </div>
        </div>
      </Card>

      {/* 5. Main Content Area per View Mode */}

      {/* MODE 1: PER FASILITAS GUDANG (ACCORDION CARDS - Skala Ratusan Gudang) */}
      {viewMode === 'FACILITY' && (
        <div className="space-y-4">
          {paginatedFacilities.length > 0 ? (
            paginatedFacilities.map((wh) => {
              const stats = facilityStats[wh.code] || {
                totalAvailableKg: 0,
                totalReservedKg: 0,
                skusCount: 0,
                utilizationPct: 0,
                items: [],
              };
              const isExpanded = !!expandedFacilities[wh.code];
              const region = inferRegion(wh.city, wh.province);
              const capKg = wh.capacityKg || 500000;

              return (
                <Card key={wh.code} className="border-slate-200 shadow-xs overflow-hidden">
                  {/* Facility Card Header */}
                  <div
                    onClick={() => toggleFacility(wh.code)}
                    className="p-4 sm:p-5 bg-white hover:bg-slate-50/80 cursor-pointer transition-colors border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="flex items-start gap-3">
                      <button
                        type="button"
                        aria-label={isExpanded ? 'Tutup rincian' : 'Buka rincian'}
                        className="mt-1 text-slate-400 hover:text-slate-700 min-h-[24px]"
                      >
                        {isExpanded ? (
                          <ChevronDownIcon size={20} className="text-slate-600" />
                        ) : (
                          <ChevronRightIcon size={20} className="text-slate-400" />
                        )}
                      </button>

                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono font-bold text-xs px-2 py-0.5 rounded bg-[var(--ocean-900)] text-white">
                            {wh.code}
                          </span>
                          <span className="text-sm sm:text-base font-bold text-slate-900">
                            {wh.name}
                          </span>
                          <Badge variant="outline" className="text-[11px] font-semibold text-slate-600">
                            {wh.city} • Wilayah {region}
                          </Badge>
                          <Badge
                            variant={wh.ownership === 'OWNED' ? 'secondary' : 'outline'}
                            className="text-[10px]"
                          >
                            {wh.ownership === 'OWNED' ? 'Milik Sendiri' : 'Mitra 3PL'}
                          </Badge>
                        </div>
                        <p className="text-xs text-slate-500 mt-1 flex flex-wrap items-center gap-2">
                          {(wh.storageTypes ?? [DEFAULT_STORAGE_TYPES[0]]).map((st) => {
                            const tone = classifyStorageTone(st);
                            return (
                              <span
                                key={st}
                                className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-semibold border ${
                                  tone === 'dry'
                                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                                    : tone === 'cold'
                                      ? 'bg-sky-50 text-sky-800 border-sky-200'
                                      : 'bg-slate-100 text-slate-700 border-slate-200'
                                }`}
                              >
                                {tone === 'cold' ? (
                                  <SnowflakeIcon size={11} className="shrink-0" />
                                ) : (
                                  <WarehouseIcon size={11} className="shrink-0" />
                                )}
                                <span>{st}</span>
                              </span>
                            );
                          })}
                          <span>•</span>
                          <span>{wh.operationalTemp}</span>
                          <span>•</span>
                          <span>Kapasitas: {(capKg / 1000).toLocaleString('id-ID')} Ton</span>
                        </p>
                      </div>
                    </div>

                    {/* Facility Right Metrics & Actions */}
                    <div className="flex items-center gap-6 shrink-0 ml-8 md:ml-0">
                      {/* Capacity Progress Bar */}
                      <div className="w-36 text-right">
                        <div className="flex items-center justify-between text-xs mb-1">
                          <span className="text-slate-500 font-medium">Utilisasi</span>
                          <span
                            className={`font-mono font-bold ${
                              stats.utilizationPct >= 85 ? 'text-rose-600' : 'text-slate-900'
                            }`}
                          >
                            {stats.utilizationPct}%
                          </span>
                        </div>
                        <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                          <div
                            className={`h-full ${
                              stats.utilizationPct >= 85 ? 'bg-rose-500' : 'bg-emerald-500'
                            }`}
                            style={{ width: `${Math.min(100, stats.utilizationPct)}%` }}
                          />
                        </div>
                      </div>

                      {/* Weight Total */}
                      <div className="text-right">
                        <span className="text-[11px] text-slate-500 block">Saldo Fisik</span>
                        <span className="font-mono text-base font-bold text-slate-900 tabular-nums">
                          {stats.totalAvailableKg.toLocaleString('id-ID')}{' '}
                          <span className="text-xs font-normal text-slate-500">kg</span>
                        </span>
                      </div>

                      <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => handleOpenTransfer(wh.code)}
                          className="h-8 text-xs font-semibold min-h-[36px]"
                        >
                          ⇄ Mutasi
                        </Button>
                      </div>
                    </div>
                  </div>

                  {/* Expanded Facility Commodities Table */}
                  {isExpanded && (
                    <div className="p-0 bg-slate-50/50">
                      {stats.items.length > 0 ? (
                        <Table>
                          <TableHeader className="bg-slate-100/60">
                            <TableRow>
                              <TableHead className="w-[120px] text-xs">SKU Produk</TableHead>
                              <TableHead className="text-xs">Nama Komoditas Ikan</TableHead>
                              <TableHead className="text-xs">Bentuk & Grade</TableHead>
                              <TableHead className="text-right text-xs">Stok Tersedia (kg)</TableHead>
                              <TableHead className="text-right text-xs">Stok Terpesan (kg)</TableHead>
                              <TableHead className="text-center text-xs">Status Kesiapan</TableHead>
                              <TableHead className="text-right text-xs">Aksi Audit</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {stats.items.map((item) => (
                              <TableRow key={item.id} className="hover:bg-white bg-white/70">
                                <TableCell className="font-mono text-xs font-semibold text-slate-700">
                                  {item.product.sku}
                                </TableCell>
                                <TableCell className="text-xs font-medium text-slate-900">
                                  {item.product.nameId}
                                  {item.product.nameEn && (
                                    <span className="text-slate-400 block text-[11px] italic">
                                      {item.product.nameEn}
                                    </span>
                                  )}
                                </TableCell>
                                <TableCell className="text-xs text-slate-600">
                                  <div>
                                    {item.product.form || '-'} {item.product.grade ? `(${item.product.grade})` : ''}
                                  </div>
                                  <span
                                    className={`mt-1 inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-semibold border ${
                                      classifyStorageTone(item.product.storageType || 'Cold Storage') === 'dry'
                                        ? 'bg-amber-50 text-amber-800 border-amber-200'
                                        : 'bg-sky-50 text-sky-800 border-sky-200'
                                    }`}
                                  >
                                    {item.product.storageType || 'Cold Storage'}
                                  </span>
                                </TableCell>
                                <TableCell className="text-right font-bold text-slate-900 font-mono tabular-nums text-xs">
                                  {item.availableStockKg.toLocaleString('id-ID')} kg
                                </TableCell>
                                <TableCell className="text-right font-semibold text-slate-600 font-mono tabular-nums text-xs">
                                  {item.reservedStockKg.toLocaleString('id-ID')} kg
                                </TableCell>
                                <TableCell className="text-center">
                                  <Badge variant={item.availableStockKg > 0 ? 'success' : 'warning'}>
                                    {item.availableStockKg > 0 ? 'Siap Muat' : 'Stok Menipis'}
                                  </Badge>
                                </TableCell>
                                <TableCell className="text-right">
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => handleOpenOpname(item.id)}
                                    className="h-8 text-xs font-semibold border-slate-300 text-slate-700 hover:text-[var(--ocean-700)] hover:border-[var(--ocean-500)] min-h-[36px]"
                                  >
                                    Sesuaikan
                                  </Button>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      ) : (
                        <div className="p-6 text-center text-slate-500 text-xs">
                          <p>Belum ada saldo stok ikan tercatat di fasilitas ini.</p>
                          <Link href="/stocks/new">
                            <Button variant="outline" size="sm" className="mt-2 text-xs">
                              + Tambah Stok Masuk ke Gudang Ini
                            </Button>
                          </Link>
                        </div>
                      )}
                    </div>
                  )}
                </Card>
              );
            })
          ) : (
            <Card className="border-slate-200 p-12 text-center text-slate-500">
              <AlertCircleIcon size={36} className="mx-auto text-slate-400 mb-2" />
              <h3 className="font-bold text-slate-800 text-sm">Tidak ada fasilitas gudang yang cocok</h3>
              <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                Silakan sesuaikan kata kunci pencarian atau reset filter wilayah dan status di atas.
              </p>
            </Card>
          )}

          {/* Pagination Controls */}
          {totalFacilityPages > 1 && (
            <div className="flex items-center justify-between pt-3 text-xs text-slate-600">
              <span>
                Halaman {currentPage} dari {totalFacilityPages}
              </span>
              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={currentPage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="h-8 text-xs"
                >
                  Sebelumnya
                </Button>
                {Array.from({ length: totalFacilityPages }).map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setCurrentPage(i + 1)}
                    className={`h-8 w-8 text-xs font-semibold rounded-md ${
                      currentPage === i + 1
                        ? 'bg-[var(--ocean-700)] text-white'
                        : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {i + 1}
                  </button>
                ))}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={currentPage >= totalFacilityPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalFacilityPages, p + 1))}
                  className="h-8 text-xs"
                >
                  Berikutnya
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* MODE 2: PER KOMODITAS (IKAN VIEW) */}
      {viewMode === 'COMMODITY' && (
        <div className="space-y-4">
          {commodityGroups.length > 0 ? (
            commodityGroups.map((grp) => (
              <Card key={grp.sku} className="border-slate-200 shadow-xs overflow-hidden">
                <div className="p-4 sm:p-5 bg-white border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-xs bg-[var(--ocean-50)] text-[var(--ocean-800)] px-2 py-0.5 rounded">
                        {grp.sku}
                      </span>
                      <h3 className="font-bold text-slate-900 text-base">{grp.nameId}</h3>
                      {grp.grade && <Badge variant="outline">{grp.grade}</Badge>}
                    </div>
                    {grp.nameEn && (
                      <p className="text-xs text-slate-500 italic mt-0.5">{grp.nameEn}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-6">
                    <div className="text-right">
                      <span className="text-[11px] text-slate-500 block">Total Stok Nasional</span>
                      <span className="font-mono text-base font-bold text-slate-900 tabular-nums">
                        {grp.totalAvailableKg.toLocaleString('id-ID')} kg
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-[11px] text-slate-500 block">Tersebar di</span>
                      <span className="font-semibold text-xs text-[var(--ocean-700)]">
                        {grp.locations.length} Fasilitas
                      </span>
                    </div>
                  </div>
                </div>

                {/* Sub-table location distribution */}
                <div className="p-0 bg-slate-50/50">
                  <Table>
                    <TableHeader className="bg-slate-100/60">
                      <TableRow>
                        <TableHead className="w-[120px] text-xs">Kode Gudang</TableHead>
                        <TableHead className="text-xs">Fasilitas / Lokasi Pelabuhan</TableHead>
                        <TableHead className="text-right text-xs">Stok Tersedia (kg)</TableHead>
                        <TableHead className="text-right text-xs">Stok Hold (kg)</TableHead>
                        <TableHead className="text-right text-xs">Aksi</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {grp.locations.map((loc) => (
                        <TableRow key={loc.whCode} className="hover:bg-white bg-white/70">
                          <TableCell className="font-mono text-xs font-bold text-[var(--ocean-900)]">
                            {loc.whCode}
                          </TableCell>
                          <TableCell className="text-xs text-slate-800">
                            <span className="font-semibold block">{loc.whName}</span>
                            <span className="text-slate-500 text-[11px]">{loc.city}</span>
                          </TableCell>
                          <TableCell className="text-right font-mono font-bold text-slate-900 text-xs">
                            {loc.availableKg.toLocaleString('id-ID')} kg
                          </TableCell>
                          <TableCell className="text-right font-mono text-slate-600 text-xs">
                            {loc.reservedKg.toLocaleString('id-ID')} kg
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => handleOpenOpname(loc.stockId)}
                              className="h-8 text-xs"
                            >
                              Sesuaikan
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </Card>
            ))
          ) : (
            <Card className="border-slate-200 p-12 text-center text-slate-500">
              <AlertCircleIcon size={36} className="mx-auto text-slate-400 mb-2" />
              <h3 className="font-bold text-slate-800 text-sm">Tidak ada komoditas ikan yang cocok</h3>
              <p className="text-xs text-slate-500 mt-1">Coba sesuaikan kata kunci pencarian.</p>
            </Card>
          )}
        </div>
      )}

      {/* MODE 3: TABEL SALDO FLAT TERPERINCI (AUDIT VIEW) */}
      {viewMode === 'FLAT' && (
        <Card className="border-slate-200 shadow-xs overflow-hidden">
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[110px]">Kode Gudang</TableHead>
                    <TableHead>Fasilitas & Wilayah</TableHead>
                    <TableHead>SKU Produk</TableHead>
                    <TableHead>Nama Komoditas</TableHead>
                    <TableHead className="text-right">Stok Tersedia (kg)</TableHead>
                    <TableHead className="text-right">Stok Terpesan (kg)</TableHead>
                    <TableHead className="text-center">Status</TableHead>
                    <TableHead className="text-right">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredStocks.length > 0 ? (
                    filteredStocks.map((item) => (
                      <TableRow key={item.id}>
                        <TableCell className="font-bold text-[var(--ocean-900)] text-xs font-mono">
                          {item.warehouse.code}
                        </TableCell>
                        <TableCell className="text-xs text-slate-800">
                          <span className="font-semibold block">{item.warehouse.name}</span>
                          <span className="text-slate-500 text-[11px] block mt-0.5">
                            {item.warehouse.city} ({inferRegion(item.warehouse.city, item.warehouse.province)})
                          </span>
                        </TableCell>
                        <TableCell className="text-xs font-mono text-slate-700">
                          {item.product.sku}
                        </TableCell>
                        <TableCell className="text-xs font-medium text-slate-900">
                          {item.product.nameId}
                        </TableCell>
                        <TableCell className="text-right font-bold text-slate-900 font-mono tabular-nums text-sm">
                          {item.availableStockKg.toLocaleString('id-ID')} kg
                        </TableCell>
                        <TableCell className="text-right font-semibold text-slate-600 font-mono tabular-nums text-sm">
                          {item.reservedStockKg.toLocaleString('id-ID')} kg
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge variant={item.availableStockKg > 0 ? 'success' : 'warning'}>
                            {item.availableStockKg > 0 ? 'Siap Muat' : 'Stok Menipis'}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => handleOpenOpname(item.id)}
                            className="h-8 text-xs font-semibold border-slate-300 text-slate-700 hover:text-[var(--ocean-700)] hover:border-[var(--ocean-500)] min-h-[36px]"
                          >
                            Sesuaikan
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center py-12 text-slate-500">
                        <AlertCircleIcon size={32} className="mx-auto text-slate-400 mb-2" />
                        <span className="text-sm font-semibold text-slate-800">
                          Tidak ada data stok yang cocok
                        </span>
                        <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
                          Coba sesuaikan kata kunci pencarian atau filter yang dipilih.
                        </p>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* 6. Opname Manual Modal Dialog */}
      <Dialog open={isOpnameOpen} onOpenChange={setIsOpnameOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-slate-900">
              <ShieldCheckIcon size={20} className="text-[var(--ocean-600)]" />
              <span>Opname & Penyesuaian Saldo Fisik</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-600">
              Hitung ulang stok fisik cold storage untuk rekonsiliasi audit lot dan penyusutan glazing.
            </DialogDescription>
          </DialogHeader>

          {activeStock && (
            <form onSubmit={handleSaveOpname} className="space-y-4 pt-2">
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-500">Fasilitas Gudang:</span>
                  <span className="font-bold text-slate-900">
                    {activeStock.warehouse.name} ({activeStock.warehouse.code})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Komoditas Ikan:</span>
                  <span className="font-bold text-slate-900">{activeStock.product.nameId}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">SKU Lot:</span>
                  <span className="font-mono font-semibold text-slate-700">{activeStock.product.sku}</span>
                </div>
                <div className="flex justify-between pt-1 border-t border-slate-200">
                  <span className="text-slate-500">Saldo Tercatat Sistem:</span>
                  <span className="font-mono font-bold text-slate-900">
                    {currentSystemKg.toLocaleString('id-ID')} kg
                  </span>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="physicalWeightKg" className="text-xs font-semibold text-slate-700">
                  Hasil Timbang Fisik Aktual (kg) *
                </Label>
                <div className="relative">
                  <Input
                    id="physicalWeightKg"
                    type="number"
                    step="1"
                    min="0"
                    required
                    value={physicalWeightKg}
                    onChange={(e) => setPhysicalWeightKg(e.target.value)}
                    className="pr-12 text-sm font-mono font-bold"
                  />
                  <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-500">
                    kg
                  </span>
                </div>
              </div>

              {/* Real-time Variance Calculation */}
              <div
                className={`p-3 rounded-lg text-xs flex items-center justify-between font-semibold ${
                  varianceKg === 0
                    ? 'bg-slate-100 text-slate-700'
                    : varianceKg > 0
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                    : 'bg-amber-50 text-amber-800 border border-amber-200'
                }`}
              >
                <span>Selisih Timbangan (Varians):</span>
                <span className="font-mono text-sm">
                  {varianceKg > 0 ? `+${varianceKg.toLocaleString('id-ID')}` : varianceKg.toLocaleString('id-ID')} kg
                </span>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="reasonCode" className="text-xs font-semibold text-slate-700">
                  Alasan Penyesuaian *
                </Label>
                <select
                  id="reasonCode"
                  value={reasonCode}
                  onChange={(e) => setReasonCode(e.target.value)}
                  className="w-full h-10 px-3 text-xs bg-white border border-slate-300 rounded-md shadow-xs focus:ring-1 focus:ring-[var(--ocean-600)]"
                >
                  <option value="GLAZING_LOSS">Glazing Loss / Penyusutan Lapisan Es (Thawing Normal)</option>
                  <option value="DRIP_LOSS">Drip Loss / Cairan Ikan Pasca Pembekuan</option>
                  <option value="PHYSICAL_AUDIT_SURPLUS">Surplus Fisik Hasil Audit Pallet</option>
                  <option value="TRIMMING_LOSS">Penyusutan Potong Trimming / Repacking</option>
                  <option value="SAMPLE_INSPECTION">Pengambilan Sampel Uji Laboratorium BPOM / EU</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="notes" className="text-xs font-semibold text-slate-700">
                  Catatan Petugas Lapangan
                </Label>
                <Input
                  id="notes"
                  type="text"
                  placeholder="Contoh: Audit berkala tim checker bilik 02..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="text-xs"
                />
              </div>

              <DialogFooter className="gap-2 sm:gap-0 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsOpnameOpen(false)}
                  className="text-xs min-h-[44px]"
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  className="bg-[var(--ocean-600)] hover:bg-[var(--ocean-700)] text-white text-xs font-bold min-h-[44px]"
                >
                  Simpan Hasil Opname
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* 7. Inter-Warehouse Transfer (STO) Modal Dialog */}
      <Dialog open={isTransferOpen} onOpenChange={setIsTransferOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-slate-900">
              <span className="text-lg">⇄</span>
              <span>Penerbitan Mutasi Stok Antar Gudang (STO)</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-600">
              Pindahkan lot ikan beku dari fasilitas feeder/pelabuhan asal ke hub konsolidasi ekspor via kontainer reefer.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveTransfer} className="space-y-4 pt-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-slate-700">Gudang Asal (Origin) *</Label>
                <select
                  value={transferOriginWh}
                  onChange={(e) => setTransferOriginWh(e.target.value)}
                  className="w-full h-10 px-3 text-xs bg-white border border-slate-300 rounded-md"
                  required
                >
                  {masterFacilities.map((w) => (
                    <option key={w.code} value={w.code}>
                      {w.code} - {w.name} ({w.city})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-slate-700">Gudang Tujuan (Destination) *</Label>
                <select
                  value={transferDestWh}
                  onChange={(e) => setTransferDestWh(e.target.value)}
                  className="w-full h-10 px-3 text-xs bg-white border border-slate-300 rounded-md"
                  required
                >
                  {masterFacilities
                    .filter((w) => w.code !== transferOriginWh)
                    .map((w) => (
                      <option key={w.code} value={w.code}>
                        {w.code} - {w.name} ({w.city})
                      </option>
                    ))}
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-slate-700">Pilih Komoditas / Lot yang Dimutasi *</Label>
              <select
                value={transferStockId}
                onChange={(e) => setTransferStockId(e.target.value)}
                className="w-full h-10 px-3 text-xs bg-white border border-slate-300 rounded-md font-mono"
                required
              >
                {stocks
                  .filter((s) => s.warehouse.code === transferOriginWh)
                  .map((s) => (
                    <option key={s.id} value={s.id}>
                      [{s.product.sku}] {s.product.nameId} — Tersedia: {s.availableStockKg.toLocaleString('id-ID')} kg
                    </option>
                  ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="transferQtyKg" className="text-xs font-semibold text-slate-700">
                Kuantitas yang Dipindahkan (kg) *
              </Label>
              <div className="relative">
                <Input
                  id="transferQtyKg"
                  type="number"
                  min="1"
                  step="1"
                  required
                  placeholder="Contoh: 5000"
                  value={transferQtyKg}
                  onChange={(e) => setTransferQtyKg(e.target.value)}
                  className="pr-12 text-sm font-mono font-bold"
                />
                <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-500">
                  kg
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="containerNote" className="text-xs font-semibold text-slate-700">
                Moda Pengiriman & Setpoint Suhu Kontainer
              </Label>
              <Input
                id="containerNote"
                type="text"
                value={transferContainerNote}
                onChange={(e) => setTransferContainerNote(e.target.value)}
                className="text-xs"
              />
            </div>

            <DialogFooter className="gap-2 sm:gap-0 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsTransferOpen(false)}
                className="text-xs min-h-[44px]"
              >
                Batal
              </Button>
              <Button
                type="submit"
                className="bg-[var(--ocean-600)] hover:bg-[var(--ocean-700)] text-white text-xs font-bold min-h-[44px]"
              >
                Terbitkan Dokumen STO & Mutasi
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
