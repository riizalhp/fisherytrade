# PRD FisheryTrade — website dan aplikasi perdagangan perikanan B2B

**Status: Diperbarui 19 November 2026 — v2.0, selaras dengan Arsitektur Fisherytrade v1.1.**
**Arsitektur Fisherytrade v1.1 adalah Single Source of Truth (SSOT) untuk semua keputusan teknis.** Dokumen ini mengikuti v1.1. Versi sebelumnya (draf 19 November 2026, dan desain fase pertama 13 November 2026) sudah tidak berlaku sebagai acuan stack dan alur.

**Yang berubah di v2.0:** Astro diganti Next.js App Router; Supabase diganti PostgreSQL self-hosted + Prisma; negosiasi WhatsApp diganti chat in-app; Capacitor vs Expo diputuskan ke Expo; pembayaran diputuskan manual (invoice admin, QRIS statis / transfer, tanpa payment gateway); rilis diputuskan web dulu, mobile Fase 3.

## Produk dan pengguna

FisheryTrade adalah kanal perusahaan untuk menjual produk perikanan kepada pembeli bisnis melalui website dan aplikasi. **Penjual hanya satu, yaitu pemilik platform sendiri.** Bukan marketplace multi-vendor seperti Tokopedia atau Alibaba. Tidak ada modul vendor, komisi, atau payout.

Pembeli adalah buyer bisnis internasional (Amerika, Cina, Jepang, Eropa) — sesuai konsep awal fisherytrade.com. Segmen prioritas rilis pertama dan masalah utama yang ingin mereka selesaikan masih perlu dikonfirmasi lewat D7, tapi itu tidak menahan pembangunan web Fase 1.

Peran pengguna hanya dua:

| Peran | Hak |
| --- | --- |
| Publik | Melihat katalog dan stok indikatif. Tidak bisa membuka chat atau melihat harga negosiasi pihak lain. |
| Buyer | Memulai percakapan, menerima penawaran, melihat order dan invoice miliknya sendiri, mengunggah bukti bayar. Satu buyer dapat terikat ke satu Company. |
| Admin | Seluruh dashboard: produk, stok, semua percakapan, penerbitan dan verifikasi invoice, pengaturan pembayaran dan gudang. |

Website, iOS, dan Android merupakan target kanal. **Urutan rilis sudah diputuskan: web dulu (Fase 1), mobile Fase 3.** Lihat Roadmap di bawah.

## Perjalanan pengguna dan cakupan produk

| Bagian produk | Pekerjaan pengguna | Keputusan (v1.1) |
| --- | --- | --- |
| Website publik | Calon pelanggan mengenal perusahaan, menemukan produk dan membagikan tautannya. | Storefront Next.js bilingual ID/EN, SEO-friendly. Desain visual mobile-first app-like (Banner kartu ekspor, galeri produk unggulan swipeable, bottom navigation 5-tab di ponsel). Harga yang tampil adalah harga acuan, bukan harga final. |
| Katalog web dan aplikasi | Pembeli memeriksa jenis ikan, grade, kemasan, jumlah minimum, dan ketersediaan per gudang. | Katalog + stok per gudang live dari PostgreSQL via tRPC, bukan halaman statis. Gudang dinamis (`Warehouse` + `WarehouseStock`), bukan kolom tetap per kota. |
| Akun pelanggan | Perwakilan bisnis mengakses aktivitas pembeliannya. | Better Auth, sesi + peran buyer/admin. Model keanggotaan multi-orang per perusahaan dan verifikasi menunggu D1. |
| Permintaan dan negosiasi | Pembeli mengajukan kebutuhan dan membahas penawaran dengan perusahaan. | **Chat bebas in-app (WebSocket self-hosted), bukan WhatsApp.** Admin mengirim kartu penawaran (produk, jumlah, harga). Buyer menerima dari kartu. Harga dikunci menjadi order. |
| Pesanan, tagihan, pengiriman | Pembeli dan staf mengetahui apa yang harus dilakukan setelah sepakat. | Order lahir dari penawaran yang diterima. Admin menerbitkan invoice manual. Buyer membayar di luar sistem (QRIS statis / transfer), upload bukti bayar, admin verifikasi. Stok berkurang hanya saat invoice PAID. |
| Operasional internal | Sales menangani permintaan. Tim gudang mencatat penerimaan, batch, pengeluaran, dan stok. | Dashboard admin SAP-lite, 5 modul: Produk, Stok per Gudang, Negosiasi, Order dan Invoice, Buyer — plus Pengaturan. WMS penuh, IoT suhu cold storage, traceability, dan integrasi pemerintah/sertifikasi **ditunda ke Fase 4**. |

## Sasaran rilis dan ukuran keberhasilan

Target kanal produk adalah web (Fase 1), lalu iOS dan Android (Fase 3, Expo). Hasil utama yang harus dicapai pelanggan, urutan peluncuran, dan ukuran keberhasilan akan ditetapkan lewat wawancara. Contoh ukuran untuk dibahas setelah tujuan dipilih adalah waktu pelanggan memperoleh kepastian stok atau proporsi pesanan yang dapat diselesaikan melalui produk.

Satu transaksi penuh Fase 1 yang bisa diuji ujung ke ujung: buyer negosiasi → order terkunci → invoice terbit → bukti bayar terverifikasi → stok berkurang.

## Kebutuhan dan kriteria penerimaan

Keputusan bisnis memakai ID BR. Kebutuhan pengguna memakai ID FR agar desain layar, kontrak API, dan pengujian dapat merujuk perilaku yang sama. Contoh penerimaan di bawah menjadi dasar review, bukan bukti bahwa fitur sudah tersedia.

| ID kebutuhan | Perilaku yang dituju | Dasar |
| --- | --- | --- |
| FR-KANAL-01 | Pelanggan dapat membuka FisheryTrade di browser. Aplikasi iOS/Android menyusul di Fase 3 (Expo). | Web first (v1.1 Bab 14). Jadwal store mengikuti Fase 3. |
| FR-NEGO-01 (dulu FR-RFQ-01) | Pembeli dapat mengirim permintaan penawaran dan menerima tanggapan sales dalam FisheryTrade, tanpa membuka WhatsApp. | BR-02; chat in-app WebSocket (v1.1 Bab 7.2). |
| FR-BAYAR-01 | Admin menerbitkan invoice manual; buyer membayar via QRIS statis / transfer dan mengunggah bukti bayar; admin memverifikasi. | Pembayaran manual, tanpa gateway (v1.1 Bab 7.4, ADR 003). |
| FR-ORDER-01 | Penawaran yang diterima buyer dikunci menjadi order; harga tidak bisa diubah sepihak setelahnya. | Penguncian harga (v1.1 Bab 7.2–7.3, Bab 8). |

| ID | Skenario penerimaan | Status |
| --- | --- | --- |
| FR-KAT-01 | Pembeli yang membuka tautan produk di browser dapat mengenali produk, grade, kemasan, MOQ, serta asal data harga dan ketersediaan. | Katalog live, bukan statis. Harga = acuan. |
| FR-AKUN-01 | Dua pembeli dari perusahaan berbeda membuka riwayat. Masing-masing hanya dapat melihat permintaan yang menjadi haknya. | Otorisasi per baris data di tRPC; model keanggotaan dan verifikasi menunggu D1. |
| FR-NEGO-01 | Pembeli mengirim permintaan dari web, sales membalas dari dashboard, dan pembeli yang sama dapat membaca balasan setelah login kembali. | Percakapan persisten di PostgreSQL, bukan RFQ sekali jalan. |
| FR-OPS-01 | Sales dapat membedakan permintaan baru, sudah ditanggapi, dan selesai; setiap entri dapat ditelusuri ke permintaan pembeli. | Dashboard Negosiasi SAP-lite. Kepemilikan antrean menunggu D2. |
| FR-PESAN-01 | Ketika kedua pihak sepakat, mereka dapat memeriksa rincian yang sama meskipun harga katalog kemudian berubah. | OrderItem membekukan harga hasil negosiasi. Waktu reservasi stok: stok berkurang saat PAID, bukan saat sepakat — lihat D4. |
| FR-PENUHI-01 | Staf dapat menjelaskan kepada pembeli berat akhir, jumlah tagihan, dan status pemenuhan berdasarkan catatan operasional. | Invoice + log audit. Penimbangan akhir dan selisih menunggu D5–D6. |

## Roadmap implementasi (selaras v1.1 Bab 14)

| Fase | Isi | Hasil yang bisa diuji |
| --- | --- | --- |
| Fase 1 MVP Web | Scaffold monorepo, autentikasi, katalog dan stok per gudang, chat negosiasi, order, invoice manual dengan QRIS dan transfer, dashboard admin lima modul. | Satu transaksi penuh berjalan ujung ke ujung. |
| Fase 2 Penguatan | Cetak invoice PDF bilingual, notifikasi email, log audit lengkap, laporan penjualan dan mutasi stok, hardening keamanan dan backup teruji. | Admin bisa merekonsiliasi penjualan satu bulan hanya dari dashboard, tanpa spreadsheet. |
| Fase 3 Mobile | Aplikasi Expo Android dan iOS, push notification chat, publikasi ke Play Store dan App Store lewat EAS Build (tanpa Mac). | Buyer mengulang seluruh alur Fase 1 dari aplikasi ponsel. |
| Fase 4 Perluasan | Di luar komitmen awal, dinilai setelah Fase 3 stabil: IoT suhu cold storage, traceability, integrasi dokumen ekspor dan sertifikasi. | Keputusan terpisah dengan dokumen arsitektur tersendiri. |

Estimasi dan jadwal tiga minggu pada desain fase pertama perlu dihitung kembali untuk cakupan ini.

## Stack yang berlaku (ringkas — detail penuh di Arsitektur v1.1)

| Lapisan | Pilihan |
| --- | --- |
| Monorepo | Turborepo + pnpm |
| Web + Admin | Next.js App Router, next-intl (ID/EN), shadcn/ui + Tailwind CSS v4, design-tokens.css |
| Mobile (Fase 3) | Expo (React Native), EAS Build |
| API | tRPC (`packages/api`), satu-satunya jalan masuk ke database untuk aplikasi |
| Database | PostgreSQL self-hosted (Docker) + Prisma (`packages/db`) |
| Autentikasi | Better Auth |
| Chat real-time | WebSocket self-hosted |
| Deploy | Docker + Caddy, Hostinger KVM 2, Ubuntu 24 |

**Yang sudah tidak berlaku — jangan dipakai sebagai acuan:** Astro 5 (storefront lama), Supabase (cloud maupun self-hosted), RFQ / negosiasi via WhatsApp, Capacitor (kandidat mobile yang kalah dari Expo), payment gateway otomatis (Stripe / Midtrans / QRISGate).

## Hubungan dengan rencana fase pertama

Desain 13 November mengarahkan permintaan penawaran ke WhatsApp serta menyebut proforma invoice dan transfer bank. **BR-02 dan Arsitektur v1.1 menggantikan alur itu:** negosiasi di dalam produk, invoice manual digenerate admin, pembayaran QRIS statis / transfer tanpa gateway.

## Keputusan terbuka

Keputusan D1–D7 dari `aturan-bisnis.md` tetap berlaku sebagai daftar terbuka. Status per 19 November 2026 (v2.0):

- **D1 — Akses buyer:** Kapan pelanggan baru boleh mengirim penawaran pertama? Cukup punya akun, harus diverifikasi, atau perlu undangan? Siapa boleh membaca harga sebelum login? (Pemilik produk dan sales)
- **D2 — Kepemilikan percakapan:** Dua staf menangani pelanggan yang sama. Siapa pemilik percakapan dan siapa boleh menyetujui diskon? (Kepala sales)
- **D3 — Yang mengikat:** Satu tawaran merujuk 100 kg tuna. Apa saja yang mengikat: grade, asal gudang, ongkir, masa berlaku, berat tetap atau hasil timbang? **Sebagian terjawab v1.1:** harga dikunci di order saat penawaran diterima; sisanya (ongkir, masa berlaku, berat timbang) masih terbuka. (Sales dan gudang)
- **D4 — Reservasi stok:** Dua pembeli menyetujui sisa stok yang sama. **Sebagian terjawab v1.1:** stok berkurang saat invoice PAID, dikembalikan jika order dibatalkan sebelum pengiriman. Kapan reservasi dimulai dan siapa boleh melepas masih terbuka. (Gudang dan sales)
- **D5 — Invoice dan selisih:** Barang ditimbang 98 kg. **Sebagian terjawab v1.1:** invoice manual digenerate admin, QRIS statis / transfer, verifikasi manual admin, kode unik 3 digit opsional. Syarat DP/tempo, koreksi invoice, dan pembukuan selisih masih terbuka. (Finance)
- **D6 — Pengiriman:** Setelah pesanan disepakati, sejauh mana pelanggan dapat mengikuti pengiriman dan siapa yang mengesahkan barang diterima? (Operasional)
- **D7 — Segmen dan kanal:** Segmen mana dilayani dahulu, hasil bisnis apa yang diukur, dan kanal apa yang harus tersedia pada peluncuran pertama? **Kanal terjawab:** web dulu, mobile Fase 3. Segmen dan ukuran keberhasilan masih terbuka. (Pemilik produk)

Saat diputuskan, catat jawaban, pihak pemberi keputusan, tanggal berlaku dan satu contoh pengecualian. Pertahankan ID untuk menelusuri dampak perubahan ke API, layar, dan pengujian.

## Peta dokumentasi produk

| Acuan | Isinya dan kapan diperbarui |
| --- | --- |
| Arsitektur Fisherytrade v1.1 | **Single Source of Truth.** Tujuan, batasan, stack, design system, struktur monorepo, modul, model data, keamanan, infrastruktur, roadmap, risiko, ADR 001–008. |
| PRD ini (v2.0) | Tujuan, pengguna, perjalanan, cakupan rilis, ukuran keberhasilan dan kebutuhan FR. Perbarui saat keputusan produk berubah, tetap selaras v1.1. |
| [Aturan bisnis dan keputusan D1–D7](aturan-bisnis.md) | Acuan BR, contoh penerimaan, dan keputusan yang perlu dijawab sales, gudang, finance, atau pemilik produk. Masih berlaku. |
| Arsitektur dan stack | [Arsitektur Fisherytrade v1.1](../your_files/arsitektur-fisherytrade-md/arsitektur-fisherytrade.md) dan ringkasannya di [arsitektur.md](arsitektur.md). Keduanya selaras v1.1. |
| Data dan API | Skema Prisma di `packages/db`, router tRPC di `packages/api`. **Kontrak REST lama di `kontrak-api.md` sudah tidak berlaku sebagai endpoint** — idenya (idempotency, version conflict, satuan kg eksplisit, satu revisi = max satu order) diadopsi konsepnya di v1.1. |
| Desain dan pengalaman pengguna | Gunakan [design-tokens.css](../your_files/fisherytrade-brand/design-tokens.css) untuk acuan visual. Spesifikasi layar menjelaskan apa yang dilihat pembeli dan staf ketika data tersedia, kosong, sedang dimuat, atau gagal dimuat. |
| Pengembangan dan operasi | `panduan-pengembangan.md` dan `supabase-setup.md` **belum diperbarui di v2.0 ini** — keduanya masih merujuk Astro + Supabase dan harus diselaraskan terpisah sebelum dipakai. Jangan pakai port localhost:4321 (Astro) atau localhost:4000 (admin lama) sebagai acuan. |

Untuk pengerjaan enhancement, gunakan [arsitektur.md](arsitektur.md), Arsitektur Fisherytrade v1.1, [coding-rules](coding-rules.md) (masih berlaku, dengan penyesuaian nama package: API di `packages/api`, bukan di `apps/admin`), serta panduan pengembangan lokal setelah diperbarui.

Jika kebijakan berubah, perbarui acuan yang memuat keputusan tersebut dan beri penunjuk pada dokumen lama. Cantumkan apakah suatu hal merupakan implementasi saat ini, keputusan yang sudah disetujui, atau usulan.
