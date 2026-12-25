/**
 * harness/tailwind.config.cjs — the capture vehicle's stylesheet (dev-only).
 *
 * Mirrors packages/app/tailwind.config.ts's THEME DERIVATION with the token
 * values inlined (PostCSS loads this in plain Node, so the TS config that
 * derives from @clavis/tokens cannot run here; the values below are copied
 * verbatim from packages/tokens/src/tokens.ts — regenerate on token change).
 * darkMode "class" matches the app (§86): the carrier holds the dark class.
 */
module.exports = {
  content: [
    "../packages/app/src/**/*.{ts,tsx}",
    "./src/**/*.{ts,tsx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        /* light.* slots */
        brand: "#175DDC",
        onBrand: "#FFFFFF",
        canvas: "#F3F6F9",
        "canvas-night": "#121A27",
        surface: "#FFFFFF",
        "surface-night": "#202733",
        ink: "#1B2029",
        "ink-night": "#F3F6F9",
        "ink-muted": "#57647F",
        "ink-muted-night": "#97A8C5",
        line: "#D5DDE8",
        "line-night": "#3D4756",
        brandSoft: "#DBE5F6",
        "brandSoft-night": "#2A3A52",
        well: "#F3F6F9",
        "well-night": "#1A222E",
        wellLine: "#D5DDE8",
        "wellLine-night": "#2C3542",
        success: "#00732F",
        "success-night": "#6BF178",
        danger: "#CB263A",
        "danger-night": "#E05468",
        dangerText: "#951B2A",
        "dangerText-night": "#FF4E63",
        dangerSoft: "#F9E2E4",
        "dangerSoft-night": "#382129",
        "ink-faint": "#8D9AAF",
        "ink-faint-night": "#6E7F9B",
        scrim: "rgba(15, 23, 43, 0.45)",
        "scrim-night": "rgba(0, 0, 0, 0.55)",
      },
    },
  },
  plugins: [],
};
