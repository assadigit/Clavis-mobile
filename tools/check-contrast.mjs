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
 * The pairs the app actually uses. M1 (the design-system token round) grew
 * the list 34 → 59 the way the desktop grew 61 → 87 across D1–D4: the
 * re-aimed danger-hover rows ride the new fill-strong token, the subtle
 * status trio + the dark well + the dark raised surface gain their
 * text/muted pairs, the D4 composite-alpha focus-ring pins carry the
 * composited hexes (the parser cannot measure rgba — the pin FAILS LOUDLY
 * on drift, that is the point), and the §192 hairline rows record the
 * between-item separator relationships as DECORATIVE boundary rows (the
 * desktop's §189/§192 stance: never AA-gated, but guarded by the rule —
 * ≤1.25:1 and under the raised tier — so drift fails loudly). `large:
 * true` loosens the threshold from 4.5:1 to 3:1 (WCAG AA large-text
 * definition). `hairline: true` marks a decorative §192 boundary row
 * (reported, not AA-counted; the rule guard applies). A `fg` that is a
 * literal hex (the D4 composite pins) is used as-is.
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
  /* docs/picker/SPEC.md (the picker sheet): the header's Remove and the active
   * tab label are brand text on the sheet surface (the panel) — the pair
   * the sheet introduced to the list. */
  { theme: "light", fg: "colorAccentText",  bg: "glassBg",          label: "accent text on panel (light)" },
  { theme: "light", fg: "text",             bg: "backdropBase",     label: "text on canvas (light)" },
  { theme: "light", fg: "textMuted",        bg: "backdropBase",     label: "muted text on canvas (light)" },
  { theme: "light", fg: "colorAccentText",  bg: "backdropBase",     label: "accent text on canvas (light)" },
  { theme: "light", fg: "textOnPrimary",    bg: "colorDangerFill",  label: "danger button text (light)" },
  // M1: the solid danger family's hover deepens to the new fill-strong
  // token (the D1 unified pair) — the old pairing against the danger TEXT
  // tier was the retired BW construction's artifact.
  { theme: "light", fg: "textOnPrimary",    bg: "colorDangerFillStrong", label: "danger button text, hover (light)" },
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
  { theme: "dark",  fg: "colorAccentText",  bg: "glassBg",          label: "accent text on panel (dark)" },
  { theme: "dark", fg: "text",             bg: "backdropBase",     label: "text on canvas (dark)" },
  { theme: "dark", fg: "textMuted",        bg: "backdropBase",     label: "muted text on canvas (dark)" },
  { theme: "dark", fg: "colorAccentText",  bg: "backdropBase",     label: "accent text on canvas (dark)" },
  { theme: "dark", fg: "textOnPrimary",    bg: "colorDangerFill",  label: "danger button text (dark)" },
  // M1: the D1 unified deep-red pair — hover deepens to red-700 (white
  // 8.5:1); the old white-on-#FF4E63 pairing was the retired BW hover
  // artifact (it measures 3.22:1 and was never the shipped construction).
  { theme: "dark", fg: "textOnPrimary",    bg: "colorDangerFillStrong", label: "danger button text, hover (dark)" },
  // M4 (the VLM round's gate gap, closed): the pastel-danger fill seats —
  // the ConfirmDialog's confirm side, the delete-action buttons, the
  // EnvPastePreview note — ride dangerText on dangerSoftBg. Measured
  // 6.90:1 light / 4.60:1 dark (AA both, the VLM's "~2.5–3.5:1 by eye"
  // disproven), but the pair had NO gate row — the pair list only grows.
  { theme: "light", fg: "colorDangerText", bg: "dangerSoftBg", label: "danger text on pastel-danger fill (light)" },
  { theme: "dark",  fg: "colorDangerText", bg: "dangerSoftBg", label: "danger text on pastel-danger fill (dark)" },
  { theme: "dark", fg: "textOnPrimary",    bg: "colorPrimaryStrong", label: "button text on primary, hover (dark)" },
  // M2.c: the success-fill CTA family (the §164 deferral's seats — the
  // Save CTAs). White on green-600 4.63:1; pressed deepens to green-700
  // (white 6.0:1) — the desktop's §161 pairing, both themes (the fills
  // never lighten for dark — a filled CTA reads by its fill).
  { theme: "light", fg: "textOnSuccess",  bg: "colorSuccessFill",       label: "save CTA text on success fill (light)" },
  { theme: "light", fg: "textOnSuccess",  bg: "colorSuccessFillStrong", label: "save CTA text on success fill, pressed (light)" },
  { theme: "dark",  fg: "textOnSuccess",  bg: "colorSuccessFill",       label: "save CTA text on success fill (dark)" },
  { theme: "dark",  fg: "textOnSuccess",  bg: "colorSuccessFillStrong", label: "save CTA text on success fill, pressed (dark)" },
  // §137 M3: the switch family's ON tracks, dark theme — same four-pair
  // growth the desktop landed (51 → 55 there, 30 → 34 here).
  { theme: "dark", fg: "switchKnob",        bg: "switchOn",          label: "toggle knob on green track (dark) — non-text", large: true },
  { theme: "dark", fg: "switchKnob",        bg: "switchSecret",      label: "toggle knob on secret-red track (dark) — non-text", large: true },
  // M1 (the desktop's D1 pattern): the reworked dark surfaces as
  // BACKGROUNDS — the member well and the raised keycap tier (the D0-audit
  // coverage-gap mirrors; every pair resolves against the new slate ramp).
  { theme: "dark", fg: "text",             bg: "wellBg",            label: "text on member well (dark)" },
  { theme: "dark", fg: "textMuted",        bg: "wellBg",            label: "muted text on member well (dark)" },
  { theme: "dark", fg: "text",             bg: "solidSurfaceRaised", label: "text on raised surface (dark)" },
  { theme: "dark", fg: "textMuted",        bg: "solidSurfaceRaised", label: "muted text on raised surface (dark)" },
  // M1 (the desktop's D1 status contract): the subtle status surfaces,
  // both themes — text and muted text must hold AA on each (no consumer
  // yet; the gate owns them from birth so a future seat can never land
  // ungated).
  { theme: "light", fg: "text",            bg: "successSubtleBg",  label: "text on success subtle surface (light)" },
  { theme: "light", fg: "textMuted",       bg: "successSubtleBg",  label: "muted text on success subtle surface (light)" },
  { theme: "light", fg: "text",            bg: "warningSubtleBg",  label: "text on warning subtle surface (light)" },
  { theme: "light", fg: "textMuted",       bg: "warningSubtleBg",  label: "muted text on warning subtle surface (light)" },
  { theme: "light", fg: "text",            bg: "infoSubtleBg",     label: "text on info subtle surface (light)" },
  { theme: "light", fg: "textMuted",       bg: "infoSubtleBg",     label: "muted text on info subtle surface (light)" },
  { theme: "dark", fg: "text",            bg: "successSubtleBg",  label: "text on success subtle surface (dark)" },
  { theme: "dark", fg: "textMuted",       bg: "successSubtleBg",  label: "muted text on success subtle surface (dark)" },
  { theme: "dark", fg: "text",            bg: "warningSubtleBg",  label: "text on warning subtle surface (dark)" },
  { theme: "dark", fg: "textMuted",       bg: "warningSubtleBg",  label: "muted text on warning subtle surface (dark)" },
  { theme: "dark", fg: "text",            bg: "infoSubtleBg",     label: "text on info subtle surface (dark)" },
  { theme: "dark", fg: "textMuted",       bg: "infoSubtleBg",     label: "muted text on info subtle surface (dark)" },
  // §178 U2: the highlighter's amber well (the rich-doc run flag h) — the
  // run's normal ink over the soft amber, both themes; muted text never
  // rides the well (runs are content ink), so the pair is text-only.
  { theme: "light", fg: "text",            bg: "highlightBg",  label: "text on the highlighter's amber well (light)" },
  { theme: "dark",  fg: "text",            bg: "highlightBg",  label: "text on the highlighter's amber well (dark)" },
  /* M1 — the D4 composite-alpha pins (the desktop's §189 lesson, ported):
     the rgba() focus ring composites to FIXED hexes against its real
     surfaces at the .75 alpha (both themes). The fg values below are the
     COMPUTED composites (recomputed from the tokens this round — they
     match the desktop's own pins exactly because both themes now ride the
     same rgba over the same surfaces); if focusRing's alpha or hue ever
     changes, the composited hex must be recomputed and re-pinned here —
     the pair FAILS LOUDLY on drift (that is the point). */
  { theme: "light", fg: "#5085E4",  bg: "glassBg",         label: "focus-ring composite on panel (light) — non-text", large: true },
  { theme: "light", fg: "#4E83E3",  bg: "backdropBase",    label: "focus-ring composite on canvas (light) — non-text", large: true },
  { theme: "light", fg: "#487FE3",  bg: "glassBgSelected", label: "focus-ring composite on selected row (light) — non-text", large: true },
  { theme: "dark",  fg: "#6282BB",  bg: "glassBg",         label: "focus-ring composite on panel (dark) — non-text", large: true },
  { theme: "dark",  fg: "#5F7EB6",  bg: "backdropBase",    label: "focus-ring composite on canvas (dark) — non-text", large: true },
  { theme: "dark",  fg: "#6287C8",  bg: "glassBgSelected", label: "focus-ring composite on selected row (dark) — non-text", large: true },
  /* M1 — the §192 hairline boundary rows (DECORATIVE: the desktop's
     §189/§192 stance — a between-item hairline is never AA-gated; these
     rows are report-only for WCAG but guarded by the RULE so drift fails
     loudly). The guard, faithful to BOTH shipped records: the measured
     ratio must stay in the ~1.1–1.2:1 whisper band (≤1.25 with rounding);
     AND when the raised tier is a real elevation step over the same
     surface (≥1.05:1 — the dark construction, where the §192 clutter read
     was born), the hairline must sit strictly UNDER it. In light the
     raised tier is itself a whisper step (gray-50 on the near-white card
     = 1.03:1 by design), so the band alone governs there — the
     owner-approved light read (1.16:1, "light mode looks fine") is the
     calibration reference, not a violation. The values: light #E6ECF2 on
     the near-white card; dark #242C3A = the M1 measured answer
     (scripts/m1-divider-measure.mjs); the dark well bound rides the same
     token (the desktop's own construction). */
  { theme: "light", fg: "divider",   bg: "glassBg", label: "between-item hairline on panel (light) — decorative §192", hairline: true },
  { theme: "dark",  fg: "divider",   bg: "glassBg", label: "between-item hairline on panel (dark) — decorative §192", hairline: true },
  { theme: "dark",  fg: "wellBorder", bg: "wellBg", label: "member well bound, rides the divider (dark) — decorative §192", hairline: true },
  /* UX Round 16 A6: the DetailShell header boundary (the divider on the
     canvas — the same decorative family, the full-width hairline under
     the header row). */
  { theme: "light", fg: "dividerCanvas", bg: "backdropBase", label: "detail header boundary on canvas (light) — decorative §192 (UX16 A6)", hairline: true },
  { theme: "dark",  fg: "dividerCanvas", bg: "backdropBase", label: "detail header boundary on canvas (dark) — decorative §192 (UX16 A6)", hairline: true },
];

/**
 * Resolve a pair side to its hex literal. A side may be a token key of the
 * theme block or — the M1 D4 composite pins — a literal hex (used as-is).
 * Only hex literals are accepted as final values — rgba() tints,
 * transparent, none and numbers cannot be measured and fail loudly (the
 * desktop's v1.3.1 rule, kept; the D4 pins are how rgba composites are
 * owned anyway).
 */
function resolveToken(tokens, theme, name) {
  const themeTokens = tokens[theme];
  if (themeTokens == null || typeof themeTokens !== "object") {
    throw new Error(`unknown theme: ${theme}`);
  }
  if (/^#[0-9a-fA-F]{3,8}$/.test(name)) return name; // the composite-pin literal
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
  let decorative = 0;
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
    if (p.hairline) {
      /* DECORATIVE §192 row (the desktop's §189 stance): reported, never
         AA-counted — but guarded by the rule so drift fails loudly. The
         measured ratio must stay in the whisper band (≤1.25:1, the
         ~1.1–1.2:1 relationship with rounding); AND when the raised tier
         is a real elevation step over the same surface (≥1.05:1 — dark),
         the hairline must sit strictly under it (the §192 clutter read's
         root). Where the raised tier is itself a whisper (light's 1.03:1
         by design), the band alone governs — the owner-approved light
         read is the calibration reference. */
      const raisedRaw = resolveToken(tokens, p.theme, "solidSurfaceRaised");
      const raisedRatio = contrast(hexToRgb(raisedRaw), hexToRgb(bgRaw));
      const raisedIsRealStep = raisedRatio >= 1.05;
      const inBand = ratio >= 1.05 && ratio <= 1.25;
      const underRaised = !raisedIsRealStep || ratio < raisedRatio;
      const ok = inBand && underRaised;
      if (!ok) failed++;
      else decorative++;
      rows.push({ ...p, fgRaw, bgRaw, ratio, ok, threshold: null, raisedRatio, hairline: true });
      continue;
    }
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
    if (r.hairline) {
      console.log(
        pad(r.theme, 6) +
        pad(r.label, 38) +
        pad(r.fgRaw ?? "-", 14) +
        pad(r.bgRaw ?? "-", 14) +
        pad(ratioStr, 8) +
        pad("decor", 6) +
        (r.ok
          ? `OK (§192 whisper${r.raisedRatio >= 1.05 ? `, under raised ${r.raisedRatio.toFixed(2)}:1` : " band (light's raised is a whisper step)"})`
          : `FAIL (§192: must be in [1.05, 1.25]:1${r.raisedRatio >= 1.05 ? ` and under the raised tier ${r.raisedRatio.toFixed(2)}:1` : ""})`),
      );
      continue;
    }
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
    console.log(`\nFAIL: ${failed} pair${failed === 1 ? "" : "s"} below AA (or violating the §192 hairline rule).`);
    process.exit(1);
  }
  console.log(`\nOK: all ${rows.length - decorative} AA pair${rows.length - decorative === 1 ? "" : "s"} meet WCAG AA; ${decorative} decorative §192 hairline row${decorative === 1 ? "" : "s"} whisper under their raised tiers.`);
}

main();
