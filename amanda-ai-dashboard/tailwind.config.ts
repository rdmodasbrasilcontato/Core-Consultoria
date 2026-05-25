import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        pink: {
          50: "#FFF0F6",
          100: "#FFE8F1",
          200: "#FFD6E7",
          300: "#F7B6D2",
          400: "#F0A0C8",
          500: "#E88AB5",
          600: "#D4729E",
          700: "#C05A88",
          800: "#A04070",
          900: "#7A2A55",
          950: "#4A1030",
        },
        brand: {
          pink: "#E88AB5",
          "pink-glow": "rgba(232, 138, 181, 0.15)",
          "pink-border": "rgba(232, 138, 181, 0.3)",
        },
        ice: {
          bg: "#F8F8F7",
          card: "#FFFFFF",
          hover: "#F3F3F2",
          border: "#ECECEC",
          border2: "#D9D9D9",
        },
        elegant: {
          black: "#111111",
          charcoal: "#1B1B1B",
          gray: "#2A2A2A",
          mid: "#777777",
          light: "#AAAAAA",
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "Fira Code", "monospace"],
      },
      backgroundImage: {
        "gradient-pink": "linear-gradient(135deg, #E88AB5 0%, #D4729E 100%)",
        "gradient-rose": "linear-gradient(135deg, #FFD6E7 0%, #F7B6D2 100%)",
        "gradient-light": "linear-gradient(135deg, #FFFFFF 0%, #F8F8F7 100%)",
        "gradient-glow": "radial-gradient(circle at center, rgba(232,138,181,0.12) 0%, transparent 70%)",
        "card-gradient": "linear-gradient(135deg, rgba(232,138,181,0.04) 0%, transparent 100%)",
      },
      animation: {
        "pulse-pink": "pulse-pink 2s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        "slide-in": "slide-in 0.3s ease-out",
        "fade-in": "fade-in 0.4s ease-out",
        float: "float 3s ease-in-out infinite",
        "spin-slow": "spin 3s linear infinite",
        shimmer: "shimmer 2s linear infinite",
      },
      keyframes: {
        "pulse-pink": {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.5" },
        },
        "slide-in": {
          from: { transform: "translateX(-10px)", opacity: "0" },
          to: { transform: "translateX(0)", opacity: "1" },
        },
        "fade-in": {
          from: { opacity: "0", transform: "translateY(8px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-8px)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-1000px 0" },
          "100%": { backgroundPosition: "1000px 0" },
        },
      },
      boxShadow: {
        pink: "0 0 20px rgba(232, 138, 181, 0.25)",
        "pink-lg": "0 0 40px rgba(232, 138, 181, 0.3)",
        "pink-sm": "0 0 10px rgba(232, 138, 181, 0.15)",
        card: "0 2px 12px rgba(0, 0, 0, 0.06)",
        "card-hover": "0 8px 32px rgba(0, 0, 0, 0.10)",
        elegant: "0 4px 24px rgba(0, 0, 0, 0.07)",
        "elegant-lg": "0 8px 48px rgba(0, 0, 0, 0.10)",
      },
      borderRadius: {
        "4xl": "2rem",
      },
    },
  },
  plugins: [],
};

export default config;
