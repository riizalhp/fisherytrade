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
          500: '#108090',
          600: '#107080', // Utama / CTA Utama
          700: '#106080',
          800: '#104060',
          900: '#102050', // Header, Teks Brand, Footer
          950: '#002040',
        },
      },
      // Satu radius untuk seluruh antarmuka: sudut 10px.
      // rounded-full tetap dipakai untuk avatar, pill, dan titik status.
      borderRadius: {
        xs: '10px',
        sm: '10px',
        DEFAULT: '10px',
        md: '10px',
        lg: '10px',
        xl: '10px',
        '2xl': '10px',
        '3xl': '10px',
      },
    },
  },
  plugins: [],
};
