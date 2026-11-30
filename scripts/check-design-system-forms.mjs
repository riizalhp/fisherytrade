import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const TARGET_DIRS = ['apps/admin/src', 'apps/web/src'];
const LEGACY_DIR_FRAGMENTS = ['/legacy/', '\\legacy\\'];

// File legacy yang belum dimigrasi — jumlah kontrol default pada file ini
// tidak boleh BERTAMBAH. File baru atau file di luar daftar ini wajib 0 pelanggaran.
// Jika file di bawah sudah dimigrasi ke @fisherytrade/ui, hapus entri dari daftar ini.
const LEGACY_BASELINE = {
  'apps/admin/src/app/(dashboard)/buyers/BuyersClient.tsx': 3,
  'apps/admin/src/app/(dashboard)/buyers/new/NewBuyerClient.tsx': 2,
  'apps/admin/src/app/(dashboard)/company-hero/CompanyHeroAdminClient.tsx': 2,
  'apps/admin/src/app/(dashboard)/landing-page/LandingPageStudioClient.tsx': 1,
  'apps/admin/src/app/(dashboard)/landing-page/components/FieldControls.tsx': 3,
  'apps/admin/src/app/(dashboard)/landing-page/components/SectionEditors.tsx': 1,
  'apps/admin/src/app/(dashboard)/logs/LogsClient.tsx': 4,
  'apps/admin/src/app/(dashboard)/products/ExportPackagingInput.tsx': 3,
  'apps/admin/src/app/(dashboard)/products/ProductsClient.tsx': 1,
  'apps/admin/src/app/(dashboard)/products/new/NewProductClient.tsx': 3,
  'apps/admin/src/app/(dashboard)/stocks/StockManagerClient.tsx': 5,
  'apps/admin/src/app/(dashboard)/stocks/new/NewStockClient.tsx': 4,
  'apps/admin/src/app/(dashboard)/warehouses/WarehousesClient.tsx': 2,
  'apps/web/src/app/[locale]/akun/negosiasi/[id]/page.tsx': 1,
  'apps/web/src/app/[locale]/akun/negosiasi/mulai/page.tsx': 2,
  'apps/web/src/app/[locale]/akun/profil/page.tsx': 1,
  'apps/web/src/components/CompanyInquiryForm.tsx': 1,
  'apps/web/src/components/QualityDocumentRequestForm.tsx': 1,
  'apps/web/src/components/catalog/CatalogFilters.tsx': 1,
  'apps/web/src/components/catalog/CatalogSearch.tsx': 1,
};

const PATTERNS = [
  { name: '<select>', regex: /<select\b/g },
  { name: '<textarea>', regex: /<textarea\b/g },
  { name: '<input type="checkbox">', regex: /<input\b[^>]*type=["']checkbox["']/g },
];

function walk(dir, files = []) {
  if (!fs.existsSync(dir)) return files;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full, files);
    } else if (entry.isFile() && /\.(tsx|jsx)$/.test(entry.name)) {
      files.push(full);
    }
  }
  return files;
}

function scanFile(filePath) {
  const content = fs.readFileSync(filePath, 'utf8');
  const lines = content.split(/\r?\n/);
  const hits = [];

  lines.forEach((line, idx) => {
    for (const pattern of PATTERNS) {
      pattern.regex.lastIndex = 0;
      let match;
      while ((match = pattern.regex.exec(line)) !== null) {
        hits.push({
          line: idx + 1,
          kind: pattern.name,
        });
      }
    }
  });

  return hits;
}

const strictMode = process.argv.includes('--strict');
const failures = [];
const legacyNotices = [];

for (const relDir of TARGET_DIRS) {
  const absDir = path.join(ROOT, relDir);
  const files = walk(absDir);

  for (const absFile of files) {
    const relFile = path.relative(ROOT, absFile).replace(/\\/g, '/');
    if (LEGACY_DIR_FRAGMENTS.some((frag) => absFile.includes(frag))) continue;

    const hits = scanFile(absFile);
    if (hits.length === 0) continue;

    const baseline = LEGACY_BASELINE[relFile] ?? 0;
    if (strictMode || hits.length > baseline) {
      failures.push({ relFile, hits, baseline });
    } else {
      legacyNotices.push({ relFile, count: hits.length });
    }
  }
}

if (failures.length > 0) {
  console.error('\n[check:forms] GAGAL: Ditemukan elemen form default HTML (<select>/<textarea>/checkbox).');
  console.error('Gunakan komponen resmi dari @fisherytrade/ui: Select, Textarea, Input, Checkbox, Label.\n');
  for (const item of failures) {
    console.error(`- ${item.relFile} (ditemukan ${item.hits.length}, batas baseline ${item.baseline}):`);
    for (const h of item.hits) {
      console.error(`    baris ${h.line}: ${h.kind}`);
    }
  }
  console.error('\nLihat aturan lengkap di .agents/rules/design-system-forms.md\n');
  process.exit(1);
}

console.log(
  `[check:forms] OK: Tidak ada pelanggaran form baru (legacy terpantau: ${legacyNotices.length} file).`
);
