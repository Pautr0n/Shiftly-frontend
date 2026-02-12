/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        primary: "#0D6EFD", // Royal blue for primary buttons
        sidebar: "#1A2B42", // Dark navy blue for sidebar
        background: "#F8F9FA", // Very light gray for main background
        text: "#212529", // Dark gray/black for primary text
        accent: "#28A745", // Vibrant green for active states and primary actions
        "menu-active": "#28A745", // Green for active navigation item
        "header-bg": "#FFFFFF", // White for header background
        // Semantic action colors
        "action-edit": {
          DEFAULT: "#007BFF", // Medium blue
          hover: "#0056B3", // Darker blue
        },
        "action-delete": {
          DEFAULT: "#DC3545", // Red for delete
          hover: "#C82333", // Darker red
        },
        "action-assign": {
          DEFAULT: "#28A745", // Green
          hover: "#218838", // Darker green
        },
        "action-reset": {
          DEFAULT: "#6C757D", // Gray
          hover: "#5A6268", // Darker gray
        },
        "nav-inactive": {
          DEFAULT: "#FFFFFF", // White text/icons on dark sidebar
          hover: "#E9ECEF", // Light gray hover
        },
      },
      fontFamily: {
        sans: ['Inter', 'Roboto', 'sans-serif'],
      },
    }
  }
};
