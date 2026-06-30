/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{html,ts}",
  ],
  theme: {
    extend: {
      fontFamily: {
        'pixel': ['"pixelatedElegance"', 'cursive'],
        'sans': ['Inter', 'sans-serif'],
      },
      colors: {
        'unina-red': '#E3002B',
        'unina-gold': '#F1B434',
        'arcade-blue': '#4F46E5',
        'arcade-green': '#10B981'
      }
    },
  },
  plugins: [],
}