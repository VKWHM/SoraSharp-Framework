/** @type {(tailwindConfig: object) => object} */
const withMT = require("@material-tailwind/react/utils/withMT")
// @ts-ignore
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
        'd-primary': '#112D4E',
        'd-secondary': '#1B262C',
        'd-tertiary': '#BDBEBF',
        'd-quaternary': '#3F4E4F',
        'd-quinary': '#BBE1FA',
      }
    },
  },
  plugins: [],
});
