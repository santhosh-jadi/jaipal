/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        cream: {
          50: '#FFFDF9',
          100: '#FFF8EE',
          200: '#FCEFD9',
          300: '#F5DFBD',
        },
        cocoa: {
          600: '#7C4321',
          700: '#5C3016',
          800: '#452310',
          900: '#31180B',
        },
        saffron: {
          400: '#FF9838',
          500: '#F37021',
          600: '#D9580E',
        },
        gold: {
          300: '#F6D57A',
          400: '#E9B949',
          500: '#D49A24',
          600: '#B07D16',
        },
      },
      fontFamily: {
        display: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        warm: '0 12px 32px -12px rgba(69, 35, 16, 0.16)',
        card: '0 6px 20px -6px rgba(69, 35, 16, 0.10)',
        glow: '0 10px 28px -8px rgba(243, 112, 33, 0.35)',
      },
    },
  },
  plugins: [],
};
