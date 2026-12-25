import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: [
    './src/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        canvas: 'var(--bg-canvas)',
        surface: 'var(--bg-surface)',
        elevated: 'var(--bg-elevated)',
        line: 'var(--border-subtle)',
        'line-strong': 'var(--border-strong)',
        ink: 'var(--text-primary)',
        'ink-secondary': 'var(--text-secondary)',
        'ink-muted': 'var(--text-muted)',
        ocean: 'var(--brand-ocean)',
        'ocean-soft': 'var(--brand-ocean-soft)',
        'brand-gold': 'var(--brand-gold)',
        'brand-gold-bg': 'var(--brand-gold-bg)',
        // Legacy palette aliases updated to match the official TALAGO identity
        navy: {
          950: '#0C1726',
          900: '#132238',
          800: '#1B2F4A',
          700: '#2A3B4F',
        },
        aqua: {
          400: '#4A9EC0',
          500: '#1E6B8C',
        },
        gold: {
          400: '#E8C15D',
          500: '#D4A942',
        },
        coral: {
          500: '#FF5B00',
        },
        'primary-coral': '#FF5B00',
        'secondary-forest': '#00473F',
        'neutral-canvas': 'var(--bg-canvas)',
        'neutral-light': 'var(--bg-surface)',
      },
      borderWidth: {
        '3': '3px',
      },
      keyframes: {
        scan: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(100%)' },
        },
      },
      animation: {
        scan: 'scan 2s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};

export default config;
