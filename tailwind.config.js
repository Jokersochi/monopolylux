/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        page: "rgb(var(--bg-page) / <alpha-value>)",
        panel: "rgb(var(--bg-panel) / <alpha-value>)",
        "panel-hover": "rgb(var(--bg-panel-hover) / <alpha-value>)",
        "text-primary": "rgb(var(--text-primary) / <alpha-value>)",
        "text-secondary": "rgb(var(--text-secondary) / <alpha-value>)",
        accent: "rgb(var(--text-accent) / <alpha-value>)",
        "lux-gold": "#f6c56b",
        "lux-gold-soft": "#fbbf24",
        "lux-panel-dark": "#18111c",
        "lux-panel-soft": "#1f2933",
        "lux-red": "#f97373",
        "lux-border": "#facc6b",
      },
    },
  },
  plugins: [],
};
