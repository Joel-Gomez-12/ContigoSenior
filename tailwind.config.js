/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,jsx,ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        navy:     '#233852',
        navyDark: '#1a2c40',
        gold:     '#c6a24e',
        cream:    '#ebe3d5',
        creamCard:'#f4eee3',
        ink:      '#2a2c30',
        inkSoft:  '#6f7278',
      },
      fontFamily: {
        serif: ['Playfair Display', 'serif'],
        sans:  ['Inter', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
