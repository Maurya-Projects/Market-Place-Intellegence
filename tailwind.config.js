/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        atlassian: {
          blue: {
            DEFAULT: '#0052CC',
            hover: '#0747A6',
            light: '#DEEBFF',
            dark: '#172B4D',
          },
          neutral: {
            50: '#F4F5F7',
            100: '#EBECF0',
            200: '#DFE1E6',
            300: '#C1C7D0',
            400: '#A5ADBA',
            500: '#7A869A',
            600: '#5E6C84',
            700: '#42526E',
            800: '#253858',
            900: '#172B4D',
          },
          green: {
            DEFAULT: '#00875A',
            light: '#E3FCEF',
            dark: '#006644',
          },
          amber: {
            DEFAULT: '#FF991F',
            light: '#FFF0B3',
            dark: '#DE350B',
          },
          red: {
            DEFAULT: '#DE350B',
            light: '#FFEBE6',
            dark: '#BF2600',
          },
        },
      },
      fontFamily: {
        sans: [
          'var(--font-sans)',
          'IBM Plex Sans',
          'ui-sans-serif',
          'system-ui',
          'sans-serif',
        ],
      },
      boxShadow: {
        float: '0 8px 24px rgba(9, 30, 66, 0.12), 0 0 1px rgba(9, 30, 66, 0.18)',
      },
    },
  },
  plugins: [],
};

