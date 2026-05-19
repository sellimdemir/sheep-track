import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        cream: '#f4f1ea',
        moss: { DEFAULT: '#4a6b3a', soft: '#e6ede0' },
        clay: { DEFAULT: '#c8102e', soft: '#fce4e7' },
        amber: { DEFAULT: '#c98a1f', soft: '#fbf0d9' },
        ink: { 1: '#1c1c1a', 2: '#4a4a44', 3: '#8a8a82', 4: '#c8c5bd' },
        line: '#e8e3d8'
      },
      fontFamily: {
        display: ['Fraunces', 'Georgia', 'serif'],
        body: ['Manrope', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace']
      }
    }
  },
  plugins: []
};

export default config;
