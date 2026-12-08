import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        agri: {
          50: '#f1f8f3',
          100: '#dceee0',
          200: '#badcc3',
          300: '#8bc39b',
          400: '#56a36e',
          500: '#2f854d',
          600: '#1f6a3b',
          700: '#195530',
          800: '#154428',
          900: '#0d2b1a',
          950: '#071a0f',
        },
        harvest: {
          50: '#fefaf0',
          100: '#fdf2d6',
          200: '#fae2ad',
          300: '#f5cb75',
          400: '#efad40',
          500: '#e8921c',
          600: '#d17313',
          700: '#ad5612',
          800: '#8b4416',
          900: '#713915',
        },
        saffron: {
          400: '#fb923c',
          500: '#f97316',
          600: '#ea580c',
        },
      },
      fontFamily: {
        sans: ['var(--font-plus-jakarta)', 'system-ui', 'sans-serif'],
        display: ['var(--font-outfit)', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        glass: '0 8px 32px rgba(0, 0, 0, 0.24)',
        glow: '0 0 32px rgba(47, 133, 77, 0.25)',
      },
      animation: {
        marquee: 'marquee 32s linear infinite',
      },
      keyframes: {
        marquee: {
          '0%': { transform: 'translateX(0%)' },
          '100%': { transform: 'translateX(-50%)' },
        },
      },
    },
  },
  plugins: [],
};

export default config;
