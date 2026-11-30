export {
  INDONESIA_DAERAH,
  INDONESIA_PROVINCES,
  getRegenciesByProvince,
  type IndonesiaProvince,
} from './indonesia-daerah';

export type WarehouseRegion = 'BARAT' | 'TENGAH' | 'TIMUR';

const CITY_PREFIX_MAP: Record<string, string> = {
  jakarta: 'JKT',
  'jakarta utara': 'JKT',
  surabaya: 'SBY',
  lamongan: 'LMG',
  semarang: 'SMG',
  cirebon: 'CRB',
  cilacap: 'CLC',
  banyuwangi: 'BWI',
  medan: 'MDN',
  belawan: 'BLW',
  padang: 'PDG',
  palembang: 'PLB',
  lampung: 'LPG',
  batam: 'BTH',
  denpasar: 'DPS',
  benoa: 'DPS',
  makassar: 'MKS',
  kendari: 'KDI',
  bitung: 'BTG',
  manado: 'MND',
  gorontalo: 'GTO',
  palu: 'PLW',
  pontianak: 'PTK',
  banjarmasin: 'BJM',
  balikpapan: 'BPN',
  tarakan: 'TRK',
  kupang: 'KPG',
  mataram: 'MTR',
  ambon: 'AMQ',
  ternate: 'TTE',
  sorong: 'SOQ',
  jayapura: 'DJJ',
  merauke: 'MKQ',
  biak: 'BIK',
};

export function inferWarehouseRegion(city: string, province?: string | null): WarehouseRegion {
  const combined = `${city} ${province || ''}`.toLowerCase();

  if (
    combined.includes('maluku') ||
    combined.includes('ambon') ||
    combined.includes('ternate') ||
    combined.includes('papua') ||
    combined.includes('sorong') ||
    combined.includes('jayapura') ||
    combined.includes('merauke') ||
    combined.includes('biak') ||
    combined.includes('timika') ||
    combined.includes('tual')
  ) {
    return 'TIMUR';
  }

  if (
    combined.includes('bali') ||
    combined.includes('denpasar') ||
    combined.includes('benoa') ||
    combined.includes('sulawesi') ||
    combined.includes('bitung') ||
    combined.includes('manado') ||
    combined.includes('kendari') ||
    combined.includes('makassar') ||
    combined.includes('gorontalo') ||
    combined.includes('palu') ||
    combined.includes('kalimantan') ||
    combined.includes('pontianak') ||
    combined.includes('banjarmasin') ||
    combined.includes('balikpapan') ||
    combined.includes('tarakan') ||
    combined.includes('nusa tenggara') ||
    combined.includes('ntb') ||
    combined.includes('ntt') ||
    combined.includes('kupang') ||
    combined.includes('mataram')
  ) {
    return 'TENGAH';
  }

  return 'BARAT';
}

export function suggestWarehouseCode(city: string, existingCodes: string[] = []): string {
  const normalizedCity = city.trim().toLowerCase();
  let prefix = CITY_PREFIX_MAP[normalizedCity];

  if (!prefix) {
    for (const [key, val] of Object.entries(CITY_PREFIX_MAP)) {
      if (normalizedCity.includes(key)) {
        prefix = val;
        break;
      }
    }
  }

  if (!prefix) {
    const stripped = city
      .replace(/\b(kabupaten|kab\.?|kota|adm\.?|kepulauan|kep\.?)\b/gi, ' ')
      .toUpperCase()
      .replace(/[^A-Z]/g, '')
      .slice(0, 3);
    prefix = stripped.length >= 2 ? stripped.padEnd(3, 'X') : 'WH';
  }

  const existingSet = new Set(existingCodes.map((c) => c.toUpperCase()));
  for (let i = 1; i <= 99; i++) {
    const candidate = `${prefix}-${String(i).padStart(2, '0')}`;
    if (!existingSet.has(candidate)) {
      return candidate;
    }
  }

  return `${prefix}-${Date.now().toString().slice(-2)}`;
}
