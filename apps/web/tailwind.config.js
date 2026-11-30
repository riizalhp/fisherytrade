/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './src/**/*.{js,ts,jsx,tsx}',
    '../../packages/ui/src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        display: ['var(--font-sans)', 'var(--font-inter)', 'Inter', '-apple-system', 'sans-serif'],
        sans: ['var(--font-sans)', 'var(--font-inter)', 'Inter', '-apple-system', 'sans-serif'],
      },
      colors: {
        // Peran warna dari DESIGN.md (tema terang).
        brand: {
          navy: '#102741', // teks utama, bidang hero
          deep: '#0D1F35', // gelombang di bawah hero
          teal: '#086C72', // aksi utama di bidang terang
          aqua: '#71D6D1', // aksi utama di bidang gelap
          ink: '#09282D', // label di atas aqua
          tint: '#DCF2EF', // sorotan
          tintText: '#104E52',
          muted: '#F1F5F6', // latar redup
          mutedText: '#4A606C',
          mist: '#B4C6CC', // teks pendamping di bidang gelap
        },
        ocean: {
          50: '#EEF7F8',
          100: '#D6EDEE',
          200: '#AEDDE0',
          300: '#7CC6CB',
          400: '#45A8B1',
          500: '#0A7B82',
          600: '#086C72', // Utama / CTA Utama (DESIGN.md)
          700: '#06575C',
          800: '#044347',
          900: '#102050', // Header, Teks Brand, Footer
          950: '#002040',
        },
      },
      // Skala radius DESIGN.md: 4px badge, 8px tombol/input, 12px panel/kartu.
      borderRadius: {
        xs: '4px',
        sm: '4px',
        DEFAULT: '8px',
        md: '8px',
        lg: '12px',
        xl: '12px',
        '2xl': '12px',
        '3xl': '12px',
      },
    },
  },
  plugins: [],
};
