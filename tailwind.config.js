/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}'],
  darkMode: 'class',
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      // Keep in sync with src/shared/theme.ts
      colors: {
        brand: { DEFAULT: '#1769AA', secondary: '#087DB5', teal: '#159B9D', soft: '#E8F3FA' },
        canvas: '#F7F8FA',
        ink: '#202124',
        muted: '#858B96',
        line: '#E8EBF0',
        success: '#36A852',
        warning: '#F5A623',
        danger: '#E74C3C',
        holiday: '#8E44AD',
      },
    },
  },
  plugins: [],
};
