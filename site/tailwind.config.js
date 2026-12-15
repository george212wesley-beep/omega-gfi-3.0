/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: { 950: "#07080b", 900: "#0a0c11", 850: "#0d1017", 800: "#11141c", 700: "#171b25", 600: "#1f2532" },
        gold: { DEFAULT: "#e9bd63", soft: "#f3d89a", deep: "#b98f34" },
        mint: "#57d3c1",
        rose: "#ff7a7a",
        leaf: "#4ade80",
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "-apple-system", "Segoe UI", "Roboto", "Helvetica Neue", "Arial", "sans-serif"],
        display: ["'Playfair Display'", "Georgia", "serif"],
        mono: ["'JetBrains Mono'", "ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
      },
      boxShadow: {
        glow: "0 0 40px -12px rgba(233,189,99,0.45)",
        card: "0 1px 0 0 rgba(255,255,255,0.04) inset, 0 20px 40px -32px rgba(0,0,0,0.9)",
      },
    },
  },
  plugins: [],
};
