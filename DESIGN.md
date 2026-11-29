# Fishery Trade · Pedoman desain

Fishery Trade mempertemukan pembeli komoditas perikanan dengan tim penjualan dan gudang. Saat pembeli membuka katalog, ia perlu mengenali bentuk barang, membaca satuan, lalu meminta penawaran untuk produk yang tepat. Saat operator membuka inventori, ia perlu menemukan lot yang perlu ditindaklanjuti. Kedua pekerjaan memakai bahasa visual yang sama dengan kepadatan informasi yang berbeda.

**Acuan visual.** Gambar 18 November 2026 memperlihatkan tanda ikan dan gelombang, wordmark navy, bidang putih, aksi teal, foto komoditas, serta urutan pengiriman di bawah katalog. Warna dan ukuran di pedoman ini adalah pilihan implementasi dari referensi JPEG. Beranda, produk, transaksi, logistik, dan akun pada mockup merupakan arah navigasi untuk aplikasi mendatang. Web saat ini memiliki katalog dan detail produk di Astro, serta ruang kerja admin di Next.js.

[Lihat contoh visual](docs/design/preview.html) · [Panduan implementasi shadcn/ui](docs/design/shadcn.md) · [Token CSS](docs/design/tokens.css)

## Identitas dan komposisi

**ENERGY 2 / RHYTHM 2 / MOTION 1.** Foto produk menjadi titik pertama yang dilihat pembeli. Pada layar operasional, posisi itu diambil oleh nama lot atau status yang memerlukan tindakan. Pola yang berulang ialah **komoditas → bentuk olahan → satuan atau lot → langkah berikutnya**. Pola ini tetap terbaca saat logo berada di luar layar.

| Unsur referensi | Keputusan desain | Alasan |
| --- | --- | --- |
| Ikan dan wordmark | Pakai aset merek resmi dengan rasio alaminya. Sisakan ruang kosong minimal setinggi huruf kecil pada wordmark. Di permukaan gelap, tempatkan versi berwarna pada bidang putih sampai tersedia master terbalik. | Detail garis ikan dan akhiran domain harus tetap terbaca. |
| Latar putih, judul navy | Biarkan bidang terang dominan. Judul rata kiri, paragraf maksimal 65 karakter per baris. | Nama panjang dan spesifikasi mudah dipindai dari titik awal yang sama. |
| Aksen teal | Pakai pada tindakan utama, fokus, dan penanda tahap aktif. Beri tautan dalam paragraf garis bawah. | Pembaca dapat menemukan tindakan melalui posisi, bentuk, dan warna. |
| Foto komoditas | Kartu memakai rasio 4:3 dengan titik potong pada bentuk olahan. Detail boleh memakai gambar utuh. Untuk loin, tampilkan sisi potong. Untuk udang, pertahankan ciri kulit dan ekor. | Pembeli bisa membedakan produk yang serupa namanya. |
| Banner ekspor | Di materi pemasaran, pisahkan judul dan foto ke dua bidang saat gambar terlalu ramai. Dalam katalog, dahulukan pencarian dan hasil. | Pembeli yang sudah tahu kebutuhan bisa langsung bekerja. |

Gunakan gambar katalog dari `apps/web/public/images/products`. Caption foto yang mewakili jenis barang berbunyi “Foto contoh produk”. Istilah “foto lot” memerlukan kaitan dengan lot aktual. Alt text menerangkan bentuk yang membantu identifikasi. Gambar dekoratif di sebelah teks yang sudah setara memakai alt kosong.

## Fondasi

| Peran warna | Terang | Gelap | Pemakaian |
| --- | --- | --- | --- |
| Latar / teks utama | #FFFFFF / #102741 | #0D1925 / #EDF5F7 | Kanvas dan teks yang menentukan keputusan |
| Aksi utama / label | #086C72 / #FFFFFF | #71D6D1 / #09282D | Satu tindakan utama per konteks |
| Latar redup / teks pendamping | #F1F5F6 / #4A606C | #213341 / #B4C6CC | Satuan, sumber, waktu pembaruan |
| Sorotan pilihan / teks | #DCF2EF / #104E52 | #194347 / #B9F1EA | Opsi terpilih dan sorotan menu |

Tema terang mengikuti poster. Tema gelap mempertahankan peran warna dengan kontras terbalik. Pada gambar komoditas pertahankan warna asli. Hijau menandai proses selesai, amber menandai tindakan tertunda, merah menandai kesalahan atau aksi destruktif. Sertakan label yang menyebut keadaan, misalnya “Perlu pemeriksaan”. Nilai lengkap kedua tema ada di [tokens.css](docs/design/tokens.css).

| Gaya huruf web | Ukuran / tinggi baris | Bobot | Contoh |
| --- | --- | --- | --- |
| Display | 36/40 mobile, 56/60 desktop | 750–800 | Judul halaman pemasaran |
| Judul halaman | 28/36 mobile, 36/44 desktop | 700 | Katalog produk |
| Judul bagian | 20/28 | 650–700 | Stok per gudang |
| Nama produk | 18/24 | 600 | Udang vaname kupas |
| Isi / masukan | 16/24 | 400 | Spesifikasi dan isian volume |
| Label / data tabel | 14/20 | 500–600 | Nama kolom, tombol, kuantitas |
| Keterangan | 13/18 | 400 | Sumber foto atau waktu pembaruan |

Pertahankan Inter yang digunakan kedua aplikasi untuk menghindari perubahan lebar kolom dan pemenggalan nama. Gunakan ukuran relatif dalam rem dan bobot terdekat yang tersedia. Nilai harga, berat, suhu, dan waktu memakai angka tabular. Ratakan angka ke kanan pada tabel. Tampilkan mata uang dan satuan bersama nilai, misalnya format Indonesia “Rp …/kg”. Pertahankan presisi dari data sumber. Harga kosong ditulis “Harga perlu dikonfirmasi”, stok nol ditulis “Stok habis”.

| Token ukuran | Nilai | Keputusan penggunaan |
| --- | --- | --- |
| Jarak | 4, 8, 12, 16, 24, 32, 48, 64 px | 4 antara label dan nilai, 8 antarkontrol terkait, 16 isi kartu, 24 antarkelompok, 32–64 antarbagian |
| Sudut | 4 / 8 / 12 px | Label status / tombol dan input / foto dan panel |
| Bidang sentuh | Minimal 44 × 44 CSS px di web sentuh, 44 × 44 pt di iOS | Termasuk tombol ikon, hapus filter dan tutup sheet |
| Elevasi | Garis 1 px pada bidang sejajar, bayangan overlay untuk menu atau dialog | Perbedaan kedalaman menunjukkan lapisan yang sedang aktif |
| Gerak | 120 ms umpan balik, 200 ms buka panel | Perubahan warna saat ditekan, transisi pendek saat konteks berpindah. Reduce Motion meniadakan gerak spasial. |

## Pola layar dan alur kerja

**Katalog dan detail.** Urutan katalog ialah judul, pencarian, filter, lalu hasil. Foto, nama, bentuk olahan, dan satuan memiliki posisi yang konsisten di setiap kartu. Seluruh judul menjadi tautan detail. Pada detail, dekatkan satuan dan ketersediaan dengan “Minta penawaran”. Beri keterangan “Melalui WhatsApp”. Membuka percakapan tetap menyisakan posisi pengguna di katalog. Pesan “Penawaran terkirim” hanya layak setelah sistem menerima konfirmasi pengiriman.

**Inventori dan RFQ admin.** Letakkan pencarian lot dan pilihan gudang sebelum tabel. Posisikan komoditas dan kode lot di kiri, jumlah dan satuan di kanan, status pemeriksaan di dekat tindakan baris. Di ponsel, gunakan baris bertingkat dengan jumlah dan status tetap terlihat. Detail lot menampung pemasok, gudang, dan rincian lanjutan. Data contoh pada halaman inventori perlu label “Data contoh” saat digunakan dalam presentasi.

**Pengiriman pada rancangan aplikasi.** Tampilkan tahap terkini, lokasi dan waktu kejadian terakhir terlebih dahulu, kemudian riwayat dalam daftar berurutan. Lingkaran bertanda centang menunjukkan selesai, lingkaran berisi menunjukkan tahap aktif, lingkaran kosong menunjukkan tahap mendatang. Setiap titik memiliki teks. Pada layar sempit gunakan daftar vertikal. Jika pelacakan belum tersedia, tampilkan “Belum ada pembaruan pengiriman”. Hanya tampilkan berita pasar bila tersedia judul, sumber, tanggal, serta tujuan baca.

**Navigasi dan iOS.** Tab bawah cocok untuk tujuan setara yang sudah tersedia. Pertahankan posisi gulir tiap tab. Detail produk dibuka satu tingkat lebih dalam. Filter singkat dibuka sebagai sheet dengan “Terapkan” dan “Batal”. Batal mengembalikan filter sebelumnya. Setelah kembali dari detail, pulihkan kueri, filter, dan posisi. Di aplikasi native, pakai judul navigator, gaya Body dan Headline sistem, Dynamic Type, simbol sistem serta safe-area perangkat. Di web, tambahkan inset bawah pada bilah tetap dan ruang gulir agar baris terakhir dapat dijangkau. Pastikan keyboard layar tidak menutup input aktif.

| Lebar web | Susunan |
| --- | --- |
| Di bawah 640 px | Gutter 16 px. Detail satu kolom. Katalog satu kolom jika dua kartu tidak dapat memuat nama dan satuan. Filter dalam sheet. |
| 640–1023 px | Gutter 24 px, katalog 2–3 kolom mengikuti lebar kartu minimal 224 px. Detail foto dan spesifikasi berdampingan saat cukup ruang. |
| Mulai 1024 px | Gutter 32 px, konten maksimal 1280 px. Katalog 3–4 kolom, filter yang sering dipakai terlihat. Tabel admin memakai lebar tersedia. |

## Keadaan dan bahasa antarmuka

| Keadaan | Isi yang terlihat | Langkah pengguna |
| --- | --- | --- |
| Memuat pertama kali | Skeleton mengikuti ukuran foto dan dua baris teks. Region hasil memakai aria-busy. | Pencarian tetap dapat diakses |
| Filter tanpa hasil | “Tidak ada produk yang cocok dengan filter ini.” | Hapus filter |
| Katalog kosong | “Belum ada produk di katalog.” | Kembali ke beranda |
| Pembaruan gagal | Pertahankan hasil sebelumnya dan tampilkan waktu pembaruan bila diketahui. | Coba lagi |
| Data parsial | Foto hilang memakai bidang netral. Kuantitas yang belum diketahui ditulis “Menunggu konfirmasi”. | Lihat detail yang tersedia |
| Form salah | Sebut kolom dan koreksinya, misalnya “Masukkan volume lebih dari 0 kg.” | Fokus ke kolom bermasalah, pertahankan isian lain |
| Menyimpan / selesai | Kunci pengiriman ganda saat proses berlangsung. Tampilkan hasil dan identitas lot yang terpengaruh setelah konfirmasi. | Kembali ke daftar atau buka lot |

Gunakan bahasa Indonesia dengan kata kerja yang sesuai hasil tindakan. “Lihat produk” membuka detail, “Terapkan filter” memperbarui daftar, “Minta penawaran” memulai percakapan. Kode lot dapat disalin utuh. Waktu kejadian mencantumkan zona bila melibatkan gudang berbeda.

## Kriteria penerimaan

1. Pada lebar 320, 390, 768 dan 1280 px, coba nama produk panjang, stok nol, harga kosong dan filter tanpa hasil. Periksa pembesaran teks 200% dan reflow tanpa gulir horizontal halaman.
2. Jalankan katalog → detail → kembali serta inventori → filter → batal dengan keyboard. Periksa urutan fokus, Escape, fokus kembali ke pemicu, dan penanda fokus 3 px dengan offset 2 px.
3. Di kedua tema, cek teks normal minimal 4,5:1, teks besar minimal 3:1, indikator fokus dan batas kontrol esensial minimal 3:1 terhadap sekitarnya. Uji foto dan overlay pada ukuran sebenarnya. [WCAG 2.2, kontras teks](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)
4. Pada perangkat iOS, uji VoiceOver, Dynamic Type besar, Reduce Motion, safe area, keyboard dan gestur kembali. Rekam alur filter serta detail untuk memeriksa lompatan posisi, fokus yang hilang, atau kilatan tema. Ini adalah kriteria pengujian untuk implementasi.
