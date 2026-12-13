/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: { DEFAULT: '#111827', 800: '#1F2937', 700: '#374151' },
        // Accessible brand orange (Tailwind orange-700/800). Meets WCAG AA 4.5:1 for white text on it
        // and for orange text on white / brand-50. `light` is the original orange-500, used only on the
        // dark navy panels, where the darker shade would have too little contrast.
        brand: {
          DEFAULT: '#C2410C',
          hover: '#9A3412',
          light: '#F97316',
          50: '#FFF7ED',
          100: '#FFEDD5',
          200: '#FED7AA',
        },
        surface: '#F8FAFC',
        line: '#E2E8F0',
        ink: '#111827',
        muted: '#64748B',
        success: { DEFAULT: '#15803D', 50: '#F0FDF4' }, // green-700: 4.5:1+ as text on white
        warning: { DEFAULT: '#F59E0B', 50: '#FFFBEB' },
        danger: { DEFAULT: '#B91C1C', 50: '#FEF2F2', hover: '#991B1B' }, // red-700: 4.5:1+ on white and on danger-50
      },
      fontFamily: {
        sans: ['"Inter Variable"', 'Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px 0 rgb(15 23 42 / 0.04), 0 1px 3px 0 rgb(15 23 42 / 0.06)',
        pop: '0 10px 30px -8px rgb(15 23 42 / 0.25)',
      },
      keyframes: {
        'fade-in': { from: { opacity: 0 }, to: { opacity: 1 } },
        'slide-up': {
          from: { opacity: 0, transform: 'translateY(8px)' },
          to: { opacity: 1, transform: 'translateY(0)' },
        },
        'slide-in': {
          from: { opacity: 0, transform: 'translateX(16px)' },
          to: { opacity: 1, transform: 'translateX(0)' },
        },
      },
      animation: {
        'fade-in': 'fade-in 150ms ease-out',
        'slide-up': 'slide-up 180ms ease-out',
        'slide-in': 'slide-in 200ms ease-out',
      },
    },
  },
  plugins: [],
};
