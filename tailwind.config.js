/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#effaf7',
          100: '#d7f3ec',
          200: '#b1e6da',
          500: '#168775',
          600: '#126e60',
          700: '#0f5d51',
          800: '#0d4b42',
        },
      },
      boxShadow: {
        card: '0 2px 12px rgba(15, 23, 42, 0.06)',
        nav: '0 6px 24px rgba(15, 23, 42, 0.12)',
      },
    },
  },
  plugins: [],
};
