/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
        display: ['Orbitron', 'sans-serif'], // Tech/Sci-fi header font
      },
      colors: {
        plasma: {
          bg: '#0A0A0A',
          card: '#111111',
          border: '#333333',
          text: '#E0E0E0',
          muted: '#888888',
          accent: '#00FF9D', // Neon Green
          danger: '#FF2A6D', // Neon Red
        }
      },
      borderRadius: {
        'none': '0',
        'sm': '2px',
        DEFAULT: '4px',
        'md': '6px',
        'lg': '8px',
        'xl': '12px', // Max radius for "angular" look
      },
      animation: {
        'pulse-fast': 'pulse 1.5s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'glow': 'glow 3s ease-in-out infinite alternate',
      },
      keyframes: {
        glow: {
          '0%': { boxShadow: '0 0 5px rgba(0, 255, 157, 0.2)', filter: 'brightness(1)' },
          '100%': { boxShadow: '0 0 20px rgba(0, 255, 157, 0.4)', filter: 'brightness(1.2)' },
        },
      }
    },
  },
  plugins: [],
};