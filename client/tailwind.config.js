/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        rgukt: {
          navy: '#0B192C',
          dark: '#1E3E62',
          primary: '#000000',
          blue: '#1e40af',
          sky: '#38bdf8',
          accent: '#F16821', // subtle accent
          muted: '#64748b',
          surface: '#f8fafc',
          border: '#e2e8f0',
        }
      }
    },
  },
  plugins: [],
}

