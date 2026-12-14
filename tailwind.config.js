/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'Segoe UI', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        ink: {
          950: '#05080f',
          900: '#070b14',
          800: '#0b1322',
          700: '#0e1524',
          600: '#121c2f',
          500: '#1a2740',
        },
        edge: {
          DEFAULT: '#1e2a41',
          soft: '#27354f',
        },
        brass: {
          50: '#fdf6e7',
          100: '#faebc8',
          200: '#f6d894',
          300: '#f5c565',
          400: '#f5b83d',
          500: '#e8a020',
          600: '#c47f12',
        },
        mint: {
          400: '#3ddc97',
          500: '#22c27e',
        },
        coral: {
          400: '#ff6b6b',
          500: '#e64d4d',
        },
        sky: {
          400: '#6cb6ff',
          500: '#3f97ea',
        },
        lilac: {
          400: '#b794f6',
        },
      },
      boxShadow: {
        soft: '0 1px 2px rgba(2, 6, 23, 0.5), 0 18px 40px -22px rgba(0, 0, 0, 0.9)',
        lift: '0 16px 38px -18px rgba(245, 184, 61, 0.35)',
      },
      keyframes: {
        pop: {
          '0%': { transform: 'scale(0.94)', opacity: '0' },
          '70%': { transform: 'scale(1.02)', opacity: '1' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
        shake: {
          '0%, 100%': { transform: 'translateX(0)' },
          '25%': { transform: 'translateX(-5px)' },
          '75%': { transform: 'translateX(5px)' },
        },
      },
      animation: {
        pop: 'pop 200ms ease-out',
        shake: 'shake 240ms ease-in-out',
      },
    },
  },
  plugins: [],
}
