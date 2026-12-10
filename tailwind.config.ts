import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Geist Variable"', 'Geist', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        canvas: '#FFFFFF',
        subtle: '#F7F7F7',
        ink: {
          DEFAULT: '#111111',
          secondary: '#737373',
          muted: '#BDBDBD',
        },
        line: {
          DEFAULT: '#E5E5E5',
          strong: '#111111',
        },
      },
      borderRadius: {
        card: '8px',
        control: '6px',
      },
      boxShadow: {
        none: 'none',
        subtle: '0 1px 2px 0 rgba(17, 17, 17, 0.04)',
      },
    },
  },
  plugins: [],
};

export default config;
