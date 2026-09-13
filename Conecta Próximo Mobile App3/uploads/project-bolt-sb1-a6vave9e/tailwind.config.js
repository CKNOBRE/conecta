/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'system-ui', 'sans-serif'],
        display: ['Space Grotesk', 'Plus Jakarta Sans', 'system-ui', 'sans-serif'],
      },
      colors: {
        gray: {
          50: '#171B17',
          100: '#1C201C',
          200: '#202220',
          300: '#2A2E2A',
          400: '#5A5F5A',
          500: '#7A7F7A',
          600: '#8A8F8A',
          700: '#AEB3AE',
          800: '#DCE0DC',
          900: '#F2F5F2',
        },
        coral: {
          50: '#1B2417',
          100: '#22301C',
          200: '#2F4526',
          300: '#4A6B37',
          400: '#6E9950',
          500: '#8CF06A',
          600: '#79D858',
          700: '#5FB742',
          800: '#122408',
          900: '#0D1A06',
        },
        teal: {
          50: '#132018',
          100: '#18291F',
          200: '#22402E',
          300: '#2E5E42',
          400: '#3E8A5E',
          500: '#4FD48A',
          600: '#3FB874',
          700: '#0F2417',
          800: '#0A1A10',
          900: '#051009',
        },
        amber: {
          50: '#FFFAEB',
          100: '#FFF1C6',
          200: '#FFE388',
          300: '#FFD24D',
          400: '#FFBE1A',
          500: '#F0A800',
          600: '#C78500',
          700: '#9E6700',
          800: '#7A4F00',
          900: '#5C3C00',
        },
      },
      boxShadow: {
        'card': '0 2px 12px rgba(0,0,0,0.35)',
        'card-lg': '0 8px 30px rgba(0,0,0,0.45)',
        'soft': '0 1px 3px rgba(0,0,0,0.3)',
        'lift': '0 0 0 rgba(0,0,0,0)',
      },
      borderRadius: {
        'xl': '0.875rem',
        '2xl': '1.25rem',
        '3xl': '1.75rem',
      },
      animation: {
        'fade-in': 'fadeIn 0.3s ease-out',
        'slide-up': 'slideUp 0.35s cubic-bezier(0.16, 1, 0.3, 1)',
        'slide-in-right': 'slideInRight 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
        'scale-in': 'scaleIn 0.2s ease-out',
        'shimmer': 'shimmer 2s linear infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        slideInRight: {
          '0%': { opacity: '0', transform: 'translateX(20px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        scaleIn: {
          '0%': { opacity: '0', transform: 'scale(0.95)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
    },
  },
  plugins: [],
};
