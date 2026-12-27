/**
 * M3 — the disabled-state floor measurement (the desktop's D4 §189 lesson
 * ported: WCAG exempts disabled text; the house rules do not — the 0.5
 * dim is MEASURED at its composited rendered values, and the verdict
 * (raise to 0.7 or hold) rides these numbers).
 *
 * The math is the TRUE source-over composite of what the user sees: RN's
 * `opacity` on the Pressable renders the whole subtree (fill + label) at
 * α over the surface behind the control:
 *
 *   fill′   = α·fill + (1-α)·S      (a fill pixel under the subtree)
 *   label′  = α·label + (1-α)·S     (a label pixel — the fill under the
 *                                    label is covered BY the label)
 *   ratio   = CR(label′, fill′)
 *
 * (The desktop's d4-alpha-audit.mjs used a ×0.5-toward-black channel
 * approximation; this driver composites the real way — recorded here so
 * the M3 numbers are reproducible from the formula itself.)
 *
 * The D4 line, ported: every TEXT-bearing disabled seat holds ≥3:1
 * composited, both themes — with the desktop's own documented allowance
 * for filled-shape CTA labels (≥2.4:1 where the unmistakable filled shape
 * carries the state; the desktop's light CTA label rides 2.4:1 on its
 * record). NON-TEXT seats (the copy glyph, the switch knob class) ride
 * position + state — WCAG 1.4.11 exempts inactive components; the house
 * records the number anyway (the knob precedent) and never leans on the
 * exemption for TEXT.
 *
 * Usage:  node scripts/m3-disabled-dim.mjs          (measure + verdict)
 *         node scripts/m3-disabled-dim.mjs 0.7      (measure at a candidate dim)
 */
import { tokens } from "../packages/tokens/src/tokens.ts";

const CANDIDATE = process.argv[2] !== undefined ? parseFloat(process.argv[2]) : null;

/* ---- color math (the check-contrast.mjs formulas) ---- */
function hexToRgb(hex) {
  let h = hex.replace(/^#/, "");
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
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
/** α·fg + (1-α)·bg — the true source-over composite onto an opaque S. */
function over(fgHex, bgHex, alpha) {
  const f = hexToRgb(fgHex);
  const b = hexToRgb(bgHex);
  return f.map((c, i) => Math.round(c * alpha + b[i] * (1 - alpha)));
}
const hex = ([r, g, b]) => `#${[r, g, b].map((c) => c.toString(16).padStart(2, "0")).join("")}`;

/* ---- the seats (the M3.1 source census, at file:line) ----
 * [label, textTok, fillTok, surfaceTok, shippedDim, kind]
 * kind: "text" (the D4 floor applies) | "nontext" (recorded, state+position)
 */
const SEATS = [
  ["EditorSheet Save (EditorSheet.tsx:652)", "textOnSuccess", "colorSuccessFill", "backdropBase", 0.5, "text"],
  ["DocEditor Save (DocumentEditorSheet.tsx:218)", "textOnSuccess", "colorSuccessFill", "backdropBase", 0.5, "text"],
  ["ConfirmDialog Confirm (ConfirmDialog.tsx:93)", "colorDangerText", "dangerSoftBg", "glassBg", 0.5, "text"],
  ["SharedView Merge (SharedView.tsx:333)", "textOnPrimary", "colorPrimary", "glassBg", 0.5, "text"],
  ["VaultSwitcher Create (VaultSwitcher.tsx:341)", "textOnPrimary", "colorPrimary", "glassBg", 0.5, "text"],
  ["CompactCopyButton glyph (CompactCopyButton.tsx:64)", "textMuted", "glassBg", "glassBg", 0.4, "nontext"],
];

const LINE = 3.0; // the D4 floor for text
const FILLED_SHAPE = 2.4; // the desktop's documented allowance (§189)

console.log(
  `M3 disabled-state floor — composited labels (source-over on the phone's own tokens)${CANDIDATE !== null ? ` — candidate dim ${CANDIDATE}` : ""}\n`,
);
const rows = [];
for (const theme of ["light", "dark"]) {
  const T = tokens[theme];
  for (const [label, textTok, fillTok, surfTok, shipped, kind] of SEATS) {
    for (const alpha of CANDIDATE !== null ? [CANDIDATE] : [shipped, 0.7]) {
      const S = T[surfTok];
      const fillC = over(T[fillTok], S, alpha);
      const labelC = over(T[textTok], S, alpha);
      const ratio = contrast(labelC, fillC);
      rows.push({
        theme,
        label,
        kind,
        alpha,
        fill: hex(fillC),
        label: hex(labelC),
        ratio,
        pass: kind === "text" ? ratio >= LINE : null,
      });
    }
  }
}

const pad = (s, n) => (String(s) + " ".repeat(n)).slice(0, n);
console.log(pad("theme", 7) + pad("seat", 48) + pad("kind", 9) + pad("dim", 5) + pad("fill'", 9) + pad("label'", 9) + pad("ratio", 8) + "vs the D4 line");
console.log("-".repeat(112));
for (const r of rows) {
  console.log(
    pad(r.theme, 7) +
      pad(r.label, 48) +
      pad(r.kind, 9) +
      pad(r.alpha.toFixed(2), 5) +
      pad(r.fill, 9) +
      pad(r.label, 9) +
      pad(r.ratio.toFixed(2) + ":1", 8) +
      (r.pass === null ? "recorded (non-text; state+position carry it)" : r.pass ? "OK ≥3:1" : "BELOW 3:1" + (r.ratio >= FILLED_SHAPE ? " (≥2.4:1 — the filled-shape allowance holds)" : " — UNDER the filled-shape line too")),
  );
}
console.log("-".repeat(112));
const textFails = rows.filter((r) => r.pass === false && r.alpha !== 0.7).length;
const candidateFails = rows.filter((r) => r.pass === false && CANDIDATE !== null && r.alpha === CANDIDATE).length;
console.log(
  `\nVerdict input: ${textFails} text seat(s) BELOW the 3:1 line at their shipped dim; ` +
    (CANDIDATE !== null
      ? `${candidateFails} below at the ${CANDIDATE} candidate.`
      : "the 0.7 column is the raise candidate (the D4 0.5→0.7 move, class-only)."),
);
