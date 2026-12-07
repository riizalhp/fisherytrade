# Custom Storage Types (Cold & Dry Storage) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Mendukung jenis penyimpanan gudang dan produk yang **customable** (dengan 2 preset awal: **Cold Storage / Gudang Beku** seperti *Frozen Skipjack Tuna* dan **Dry Storage / Gudang Kering** seperti *Dried Salted Jellyfish*) secara end-to-end di database, API, Admin (`apps/admin`), dan Storefront Buyer (`apps/web`) tanpa menambah menu navigasi top-level baru.

**Architecture:** Menambahkan master opsi dinamis `storage_type` pada `ProductOption` (dikelola dari `/settings` serta quick-add inline di form), array `storageTypes` + `storageCondition` + `capacityKg` pada `Warehouse` (1 gudang bisa 1 jenis, beberapa jenis sekaligus, atau tipe custom), dan `storageType` + `storageRequirement` pada `Product`. UI menggunakan *segmented filter* dan badge di menu yang sudah ada (`/warehouses`, `/products`, `/stocks` di Admin; `/gudang`, `/produk` di Web).

**Tech Stack:** Next.js 15 (App Router), TypeScript 5, Prisma + PostgreSQL, tRPC v11, Zod, `@fisherytrade/ui`, `next-intl`, Node built-in test runner (`node --experimental-strip-types --test`).

**Spec:** Hasil sesi brainstorming & UX placement pada 2026-12-07 bersama user:
- 2 jenis default awal: **Gudang Beku (Cold Storage)** (contoh: *Frozen Skipjack Tuna*) dan **Gudang Kering (Dry Storage)** (contoh: *Dried Salted Jellyfish*).
- Jenis penyimpanan bersifat **customable bebas** (mendukung penambahan opsi custom dan gudang multi-jenis/hybrid).
- Terintegrasi ke menu yang sudah ada di **keduanya** (`apps/admin` dan `apps/web`) tanpa memecah menu sidebar/navbar baru.

---

## Global Constraints

- **Form Components Rule (`pnpm check:forms`):** Setiap kontrol form baru atau modifikasi di `apps/admin/src` dan `apps/web/src` WAJIB memakai komponen dari `@fisherytrade/ui` (`Select`, `Input`, `Textarea`, `Checkbox`, `Label`). Dilarang menambah raw `<select>`, `<textarea>`, atau `<input type="checkbox">` di file yang sudah ada maupun file baru (`scripts/check-design-system-forms.mjs` akan gagal).
- **Icons:** Gunakan hanya ikon yang diekspor dari `@fisherytrade/ui/icons` (`packages/ui/src/icons/CustomIcons.tsx`).
- **UI Language & Tone:** Admin panel memakai Bahasa Indonesia formal-operasional; Storefront (`apps/web`) bilingual (`id` / `en`) via `next-intl` (`apps/web/messages/id.json` & `en.json`), dengan label teknis konsisten (`Cold Storage`, `Dry Storage`, tanpa mengklaim semua fasilitas hanya cold storage).
- **Zero Hardcoded Storage Assumptions:** Hilangkan hardcode suhu/kapasitas per kode gudang sebagai satu-satunya sumber kebenaran; gunakan data DB dengan fallback aman bagi data lama.
- **Verification Discipline:** Gunakan `pnpm check:forms`, `node --experimental-strip-types --test`, dan `pnpm --filter <pkg> typecheck` per package/app yang disentuh.

## Review Focus

1. **Normalisasi & duplikasi label custom:** Input seperti `"  dry storage  "` vs `"Dry Storage"` atau string kosong tidak boleh menghasilkan duplikat atau nilai kosong di `Warehouse.storageTypes` maupun `ProductOption` — diuji pada Task 1 dan Task 3.
2. **Fallback aman untuk data legacy (`null` / `[]`):** Gudang atau produk yang sudah ada di DB sebelum migrasi harus tetap tampil normal sebagai `Cold Storage` tanpa crash di `StockManagerClient`, `WarehouseCard`, atau `CatalogFilters` — diuji pada Task 1 dan diverifikasi di Task 6–7.
3. **Validasi kompatibilitas inbound stok:** Mencatat produk `Dry Storage` (*Dried Salted Jellyfish*) ke gudang yang hanya mendukung `Cold Storage` harus ditolak server kecuali `allowMismatch: true` diberikan secara sadar oleh admin — diuji pada Task 3 dan di-UI-kan di Task 6.
4. **Filter gudang multi-jenis (hybrid):** Jika satu gudang mendukung `['Cold Storage', 'Dry Storage']`, gudang tersebut harus muncul saat filter `Cold Storage` maupun `Dry Storage` dipilih — diuji pada Task 1 dan dipakai di Task 5, 6, 7.
5. **Kepatuhan design system form (`check:forms`):** Menambahkan filter atau checkbox di `apps/admin` / `apps/web` tidak boleh menaikkan jumlah pelanggaran baseline di `scripts/check-design-system-forms.mjs` — diverifikasi di Task 8.

---

### Task 1: Shared Storage Type Helpers & Compatibility Logic

**Files:**
- Create: `packages/api/src/services/storage-types.ts`
- Modify: `packages/types/src/warehouse.ts`
- Modify: `packages/api/src/index.ts`
- Test: `packages/api/test/storage-types.test.ts`

**Interfaces:**
- Produces (`packages/api/src/services/storage-types.ts`):
  - `DEFAULT_STORAGE_TYPES = ['Cold Storage', 'Dry Storage'] as const`
  - `STORAGE_CONDITION_PRESETS: Record<'cold' | 'dry' | 'custom', string[]>`
  - `type StorageTone = 'cold' | 'dry' | 'custom'`
  - `normalizeStorageTypes(types?: readonly string[] | null, fallback?: string): string[]`
  - `classifyStorageTone(storageType: string): StorageTone`
  - `isStorageCompatible(warehouseTypes: readonly string[] | null | undefined, productType: string | null | undefined): boolean`
  - `matchesStorageFilter(itemTypes: readonly string[] | string | null | undefined, selectedFilter: string): boolean`
- Produces (`packages/types/src/warehouse.ts`):
  - Add `storageTypes?: string[]`, `storageCondition?: string | null`, `capacityKg?: number | null` to `Warehouse` interface; relax `WarehouseCode` to `string` alias or keep known codes union + `(string & {})` so custom warehouse codes typecheck cleanly.

- [ ] **Step 1: Write the failing unit tests in `packages/api/test/storage-types.test.ts`**

```ts
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_STORAGE_TYPES,
  classifyStorageTone,
  isStorageCompatible,
  matchesStorageFilter,
  normalizeStorageTypes,
} from '../src/services/storage-types.ts';

test('normalizeStorageTypes deduplicates case-insensitively and falls back for empty arrays', () => {
  assert.deepEqual(normalizeStorageTypes(['  cold storage ', 'Cold Storage', 'Dry Storage', '']), [
    'cold storage',
    'Dry Storage',
  ]);
  assert.deepEqual(normalizeStorageTypes([], 'Cold Storage'), ['Cold Storage']);
  assert.deepEqual(normalizeStorageTypes(null), [DEFAULT_STORAGE_TYPES[0]]);
});

test('classifyStorageTone identifies cold, dry, and custom labels', () => {
  assert.equal(classifyStorageTone('Cold Storage'), 'cold');
  assert.equal(classifyStorageTone('Gudang Beku (-40°C)'), 'cold');
  assert.equal(classifyStorageTone('Dry Storage'), 'dry');
  assert.equal(classifyStorageTone('Gudang Kering / Ambient'), 'dry');
  assert.equal(classifyStorageTone('Controlled Atmosphere'), 'custom');
});

test('isStorageCompatible matches case-insensitively and supports multi-type warehouses', () => {
  assert.equal(isStorageCompatible(['Cold Storage', 'Dry Storage'], 'dry storage'), true);
  assert.equal(isStorageCompatible(['Cold Storage'], 'Dry Storage'), false);
  assert.equal(isStorageCompatible(null, 'Cold Storage'), true);
  assert.equal(isStorageCompatible(['Cold Storage'], null), true);
});

test('matchesStorageFilter handles ALL, single string, and multi-type arrays', () => {
  assert.equal(matchesStorageFilter(['Cold Storage', 'Dry Storage'], 'ALL'), true);
  assert.equal(matchesStorageFilter(['Cold Storage', 'Dry Storage'], 'Dry Storage'), true);
  assert.equal(matchesStorageFilter('Dry Storage', 'Cold Storage'), false);
  assert.equal(matchesStorageFilter([], 'Cold Storage'), true);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --experimental-strip-types --test packages/api/test/storage-types.test.ts`
Expected: FAIL because `../src/services/storage-types.ts` does not exist yet.

- [ ] **Step 3: Implement `packages/api/src/services/storage-types.ts`, export from `packages/api/src/index.ts`, and update `packages/types/src/warehouse.ts`**

Implement `normalizeStorageTypes`, `classifyStorageTone`, `isStorageCompatible`, `matchesStorageFilter`, `DEFAULT_STORAGE_TYPES`, and `STORAGE_CONDITION_PRESETS` in `packages/api/src/services/storage-types.ts`. Re-export them from `packages/api/src/index.ts` so both `apps/admin` and `apps/web` can consume `@fisherytrade/api`.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --experimental-strip-types --test packages/api/test/storage-types.test.ts`
Expected: PASS (all 4 tests green).

- [ ] **Step 5: Commit**

```bash
git add packages/api/src/services/storage-types.ts packages/api/src/index.ts packages/types/src/warehouse.ts packages/api/test/storage-types.test.ts
git commit -m "feat(api,types): add customable storage type helpers and compatibility checks"
```

---

### Task 2: Database Schema, Migration & Seed (`packages/db`)

**Files:**
- Modify: `packages/db/prisma/schema.prisma`
- Create: `packages/db/prisma/migrations/20261207000000_storage_types/migration.sql`
- Modify: `packages/db/prisma/seed.ts`

**Interfaces:**
- Consumes: Prisma schema & existing `Product`, `Warehouse`, `ProductOption` models.
- Produces:
  - `Product.storageType: String @default("Cold Storage")`
  - `Product.storageRequirement: String?`
  - `Warehouse.storageTypes: String[] @default(["Cold Storage"])`
  - `Warehouse.storageCondition: String?`
  - `Warehouse.capacityKg: Int?`

- [ ] **Step 1: Update `packages/db/prisma/schema.prisma`**

Add `storageType String @default("Cold Storage")` and `storageRequirement String?` to `model Product` (around line 295), and add `storageTypes String[] @default(["Cold Storage"])`, `storageCondition String?`, `capacityKg Int?` to `model Warehouse` (around line 315).

- [ ] **Step 2: Write SQL migration `packages/db/prisma/migrations/20261207000000_storage_types/migration.sql`**

```sql
ALTER TABLE "products"
  ADD COLUMN IF NOT EXISTS "storageType" TEXT NOT NULL DEFAULT 'Cold Storage',
  ADD COLUMN IF NOT EXISTS "storageRequirement" TEXT;

ALTER TABLE "warehouses"
  ADD COLUMN IF NOT EXISTS "storageTypes" TEXT[] NOT NULL DEFAULT ARRAY['Cold Storage']::TEXT[],
  ADD COLUMN IF NOT EXISTS "storageCondition" TEXT,
  ADD COLUMN IF NOT EXISTS "capacityKg" INTEGER;
```

- [ ] **Step 3: Update `packages/db/prisma/seed.ts`**

Seed default `ProductOption` rows for `kind: 'storage_type'` (`'Cold Storage'`, `'Dry Storage'`), update `SKU-CAKALANG-WR-1-2` (*Frozen Skipjack Tuna*) with `storageType: 'Cold Storage'`, `storageRequirement: '-20°C s.d. -40°C'`, set `storageTypes` & `storageCondition` on seeded warehouses (e.g. `JKT-01` supports `['Cold Storage', 'Dry Storage']` or add a Dry Storage entry), and seed `SKU-JELLYFISH-DRY-SALT` (*Ubur-Ubur Asin Kering / Dried Salted Jellyfish*, `Rhopilema esculentum`) with `storageType: 'Dry Storage'`, `storageRequirement: 'Ruang kering berventilasi (Ambient / <65% RH)'`.

- [ ] **Step 4: Regenerate Prisma client and typecheck `@fisherytrade/db`**

Run: `pnpm --filter @fisherytrade/db db:generate ; pnpm --filter @fisherytrade/db typecheck`
Expected: Prisma Client generates cleanly and `tsc --noEmit` exits with code 0. (Note: when DB tunnel is active, run `pnpm --filter @fisherytrade/db db:migrate:deploy` / `prisma db push` and `seed`.)

- [ ] **Step 5: Commit**

```bash
git add packages/db/prisma/schema.prisma packages/db/prisma/migrations/20261207000000_storage_types/migration.sql packages/db/prisma/seed.ts
git commit -m "feat(db): add customable storage types to products and warehouses"
```

---

### Task 3: tRPC Routers (`product-option`, `warehouse`, `product`) & Compatibility Guard

**Files:**
- Modify: `packages/api/src/routers/product-option.ts`
- Modify: `packages/api/src/routers/warehouse.ts`
- Modify: `packages/api/src/routers/product.ts`
- Create: `packages/api/test/warehouse-inbound-storage.test.ts`

**Interfaces:**
- Consumes: `normalizeStorageTypes`, `isStorageCompatible` from `../services/storage-types.ts`.
- Produces:
  - `api.productOption` accepts `kind: 'storage_type'`.
  - `api.warehouse.create` & `api.warehouse.update` accept `storageTypes?: string[]`, `storageCondition?: string | null`, `capacityKg?: number | null`.
  - `api.warehouse.stocks` includes `product.storageType`, `product.storageRequirement`, `warehouse.storageTypes`, `warehouse.storageCondition`, `warehouse.capacityKg`.
  - `api.warehouse.inbound` accepts `allowMismatch?: boolean` and validates `isStorageCompatible(warehouse.storageTypes, product.storageType)` (extracted into a pure helper `assertInboundStorageCompatibility` so it can be unit-tested without a live database).
  - `api.product.create` & `api.product.update` accept `storageType?: string`, `storageRequirement?: string | null`.

- [ ] **Step 1: Write the failing compatibility-guard test in `packages/api/test/warehouse-inbound-storage.test.ts`**

```ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { assertInboundStorageCompatibility } from '../src/services/storage-types.ts';

test('assertInboundStorageCompatibility rejects mismatched storage unless allowMismatch is true', () => {
  assert.throws(
    () =>
      assertInboundStorageCompatibility({
        warehouseName: 'Cold Storage Bitung',
        warehouseStorageTypes: ['Cold Storage'],
        productName: 'Dried Salted Jellyfish',
        productStorageType: 'Dry Storage',
        allowMismatch: false,
      }),
    /tidak sesuai dengan jenis penyimpanan gudang/i
  );

  assert.doesNotThrow(() =>
    assertInboundStorageCompatibility({
      warehouseName: 'Cold Storage Bitung',
      warehouseStorageTypes: ['Cold Storage'],
      productName: 'Dried Salted Jellyfish',
      productStorageType: 'Dry Storage',
      allowMismatch: true,
    })
  );

  assert.doesNotThrow(() =>
    assertInboundStorageCompatibility({
      warehouseName: 'Hub Terpadu Muara Baru',
      warehouseStorageTypes: ['Cold Storage', 'Dry Storage'],
      productName: 'Dried Salted Jellyfish',
      productStorageType: 'Dry Storage',
      allowMismatch: false,
    })
  );
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --experimental-strip-types --test packages/api/test/warehouse-inbound-storage.test.ts`
Expected: FAIL because `assertInboundStorageCompatibility` is not defined yet.

- [ ] **Step 3: Add `assertInboundStorageCompatibility` to `packages/api/src/services/storage-types.ts` and update `product-option.ts`, `warehouse.ts`, `product.ts`**

- In `product-option.ts`: add `'storage_type'` to `optionKind` Zod enum.
- In `warehouse.ts`:
  - Update `create` and `update` inputs with `storageTypes`, `storageCondition`, `capacityKg`, normalizing `storageTypes` via `normalizeStorageTypes`.
  - Update `stocks` query `select` on `product` and `warehouse` to expose the new fields.
  - Update `inbound` input with `allowMismatch: z.boolean().optional()` and call `assertInboundStorageCompatibility` inside the transaction (throwing `TRPCError({ code: 'BAD_REQUEST', message })` on incompatibility), logging any override in `AuditLog`.
- In `product.ts`:
  - Update `create` and `update` inputs with `storageType: z.string().trim().min(2).max(60).default('Cold Storage')` and `storageRequirement: z.string().trim().max(120).nullable().optional()`.

- [ ] **Step 4: Run tests and typecheck `@fisherytrade/api`**

Run: `node --experimental-strip-types --test packages/api/test/*.test.ts ; pnpm --filter @fisherytrade/api typecheck`
Expected: All tests PASS and `tsc --noEmit` exits with code 0.

- [ ] **Step 5: Commit**

```bash
git add packages/api/src/services/storage-types.ts packages/api/src/routers/product-option.ts packages/api/src/routers/warehouse.ts packages/api/src/routers/product.ts packages/api/test/warehouse-inbound-storage.test.ts
git commit -m "feat(api): wire customable storage types across routers and inbound guard"
```

---

### Task 4: Admin Master Storage Options (`/settings`) & Product Form/List (`/products`)

**Files:**
- Modify: `apps/admin/src/app/(dashboard)/settings/actions.ts`
- Modify: `apps/admin/src/app/(dashboard)/settings/SettingsClient.tsx`
- Modify: `apps/admin/src/app/(dashboard)/products/actions.ts`
- Modify: `apps/admin/src/app/(dashboard)/products/new/page.tsx`
- Modify: `apps/admin/src/app/(dashboard)/products/[id]/edit/page.tsx`
- Modify: `apps/admin/src/app/(dashboard)/products/new/NewProductClient.tsx`
- Modify: `apps/admin/src/app/(dashboard)/products/ProductsClient.tsx`

**Interfaces:**
- Consumes: `api.productOption`, `api.product`, `DEFAULT_STORAGE_TYPES`, `classifyStorageTone`, `matchesStorageFilter` from `@fisherytrade/api`.
- Produces:
  - `/settings` card *"Jenis Penyimpanan (Storage Type)"* to manage custom storage options.
  - `NewProductClient` props extended with `storageTypeOptions?: string[]` and `initialProduct.storageType?: string`, `initialProduct.storageRequirement?: string | null`.
  - `ProductsClient` storage type filter + storage badge in product list and spec inspector.

- [ ] **Step 1: Extend `/settings` (`actions.ts` & `SettingsClient.tsx`)**

Add `'storage_type'` to `ProductOptionKind`, initialize `drafts.storage_type = ''`, add a section in `SECTIONS` titled `'Jenis Penyimpanan (Storage)'`, and revalidate `/warehouses`, `/warehouses/new`, `/stocks`, `/stocks/new`, and `/products` on option mutations.

- [ ] **Step 2: Extend product server actions and loaders (`products/actions.ts`, `new/page.tsx`, `[id]/edit/page.tsx`)**

Add `storageType?: string` and `storageRequirement?: string | null` to `CreateProductInput` & `UpdateProductInput`. In `new/page.tsx` and `[id]/edit/page.tsx`, extract `storageTypeOptions` from `api.productOption.list()` (merged with `DEFAULT_STORAGE_TYPES` if DB has none yet) and pass to `NewProductClient`.

- [ ] **Step 3: Update `NewProductClient.tsx` & `ProductsClient.tsx` using `@fisherytrade/ui` components**

- In `NewProductClient.tsx`: add **Jenis Penyimpanan** (`Select` from `@fisherytrade/ui` + inline quick-add custom storage type calling `createProductOptionAction('storage_type', ...)` matching the existing Form/Grade quick-add pattern) and **Kebutuhan Suhu / Kondisi Simpan** (`Input` from `@fisherytrade/ui` with placeholder e.g. `-25°C s.d. -40°C` or `Ambient / Dry (<65% RH)`).
- In `ProductsClient.tsx`: add `storageFilter` segmented pills (`Semua` · dynamic storage types) and render a color-coded `Badge` (`Cold` = ocean/cyan, `Dry` = amber, `Custom` = slate) on each product row and in the right-hand spec inspector.

- [ ] **Step 4: Run `check:forms` and `@fisherytrade/admin` typecheck**

Run: `pnpm check:forms ; pnpm --filter @fisherytrade/admin typecheck`
Expected: `[check:forms] OK` and `tsc --noEmit` exits with code 0.

- [ ] **Step 5: Commit**

```bash
git add apps/admin/src/app/(dashboard)/settings/ apps/admin/src/app/(dashboard)/products/
git commit -m "feat(admin): add customable storage types to settings and products"
```

---

### Task 5: Admin Warehouse Storage Config (`/warehouses`)

**Files:**
- Modify: `apps/admin/src/app/(dashboard)/warehouses/actions.ts`
- Modify: `apps/admin/src/app/(dashboard)/warehouses/page.tsx`
- Modify: `apps/admin/src/app/(dashboard)/warehouses/new/page.tsx`
- Modify: `apps/admin/src/app/(dashboard)/warehouses/[id]/edit/page.tsx`
- Modify: `apps/admin/src/app/(dashboard)/warehouses/WarehouseFormFields.tsx`
- Modify: `apps/admin/src/app/(dashboard)/warehouses/NewWarehouseClient.tsx`
- Modify: `apps/admin/src/app/(dashboard)/warehouses/WarehousesClient.tsx`

**Interfaces:**
- Consumes: `createProductOptionAction('storage_type', ...)` from `../../settings/actions`, `DEFAULT_STORAGE_TYPES`, `STORAGE_CONDITION_PRESETS`, `classifyStorageTone`, `matchesStorageFilter`, `normalizeStorageTypes` from `@fisherytrade/api`.
- Produces:
  - `WarehouseFormValues` updated with `storageTypes: string[]`, `storageCondition: string`, `capacityKg: string`.
  - `CreateWarehouseInput` / `UpdateWarehouseInput` updated with `storageTypes?: string[]`, `storageCondition?: string | null`, `capacityKg?: number | null`.

- [ ] **Step 1: Update `warehouses/actions.ts` & server page loaders (`page.tsx`, `new/page.tsx`, `[id]/edit/page.tsx`)**

Pass `storageTypes`, `storageCondition`, and `capacityKg` in `createWarehouseAction` / `updateWarehouseAction`. Fetch `storageTypeOptions` from `api.productOption.list({ kind: 'storage_type' })` in `page.tsx`, `new/page.tsx`, and `[id]/edit/page.tsx` so custom options are immediately available in create/edit modals and pages.

- [ ] **Step 2: Update `WarehouseFormFields.tsx` & `NewWarehouseClient.tsx`**

- Add **Jenis Penyimpanan Gudang (Bisa pilih >1 / Custom)** section using `@fisherytrade/ui` `Checkbox` + `Label` for each storage option, plus an inline `+ Tambah Jenis Custom` input that calls `createProductOptionAction('storage_type', ...)` and auto-checks the newly created type.
- Add **Kondisi / Suhu Operasional** (`Input` + clickable preset pills from `STORAGE_CONDITION_PRESETS` matching the checked types) and optional **Kapasitas Maksimal (kg)** (`Input` numeric).
- Ensure at least 1 storage type is selected before submit.

- [ ] **Step 3: Update `WarehousesClient.tsx` with segmented filter & dynamic badges**

- Add segmented filter pills (`Semua` + all unique storage types across facilities) using `matchesStorageFilter`.
- Replace hardcoded `"Titik jaringan cold storage"` subtitle with neutral/accurate copy (e.g. `"Titik jaringan logistik & penyimpanan"`), and display each warehouse's `storageTypes` badges and `storageCondition` in the table and edit modal.

- [ ] **Step 4: Run `check:forms` and `@fisherytrade/admin` typecheck**

Run: `pnpm check:forms ; pnpm --filter @fisherytrade/admin typecheck`
Expected: `[check:forms] OK` and `tsc --noEmit` exits with code 0.

- [ ] **Step 5: Commit**

```bash
git add apps/admin/src/app/(dashboard)/warehouses/
git commit -m "feat(admin): support customable multi-zone storage types in warehouses"
```

---

### Task 6: Admin Stock Manager & Inbound Guard (`/stocks` & `/stocks/new`)

**Files:**
- Modify: `apps/admin/src/app/(dashboard)/stocks/actions.ts`
- Modify: `apps/admin/src/app/(dashboard)/stocks/StockManagerClient.tsx`
- Modify: `apps/admin/src/app/(dashboard)/stocks/new/NewStockClient.tsx`

**Interfaces:**
- Consumes: `classifyStorageTone`, `isStorageCompatible`, `matchesStorageFilter`, `STORAGE_CONDITION_PRESETS` from `@fisherytrade/api`.
- Produces:
  - `InboundStockInput` extended with `allowMismatch?: boolean`.
  - `StockManagerClient` segmented storage type bar, dynamic capacity & condition badges, and updated `StockItem` / `StockWarehouseInfo` interfaces.

- [ ] **Step 1: Refactor `StockManagerClient.tsx` to replace hardcoded temp/capacity with DB fields & segmented storage filter**

- Extend `StockWarehouseInfo` with `storageTypes?: string[]`, `storageCondition?: string | null` and `StockItem.product` with `storageType?: string`, `storageRequirement?: string | null`.
- Replace `inferStorageTemp` and `inferCapacity` primary lookup with `wh.storageCondition` and `wh.capacityKg` (keeping legacy fallback only if null).
- Add `selectedStorageType` state (`'ALL'` or any storage type string) as a segmented pill bar above the table/accordions, filtering facilities in `FACILITY` view via `matchesStorageFilter(wh.storageTypes, selectedStorageType)` and stock rows in `FLAT`/`COMMODITY` views via `matchesStorageFilter(item.product.storageType ?? item.warehouse.storageTypes, selectedStorageType)`.
- Render `SnowflakeIcon` for `'cold'` tone and `WarehouseIcon` / `PackageIcon` for `'dry'` / `'custom'` tones; update `transferContainerNote` default dynamically based on selected stock's `storageType`.

- [ ] **Step 2: Update `stocks/actions.ts` & `NewStockClient.tsx` with compatibility check & dynamic condition presets**

- Pass `allowMismatch` in `inboundStockAction`.
- In `NewStockClient.tsx`, display the selected product's `storageType` badge and the target warehouse's `storageTypes` badges.
- Switch `TEMP_OPTIONS` presets dynamically (`STORAGE_CONDITION_PRESETS[classifyStorageTone(selectedProduct?.storageType ?? 'Cold Storage')]`) while keeping a free-text custom `Input` option.
- Compute `compatible = isStorageCompatible(selectedWarehouse?.storageTypes, selectedProduct?.storageType)`. When `!compatible`, render an amber warning alert and a `@fisherytrade/ui` `Checkbox` confirmation (`allowMismatch`) before allowing submission.

- [ ] **Step 3: Run `check:forms` and `@fisherytrade/admin` typecheck**

Run: `pnpm check:forms ; pnpm --filter @fisherytrade/admin typecheck`
Expected: `[check:forms] OK` and `tsc --noEmit` exits with code 0.

- [ ] **Step 4: Commit**

```bash
git add apps/admin/src/app/(dashboard)/stocks/
git commit -m "feat(admin): add storage type filtering and inbound compatibility guard in stocks"
```

---

### Task 7: Web Storefront Catalog, Warehouses & Bilingual Copy (`apps/web`)

**Files:**
- Modify: `apps/web/src/lib/commodities.ts`
- Modify: `apps/web/src/server/catalog.ts`
- Modify: `apps/web/src/components/WarehouseCard.tsx`
- Modify: `apps/web/src/app/[locale]/gudang/page.tsx`
- Modify: `apps/web/src/app/[locale]/gudang/[kode]/page.tsx`
- Modify: `apps/web/src/components/catalog/CatalogFilters.tsx`
- Modify: `apps/web/src/app/[locale]/produk/page.tsx`
- Modify: `apps/web/src/components/ProductCard.tsx`
- Modify: `apps/web/src/app/[locale]/produk/[slug]/page.tsx`
- Modify: `apps/web/messages/id.json`
- Modify: `apps/web/messages/en.json`

**Interfaces:**
- Consumes: `classifyStorageTone`, `matchesStorageFilter`, `normalizeStorageTypes` from `@fisherytrade/api`.
- Produces:
  - `CatalogProduct` includes `storageType: string`, `storageRequirement: string | null`.
  - `WarehouseInfo` includes `storageTypes: string[]`, `storageCondition: string | null`.
  - `CatalogFilterValues` includes `penyimpanan: string`.
  - `/gudang?penyimpanan=...` and `/produk?penyimpanan=...` URL-synced filtering.

- [ ] **Step 1: Add jellyfish commodity & update `catalog.ts` normalization**

- In `apps/web/src/lib/commodities.ts`: add `ubur-ubur` (*Ubur-Ubur / Jellyfish*, `Rhopilema spp.`, regex `/rhopilema|jellyfish|ubur/i`) to `COMMODITIES` and add `Dried Salted` / `Dry Storage` terms to `GLOSSARY`.
- In `apps/web/src/server/catalog.ts`: map `storageType` & `storageRequirement` onto `CatalogProduct`, and map `storageTypes` & `storageCondition` onto `WarehouseInfo` and `StockRow.warehouse`.

- [ ] **Step 2: Update `/gudang`, `/gudang/[kode]`, and `WarehouseCard.tsx`**

- In `apps/web/src/app/[locale]/gudang/page.tsx`: accept `searchParams` (`penyimpanan`), collect all unique `storageTypes` from `warehouses`, render segmented filter links (`Semua` + each storage type present, e.g. `Cold Storage`, `Dry Storage`, custom types) using `matchesStorageFilter`, and update top KPI subtitles so they describe active storage hubs instead of assuming cold-only.
- In `WarehouseCard.tsx` and `[kode]/page.tsx`: replace hardcoded `-25°C Beku` / `-40°C IQF` with dynamic `warehouse.storageTypes` badges + `warehouse.storageCondition` (using ocean/emerald styling for `'cold'`, amber/slate styling for `'dry'` and `'custom'`).

- [ ] **Step 3: Update `/produk`, `CatalogFilters.tsx`, `ProductCard.tsx`, and `/produk/[slug]`**

- In `apps/web/src/app/[locale]/produk/page.tsx` and `CatalogFilters.tsx`: add `penyimpanan` filter param + `@fisherytrade/ui` or matching `FilterSelect` option list derived dynamically from active products' `storageType` values (note: `CatalogFilters.tsx` is in `LEGACY_BASELINE` with count `1`—do NOT add a second raw `<select>`; either use `@fisherytrade/ui` `Select` or replace the helper in `CatalogFilters.tsx` with `@fisherytrade/ui` `Select` so `check:forms` stays green or improves!).
- In `ProductCard.tsx`: show a compact storage badge (`Cold Storage` / `Dry Storage` / custom) alongside grade/form.
- In `apps/web/src/app/[locale]/produk/[slug]/page.tsx`: include `storageType` and `storageRequirement` in product specifications & Schema.org `additionalProperty`.

- [ ] **Step 4: Update `apps/web/messages/id.json` and `apps/web/messages/en.json`**

Add/update keys in `Common`, `Catalog`, `Warehouses`, `Product`, and `Meta` (`storageType`, `storageCondition`, `allStorageTypes`, neutral warehouse & catalog descriptions covering frozen and dried seafood).

- [ ] **Step 5: Run `check:forms` and `@fisherytrade/web` typecheck**

Run: `pnpm check:forms ; pnpm --filter @fisherytrade/web typecheck`
Expected: `[check:forms] OK` and `tsc --noEmit` exits with code 0.

- [ ] **Step 6: Commit**

```bash
git add apps/web/
git commit -m "feat(web): support customable cold and dry storage filtering across catalog and warehouses"
```

---

### Task 8: End-to-End Static Verification

**Files:**
- Verify all touched packages and apps.

- [ ] **Step 1: Run all unit tests**

Run: `node --experimental-strip-types --test packages/api/test/*.test.ts`
Expected: All test suites PASS with 0 failures.

- [ ] **Step 2: Run design-system form compliance check**

Run: `pnpm check:forms`
Expected: `[check:forms] OK: Tidak ada pelanggaran form baru`.

- [ ] **Step 3: Run typecheck across every modified workspace**

Run:
```powershell
pnpm --filter @fisherytrade/types typecheck; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
pnpm --filter @fisherytrade/db typecheck; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
pnpm --filter @fisherytrade/api typecheck; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
pnpm --filter @fisherytrade/admin typecheck; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
pnpm --filter @fisherytrade/web typecheck; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
```
Expected: All 5 typecheck commands exit with code 0.
