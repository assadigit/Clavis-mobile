#!/usr/bin/env node
/**
 * CLAVIS — contrast checker (mobile port of the desktop's
 * frontend/scripts/check-contrast.mjs; UI-audit round 1, Phase 12, F-016;
 * D26/D42).
 *
 * Imports the ported design tokens (packages/tokens/src/tokens.ts — Node's
 * native type stripping loads the TS source directly, so the gate always
 * measures the tokens the app actually imports; the desktop parsed its CSS
 * for the same reason) and checks the WCAG AA contrast ratio for the same
 * explicit list of foreground/background pairs the desktop checks: 15 pairs
 * × 2 themes (light = the desktop's :root, dark = its html.solid). Pair
 * names map to the camelCased token names (fg/bg are keys of
 * tokens.light / tokens.dark). Fails if any pair misses 4.5:1 (normal
 * text) or 3:1 (large text — bold ≥18.66px or regular ≥24px). All Clavis
 * text is at most text-lg (16), so the script uses 4.5:1 as the threshold
 * for every pair by default; large-text pairs can be added with a
 * `large: true` flag that loosens to 3:1.
 *
 * The script owns the "color-contrast" axe rule's job. The pair list lives
 * here — add a pair whenever a new text/background combination lands in the
 * design tokens. v1.3.1 hardening kept: a pair that resolves to anything
 * other than a hex literal FAILS loudly — rgba() tints (like glass-bg-hover)
 * composite over an unknown base, so the script cannot measure them — such
 * a pair is a real coverage gap, never a silent pass.
 *
 * Usage:
 *   node tools/check-contrast.mjs   (or: bun run check:contrast)
 *
 * Exit codes: 0 = all pairs pass; 1 = at least one pair fails.
 */
import { fileURLToPath } from "node:url";

const TOKENS_URL = new URL("../packages/tokens/src/tokens.ts", import.meta.url);

/* ---- color math --------------------------------------------------------- */

function hexToRgb(hex) {
  let h = hex.replace(/^#/, "");
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  if (h.length === 4) h = h.slice(1); // strip alpha for #RRGGBBAA-style 4-char
  if (h.length === 8) h = h.slice(0, 6); // ignore alpha channel for contrast
  const n = parseInt(h, 16);
  return [(n >> 16) & 0xff, (n >> 8) & 0xff, n & 0xff];
}

/** WCAG relative luminance. */
function luminance([r, g, b]) {
  const trans = (c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * trans(r) + 0.7152 * trans(g) + 0.0722 * trans(b);
}

/** WCAG contrast ratio — always ≥ 1. */
function contrast(fg, bg) {
  const L1 = luminance(fg);
  const L2 = luminance(bg);
  return (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
}

/* ---- pair list & runner ------------------------------------------------- */

/**
 * The pairs the app actually uses — 15 per theme (30 total, v1.3.1), the
 * desktop list ported name-for-name. Surfaces: panels (glassBg), selected
 * rows (glassBgSelected), the canvas (backdropBase), primary buttons normal
 * + hover, danger buttons normal + hover. Add a pair whenever a new
 * text/background combination lands in the design tokens. `large: true`
 * loosens the threshold from 4.5:1 to 3:1 (WCAG AA large-text definition).
 */
const PAIRS = [
  // Light theme (tokens.light — the desktop's :root)
  { theme: "light", fg: "text",             bg: "glassBg",          label: "text on panel (light)" },
  { theme: "light", fg: "textMuted",        bg: "glassBg",          label: "muted text on panel (light)" },
  { theme: "light", fg: "textOnPrimary",    bg: "colorPrimary",     label: "button text on primary (light)" },
  { theme: "light", fg: "colorDangerText",  bg: "glassBg",          label: "danger text on panel (light)" },
  { theme: "light", fg: "colorWarningText", bg: "glassBg",          label: "warning text on panel (light)" },
  { theme: "light", fg: "colorSuccessText", bg: "glassBg",          label: "success text on panel (light)" },
  { theme: "light", fg: "text",             bg: "glassBgSelected",  label: "text on selected row (light)" },
  { theme: "light", fg: "textMuted",        bg: "glassBgSelected",  label: "muted text on selected row (light)" },
  { theme: "light", fg: "colorAccentText",  bg: "glassBgSelected",  label: "accent text on selected row (light)" },
  { theme: "light", fg: "text",             bg: "backdropBase",     label: "text on canvas (light)" },
  { theme: "light", fg: "textMuted",        bg: "backdropBase",     label: "muted text on canvas (light)" },
  { theme: "light", fg: "colorAccentText",  bg: "backdropBase",     label: "accent text on canvas (light)" },
  { theme: "light", fg: "textOnPrimary",    bg: "colorDangerFill",  label: "danger button text (light)" },
  { theme: "light", fg: "textOnPrimary",    bg: "colorDangerText",  label: "danger button text, hover (light)" },
  { theme: "light", fg: "textOnPrimary",    bg: "colorPrimaryStrong", label: "button text on primary, hover (light)" },
  // §137 M3 (the desktop's UX Round 4 S4/U45 mirror): the switch family's
  // ON tracks — the knob against each on-fill, a NON-TEXT UI pair (WCAG
  // 1.4.11, 3:1). The off-state keeps the neutral controlTrack (bounded
  // by the switch's border, never a gated pair — the desktop's own rule).
  // 15 → 17 pairs in this theme — the pairs only grow.
  { theme: "light", fg: "switchKnob",        bg: "switchOn",          label: "toggle knob on green track (light) — non-text", large: true },
  { theme: "light", fg: "switchKnob",        bg: "switchSecret",      label: "toggle knob on secret-red track (light) — non-text", large: true },
  // Dark theme (tokens.dark — the desktop's html.solid)
  { theme: "dark", fg: "text",             bg: "glassBg",          label: "text on panel (dark)" },
  { theme: "dark", fg: "textMuted",        bg: "glassBg",          label: "muted text on panel (dark)" },
  { theme: "dark", fg: "textOnPrimary",    bg: "colorPrimary",     label: "button text on primary (dark)" },
  { theme: "dark", fg: "colorDangerText",  bg: "glassBg",          label: "danger text on panel (dark)" },
  { theme: "dark", fg: "colorWarningText", bg: "glassBg",          label: "warning text on panel (dark)" },
  { theme: "dark", fg: "colorSuccessText", bg: "glassBg",          label: "success text on panel (dark)" },
  { theme: "dark", fg: "text",             bg: "glassBgSelected",  label: "text on selected row (dark)" },
  { theme: "dark", fg: "textMuted",        bg: "glassBgSelected",  label: "muted text on selected row (dark)" },
  { theme: "dark", fg: "colorAccentText",  bg: "glassBgSelected",  label: "accent text on selected row (dark)" },
  { theme: "dark", fg: "text",             bg: "backdropBase",     label: "text on canvas (dark)" },
  { theme: "dark", fg: "textMuted",        bg: "backdropBase",     label: "muted text on canvas (dark)" },
  { theme: "dark", fg: "colorAccentText",  bg: "backdropBase",     label: "accent text on canvas (dark)" },
  { theme: "dark", fg: "textOnPrimary",    bg: "colorDangerFill",  label: "danger button text (dark)" },
  { theme: "dark", fg: "textOnPrimary",    bg: "colorDangerText",  label: "danger button text, hover (dark)" },
  { theme: "dark", fg: "textOnPrimary",    bg: "colorPrimaryStrong", label: "button text on primary, hover (dark)" },
  // §137 M3: the switch family's ON tracks, dark theme — same four-pair
  // growth the desktop landed (51 → 55 there, 30 → 34 here).
  { theme: "dark", fg: "switchKnob",        bg: "switchOn",          label: "toggle knob on green track (dark) — non-text", large: true },
  { theme: "dark", fg: "switchKnob",        bg: "switchSecret",      label: "toggle knob on secret-red track (dark) — non-text", large: true },
];

/**
 * Resolve a pair side to its hex literal. Only hex literals are accepted as
 * final values — rgba() tints, transparent, none and numbers cannot be
 * measured and fail loudly (the desktop's v1.3.1 rule, kept).
 */
function resolveToken(tokens, theme, name) {
  const themeTokens = tokens[theme];
  if (themeTokens == null || typeof themeTokens !== "object") {
    throw new Error(`unknown theme: ${theme}`);
  }
  const raw = themeTokens[name];
  if (raw == null) throw new Error(`unresolved: ${theme}.${name}`);
  if (typeof raw !== "string" || !/^#[0-9a-fA-F]{3,8}$/.test(raw)) {
    throw new Error(`non-hex value: ${theme}.${name} = ${JSON.stringify(raw)}`);
  }
  return raw;
}

async function main() {
  const { tokens } = await import(TOKENS_URL);
  let failed = 0;
  const rows = [];
  for (const p of PAIRS) {
    let fgRaw, bgRaw;
    try {
      fgRaw = resolveToken(tokens, p.theme, p.fg);
      bgRaw = resolveToken(tokens, p.theme, p.bg);
    } catch (e) {
      rows.push({ ...p, ratio: null, ok: false, note: `resolve error: ${e.message}` });
      failed++;
      continue;
    }
    const ratio = contrast(hexToRgb(fgRaw), hexToRgb(bgRaw));
    const threshold = p.large ? 3.0 : 4.5;
    const ok = ratio >= threshold;
    if (!ok) failed++;
    rows.push({ ...p, fgRaw, bgRaw, ratio, ok, threshold });
  }

  /* Pretty-print the report. */
  const pad = (s, n) => (s + " ".repeat(n)).slice(0, n);
  console.log("contrast pairs — WCAG AA (≥4.5:1 normal, ≥3:1 large)\n");
  console.log(
    pad("theme", 6) +
    pad("label", 38) +
    pad("fg", 14) +
    pad("bg", 14) +
    pad("ratio", 8) +
    pad("min", 6) +
    "result",
  );
  console.log("-".repeat(94));
  for (const r of rows) {
    const ratioStr = r.ratio != null ? r.ratio.toFixed(2) + ":1" : "?";
    console.log(
      pad(r.theme, 6) +
      pad(r.label, 38) +
      pad(r.fgRaw ?? "-", 14) +
      pad(r.bgRaw ?? "-", 14) +
      pad(ratioStr, 8) +
      pad(r.threshold?.toFixed(1) ?? "-", 6) +
      (r.ok ? "OK" : (r.note ?? "FAIL")),
    );
  }

  if (failed > 0) {
    console.log(`\nFAIL: ${failed} pair${failed === 1 ? "" : "s"} below AA.`);
    process.exit(1);
  }
  console.log(`\nOK: all ${rows.length} pair${rows.length === 1 ? "" : "s"} meet WCAG AA.`);
}

main();
