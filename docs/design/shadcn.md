# Penerapan shadcn/ui pada Fishery Trade

[Pedoman utama](../../DESIGN.md) menetapkan peran setiap warna dan perilaku layar. [tokens.css](tokens.css) menyimpan nilai terang dan gelap sebagai kanal HSL. [tailwind-theme.cjs](tailwind-theme.cjs) menghubungkan nama peran dengan utility Tailwind 3, termasuk modifier opacity. Ketiga berkas ini mendokumentasikan target adopsi. Preview lama di root masih mendokumentasikan palet Aruna.

## Sambungan ke aplikasi

Kedua aplikasi memakai Tailwind 3.4. Saat mengadopsi tema, impor CSS satu kali pada layout global masing-masing aplikasi. Dari `apps/web/src/layouts` atau `apps/admin/src/app`, jalur import ialah `../../../../docs/design/tokens.css`. Pasang kelas `dark` pada elemen html untuk tema gelap. Tetapkan pilihan tema sebelum render pertama. Ikuti preferensi sistem sampai pengguna memilih sendiri.

Pada konfigurasi Tailwind di root tiap aplikasi, impor extension dan gabungkan dengan tema lokal. Tempatkan extension semantik terakhir agar fallback warna lama tidak menimpa alias baru.

```js
import fishery from '../../docs/design/tailwind-theme.cjs'

// Bagian konfigurasi Tailwind yang berkaitan dengan tema.
export default {
  darkMode: 'class',
  theme: {
    extend: {
      colors: { ...fishery.colors },
      borderRadius: { ...fishery.borderRadius },
    },
  },
}
```

Gabungkan properti contoh dengan `content`, plugin, font, spacing dan warna lokal yang sudah ada. Saat memakai generator shadcn/ui, pilih CSS variables dan arahkan `tailwind.css` ke `src/styles/global.css` pada web atau `src/styles/globals.css` pada admin. Periksa alias impor aplikasi sebelum menambahkan komponen. Format kanal di token memerlukan pembungkus `hsl(var(--primary))` jika digunakan langsung dalam CSS. [Dokumentasi theming shadcn/ui](https://v3.shadcn.com/docs/theming)

| Komponen | Kontrak Fishery Trade |
| --- | --- |
| Button / tautan aksi | Default memakai primary dan primary-foreground, hover memakai primary-hover, saat ditekan primary-pressed. Secondary untuk batal, ghost untuk aksi baris, destructive untuk konfirmasi hapus. Link WhatsApp tetap elemen a. |
| Input / Label / Select / Textarea / Checkbox | Wajib memakai komponen resmi `@fisherytrade/ui` (`Input`, `Label`, `Select`, `Textarea`, `Checkbox`). Dilarang memakai `<select>`, `<textarea>`, atau `<input type="checkbox">` HTML default di form `apps/admin` maupun `apps/web`. Perimeter `border-slate-200`, fokus ring `--ocean-600`, label terlihat dengan tinggi baris seragam (`h-5`), bantuan terkait melalui `aria-describedby`. Kesalahan memakai `aria-invalid` dan teks spesifik. |
| Card / AspectRatio | Foto 4:3 untuk membandingkan komoditas. Gunakan card dan card-foreground. Tautkan nama produk. Hindari tombol bersarang dalam tautan kartu. |
| Badge / Alert | Pasangkan success, warning, info atau destructive dengan foreground masing-masing. Badge menjawab “apa statusnya”. Alert menerangkan dampak dan langkah perbaikan. |
| Table | Header memakai scope dan caption yang menerangkan dataset. Beri aria-sort pada kolom aktif yang dapat diurutkan. Tampilkan satuan di header atau bersama nilai. |
| Sheet / Dialog | Filter singkat dalam Sheet, konfirmasi tindakan penting dalam AlertDialog. Sertakan judul, tombol tutup berlabel, jebakan fokus, Escape dan pemulihan fokus. |
| Skeleton / status | Sisakan ukuran final, sembunyikan skeleton dari pembaca layar. Region status mengumumkan hasil sekali setelah pemuatan. |
| Tabs / navigasi | Tabs untuk panel dalam halaman. Gunakan tautan dan aria-current untuk perpindahan rute. Pertahankan filter saat kembali. |

```astro
<!-- Pada detail produk yang sudah menyediakan quoteUrl. -->
<a href={quoteUrl} target="_blank" rel="noopener noreferrer"
   class="inline-flex min-h-11 items-center justify-center rounded-md
          bg-primary px-4 font-semibold text-primary-foreground
          hover:bg-primary-hover active:bg-primary-pressed
          focus-visible:outline focus-visible:outline-[3px]
          focus-visible:outline-offset-2 focus-visible:outline-ring">
  Minta penawaran melalui WhatsApp
</a>
```

## Urutan adopsi

1. Terapkan pasangan background/foreground ke body pada stylesheet global. Kedua aplikasi saat ini juga menetapkan warna body sendiri. Periksa warna terhitung setelah import.
2. Migrasikan detail produk sebagai satu alur, termasuk bilah aksi bawah. Ganti CTA coral dengan primary, judul aruna/navy dengan foreground dan teks pendamping dengan muted-foreground.
3. Migrasikan katalog dan form admin per komponen. Gunakan border untuk pemisah dan input untuk batas kontrol yang harus terlihat. Untuk fokus, gunakan ring penuh pada latar kanvas. Periksa hasil akhir jika komponen bawaan memakai opacity.
4. Di Astro, gunakan HTML biasa untuk tautan. Hydrate komponen React yang memerlukan interaksi seperti Sheet. Di Next.js, tempatkan interaksi dialog pada komponen klien. Uji navigasi normal di kedua aplikasi sebelum melanjutkan migrasi.
