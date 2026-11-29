# Arsitektur dan tech stack FisheryTrade

**Status: Diperbarui 19 November 2026 — selaras dengan Arsitektur Fisherytrade v1.1.**
**Arsitektur Fisherytrade v1.1 adalah Single Source of Truth (SSOT).** Dokumen ini adalah ringkasan yang selaras dengan v1.1. Detail penuh — bab 1 sampai 17, termasuk design system, model data, keamanan, dan ADR 001–008 — ada di Arsitektur Fisherytrade v1.1 (`../your_files/arsitektur-fisherytrade-md/arsitektur-fisherytrade.md`, PDF di `../your_files/arsitektur-fisherytrade/arsitektur-fisherytrade.pdf`). Jika ada konflik antara dokumen ini dan v1.1, v1.1 yang menang.

## Implementasi yang berlaku

```text
Buyer (Browser / Mobile) ─┐
                           ├─► Caddy (Reverse Proxy + HTTPS)
Admin (Browser) ───────────┘        │
        ┌───────────────────────────┼───────────────────────────┐
        │                           │                           │
  apps/web                    apps/admin                  apps/mobile (Fase 3)
  Storefront Next.js          Dashboard Next.js           Expo
        └───────────────────────────┼───────────────────────────┘
                                    │
                    packages/api — tRPC Router
                    Chat Server — WebSocket self-hosted
                                    │
        ┌───────────────────────────┼───────────────────────────┐
        │                           │                           │
  PostgreSQL + Prisma         File Storage                Better Auth
  (Docker, self-hosted)       (bukti bayar + foto)        (sesi + peran)
```

| Batas sistem | Stack yang berlaku (v1.1) | Implikasi |
| --- | --- | --- |
| Website dan katalog | Next.js 15 App Router, TypeScript, next-intl (ID/EN), Tailwind CSS v4 + shadcn/ui, design-tokens.css | Katalog dan stok per gudang live dari server, bukan halaman statis. Harga tampil adalah harga acuan; harga final lahir dari negosiasi. |
| Admin dan API | Next.js 15 App Router (apps/admin, subdomain terpisah); API di `packages/api` (tRPC), satu-satunya jalan masuk ke database | Autentikasi buyer dan admin lewat Better Auth. Otorisasi per baris data: buyer hanya bisa membaca order, percakapan, dan invoice miliknya. |
| Penyimpanan | PostgreSQL self-hosted di Docker + Prisma (`packages/db`) | Skema dinamis: `Warehouse` + `WarehouseStock` + riwayat mutasi. Bukan kolom stok tetap per kota. |
| Workspace | pnpm, Turborepo, packages/api, packages/db, packages/auth, packages/ui, packages/config | Aplikasi boleh mengimpor dari package; package tidak boleh mengimpor dari aplikasi. |
| Mobile | Expo (React Native), EAS Build — Fase 3 | Satu codebase Android + iOS, memakai API tRPC yang sama. Build iOS di cloud, tanpa Mac. |
| Hosting | Hostinger KVM 2, Ubuntu 24, Docker + Caddy | Satu VPS untuk MVP. Caddy mengurus HTTPS otomatis dan routing subdomain. |

## Yang sudah tidak berlaku

Bagian ini sengaja dicatat supaya tidak ada yang balik ke stack lama tanpa sadar:

- **Astro 5 + React Islands** — storefront lama. Diganti Next.js App Router. `getStaticPaths` dan katalog referensi lokal saat API gagal sudah tidak dipakai.
- **Supabase** — baik Supabase Cloud maupun self-hosted. Diganti PostgreSQL murni + Prisma di Docker. Alasannya: self-hosted Supabase terlalu berat untuk KVM 2 (belasan kontainer pendukung), Supabase Cloud berisiko biaya bulanan dan database di-pause saat sepi. Migrasi SQL lama 14 November 2026 (`product_catalog`, stok sebagai kolom Jakarta/Lamongan/Bali, 8 produk dummy) hanya jadi sumber data awal, bukan skema yang berlaku.
- **RFQ via WhatsApp** — alur lama desain 13 November. Diganti chat negosiasi in-app (WebSocket). RFQ lama yang hanya menghasilkan nomor acak + `waLink` tanpa baris tersimpan sudah tidak berlaku.
- **Capacitor** — kandidat mobile yang kalah dari Expo. Tidak dipakai.
- **Payment gateway otomatis** — Stripe / Midtrans / QRISGate dicoret. Pembayaran manual: invoice digenerate admin, QRIS statis / transfer, upload bukti bayar, verifikasi manual admin.

## Alur utama: dari negosiasi sampai pengiriman

1. **Temukan** — Buyer membuka katalog, memeriksa stok per gudang.
2. **Negosiasi** — Chat bebas dibuka. Admin mengirim kartu penawaran.
3. **Sepakat** — Buyer menerima penawaran. Harga dikunci jadi order.
4. **Invoice** — Admin menerbitkan invoice QRIS / transfer.
5. **Bayar** — Buyer membayar di luar sistem, upload bukti bayar.
6. **Verifikasi** — Admin memeriksa bukti, invoice menjadi PAID, stok berkurang.
7. **Siapkan** — Order disiapkan dari gudang asal.
8. **Kirim** — Admin mencatat pengiriman. Order selesai.

Dua titik kunci yang tidak boleh dilewati sistem: penguncian harga di langkah 3, dan verifikasi pembayaran di langkah 6. Keduanya tindakan admin yang terautentikasi dan masuk log audit.

## Modul fungsional

- **Storefront dan katalog** — produk bilingual, spesifikasi, harga acuan, stok per gudang.
- **Negosiasi lewat chat bebas** — percakapan per produk/gudang, kartu penawaran, accept mengunci order.
- **Order** — status: `DRAFT` → `AWAITING_PAYMENT` → `PAID` → `PREPARING` → `SHIPPED` → `COMPLETED` / `CANCELLED`. Stok berkurang hanya saat PAID.
- **Pembayaran manual dan invoice** — invoice berurutan, QRIS statis / transfer, kode unik 3 digit opsional, upload bukti bayar (gambar/PDF), verifikasi atau tolak dengan alasan.
- **Dashboard admin SAP-lite** — Produk, Stok per Gudang, Negosiasi, Order dan Invoice, Buyer, plus Pengaturan (QRIS, rekening, gudang, pengguna admin).

## Keputusan arsitektur (ringkas — detail di v1.1 Bab 16)

| No | Keputusan | Alasan singkat |
| --- | --- | --- |
| 001 | Monorepo Turborepo + pnpm | Web, admin, dan mobile berbagi API dan skema. |
| 002 | tRPC sebagai API tunggal | Semua klien TypeScript internal; kontrak tipe otomatis. |
| 003 | Pembayaran manual tanpa gateway | Permintaan eksplisit pemilik; verifikasi adalah pekerjaan admin. |
| 004 | Chat WebSocket self-hosted | Tanpa biaya per pesan; data negosiasi di server sendiri. |
| 005 | Expo + EAS Build untuk mobile | Satu-satunya jalur iOS yang realistis tanpa Mac. |
| 006 | Admin sebagai aplikasi terpisah | Permukaan serangan dan kebutuhan tampilannya berbeda dari storefront. |
| 007 | shadcn/ui sebagai basis komponen, ditema token brand | Dashboard butuh tabel/form/dialog yang accessible; tema bawaan tidak dipakai. |
| 008 | Bespoke SVG Only untuk ikon | Ikon SVG kustom lokal di CustomIcons, hanya fungsi esensial, tanpa Lucide dan tanpa emoji di dashboard. |

## Kegagalan dan pemulihan

- Untuk penawaran, tampilkan kegagalan penyimpanan, pertahankan isian, dan izinkan pengiriman ulang. Retry memakai kunci unik (idempotency) agar satu aksi tidak tercatat dua kali.
- Revisi penawaran memakai nomor versi; persetujuan versi usang ditolak dan menampilkan revisi terkini.
- Satu revisi penawaran menghasilkan paling banyak satu order.
- Pesan tidak dibuat dari stok referensi atau mock. Stok referensi dan data transaksi dipisah tegas.
- Log operasional memakai ID permintaan/order, status, durasi, dan kategori kegagalan. Hindari isi chat, nomor telepon, dan kredensial dalam log.
- Backup: dump PostgreSQL harian di luar VPS, file bukti bayar dan foto produk disinkronkan berkala. Monitoring egress aktif, karena kuota egress VPS yang habis menghentikan layanan.

## Migrasi dari stack lama (catatan)

Migrasi `apps/web` dari Astro ke Next.js App Router bukan sekadar pindah komponen React. Yang harus ditulis ulang: routing dan data fetching (pengganti `getStaticPaths`), sesi auth buyer, dan pemanggilan API katalog (dari `GET /api/catalog` di admin lama ke tRPC di `packages/api`). Komponen React yang sudah ada bisa dipakai ulang sebagai bahan, bukan dipindah mentah-mentah.

Migrasi data katalog: tabel `product_catalog` Supabase lama (SKU/slug unik, MOQ, harga per kg, stok per gudang sebagai kolom) dipetakan ke skema Prisma baru (`Product`, `Warehouse`, `WarehouseStock`). Total per produk dan gudang harus dicocokkan sebelum alih baca. Layar WMS lama yang memakai mock-data tidak boleh dijumlahkan sebagai inventaris aktual.

Dokumen lain yang masih perlu diselaraskan terpisah (bukan bagian dari update ini): `panduan-pengembangan.md` dan `supabase-setup.md` masih merujuk Astro + Supabase. Jangan pakai keduanya sebagai acuan sampai diperbarui.
