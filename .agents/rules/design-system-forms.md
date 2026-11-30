<EXTREMELY_IMPORTANT>
# FisheryTrade Design System — Aturan Ketat Komponen Form

Aturan ini **SELALU AKTIF** untuk seluruh pekerjaan UI dan form di `apps/admin` dan `apps/web`.

## Larangan Mutlak (Zero Default HTML Controls)

1. **DILARANG** memakai elemen HTML mentah di JSX/TSX form:
   - ❌ `<select>` native browser (memunculkan popup OS default yang tidak konsisten)
   - ❌ `<textarea>` native browser (memunculkan resize grip default & border tidak seragam)
   - ❌ `<input type="checkbox">` native browser
   - ❌ `<input>` teks mentah tanpa komponen `Input` dari `@fisherytrade/ui`
2. **WAJIB** mengimpor dan menggunakan komponen resmi dari `@fisherytrade/ui`:
   - Dropdown: `Select`, `SelectTrigger`, `SelectValue`, `SelectContent`, `SelectItem` (berbasis `@radix-ui/react-select`)
   - Multiline text: `Textarea` (`resize-none` default, radius `8px` / `rounded-md`, focus ring Ocean Teal)
   - Text / number input: `Input`
   - Checkbox: `Checkbox` (berbasis `@radix-ui/react-checkbox`)
   - Label: `Label`

## Aturan Perataan Grid Form

- Setiap kolom dalam satu baris grid multi-kolom (`grid-cols-1 sm:grid-cols-2`) **WAJIB** menggunakan wrapper label dengan tinggi seragam (`flex items-center justify-between gap-2 h-5`) dan `items-start` pada grid agar semua input/dropdown sejajar secara horizontal meskipun salah satu kolom memiliki tombol aksi kecil di sebelah label (mis. `Saran Otomatis`).

## Penegakan Otomatis (Automated Enforcement)

- Jalankan `pnpm check:forms` setelah membuat atau mengubah file form apa pun.
- Script `scripts/check-design-system-forms.mjs` otomatis memblokir penambahan `<select>`, `<textarea>`, atau `<input type="checkbox">` mentah pada file baru maupun file yang sudah bersih, serta berjalan di `pnpm lint` dan CI (`.github/workflows/ci.yml`).
- Saat menyentuh file lama yang masih tercantum di `LEGACY_BASELINE`, migrasikan kontrol form-nya ke `@fisherytrade/ui` dan hapus file tersebut dari `LEGACY_BASELINE`.
</EXTREMELY_IMPORTANT>
