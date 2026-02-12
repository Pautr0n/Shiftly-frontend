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
        "header-bg": "#f9fafb", // White/light gray for header
        // Semantic action colors - use these instead of hardcoded blue/red/green
        "action-edit": {
          DEFAULT: "#2563eb", // blue-600
          hover: "#1e40af", // blue-800
        },
        "action-delete": {
          DEFAULT: "#dc2626", // red-600
          hover: "#991b1b", // red-800
        },
        "action-assign": {
          DEFAULT: "#16a34a", // green-600
          hover: "#166534", // green-800
        },
        "action-reset": {
          DEFAULT: "#9333ea", // purple-600
          hover: "#6b21a8", // purple-800
        },
        "nav-inactive": {
          DEFAULT: "#d1d5db", // gray-300
          hover: "#1e40af", // blue-800
        },
      },
      fontFamily: {
        sans: ['Inter', 'Roboto', 'sans-serif'],
      },
    }
  }
};
