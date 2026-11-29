import type { Config } from 'tailwindcss';

const config: Config = {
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
        ocean: {
          50: '#EEF7F8',
          100: '#D6EDEE',
          200: '#AEDDE0',
          300: '#7CC6CB',
          400: '#45A8B1',
          500: '#108090',
          600: '#107080', // CTA Utama
          700: '#106080',
          800: '#104060',
          900: '#102050', // Sidebar & Header
          950: '#002040',
        },
      },
      // Satu radius untuk seluruh dashboard: sudut 10px.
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

export default config;
