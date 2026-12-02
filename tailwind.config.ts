import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        accento: "#2F6E5E",
        "accento-scuro": "#234E43",
        pastello: "rgb(var(--pastello) / <alpha-value>)",
        antracite: "rgb(var(--antracite) / <alpha-value>)",
        latte: "rgb(var(--latte) / <alpha-value>)",
        pietrisco: "rgb(var(--pietrisco) / <alpha-value>)",
        segnale: "#C8311F",
      },
      fontFamily: {
        marchio: ["'Bricolage Grotesque Variable'", "'Bricolage Grotesque'", "system-ui", "sans-serif"],
        display: ["'Bricolage Grotesque Variable'", "Archivo", "system-ui", "sans-serif"],
        body: ["'Albert Sans'", "system-ui", "sans-serif"],
        mono: ["'IBM Plex Mono'", "monospace"],
      },
    },
  },
  plugins: [],
};
export default config;
