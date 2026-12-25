// @clavis/tokens — the design token single source of truth (D26/D27).
// The NativeWind tailwind config (packages/app/tailwind.config.ts) derives
// its theme from this module (D61); tools/check-tokens.mjs polices every
// hex/px/ms literal out of the rest of the UI code; tools/check-contrast.mjs
// checks the same 15 WCAG AA pairs × 2 themes as the desktop.
export * from "./tokens";
