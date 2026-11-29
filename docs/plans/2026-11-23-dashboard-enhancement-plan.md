# FisheryTrade Admin Dashboard Enhancement Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Mengeliminasi cacat visual clipping tabel, meningkatkan glanceability dan interaktivitas KPI cards, menyelaraskan token desain Tailwind, serta menyempurnakan siklus state (loading & error boundary) pada halaman Ringkasan Eksekutif Operasional FisheryTrade.

**Architecture:** Menerapkan pendekatan **Operate Mode** (Impeccable) dengan pemurnian 9-pass (Unslop) dan filter Anti-Slop ketat. Tabel diubah menjadi layout proporsional fleksibel tanpa nested scrollbar semu, kartu KPI diubah menjadi tautan interaktif dengan tabular numerals, dan state loading diselaraskan dengan arsitektur 2 kolom.

**Tech Stack:** Next.js 15 (App Router), React 19, TypeScript 5, Tailwind CSS with Ocean Token System, `@fisherytrade/ui` component primitives, Lucide / Custom SVG Icons.

**Spec:** Sesuai hasil audit 4-Lapisan `/pipeline-design`, aturan `antislop`, `appllama-app-design-skill`, `frontend-design`, `frontend-design-review`, `impeccable`, dan `unslop`.

---

## 🎨 Creative & Direction Manifesto (Unslop + Frontend Design)

- **Product:** Sistem Pengendalian Operasional Cold Storage & Perdagangan Hasil Laut B2B (Single Seller, Transaksi Manual Terverifikasi, 4 Gudang Pendingin).
- **Character:** Presisi, tenang, tangguh-operasional (*calm, exact, operationally robust*). Menghindari kesan SaaS template murahan dengan fokus pada kejelasan data logistik.
- **World:** Logistik rantai dingin maritim (*maritime cold-chain logistics*), kontainer pendingin (*reefer*), dan pelabuhan perikanan Indonesia (Bitung, Benoa, Muara Baru, Surabaya).
- **Moments:** 
  1. Kartu KPI berstatus interaktif dengan badge stok fisik berbobot metrik (`kg`) dan nilai transaksi (`Rp`) berangka tabular (*tabular-nums*).
  2. Tabel fasilitas cold storage dan pesanan terbaru yang tampil utuh dan presisi tanpa clipping kolom.
- **Signature:** Kode identifikasi cold storage pelabuhan (`BTG-01`, `DPS-01`) dengan badge status operasional berlatar emerald lembut dan visual anchor kontainer ikon.

---

## 🛡️ Aturan Disiplin Desain (Anti-Slop & Appllama Laws)

1. **R-02 (Anti-Slop)**: Dilarang menggunakan em dash (`—`) pada teks antarmuka. Gunakan pemisah natural (`·`, `-`, atau `:`).
2. **R-03 & Appllama Law (Responsif & Target Sentuh)**: Target sentuh tombol dan elemen interaktif minimal **44×44px**. Bebas overflow horizontal di mobile (`390px`).
3. **Appllama Law 4 & 11 (Tipografi & Numerik)**: Angka kuantitas dan mata uang wajib menggunakan `tabular-nums` (`fontVariant: ['tabular-nums']`) agar lebar angka seragam dan rapi saat dipindai mata.
4. **Appllama Law 5 (Continuous Corners)**: Radius konsisten `rounded-xl` (12px) untuk kartu, `rounded-lg` (8px) untuk kontrol dan badge.
5. **R-25 (Kontras Warna)**: Rasio kontras teks minimal 4.5:1 untuk teks normal dan 3:1 untuk teks tebal/besar. Sub-label KPI dinaikkan ke `text-slate-600` (rasio > 6:1).
6. **R-26 (Elemen Interaktif Berfungsi Penuh)**: Tidak ada tombol atau link mati. Kartu KPI dapat diklik menuju filter yang relevan.
7. **R-27 (Kelengkapan Siklus State)**: Wajib memiliki 3 state: Empty State yang solutif, Loading Skeleton yang identik dengan layout asli (mencegah CLS), dan Error Boundary (`error.tsx`).

---

## Global Constraints

- Warna primer dan aksen brand SELALU merujuk pada skala `ocean` (`ocean-600` untuk tombol/interaksi, `ocean-900` untuk teks penegas/header).
- Dilarang menambahkan package pihak ketiga baru (hanya gunakan dependensi monorepo yang sudah terpasang).
- Perubahan kode difokuskan pada `apps/admin/src/app/(dashboard)/` dan komponen terkait tanpa merusak routing atau API tRPC yang ada.

---

## Review Focus

1. **Table Column Truncation**: Pastikan teks header `Status` dan badge `Operasional` tidak terpotong pada viewport `1024px`, `1280px`, maupun `1440px`.
2. **Nested Overflow Elimination**: Pastikan tidak ada scrollbar horizontal yang tidak disengaja di dalam kartu tabel pada desktop.
3. **KPI Clickability**: Pastikan seluruh kartu KPI memiliki hover state halus (`hover:border-ocean-300 hover:shadow-sm`) dan mengarah ke URL tujuan yang valid.
4. **CLS on Loading**: Pastikan skeleton di `loading.tsx` memiliki bentuk grid 2-kolom yang identik dengan `page.tsx` sehingga tidak ada lonjakan layout.
5. **No Em Dash**: Periksa seluruh teks agar bebas dari karakter em dash (`—`).

---

## 📋 Rincian Task Implementasi

### Task 1: Perbaikan Layout Tabel & Eliminasi Truncation (Quality Craft & Operate Mode)

**Files:**
- Modify: `apps/admin/src/app/(dashboard)/page.tsx:110-230`

**Interfaces:**
- Menghapus pembungkus redundan `<div className="overflow-x-auto">` di sekitar `<Table>`.
- Mengatur proporsi kolom dengan lebar eksplisit (`w-24`, `w-auto`, `w-28`, `w-28 text-right`).
- Mengubah padding sel menjadi `px-3.5 py-2.5` agar muat sempurna dalam kontainer kartu selebar ~450px.
- Mengganti teks link panah dekoratif menjadi label aksi yang jelas ("Buka Semua Pesanan", "Kelola Stok Gudang").

- [ ] **Step 1: Optimasi Tabel Pesanan & Status Tagihan Terbaru**
  - Terapkan lebar kolom: No. Order (`w-28`), Buyer (`w-auto`), Total Nilai (`w-32 text-right tabular-nums`), Status (`w-24 text-right`).
  - Hapus pembungkus `overflow-x-auto` ganda.
  - Tambahkan state empty yang informatif: "Belum ada pesanan aktif dari buyer perusahaan."

- [ ] **Step 2: Optimasi Tabel Fasilitas Cold Storage**
  - Terapkan lebar kolom: Kode (`w-20`), Nama Fasilitas (`w-auto`), Kota (`w-28`), Status (`w-28 text-right`).
  - Berikan badge `Operasional` dengan padding proporsional (`px-2.5 py-0.5 text-[11px]`) sehingga kata "Operasional" tampil utuh 100%.

- [ ] **Step 3: Uji visual render tabel**
  - Pastikan tidak ada scrollbar semu dan teks header tidak terpotong menjadi "Sta".

---

### Task 2: Transformasi KPI Cards Menjadi Interaktif & Presisi Numerik (Frictionless Insight-to-Action)

**Files:**
- Modify: `apps/admin/src/app/(dashboard)/page.tsx:46-107`

**Interfaces:**
- Mengubah kartu statis menjadi kartu navigasi berbalut `<Link>`.
  - Master Produk -> `/products`
  - Total Stok Fisik -> `/stocks`
  - Buyer Perusahaan -> `/buyers`
  - Menunggu Bayar -> `/orders?status=AWAITING_PAYMENT`
- Menambahkan kontainer ikon beraksen halus (*anchored icon pill*) dengan warna semantik:
  - Master Produk: `bg-ocean-50 text-ocean-600`
  - Total Stok Fisik: `bg-emerald-50 text-emerald-600`
  - Buyer Perusahaan: `bg-blue-50 text-blue-600`
  - Menunggu Bayar: `bg-amber-50 text-amber-600`
- Mengaplikasikan `tabular-nums` pada nilai metrik (`48.500 kg`, `0 Order`, `4 SKU`).
- Meningkatkan kontras label kartu dari `text-slate-500` menjadi `text-slate-600` (WCAG AA > 6:1).

- [ ] **Step 1: Implementasi link pembungkus dan styling hover pada 4 KPI cards**
- [ ] **Step 2: Pasang anchored icon container pada setiap kartu**
- [ ] **Step 3: Pasang kelas `tabular-nums tracking-tight` pada angka utama**
- [ ] **Step 4: Pastikan focus-visible ring (`focus-visible:ring-2 focus-visible:ring-ocean-500`) aktif untuk aksesibilitas keyboard (R-32)**

---

### Task 3: Penambahan Quick Action Bar pada Header Halaman (Glanceability & Direction)

**Files:**
- Modify: `apps/admin/src/app/(dashboard)/page.tsx:36-45`

**Interfaces:**
- Mengubah header judul halaman menjadi flex container responsif (judul di kiri, tombol aksi cepat di kanan).
- Menambahkan Primary Action Button: `+ Input Stok Opname` mengarah ke `/stocks`.
- Menghilangkan tanda em dash jika ada, ganti dengan pemisah dot tengah (`·`).

- [ ] **Step 1: Buat flex layout untuk heading section (stack di mobile, flex-row di desktop)**
- [ ] **Step 2: Tambahkan Primary CTA Button bertema `ocean-600` dengan target sentuh min-h-[44px]**
- [ ] **Step 3: Pastikan tombol memiliki state hover `hover:bg-ocean-700` dan active `active:scale-[0.98]`**

---

### Task 4: Standardisasi Token Desain & Refactoring Clean Code (Unslop & Anti-Slop)

**Files:**
- Modify: `apps/admin/src/app/(dashboard)/page.tsx`

**Interfaces:**
- Mengganti seluruh arbitrary CSS variable `text-[var(--ocean-600)]` menjadi kelas token resmi Tailwind `text-ocean-600`.
- Mengganti `text-[var(--ocean-900)]` menjadi `text-ocean-900`.
- Memastikan tidak ada styling inline atau sintaks CSS kotor.

- [ ] **Step 1: Refactor seluruh pemanggilan warna ocean ke utility classes Tailwind standard**
- [ ] **Step 2: Audit kepatuhan spacing skala 4px (gap-5, gap-6, p-5, p-6)**

---

### Task 5: Penyelarasan Siklus State (Loading Skeleton & Error Boundary)

**Files:**
- Modify: `apps/admin/src/app/(dashboard)/loading.tsx`
- Create: `apps/admin/src/app/(dashboard)/error.tsx`

**Interfaces:**
- Memperbarui `loading.tsx` agar menampilkan skeleton 2 kartu tabel berdampingan (`grid grid-cols-1 lg:grid-cols-2 gap-8`), mencerminkan layout asli dan mengeliminasi CLS (*Cumulative Layout Shift*).
- Membuat `error.tsx` sebagai Client Component penangkap error data server, dengan pesan solutif bernada tenang khas operasional dan tombol coba lagi (*Retry*).

- [ ] **Step 1: Update `loading.tsx` dengan layout 2 kartu tabel skeleton yang identik**
- [ ] **Step 2: Buat `error.tsx` dengan UI fallback profesional dan tombol reset/retry**

---

### Task 6: Verifikasi & Audit Ulang Pipeline Design

**Files:**
- Review: `apps/admin/src/app/(dashboard)/page.tsx`
- Build / Typecheck: `pnpm --filter admin typecheck`

- [ ] **Step 1: Jalankan typecheck TypeScript untuk validasi integritas kode**
- [ ] **Step 2: Lakukan pengecekan visual responsif pada resolusi 1280px dan 390px**
- [ ] **Step 3: Evaluasi ulang skor Pipeline Design untuk memastikan kenaikan skor ke Grade A (≥ 95)**
