/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: "class",
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    container: {
      padding: {
        DEFAULT: "1rem",
        sm: '1rem',
        lg: '2rem',
        xl: '3rem',
        '2xl': '6rem',
      },
    },
    extend: {
      colors: {
        // Main Colors
        'primary': '#0093FF',
        'secondary': '#fde68a',
        'tertiary': '#f7f7f7',
        'd-primary': '#00ab5e',
        'd-secondary': '#002222',
        'd-tertiary': '#152733',
        'd-quaternary': '#003735',
      }
    },
  },
  plugins: [],
}
