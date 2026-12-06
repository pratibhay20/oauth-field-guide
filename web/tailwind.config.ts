import type { Config } from "tailwindcss";

const v = (name: string) => `var(--${name})`;

export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  darkMode: ["selector", '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: {
        bg: v("bg"),
        surface: v("surface"),
        sunk: v("surface-sunk"),
        muted: v("surface-muted"),
        terminal: v("terminal"),
        ink: {
          DEFAULT: v("ink"),
          body: v("ink-body"),
          2: v("ink-2"),
          3: v("ink-3"),
          4: v("ink-4"),
          5: v("ink-5"),
        },
        line: {
          DEFAULT: v("line"),
          2: v("line-2"),
          3: v("line-3"),
          hover: v("line-hover"),
          strong: v("line-strong"),
          solid: v("line-solid"),
        },
        brand: {
          DEFAULT: v("brand"),
          soft: v("brand-soft"),
          block: v("brand-block"),
          tint: v("brand-tint"),
          line: v("brand-tint-line"),
        },
        t1: { bg: v("t1-bg"), fg: v("t1-fg"), line: v("t1-line"), solid: v("t1-solid") },
        t2: { bg: v("t2-bg"), fg: v("t2-fg"), line: v("t2-line"), solid: v("t2-solid") },
        t3: { bg: v("t3-bg"), fg: v("t3-fg"), line: v("t3-line"), solid: v("t3-solid") },
        t4: { bg: v("t4-bg"), fg: v("t4-fg"), line: v("t4-line"), solid: v("t4-solid") },
        inverse: { DEFAULT: v("inverse"), fg: v("inverse-fg") },
      },
      fontFamily: {
        sans: ["var(--font-geist)", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["var(--font-jetbrains)", "ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
      },
      fontSize: {
        eyebrow: ["11px", { lineHeight: "16px", letterSpacing: "0.05em" }],
        badge: ["10px", { lineHeight: "15px", letterSpacing: "0.05em" }],
      },
      maxWidth: {
        page: "1240px",
        measure: "760px",
      },
      boxShadow: {
        float: "0 24px 60px -22px rgba(0,0,0,0.12), 0 6px 18px -10px rgba(0,0,0,0.06)",
      },
      borderRadius: {
        float: "18px",
      },
    },
  },
  plugins: [],
} satisfies Config;
