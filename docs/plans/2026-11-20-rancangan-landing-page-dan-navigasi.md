# Rancangan landing page, navigasi, dan halaman SEO FisheryTrade (web publik)

**Status:** Usulan. Belum ada kode yang diubah. Dokumen ini menunggu persetujuan sebelum diimplementasikan.
**Tanggal:** 20 November 2026
**Acuan yang dibaca:** `docs/PRD-FisheryTrade.md` (v2.0), `docs/arsitektur.md` (selaras v1.1), `DESIGN.md`, skema `packages/db/prisma/schema.prisma`, kode `apps/web` saat ini, `public/llms.txt`, `public/sitemap.xml`, serta skill ai-seo, programmatic-seo, marketing-ideas, dan marketing-psychology.

---

## 1. Ringkasan keputusan yang saya usulkan

1. Menu katalog tetap ada sebagai menu pertama, tapi labelnya **"Katalog"** (EN: "Products"), bukan "Marketplace". Alasannya ada di bagian 2. Halamannya berfungsi seperti marketplace: cari, filter, lihat stok per gudang, minta penawaran.
2. Navbar desktop berisi 6 menu: **Katalog ▾, Gudang, Cara Membeli, Mutu & Sertifikasi, Panduan ▾, Tentang**. Di kanan: pilihan bahasa, **Masuk**, dan tombol utama **Daftar sebagai Buyer**.
3. Tombol "Dashboard Staf" yang mengarah ke `localhost:4000` dihapus dari header publik. Admin punya subdomain sendiri dan tidak perlu dipromosikan ke pembeli.
4. Publik boleh melihat katalog, harga acuan, MOQ, dan stok per gudang tanpa login. Login baru diminta saat pembeli menekan **"Minta penawaran"** (membuka chat negosiasi). Ini usulan jawaban untuk keputusan D1.
5. Beranda disusun ulang menjadi 11 bagian (bagian 5). Pelacak pengiriman demo dihapus dari beranda, karena pelacakan hanya bermakna untuk order milik buyer yang login.
6. Aset SEO terkuat FisheryTrade adalah data milik sendiri: stok per gudang yang diperbarui, harga acuan, dan spesifikasi. Halaman programmatic dibangun di atas data itu (bagian 8), dimulai kecil: sekitar 40 halaman, bukan ribuan.
7. Sebelum live, semua klaim sertifikasi dan kapasitas (HACCP, FDA, EU, kapasitas MT) harus punya bukti. Klaim tanpa bukti merugikan SEO AI dan berisiko hukum (bagian 13).

---

## 2. Soal "marketplace": pendapat saya

PRD v2.0 menulis jelas: penjual hanya satu, yaitu pemilik platform. Tidak ada vendor, komisi, atau payout. `llms.txt` bahkan menulis "We are not a multi-vendor marketplace".

Kalau menu utama diberi label "Marketplace", ada tiga masalah:

- **Pembeli salah paham.** Buyer importir yang membaca "marketplace" mengira ada banyak penjual yang bisa dibandingkan, seperti Alibaba atau Tridge. Saat tahu penjualnya satu, kepercayaan turun.
- **Mesin AI menerima sinyal yang bertentangan.** ChatGPT dan Perplexity menilai konsistensi deskripsi sebuah perusahaan di seluruh web. Situs yang menyebut dirinya marketplace di menu dan "bukan marketplace" di `llms.txt` akan dideskripsikan secara kabur.
- **Keunggulan "beli langsung dari pemilik stok" hilang.** Justru itu pembeda utama dibanding broker dan marketplace.

**Rekomendasi:** fungsi marketplace tetap dibangun penuh di halaman `/produk`, dengan label menu "Katalog". Kata "marketplace" boleh dipakai di materi pemasaran sebagai pembanding ("beli langsung, bukan lewat marketplace atau broker").

Kalau pemilik produk tetap ingin label "Marketplace" (misalnya karena sudah tertulis di quotation), saya bisa mengikuti. Konsekuensinya, `llms.txt`, halaman Tentang, dan profil LinkedIn perlu ditulis ulang dengan definisi yang sama: "marketplace satu penjual".

---

## 3. Peta situs dan struktur URL

Semua halaman memakai prefix bahasa (`/id`, `/en`) sesuai `routing.ts` sekarang. Struktur memakai subfolder, bukan subdomain, supaya otoritas domain utama terkumpul.

| Halaman | URL (contoh ID) | Login? | Fase |
| --- | --- | --- | --- |
| Beranda | `/id` | Tidak | 1 |
| Katalog (fungsi marketplace) | `/id/produk` | Tidak | 1 |
| Detail produk | `/id/produk/[slug]` (sudah ada) | Tidak | 1 |
| Hub komoditas | `/id/komoditas/[komoditas]` mis. `tuna`, `udang-vaname` | Tidak | 1 |
| Daftar gudang | `/id/gudang` | Tidak | 1 |
| Detail gudang | `/id/gudang/[kota]` mis. `muara-baru-jakarta` | Tidak | 1 |
| Cara membeli | `/id/cara-membeli` | Tidak | 1 |
| Mutu & sertifikasi | `/id/mutu` | Tidak | 1 |
| Tentang kami | `/id/tentang` | Tidak | 1 |
| Kontak | `/id/kontak` | Tidak | 1 |
| FAQ | `/id/faq` | Tidak | 1 |
| Kalkulator kontainer reefer | `/id/alat/kalkulator-kontainer` | Tidak | 1 |
| Panduan ekspor per negara | `/id/ekspor/[komoditas]-ke-[negara]` | Tidak | 2 |
| Glosarium | `/id/glosarium/[istilah]` | Tidak | 2 |
| Harga acuan bulanan | `/id/harga-acuan` | Tidak (tergantung D1) | 2 |
| Masuk | `/id/masuk` | - | 1 |
| Daftar | `/id/daftar` | - | 1 |
| Lupa kata sandi | `/id/lupa-sandi` | - | 1 |
| Area buyer | `/id/akun/...` (lihat bagian 7) | Ya | 1 |
| Kebijakan privasi, syarat | `/id/privasi`, `/id/syarat` | Tidak | 1 |

Catatan: slug produk sekarang berbahasa Inggris (`frozen-yellowfin-tuna-loin-grade-aaa`) untuk kedua bahasa. Itu boleh, karena pembeli internasional mencari dengan istilah Inggris. Yang wajib adalah tag `hreflang` di setiap halaman, bukan hanya di beranda seperti di `sitemap.xml` sekarang.

---

## 4. Navigasi

### 4.1 Navbar desktop (mulai 1024 px)

```text
[Logo]  Katalog ▾  Gudang  Cara Membeli  Mutu & Sertifikasi  Panduan ▾  Tentang      [ID|EN]  Masuk  [Daftar sebagai Buyer]
```

| Menu | Isi | Alasan |
| --- | --- | --- |
| **Katalog ▾** | Mega menu: Tuna, Udang Vaname, Cakalang, Cumi & Gurita (ke hub komoditas), lalu "Lihat semua produk" dan kolom pencarian. | Tugas pertama pembeli adalah menemukan barang. Pembeli yang sudah tahu kebutuhannya langsung masuk ke komoditas. |
| **Gudang** | Halaman 4 lokasi cold storage dengan pelabuhan terdekat dan stok per gudang. | Lokasi gudang menentukan pelabuhan muat dan ongkos. Ini juga data unik untuk SEO lokasi. |
| **Cara Membeli** | Alur 8 langkah dari arsitektur: temukan → negosiasi → sepakat → invoice → bayar → verifikasi → siapkan → kirim. | Pembeli B2B baru ragu karena belum tahu prosesnya, terutama pembayaran manual. Menjelaskan proses mengurangi keraguan itu. |
| **Mutu & Sertifikasi** | Sertifikat dengan nomor registrasi, dokumen ekspor yang disertakan, protokol rantai dingin. | Importir AS, EU, Jepang, dan Cina memeriksa sertifikasi sebelum membuka percakapan. |
| **Panduan ▾** | Kalkulator kontainer, panduan ekspor per negara, glosarium, FAQ. | Mengumpulkan konten edukasi dan alat gratis di satu tempat tanpa menambah menu utama. |
| **Tentang** | Profil perusahaan, alamat badan usaha, tim, kontak. | Pembeli dan mesin AI perlu tahu siapa entitas di balik situs. |

Enam menu adalah batas atas. Menambah menu lagi membuat pembeli lebih lama memilih (Hick's Law), dan di lebar 1024 px tombol kanan akan berdesakan.

### 4.2 Bagian kanan header

| Keadaan | Isi |
| --- | --- |
| Belum login | `ID / EN` · **Masuk** (tautan teks) · **Daftar sebagai Buyer** (tombol teal, satu-satunya tombol utama di header) |
| Sudah login | `ID / EN` · ikon **Pesan** dengan jumlah belum dibaca · menu **Akun ▾** (nama perusahaan) berisi Ringkasan, Negosiasi, Pesanan, Invoice, Profil Perusahaan, Keluar |

### 4.3 Mobile (di bawah 1024 px)

- Header: logo, ikon cari, **Masuk** (atau ikon akun bila login), tombol menu.
- Menu dibuka sebagai sheet dari kanan, urutan sama dengan desktop. Tombol "Daftar sebagai Buyer" ada di bagian bawah sheet.
- Memakai Bottom Navigation Bar (5 Tab) di mobile sesuai acuan mockup aplikasi ekspor: Beranda, Produk, Negosiasi/Chat, Gudang, Akun. Web bertindak sebagai PWA/App-like mobile experience yang responsif dan nyaman dioperasikan dengan satu tangan/jempol. Halaman publik dibuat ringkas dengan banner kartu hero elegan, filter bar, dan galeri produk unggulan yang bisa digeser horizontal.
- Di halaman detail produk, bilah bawah tetap berisi harga acuan dan tombol "Minta penawaran", dengan inset safe area.

### 4.4 Footer

Empat kolom:

1. Logo, satu kalimat posisi ("Penjual langsung hasil laut beku Indonesia, satu penjual, stok milik sendiri"), alamat badan usaha, email, telepon.
2. **Produk:** daftar komoditas, Katalog lengkap, Harga acuan.
3. **Pembeli:** Cara Membeli, Daftar, Masuk, FAQ, Kalkulator kontainer, Panduan ekspor.
4. **Perusahaan:** Tentang, Mutu & Sertifikasi, Gudang, Kontak, Kebijakan privasi, Syarat.

Baris bawah: hak cipta, tautan `llms.txt`, pilihan bahasa. Tautan "Portal staf" boleh ada di sini dalam teks kecil, mengarah ke subdomain admin produksi.

---

## 5. Isi beranda, urut dari atas

Setiap bagian punya satu tugas. Kalau datanya belum ada, bagian itu disembunyikan, bukan diisi data contoh.

| # | Bagian | Isi | Tugas dan prinsip yang dipakai |
| --- | --- | --- | --- |
| 1 | **Hero** | H1 yang menyebut barang dan model jual, misalnya "Hasil laut beku Indonesia, langsung dari pemilik stok". Subjudul dengan angka nyata (jumlah gudang, MOQ terendah, waktu pembaruan stok). Kolom cari produk. Tombol "Lihat katalog" dan "Daftar sebagai Buyer". | Pembeli tahu dalam 5 detik apa yang dijual dan siapa penjualnya. Kolom cari melayani pembeli yang sudah tahu kebutuhannya (DESIGN.md: dahulukan pencarian). |
| 2 | **Stok hari ini** | Tabel ringkas: komoditas × gudang, total kg tersedia, "Diperbarui [tanggal jam WIB]". Diambil dari `WarehouseStock`. | Data milik sendiri yang tidak dimiliki pesaing. Angka spesifik lebih dipercaya daripada klaim umum. Kelangkaan hanya ditampilkan bila stok benar-benar sedikit. |
| 3 | **Komoditas** | 4–5 kartu: Tuna, Udang Vaname, Cakalang, Cumi, Gurita. Foto, bentuk olahan yang tersedia, jumlah produk. Ke hub komoditas. | Jalan pintas untuk pembeli yang datang dengan satu komoditas di kepala. |
| 4 | **Produk pilihan** | 4–8 kartu produk: foto 4:3, nama, bentuk olahan, grade, MOQ, harga acuan "Rp …/kg" (dan USD), total stok, "Lihat produk". | Harga acuan menjadi patokan awal negosiasi (anchoring). Label "harga acuan" harus selalu terlihat agar tidak dianggap harga final. |
| 5 | **Beli langsung vs lewat perantara** | Tabel perbandingan jujur: siapa pemilik stok, siapa yang mengirim, apakah stok bisa dicek, siapa yang menerbitkan invoice. Sertakan juga keterbatasan, misalnya "Pilihan kami terbatas pada komoditas di katalog". | Kontras membuat keunggulan terlihat. Mengakui keterbatasan kecil menaikkan kepercayaan (pratfall effect). Bagian ini juga mengubah "bukan marketplace" menjadi alasan membeli. |
| 6 | **Cara membeli** | 5 langkah ringkas: Cek stok → Negosiasi di chat → Penawaran dikunci jadi order → Bayar sesuai invoice (transfer / QRIS) → Barang dikirim dari gudang asal. Tautan ke `/cara-membeli`. | Pembayaran manual terasa berisiko bagi pembeli baru. Menunjukkan bahwa harga dikunci dan pembayaran diverifikasi admin menjawab kekhawatiran itu sebelum ditanyakan. |
| 7 | **Mutu & sertifikasi** | Hanya sertifikat yang terverifikasi, masing-masing dengan nomor dan penerbit. Daftar dokumen ekspor yang disertakan. | Otoritas hanya bekerja bila bisa diperiksa. Satu nomor registrasi lebih kuat dari lima label tanpa nomor. |
| 8 | **Jaringan gudang** | 4 lokasi, pelabuhan terdekat dan kode pelabuhan, suhu simpan. Ke `/gudang/[kota]`. | Pembeli memperkirakan rute dan ongkos. Menjadi pintu ke halaman lokasi. |
| 9 | **Alat gratis** | Kalkulator kontainer reefer (sudah ada). Fase 2: konversi ukuran udang per lb ↔ per kg. | Memberi nilai sebelum meminta apa pun (reciprocity). Alat yang berguna juga sering ditautkan situs lain. |
| 10 | **Bukti dari pembeli** | Hanya diisi bila ada data nyata: negara tujuan yang sudah dilayani, kutipan pembeli dengan nama dan perusahaan (dengan izin). Kalau belum ada, bagian ini tidak tampil. | Bukti sosial palsu lebih merusak daripada tidak ada bukti. |
| 11 | **FAQ + ajakan akhir** | 6–8 pertanyaan (MOQ, harga acuan, dokumen, pembayaran, sampel, lokasi). Di bawahnya: "Daftar sebagai Buyer" dan "Minta sampel". | FAQ menjawab keberatan terakhir dan bisa dikutip mesin AI. "Minta sampel" adalah langkah kecil sebelum order besar (foot-in-the-door). |

Yang dihapus dari beranda sekarang:

- **Pelacak pengiriman demo** (`ShippingStatusTracker`). Pindah ke halaman detail pesanan buyer. DESIGN.md meminta "Belum ada pembaruan pengiriman" bila data tidak ada, sementara versi sekarang menampilkan tahap palsu.
- **Data produk cadangan** di `page.tsx` dan halaman detail. Arsitektur v1.1 meminta stok referensi dan data transaksi dipisah tegas. Menampilkan stok 2.400 kg yang tidak ada adalah klaim palsu ke pembeli.

---

## 6. Halaman Katalog (`/produk`), bagian yang Anda sebut marketplace

Urutan mengikuti DESIGN.md: judul, pencarian, filter, hasil.

- **Filter:** komoditas, bentuk olahan (loin, whole round, HLSO, PD, dll.), grade, gudang, MOQ maksimum, "hanya yang ada stok". Filter yang sering dipakai terlihat di desktop. Di mobile dibuka sebagai sheet dengan "Terapkan" dan "Batal".
- **Urutan:** stok terbanyak (default), harga acuan terendah, terbaru diperbarui.
- **Kartu produk:** foto 4:3, nama, bentuk olahan, grade, MOQ, harga acuan per kg, stok total, jumlah gudang. Seluruh judul menjadi tautan detail.
- **URL filter:** filter disimpan di query string agar bisa dibagikan. Halaman hasil filter diberi `noindex`, kecuali kombinasi yang dijadikan hub komoditas.
- **Keadaan kosong dan gagal:** memakai teks dari tabel "Keadaan dan bahasa antarmuka" di DESIGN.md.

### Detail produk (`/produk/[slug]`)

Sudah ada, perlu dilengkapi:

- Teks antarmuka mengikuti bahasa (sekarang banyak teks Indonesia di versi EN).
- Tombol "Minta penawaran" dekat satuan dan stok. Bila belum login, buka dialog masuk/daftar yang membawa produk dan gudang pilihan, lalu kembali ke chat setelah login.
- Blok spesifikasi lengkap: nama ilmiah, bentuk olahan, grade, ukuran, kemasan, MOQ, suhu simpan, kode HS bila tersedia.
- Tabel stok per gudang dengan waktu pembaruan.
- "Pertanyaan tentang produk ini" (2–4 FAQ khusus produk).
- Produk terkait dari komoditas yang sama.
- Breadcrumb ke `/produk` dan hub komoditas (sekarang breadcrumb mengarah ke `#katalog`).

---

## 7. Login dan area buyer

### 7.1 Alur masuk

Better Auth sudah aktif dengan email dan kata sandi (`packages/auth`).

- **Daftar (`/daftar`), langkah 1:** email, kata sandi, nama, nama perusahaan, negara. Lima kolom saja agar langkah pertama ringan.
- **Langkah 2 (boleh dilewati, diminta lagi sebelum order pertama):** jenis usaha (importir, distributor, pabrik pengolahan, horeka), telepon, alamat. Field ini sudah ada di model `Company`.
- **Verifikasi email** sebelum chat pertama.
- **Masuk (`/masuk`):** email + kata sandi, tautan lupa sandi. Login Google bisa ditambah di Fase 2 bila diminta.
- **Gerbang login:** muncul saat pembeli menekan "Minta penawaran" atau membuka `/akun`. Setelah login, pembeli dikembalikan ke halaman asal dengan konteks produk dan gudang yang sama.

### 7.2 Area buyer (`/akun`)

| Menu | Isi | Data |
| --- | --- | --- |
| Ringkasan | Negosiasi aktif, invoice belum dibayar, pesanan dalam proses. Langkah berikutnya ditampilkan paling atas, misalnya "Unggah bukti bayar INV-202611-0004". | `Conversation`, `Invoice`, `Order` |
| Negosiasi | Daftar percakapan per produk/gudang, kartu penawaran dengan tombol terima/tolak. | `Conversation`, `Message` |
| Pesanan | Status `DRAFT` → `COMPLETED`, rincian harga terkunci, pelacakan pengiriman (pindahan dari beranda). | `Order`, `OrderItem` |
| Invoice & Pembayaran | Nomor invoice, nominal + kode unik, QRIS/rekening, unggah bukti, status verifikasi dan alasan penolakan. | `Invoice`, `PaymentProof` |
| Profil Perusahaan | Data `Company`, pengguna. | `Company`, `User` |

Semua halaman `/akun` diberi `noindex` dan dikecualikan di `robots.txt`.

---

## 8. Programmatic SEO

### 8.1 Prinsip

Halaman dibuat hanya bila punya data yang berbeda per halaman. Urutan kekuatan data FisheryTrade: stok per gudang dan harga acuan (milik sendiri) > spesifikasi produk (milik sendiri) > persyaratan impor per negara (publik, perlu disusun ulang).

### 8.2 Jenis halaman

| Jenis | Pola kata kunci (contoh EN) | Data unik per halaman | Perkiraan jumlah | Fase |
| --- | --- | --- | --- | --- |
| Detail produk | "frozen yellowfin tuna loin grade AAA supplier" | Spesifikasi, stok per gudang, harga acuan | Sesuai katalog (×2 bahasa) | 1 |
| Hub komoditas | "frozen vannamei shrimp supplier Indonesia" | Daftar produk komoditas itu, bentuk olahan dan ukuran, total stok, musim tangkap/panen, kode HS | 5 × 2 bahasa = 10 | 1 |
| Gudang/lokasi | "cold storage Muara Baru seafood stock" | Stok per gudang saat ini, pelabuhan muat, suhu simpan | 4 × 2 = 8 | 1 |
| Ekspor per negara | "export frozen tuna from Indonesia to Japan" | Dokumen dan registrasi yang diminta negara itu (FDA untuk AS, nomor approval EU, GACC untuk Cina, MHLW untuk Jepang), Incoterms, perkiraan waktu kapal, produk yang memenuhi syarat | Mulai 3 komoditas × 4 negara = 12, hanya versi EN | 2 |
| Glosarium | "what is HLSO shrimp", "IVP packaging meaning" | Definisi, contoh di katalog, produk terkait | 15–25 istilah | 2 |
| Harga acuan | "yellowfin tuna loin price per kg November 2026" | Harga acuan per produk per bulan, riwayat | 1 halaman + arsip bulanan | 2 |

Total Fase 1 sekitar 40 halaman termasuk produk. Ini sengaja kecil. Halaman ekspor per negara baru diindeks bila isinya benar-benar berbeda antarnegara, bukan sekadar nama negara yang diganti.

### 8.3 Template hub komoditas (contoh `/en/komoditas/tuna`)

- Title: `Frozen Tuna from Indonesia: Loin, Whole Round, Grade AAA–A | FisheryTrade`
- H1: `Frozen tuna supplied directly from our Indonesian cold storage`
- Paragraf pembuka 40–60 kata yang bisa dikutip utuh: apa yang dijual, bentuk olahan, gudang, MOQ terendah.
- Tabel produk tuna dengan stok dan harga acuan, plus "Diperbarui [tanggal]".
- Tabel bentuk olahan dan grade dengan penjelasan singkat.
- Bagian "Dokumen yang disertakan" dan tautan ke halaman mutu.
- FAQ khusus komoditas.
- Tautan ke produk, gudang yang menyimpan komoditas ini, dan glosarium terkait.
- Schema: `BreadcrumbList`, `ItemList` berisi `Product`, `FAQPage`.

### 8.4 Teknis

- Ganti `public/sitemap.xml` statis dengan `app/sitemap.ts` yang dibangun dari database, dipisah per jenis halaman, lengkap dengan `hreflang` dan `lastmod` dari `updatedAt`.
- `generateMetadata` per halaman: title, description, canonical, alternates bahasa, Open Graph dengan foto produk.
- Produk nonaktif (`isActive = false`) mengembalikan 404 atau dialihkan ke hub komoditasnya, dan keluar dari sitemap.
- Breadcrumb dengan schema di setiap halaman.

---

## 9. AI SEO

Google menyatakan tidak ada markup khusus untuk AI Overviews. Yang membantu adalah SEO biasa yang rapi. Mesin lain (ChatGPT, Perplexity, Claude) lebih mudah mengutip konten yang terstruktur. Usulan di bawah melayani keduanya.

### 9.1 Teknis

- Halaman dirender di server (Next.js Server Components sudah dipakai). Harga, stok, dan spesifikasi harus ada di HTML awal, bukan dimuat lewat JavaScript setelahnya.
- `robots.txt` tetap mengizinkan semua crawler. Tambahkan `Disallow: /id/akun`, `/en/akun`, dan `/api/`.
- `llms.txt` ditulis ulang agar sama persis dengan isi situs, lalu tambahkan `/katalog.md` yang dibangkitkan dari database: daftar produk, spesifikasi, MOQ, harga acuan, stok per gudang, dan waktu pembaruan. Pembeli yang memakai agen AI bisa membaca data ini tanpa merender halaman.
- Structured data:
  - `Organization` di semua halaman: nama badan usaha, alamat, kontak, `sameAs` ke LinkedIn dan direktori resmi.
  - `Product` di detail produk dengan `Offer` (harga acuan, mata uang, ketersediaan, `eligibleQuantity` minimal = MOQ). Deskripsi Offer menyebut bahwa harga final melalui negosiasi.
  - `FAQPage`, `BreadcrumbList`, `ItemList` di hub.
- Semantic HTML: `<main>`, `<nav>`, satu `<h1>` per halaman, label pada semua tombol ikon, alt text yang menyebut bentuk olahan.

### 9.2 Konten

- Setiap bagian dibuka dengan jawaban langsung 40–60 kata.
- Judul H2/H3 memakai kalimat yang diketik pembeli, misalnya "Berapa MOQ tuna loin?" atau "What documents come with a frozen shrimp shipment?".
- Angka selalu diberi tanggal dan sumber: "Stok per 20 November 2026, 09.00 WIB".
- Halaman Tentang dan Mutu mencantumkan nama penanggung jawab mutu dan nomor sertifikat. Ini sinyal keahlian yang dinilai Google (E-E-A-T) dan bahan kutipan bagi mesin AI.

### 9.3 Kehadiran di luar situs

Mesin AI merekomendasikan perusahaan berdasarkan kesepakatan banyak sumber. Daftar awal:

- Halaman perusahaan LinkedIn dengan deskripsi yang sama dengan halaman Tentang.
- Direktori ekspor pemerintah (misalnya INAEXPORT Kemendag) dan daftar unit pengolahan yang disetujui KKP, bila perusahaan terdaftar.
- Profil di direktori seafood B2B internasional.
- Pameran dagang seafood (misalnya Seafood Expo Global dan Seafood Expo North America) bila ikut serta. Halaman peserta pameran sering dikutip mesin AI.

### 9.4 Cara mengukur

Daftar 15–20 pertanyaan yang diketik buyer, misalnya "Indonesian frozen tuna loin supplier with cold storage", "vannamei HLSO 26/30 supplier Indonesia MOQ". Periksa bulanan di ChatGPT, Perplexity, dan Google AI Overview: apakah FisheryTrade disebut, dan apakah deskripsinya benar.

---

## 10. Ide marketing yang cocok

Dari 139 ide di skill marketing-ideas, kebanyakan dibuat untuk SaaS. Lima ini paling cocok untuk eksportir B2B satu penjual di tahap awal:

| Ide | Kenapa cocok | Langkah awal | Butuh |
| --- | --- | --- | --- |
| **Halaman programmatic dari data stok** | Data stok dan harga acuan tidak dimiliki pesaing. | Bangun hub komoditas dan gudang (bagian 8). | Developer. Konten sekali tulis, data otomatis. |
| **Alat gratis** | Pembeli memang menghitung muatan kontainer dan konversi ukuran udang. | Rapikan kalkulator kontainer menjadi halaman sendiri. Tambah konversi ukuran udang. | Developer, 1–2 hari per alat. |
| **Program sampel** | Order pertama B2B besar dan berisiko. Sampel adalah langkah kecil yang mendahului order kontainer. | Tombol "Minta sampel" yang membuka chat dengan tipe percakapan sampel. Syarat sampel diputuskan sales. | Keputusan sales soal biaya dan ongkir sampel. |
| **Laporan stok dan harga acuan mingguan via email** | Pembeli yang belum siap daftar akun tetap bisa memberi email. | Form email di beranda dan halaman harga acuan. Pengiriman otomatis menunggu notifikasi email Fase 2. | Fase 2. |
| **LinkedIn dan direktori ekspor** | Pembeli importir mencari pemasok di LinkedIn dan direktori. Mesin AI juga membaca sumber ini. | Halaman perusahaan, posting mingguan tentang stok dan musim. | Pemilik atau sales, 1 jam per minggu. |

Iklan berbayar belum saya sarankan. Halaman yang ada belum siap menerima trafik berbayar sampai alur daftar dan chat berjalan.

---

## 11. Prinsip psikologi yang dipakai dan batasnya

| Prinsip | Diterapkan di | Batas |
| --- | --- | --- |
| Jobs to be done | H1 menyebut kebutuhan pembeli: barang beku, dari Indonesia, langsung dari pemilik stok. | Tidak menjual "platform", menjual pasokan. |
| Anchoring | Harga acuan per kg di kartu dan detail produk. | Selalu diberi label "harga acuan" dan catatan bahwa harga final lewat negosiasi. |
| Kelangkaan | Label "Stok terbatas" bila stok di bawah 2× MOQ. | Hanya dari data `WarehouseStock` asli. Tidak ada hitung mundur palsu. |
| Otoritas | Sertifikat dengan nomor, nama penanggung jawab mutu. | Hanya yang punya bukti. |
| Bukti sosial | Negara tujuan dan kutipan pembeli. | Hanya data nyata dengan izin. Bila kosong, bagian disembunyikan. |
| Kontras | Tabel "beli langsung vs lewat perantara". | Tidak menyebut nama pesaing, tidak membuat klaim tentang pihak lain yang tidak bisa dibuktikan. |
| Pratfall effect | Menyebut keterbatasan (pilihan komoditas terbatas, pembayaran manual). | Keterbatasan nyata, bukan kerendahan hati palsu. |
| Hick's Law | Navbar 6 menu, satu tombol utama per konteks. | |
| Activation energy | Daftar 5 kolom, data perusahaan lengkap diminta belakangan. | Verifikasi email tetap wajib. |
| Commitment & consistency | Konteks produk dibawa dari "Minta penawaran" ke chat setelah login. | |
| Reciprocity | Alat gratis tanpa login. | Tidak memaksa email untuk memakai alat. |
| Regret aversion | Penjelasan bahwa harga dikunci saat penawaran diterima dan pembayaran diverifikasi admin. | Hanya menjanjikan apa yang sistem lakukan. |
| Foot-in-the-door | Tombol "Minta sampel". | Syarat sampel tertulis jelas. |

---

## 12. Temuan di kode sekarang

| Lokasi | Masalah | Usulan |
| --- | --- | --- |
| `components/Header.tsx` | Tombol "Dashboard Staf" ke `http://localhost:4000` tampil untuk publik. Port ini sudah dinyatakan tidak berlaku di PRD. | Hapus dari header. Tautan kecil di footer ke subdomain admin produksi bila perlu. |
| `components/Header.tsx` | Menu berupa anchor `#katalog`, `#gudang`, dll. di satu halaman. Tidak ada tombol Masuk/Daftar walau teks `Nav.login` sudah ada. | Ganti dengan menu bagian 4, tiap menu ke halaman sendiri. |
| `app/[locale]/page.tsx` | Data produk cadangan dengan stok fiktif tampil bila database kosong atau gagal. | Hapus. Tampilkan keadaan kosong atau gagal sesuai DESIGN.md. |
| `app/[locale]/produk/[slug]/page.tsx` | Produk cadangan fiktif. Teks antarmuka hanya Bahasa Indonesia. Tombol negosiasi belum berfungsi. Breadcrumb ke `#katalog`. | Hapus cadangan, pakai next-intl, sambungkan tombol ke gerbang login + chat, breadcrumb ke `/produk`. |
| Data contoh gurita | Produk gurita memakai foto cumi (`03-cumi-tube-kupas-bersih.webp`). | Ganti foto. DESIGN.md meminta foto membantu membedakan produk. |
| `ShippingStatusTracker` di beranda | Tahap pengiriman palsu di halaman publik. | Pindah ke `/akun/pesanan/[id]`. |
| `public/sitemap.xml` | Statis, `hreflang` hanya di beranda. | `app/sitemap.ts` dari database. |
| `public/llms.txt` | Kapasitas gudang (3.500 MT, dst.) dan sertifikasi belum jelas sumbernya. | Selaraskan dengan bukti (bagian 13). |
| `components/Footer.tsx` | Anchor tanpa prefix bahasa, tanda centang memakai karakter teks. | Diganti saat footer baru dibuat. |

---

## 13. Klaim yang wajib diverifikasi sebelum live

Situs dan `llms.txt` sekarang memuat klaim berikut. Saya tidak menemukan bukti untuk satu pun di repo. Mohon pemilik menyiapkan dokumen atau nomornya, atau klaim itu dihapus.

- HACCP "Grade A" dan nomor sertifikatnya. HACCP biasanya disertifikasi, tanpa tingkatan "Grade A". SKP (Sertifikat Kelayakan Pengolahan) dari KKP memang memakai peringkat huruf. Kemungkinan yang dimaksud adalah SKP peringkat A. Mohon dicek di dokumen aslinya.
- Registrasi US FDA Food Facility (nomor registrasi).
- Nomor approval unit pengolahan untuk ekspor ke Uni Eropa.
- Kepatuhan Kementerian Kesehatan Jepang dan registrasi GACC Cina bila ingin menyebut Cina.
- Kapasitas gudang (3.500 / 2.000 / 1.500 / 4.000 MT) dan apakah gudang milik sendiri atau sewa.
- Histamin < 30 ppm dan blast freezing -40°C: apakah ada laporan uji.
- Kalimat "100% traceable".

Klaim yang salah bisa dikutip apa adanya oleh mesin AI dan sulit dikoreksi kemudian. Untuk pembeli internasional, klaim sertifikasi yang tidak bisa dibuktikan juga bisa menjadi masalah hukum.

---

## 14. Keputusan yang saya perlukan dari Anda

Setiap pertanyaan punya jawaban default yang saya pakai bila Anda setuju.

1. **Label menu katalog.** "Katalog" atau "Marketplace"?
   *Default saya: "Katalog".* Contoh di header: `Katalog ▾ | Gudang | Cara Membeli ...`
2. **Harga acuan sebelum login (D1).** Boleh dilihat semua orang, atau hanya setelah login?
   *Default saya: terlihat publik.* Contoh: pengunjung dari Google langsung melihat "Rp 125.000/kg (harga acuan)" tanpa daftar. Kalau disembunyikan, halaman tetap terindeks tetapi pembeli dan mesin AI tidak punya patokan harga, sehingga lebih jarang dibandingkan atau disebut.
3. **Bahasa default.** Sekarang `id`. PRD menyebut pembeli utama di AS, Cina, Jepang, dan Eropa.
   *Default saya: tetap dua bahasa, tapi pengunjung tanpa preferensi bahasa diarahkan ke `en`, dan konten panduan ekspor ditulis EN dulu.* Bahasa Cina dan Jepang dipertimbangkan setelah Fase 2.
4. **Syarat chat pertama (D1).** Cukup daftar + verifikasi email, atau harus disetujui admin dulu?
   *Default saya: daftar + verifikasi email.* Admin tetap bisa menutup percakapan yang tidak serius. Persetujuan manual memperlambat pembeli yang serius, dan admin belum tentu siap memeriksa setiap pendaftar.
5. **Program sampel.** Apakah sales siap menerima permintaan sampel lewat web?
   *Default saya: ya, sebagai jenis percakapan di chat.* Syarat biaya dan ongkir ditulis sales.
6. **Bukti sosial.** Ada pembeli yang boleh disebut namanya, atau negara tujuan yang sudah pernah dikirimi?
   *Default saya: bagian ini tidak tampil sampai ada data.*

---

## 15. Urutan pengerjaan yang saya sarankan

Setelah keputusan di bagian 14 dijawab:

1. Bersihkan data fiktif dan tombol staf (bagian 12). Perubahan kecil, risiko rendah.
2. Header, footer, dan menu baru (bagian 4) beserta teks ID/EN di `messages/`.
3. Halaman masuk, daftar, lupa sandi, dan gerbang login di tombol "Minta penawaran".
4. Halaman Katalog `/produk` dengan filter dan pencarian.
5. Beranda baru (bagian 5).
6. Hub komoditas, halaman gudang, Cara Membeli, Mutu, Tentang, Kontak, FAQ.
7. `sitemap.ts`, metadata per halaman, structured data, `robots.txt`, `llms.txt`, `katalog.md`.
8. Area buyer `/akun`, mengikuti progres API chat, order, dan invoice.
9. Fase 2: panduan ekspor per negara, glosarium, harga acuan bulanan, laporan email mingguan.

---

## 16. Status implementasi (20 November 2026)

**Keputusan dari pemilik:** label menu "Katalog"; harga acuan terlihat publik; pengunjung tanpa preferensi bahasa diarahkan ke `en`; chat cukup dengan login biasa, tanpa persetujuan admin dan tanpa verifikasi email. Nomor 4 (detail verifikasi), 5 (program sampel), dan 6 (bukti sosial) ditunda: tombol "Minta sampel" dan bagian bukti pembeli belum dibuat.

**Sudah dibangun di `apps/web`:**

- Header baru (Katalog ▾, Gudang, Cara Membeli, Mutu & Sertifikasi, Panduan ▾, Tentang; Masuk dan Daftar sebagai buyer; menu akun saat login; sheet menu di ponsel). Tombol "Dashboard Staf" ke `localhost:4000` dihapus.
- Footer empat kolom. Kontak dan alamat perusahaan hanya tampil bila `NEXT_PUBLIC_*` di `.env.example` diisi.
- Beranda 9 bagian (bagian bukti sosial dan program sampel ditunda). Data produk dan pelacak pengiriman palsu dihapus.
- Halaman: `/produk` (cari, filter, urutkan), `/produk/[slug]`, `/komoditas/[slug]`, `/gudang`, `/gudang/[kode]`, `/cara-membeli`, `/mutu`, `/tentang`, `/kontak`, `/faq`, `/alat/kalkulator-kontainer`, 404 per bahasa.
- Login buyer dengan Better Auth: `/masuk`, `/daftar` (5 kolom, perusahaan ikut dibuat), `/lupa-sandi` (menunggu layanan email), keluar.
- Area buyer `/akun`: ringkasan, negosiasi (mulai dari produk, chat, terima kartu penawaran), pesanan dengan status, invoice, profil perusahaan. Chat memuat ulang otomatis tiap 20 detik sebagai pengganti sementara WebSocket.
- SEO: metadata dan hreflang per halaman, JSON-LD (Organization, Product, BreadcrumbList, FAQPage, ItemList), `sitemap.xml`, `robots.txt`, `llms.txt`, dan `katalog.md` yang dibangkitkan dari database.
- Sertifikat di halaman Mutu dibaca dari `apps/web/src/content/certifications.ts`. Daftarnya kosong sampai nomor sertifikat diisi.

**Perubahan di package:**

- `packages/auth`: `role` dan `companyId` tidak bisa diisi pendaftar (`input: false`), plugin `nextCookies`.
- `packages/api`: router `account` (`me`, `saveCompany`).
- `packages/ui`: ikon `MenuIcon` dan `LogOutIcon`.

**Belum dikerjakan:** unggah bukti bayar (butuh file storage), chat WebSocket, reset sandi lewat email, jumlah pesan belum dibaca, panduan ekspor per negara, glosarium sebagai halaman sendiri, harga acuan bulanan, laporan stok mingguan via email, halaman privasi dan syarat (butuh teks hukum dari pemilik).

### Revisi visual beranda (opsi A, 20 November 2026)

Masukan pemilik: beranda terlalu polos karena hampir seluruhnya putih. Perubahannya:

- Warna peran dari DESIGN.md ditambahkan ke Tailwind sebagai `brand.*` (navy `#102741`, teal `#086C72`, aqua `#71D6D1`, tint `#DCF2EF`, muted `#F1F5F6`).
- Hero memakai bidang navy dengan gelombang di tepi bawah (motif gelombang logo), kolom cari putih, dan tombol aqua.
- Kartu "Stok hari ini" menumpang di tepi hero. Bagian komoditas berupa kartu foto dengan label navy. Bagian "Beli langsung" memakai bidang teal muda. Cara membeli berupa garis tahap bernomor. Kalkulator dan ajakan akhir memakai kartu navy.
- Produk yang belum punya foto sendiri memakai foto contoh komoditasnya, dengan label "Foto contoh". Gurita tetap tanpa foto karena belum ada foto gurita, dan foto cumi tidak dipakai agar tidak menyesatkan.
- Halaman selain beranda masih memakai gaya terang yang sama seperti sebelumnya.
