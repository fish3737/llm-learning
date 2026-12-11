/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'PingFang SC', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        obsidian: {
          950: '#06080d',
          900: '#0b0f17',
          850: '#101622',
          800: '#161e2e',
        },
      },
    },
  },
  plugins: [],
};
