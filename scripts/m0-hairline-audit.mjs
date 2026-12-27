/**
 * m0-hairline-audit.mjs — the M0 separator-hairline measurement (the §192
 * rule, applied to the mobile token set; desktop DECISIONS §192/§193 made
 * this the mobile programme's inherited brief).
 *
 * Measures, in BOTH themes, every mobile token pair where a 1px line
 * separates list rows / setting rows / member wells — against the REAL
 * surface it sits on — and reports the WCAG contrast ratio, the L* delta,
 * and the RELATIVE luminance step (the §192 evidence trio: the desktop's
 * clutter read was 1.26:1 / +59% relative; the owner-approved light
 * relationship is ~1.1-1.2:1 / ~6%).
 *
 * Rule being audited against (desktop §192/§193, verbatim intent):
 *   - a BETWEEN-ITEM hairline stays under the theme's raised/elevated
 *     surface tier;
 *   - its relative step over the panel matches the light theme's own
 *     relationship (~1.1-1.2:1);
 *   - structural borders (controls, inputs, cards, columns) are a
 *     DIFFERENT role and are NOT flagged.
 *
 * Run from the repo root:  node scripts/m0-hairline-audit.mjs
 * (M0 is an audit round: this script only READS tokens; it changes nothing.)
 */
import { tokens } from "../packages/tokens/src/tokens.ts";

/* ---- color math (the check-contrast.mjs formulas, plus L*) ------------- */

function hexToRgb(hex) {
  let h = hex.replace(/^#/, "");
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  if (h.length === 8) h = h.slice(0, 6);
  const n = parseInt(h, 16);
  return [(n >> 16) & 0xff, (n >> 8) & 0xff, n & 0xff];
}

function luminance([r, g, b]) {
  const trans = (c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * trans(r) + 0.7152 * trans(g) + 0.0722 * trans(b);
}

function contrast(fg, bg) {
  const L1 = luminance(fg);
  const L2 = luminance(bg);
  return (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
}

/** CIE L* (the §192 evidence unit) from sRGB. */
function lstar([r, g, b]) {
  const lin = (c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  const [R, G, B] = [lin(r), lin(g), lin(b)];
  const Y = 0.2126 * R + 0.7152 * G + 0.0722 * B;
  return Y <= 216 / 24389 ? (24389 / 27) * Y : 116 * Y ** (1 / 3) - 16;
}

/** The §192 relative step: the luminance delta over the base, as % of the base. */
function relativeStep(fgHex, bgHex) {
  const L1 = luminance(hexToRgb(fgHex));
  const L2 = luminance(hexToRgb(bgHex));
  return ((L1 - L2) / L2) * 100;
}

/* ---- the mobile separator seats (the audit's own inventory) -------------
 *
 * Every seat found in the M0 code sweep (file:line), with the REAL surface
 * each sits on (from the same file's own className chain):
 *
 *   1. border-b border-line on bg-surface      — ActionCard.tsx:40,
 *      DocumentEditorSheet.tsx:193, EditorSheet.tsx:579, QuickSheet.tsx:323,
 *      SettingsScreen.tsx:568, SettingsScreen.tsx:774, VaultSwitcher.tsx:221
 *      (the sheets' header/footer bound: a between-rows line on the panel)
 *   2. border-b border-line on bg-surface       — VaultSwitcher.tsx:245,274
 *      (the MEMBER rows of the vault list — the exact desktop 455.png seat)
 *   3. border-t border-line on bg-surface       — SettingsScreen.tsx:453,513,
 *      NewSheet.tsx:52 (index>0 rows), TabShell.tsx:540 (the tab bar bound)
 *   4. border-wellLine on bg-well               — EntryDetail.tsx:250,1220
 *      (the member well's 1px bound — the desktop §192's co-flagged seat)
 *
 * Structural borders (controls, inputs, cards — border-line on the row
 * cards themselves) are a DIFFERENT role and are NOT flagged; they are
 * measured here only as the reference line tier, labelled as such.
 */

const SEATS = [
  // label, theme, lineToken, surfaceToken, seat kind
  { label: "member/setting rows border-b (line on surface)", line: "glassBorder", surface: "glassBg", kind: "between-item", seat: "A" },
  { label: "vault list member rows (line on surface)", line: "glassBorder", surface: "glassBg", kind: "between-item", seat: "B" },
  { label: "sheet header/footer bounds (line on surface)", line: "glassBorder", surface: "glassBg", kind: "between-item", seat: "C" },
  { label: "tab bar bound border-t (line on surface)", line: "glassBorder", surface: "glassBg", kind: "between-item", seat: "D" },
  { label: "member well 1px bound (wellLine on well)", line: "wellBorder", surface: "wellBg", kind: "between-item", seat: "E" },
  // reference tiers (NOT flagged — the §192 rule's calibration points)
  { label: "STRUCTURAL control border (line on surface) — reference", line: "glassBorder", surface: "glassBg", kind: "structural", seat: "R1" },
  { label: "RAISED tier (solidSurfaceRaised) — the ceiling a hairline must stay under", line: "solidSurfaceRaised", surface: "glassBg", kind: "reference", seat: "R2" },
  { label: "DESKTOP dark hairline post-§192 (#222C3A on #1B232F) — the shipped answer", line: "DESKTOP_FIXED", surface: "DESKTOP_PANEL", kind: "reference", seat: "R3" },
];

const DESKTOP_FIXED = "#222C3A";
const DESKTOP_PANEL = "#1B232F";

/* ---- run ---------------------------------------------------------------- */

console.log("M0 separator-hairline audit — the §192 rule against the mobile tokens\n");
console.log("rule: between-item hairline < raised tier; relative step ~light's own ~1.1-1.2:1 (~6%)");
console.log("desktop's clutter read (the 455.png evidence): 1.26:1 / +59% relative\n");

const pad = (s, n) => (s + " ".repeat(n)).slice(0, n);
console.log(
  pad("theme", 6) + pad("seat", 4) + pad("kind", 13) + pad("line", 10) +
  pad("on surface", 11) + pad("ratio", 9) + pad("rel.step", 9) + pad("ΔL*", 7) + "verdict",
);
console.log("-".repeat(112));

const results = [];
for (const theme of ["light", "dark"]) {
  for (const s of SEATS) {
    let lineHex, surfaceHex;
    if (s.line === "DESKTOP_FIXED") { lineHex = DESKTOP_FIXED; surfaceHex = DESKTOP_PANEL; }
    else {
      const t = tokens[theme];
      lineHex = t[s.line];
      surfaceHex = t[s.surface];
    }
    const ratio = contrast(hexToRgb(lineHex), hexToRgb(surfaceHex));
    const rel = relativeStep(lineHex, surfaceHex);
    const dl = lstar(hexToRgb(lineHex)) - lstar(hexToRgb(surfaceHex));
    let verdict = "";
    if (s.kind === "between-item") {
      // §192: under the raised tier AND roughly light's own 1.1-1.2:1 step.
      // The desktop's measured clutter threshold: 1.26:1 / +59% read as noise.
      const raisedHex = s.seat === "E" ? tokens[theme].solidSurfaceRaised : tokens[theme].solidSurfaceRaised;
      const raisedRatio = contrast(hexToRgb(raisedHex), hexToRgb(surfaceHex));
      const underRaised = ratio < raisedRatio;
      const quiet = ratio <= 1.2;
      verdict = underRaised ? (quiet ? "OK (whisper)" : "FLAG: over light's own step") : "FLAG: AT/ABOVE raised tier";
      results.push({ theme, ...s, lineHex, surfaceHex, ratio, rel, dl, raisedRatio, verdict });
    } else {
      verdict = s.kind === "structural" ? "structural — not flagged" : "reference";
      results.push({ theme, ...s, lineHex, surfaceHex, ratio, rel, dl, verdict });
    }
    console.log(
      pad(theme, 6) + pad(s.seat, 4) + pad(s.kind, 13) +
      pad(lineHex, 10) + pad(surfaceHex, 11) +
      pad(ratio.toFixed(2) + ":1", 9) + pad((rel >= 0 ? "+" : "") + rel.toFixed(0) + "%", 9) +
      pad((dl >= 0 ? "+" : "") + dl.toFixed(1), 7) + verdict,
    );
  }
  console.log("-".repeat(112));
}

/* ---- the §192 question per theme ---------------------------------------- */

console.log("\nThe §192 verdicts:");
for (const theme of ["light", "dark"]) {
  const rows = results.filter((r) => r.theme === theme && r.kind === "between-item");
  const flagged = rows.filter((r) => r.verdict.startsWith("FLAG"));
  if (flagged.length === 0) {
    console.log(`  ${theme}: every between-item seat OK (all under the raised tier, ≤1.2:1).`);
  } else {
    for (const f of flagged) {
      console.log(
        `  ${theme} ${f.seat} ${f.label}: ${f.lineHex} on ${f.surfaceHex} = ${f.ratio.toFixed(2)}:1 / ` +
        `${f.rel >= 0 ? "+" : ""}${f.rel.toFixed(0)}% relative / ΔL* ${f.dl.toFixed(1)} — ${f.verdict}`,
      );
    }
  }
}

/* ---- the desktop D1 parity deltas (the M0.5 matrix's measured spine) ---- */

console.log("\nDesktop D1 vs mobile (the dark-theme gap the parity matrix must record):");
const d1Dark = {
  "--color-primary": ["#175DDC", tokens.dark.colorPrimary],
  "--color-primary-strong": ["#1A41AC", tokens.dark.colorPrimaryStrong],
  "--color-accent-text": ["#8FB6F5", tokens.dark.colorAccentText],
  "--text": ["#F3F6F9", tokens.dark.text],
  "--text-muted": ["#A0B2CF", tokens.dark.textMuted],
  "--text-on-primary": ["#FFFFFF", tokens.dark.textOnPrimary],
  "--color-success-text": ["#4CC98D", tokens.dark.colorSuccessText],
  "--color-danger-fill": ["#CB263A", tokens.dark.colorDangerFill],
  "--color-danger-fill-strong": ["#951B2A", tokens.dark.colorDangerFill],
  "--color-danger-text": ["#FF4E63", tokens.dark.colorDangerText],
  "--backdrop-base": ["#0F141C", tokens.dark.backdropBase],
  "--surface-card/--glass-bg": ["#1B232F", tokens.dark.glassBg],
  "--glass-bg-selected": ["#1E3A65", tokens.dark.glassBgSelected],
  "--glass-border": ["#394556", tokens.dark.glassBorder],
  "--well-bg": ["#141B26", tokens.dark.wellBg],
  "--well-border/--divider": ["#222C3A", tokens.dark.wellBorder],
  "--divider": ["#222C3A", tokens.dark.divider],
  "--solid-surface-raised": ["#252F3D", tokens.dark.solidSurfaceRaised],
  "--control-track": ["#394556", tokens.dark.controlTrack],
  "--color-switch-on": ["#00873C", tokens.dark.switchOn],
  "--color-switch-knob": ["#FFFFFF", tokens.dark.switchKnob],
  "--color-active-soft": ["#24457C", "— no mobile token"],
  "--glass-bg-hover(composite ~#263246)": ["~#263246", tokens.dark.glassBgHover],
};
for (const [k, [desk, mob]] of Object.entries(d1Dark)) {
  const same = desk.toLowerCase() === String(mob).toLowerCase();
  console.log(`  ${pad(k, 38)} desktop ${pad(desk, 12)} mobile ${pad(String(mob), 22)} ${same ? "SAME" : "DIFFERS"}`);
}
