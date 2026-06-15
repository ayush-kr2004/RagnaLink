/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        glass: {
          light: 'rgba(255, 255, 255, 0.45)',
          dark: 'rgba(15, 23, 42, 0.45)'
        },
        borderGlass: {
          light: 'rgba(255, 255, 255, 0.25)',
          dark: 'rgba(255, 255, 255, 0.08)'
        },
        primary: {
          DEFAULT: '#6366f1', // Indigo
          hover: '#4f46e5',
          glow: 'rgba(99, 102, 241, 0.15)'
        },
        accent: {
          violet: '#8b5cf6',
          emerald: '#10b981',
          rose: '#f43f5e',
          amber: '#f59e0b',
          blue: '#3b82f6'
        }
      },
      backdropBlur: {
        xs: '2px',
        md: '12px',
        xl: '24px'
      },
      boxShadow: {
        'glass-light': '0 8px 32px 0 rgba(31, 38, 135, 0.06)',
        'glass-dark': '0 8px 32px 0 rgba(0, 0, 0, 0.37)'
      }
    },
  },
  plugins: [],
}
