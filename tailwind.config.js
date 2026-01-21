/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        bee: {
          yellow: '#FFD700',
          black: '#1A1A1A',
          dark: '#000000',
          white: '#FFFFFF',
        }
      }
    },
  },
  plugins: [],
}