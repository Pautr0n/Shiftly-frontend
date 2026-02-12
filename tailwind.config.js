/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        primary: "#3b82f6",
        sidebar: "#1e3a8a", // Dark blue
        background: "#f5f5f5", // Very light gray
        text: "#111827",
        accent: "#40e0d0", // Light green/turquoise
        "menu-active": "#40e0d0", // Light green/turquoise for active menu
        "header-bg": "#f9fafb" // White/light gray for header
      },
      fontFamily: {
        sans: ['Inter', 'Roboto', 'sans-serif'],
      },
    }
  }
};
