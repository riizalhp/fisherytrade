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
          500: '#0A7B82',
          600: '#086C72', // CTA Utama (DESIGN.md)
          700: '#06575C',
          800: '#044347',
          900: '#102050', // Sidebar & Header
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

export default config;
