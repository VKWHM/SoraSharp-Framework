/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: "class",
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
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
