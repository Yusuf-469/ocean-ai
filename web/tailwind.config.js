/** Colours live as CSS variables in src/index.css; Tailwind only names them. */
const token = (name) => `rgb(var(--${name}) / <alpha-value>)`;

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        hull: token("hull"),
        bulkhead: token("bulkhead"),
        seam: token("seam"),
        blueprint: token("blueprint"),
        paper: token("paper"),
        "paper-dim": token("paper-dim"),
        heat: token("heat"),
        verified: token("verified"),
        oxide: token("oxide"),
        idle: token("idle"),
        holdout: token("chart-holdout"),
      },
      fontFamily: {
        display: ['"Barlow Condensed"', "sans-serif"],
        sans: ['"IBM Plex Sans"', "system-ui", "sans-serif"],
        mono: ['"JetBrains Mono"', "ui-monospace", "monospace"],
      },
      borderRadius: { chip: "2px", panel: "6px", dialog: "12px" },
      transitionTimingFunction: { forge: "cubic-bezier(0.2, 0.8, 0.2, 1)" },
    },
  },
  plugins: [],
};
