/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: 'rgb(var(--c-primary) / <alpha-value>)',
          container: 'rgb(var(--c-primary-container) / <alpha-value>)',
          hover: 'rgb(var(--c-primary-hover) / <alpha-value>)',
          soft: 'rgb(var(--c-primary-soft) / <alpha-value>)',
        },
        secondary: {
          DEFAULT: 'rgb(var(--c-secondary) / <alpha-value>)',
          container: 'rgb(var(--c-accent) / <alpha-value>)',
          soft: 'rgb(var(--c-secondary-soft) / <alpha-value>)',
        },
        accent: 'rgb(var(--c-accent) / <alpha-value>)',
        success: {
          DEFAULT: '#166534',
          bg: '#DCFCE7',
          ink: '#14532D',
        },
        canvas: 'rgb(var(--c-canvas) / <alpha-value>)',
        surface: {
          lowest: '#FFFFFF',
          low: '#F5F3EF',
          DEFAULT: '#EFEEEA',
          high: '#EAE8E4',
          variant: '#FEDBD3',
        },
        ink: {
          DEFAULT: '#1B1C1A',
          muted: '#59413C',
          subtle: '#7B6762',
        },
        outline: {
          DEFAULT: '#8D716A',
          variant: '#E1BFB7',
          soft: '#EAE3DC',
        },
        heritage: {
          950: '#1D1714',
          900: '#2A1D18',
          800: '#3D271F',
          muted: '#C8B8B0',
        },
      },
      fontFamily: {
        display: ['Manrope', 'sans-serif'],
        body: ['"Plus Jakarta Sans"', 'sans-serif'],
        mono: ['"Space Mono"', 'monospace'],
      },
      borderRadius: {
        sm: '4px',
        DEFAULT: '6px',
        md: '8px',
        lg: '12px',
        xl: '16px',
      },
      boxShadow: {
        card: '0 2px 10px rgba(27, 28, 26, 0.03)',
        hover: '0 8px 24px rgba(27, 28, 26, 0.08)',
        admin: '0 6px 20px rgba(27, 28, 26, 0.06)',
      },
    },
  },
  plugins: [],
};
