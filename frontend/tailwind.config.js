/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        canvas: '#F4F3EF',
        surface: '#FFFFFF',
        inset: '#F7F6F2',
        ink: '#18181B',
        'ink-secondary': '#52525B',
        'ink-muted': '#8E8D86',
        border: '#E8E6DF',
        google: {
          blue: '#4285F4',
          yellow: '#FBBC05',
          sun: '#F6DC43',
          orange: '#F97316',
          red: '#EA4335',
          green: '#34A853',
        },
        brand: {
          indigo: '#5B5FEF',
        },
      },
      boxShadow: {
        card: '0 2px 14px rgba(24, 24, 27, 0.035), 0 1px 2px rgba(24, 24, 27, 0.02)',
        rail: '0 4px 20px rgba(24, 24, 27, 0.04)',
        pill: '0 4px 12px rgba(24, 24, 27, 0.14)',
      },
      borderRadius: {
        '3xl': '24px',
        '4xl': '28px',
      },
    },
  },
  plugins: [],
};
