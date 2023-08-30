/** @type {(tailwindConfig: object) => object} */
const withMT = require("@material-tailwind/react/utils/withMT")
export default withMT({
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
    fontFamily: {
      sans: ['Graphik', 'sans-serif'],
      serif: ['Merriweather', 'serif'],
    },
    extend: {
      dropShadow: {
        '3xl': "rgb(55, 55, 55) 0px 2px 8px 0px",
      },
      colors: {
        // Main Colors
        'white': '#f5f1f1',
        'primary': '#0093FF',
        'secondary': '#fde68a',
        'tertiary': '#f7f7f7',
        'quinary': '#18bbc9',
        'd-primary': '#1fba7b',
        'd-secondary': '#212226',
        'd-tertiary': '#BDBEBF',
        'd-quaternary': '#4A4F59',
        'd-quinary': '#0af795',
      }
    },
  },
  plugins: [],
});
