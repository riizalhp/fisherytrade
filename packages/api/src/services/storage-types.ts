export const DEFAULT_STORAGE_TYPES = ['Cold Storage', 'Dry Storage'] as const;

export type StorageTone = 'cold' | 'dry' | 'custom';

export const STORAGE_CONDITION_PRESETS: Record<StorageTone, string[]> = {
  cold: [
    '-20°C (Standar Blast Freezing)',
    '-18°C (Cold Storage Reguler)',
    '-25°C (Ultra Deep Freezing)',
    '-40°C (Super Freezing IQF)',
  ],
  dry: [
    'Ambient / Dry (<65% RH)',
    'Ruang Kering Berventilasi (18–25°C)',
    'Kering Kedap Lembap (Salted / Dried Goods)',
  ],
  custom: [
    'Chilled (0°C s.d. 4°C)',
    'Controlled Atmosphere',
    'Ambient / Dry (<65% RH)',
    '-25°C (Cold Storage Reguler)',
  ],
};

export function normalizeStorageTypes(
  types?: readonly string[] | null,
  fallback: string = DEFAULT_STORAGE_TYPES[0]
): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const raw of types ?? []) {
    const trimmed = typeof raw === 'string' ? raw.trim() : '';
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(trimmed);
  }

  if (result.length > 0) {
    return result;
  }

  const fb = fallback.trim() || DEFAULT_STORAGE_TYPES[0];
  return [fb];
}

export function classifyStorageTone(storageType: string): StorageTone {
  const normalized = (storageType || '').toLowerCase();
  if (
    normalized.includes('cold') ||
    normalized.includes('beku') ||
    normalized.includes('froze') ||
    normalized.includes('freez') ||
    normalized.includes('iqf')
  ) {
    return 'cold';
  }
  if (
    normalized.includes('dry') ||
    normalized.includes('kering') ||
    normalized.includes('ambient') ||
    normalized.includes('salted') ||
    normalized.includes('asin')
  ) {
    return 'dry';
  }
  return 'custom';
}

export function isStorageCompatible(
  warehouseTypes: readonly string[] | null | undefined,
  productType: string | null | undefined
): boolean {
  const target = (productType?.trim() || DEFAULT_STORAGE_TYPES[0]).toLowerCase();
  const list = normalizeStorageTypes(warehouseTypes).map((t) => t.toLowerCase());
  return list.includes(target);
}

export function hasCaseInsensitiveDuplicate(
  existingValues: readonly string[],
  candidate: string
): boolean {
  const normalized = candidate.trim().toLowerCase();
  if (!normalized) return false;
  return existingValues.some((val) => val.trim().toLowerCase() === normalized);
}

export function matchesStorageFilter(
  itemTypes: readonly string[] | string | null | undefined,
  selectedFilter: string
): boolean {
  const filter = selectedFilter.trim();
  if (!filter || filter.toUpperCase() === 'ALL') {
    return true;
  }

  const list = Array.isArray(itemTypes)
    ? itemTypes.map((t) => t.trim().toLowerCase()).filter(Boolean)
    : typeof itemTypes === 'string' && itemTypes.trim()
      ? [itemTypes.trim().toLowerCase()]
      : [];

  if (list.length === 0) {
    // Data legacy sebelum migrasi fallback dianggap Cold Storage
    return filter.toLowerCase() === DEFAULT_STORAGE_TYPES[0].toLowerCase();
  }

  return list.includes(filter.toLowerCase());
}

export function assertInboundStorageCompatibility(params: {
  warehouseName: string;
  warehouseStorageTypes?: readonly string[] | null;
  productName: string;
  productStorageType?: string | null;
  allowMismatch?: boolean;
}): void {
  if (params.allowMismatch) return;

  const productType = params.productStorageType?.trim() || DEFAULT_STORAGE_TYPES[0];
  const warehouseTypes = normalizeStorageTypes(params.warehouseStorageTypes);

  if (!isStorageCompatible(warehouseTypes, productType)) {
    throw new Error(
      `Jenis penyimpanan produk "${params.productName}" (${productType}) tidak sesuai dengan jenis penyimpanan gudang "${params.warehouseName}" (${warehouseTypes.join(', ')}). Aktifkan konfirmasi override atau pilih gudang yang sesuai.`
    );
  }
}

export function prepareWarehouseStorageData(input: {
  storageTypes?: readonly string[] | null;
  storageCondition?: string | null;
  capacityKg?: number | null;
}): {
  storageTypes: string[];
  storageCondition: string | null;
  capacityKg: number | null;
} {
  const storageTypes = normalizeStorageTypes(input.storageTypes);
  const trimmedCondition = input.storageCondition?.trim() || null;
  const capacityKg =
    typeof input.capacityKg === 'number' && Number.isFinite(input.capacityKg) && input.capacityKg > 0
      ? Math.round(input.capacityKg)
      : null;

  return {
    storageTypes,
    storageCondition: trimmedCondition,
    capacityKg,
  };
}
