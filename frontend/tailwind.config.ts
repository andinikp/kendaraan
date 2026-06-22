import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{js,ts,jsx,tsx}", "./components/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#fff1f2",
          100: "#ffe4e6",
          200: "#fecdd3",
          500: "#e11d48",
          600: "#d10f3a",
          700: "#b20d31",
          900: "#881337"
        }
      },
      boxShadow: {
        card: "0 12px 28px rgba(15, 23, 42, 0.07)"
      }
    }
  },
  plugins: []
};

export default config;
