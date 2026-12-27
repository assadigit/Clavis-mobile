/**
 * m1-divider-measure.mjs — the M1 dark hairline measurement (the §192 rule
 * the desktop's DECISIONS §192/§193 established, inherited by the mobile
 * programme; the M0 audit's §4.4 decision list item 4: the value is
 * MEASURED against the mobile's own re-based panel, never pasted).
 *
 *   node scripts/m1-divider-measure.mjs choose   # pre-rework: search the
 *                                               # cool-slate family for the
 *                                               # value satisfying the rule
 *                                               # on the planned D1 ramp
 *   node scripts/m1-divider-measure.mjs verify   # post-rework: read the
 *                                               # REAL tokens and assert
 *                                               # the rule holds
 *
 * THE RULE (desktop §192, verbatim intent):
 *   - a between-item hairline stays UNDER the theme's raised/elevated
 *     surface tier (the ramp's ordering: panel < hairline < raised);
 *   - its relative step over the panel holds the LIGHT theme's own
 *     relationship (~1.1–1.2:1; the owner-approved light read is
 *     #E6ECF2 on #FCFCFD = 1.16:1 / ~6% relative);
 *   - the structural control line is a different role and is NOT lowered.
 *
 * The M1 rebase targets (the audit §5 matrix's M1 column — the desktop's
 * flown D1 slate ramp, the values the mobile dark block adopts): panel
 * #1B232F, raised #252F3D. The search space is the same cool-slate family
 * the desktop's own answer lives in (hue ~210–220, sat ~20–30% — never the
 * navy cast, never flat charcoal), so the measured value is chosen by the
 * rule, in the family, on THIS panel — if it lands on the desktop's hex
 * that is convergence on the same ramp, not a paste.
 */
import { tokens } from "../packages/tokens/src/tokens.ts";

/* ---- color math (the m0-hairline-audit.mjs formulas) -------------------- */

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
function lstar([r, g, b]) {
  const lin = (c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  const Y = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  return Y <= 216 / 24389 ? (24389 / 27) * Y : 116 * Y ** (1 / 3) - 16;
}
function relativeStep(fgHex, bgHex) {
  return ((luminance(hexToRgb(fgHex)) - luminance(hexToRgb(bgHex))) /
    luminance(hexToRgb(bgHex))) * 100;
}
/** hexToHsl — to constrain the search to the cool-slate family. */
function hexToHsl(hex) {
  const [r, g, b] = hexToRgb(hex).map((c) => c / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return [0, 0, l * 100];
  const s = d / (1 - Math.abs(2 * l - 1));
  let h;
  if (max === r) h = ((g - b) / d) % 6;
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return [((h * 60) + 360) % 360, s * 100, l * 100];
}

/* ---- the rule ----------------------------------------------------------- */

/** The §192 verdict for a hairline hex on its panel, under a raised tier. */
function ruleEvidence(lineHex, panelHex, raisedHex) {
  return {
    line: lineHex,
    panel: panelHex,
    raised: raisedHex,
    ratio: contrast(hexToRgb(lineHex), hexToRgb(panelHex)),
    relativeStep: relativeStep(lineHex, panelHex),
    dLstar: lstar(hexToRgb(lineHex)) - lstar(hexToRgb(panelHex)),
    raisedRatio: contrast(hexToRgb(raisedHex), hexToRgb(panelHex)),
    hsl: hexToHsl(lineHex).map((v) => Math.round(v)),
  };
}
/** The §192 verdict for a hairline hex on its panel, under a raised tier.
 *  The guard, faithful to BOTH shipped records: the measured ratio stays
 *  in the ~1.1–1.2:1 whisper band (≤1.25 with rounding); AND when the
 *  raised tier is a real elevation step over the same surface (≥1.05:1 —
 *  the dark construction, where the §192 clutter read was born), the
 *  hairline sits strictly under it. Where the raised tier is itself a
 *  whisper (light's gray-50 on the near-white card = 1.03:1 by design),
 *  the band alone governs — the owner-approved light read (1.16:1,
 *  "light mode looks fine") is the calibration reference, not a
 *  violation. */
function satisfiesRule(ev) {
  const raisedIsRealStep = ev.raisedRatio >= 1.05;
  const underRaised = !raisedIsRealStep || ev.ratio < ev.raisedRatio;
  const quiet = ev.ratio >= 1.05 && ev.ratio <= 1.25;
  return { underRaised, quiet, ok: underRaised && quiet };
}

/* ---- phase 1: choose — search the cool-slate family on the planned ramp - */

const M1_PANEL = "#1B232F"; // the audit §5 M1 column: dark glassBg adopts #1B232F
const M1_RAISED = "#252F3D"; // the audit §5 M1 column: dark raised adopts #252F3D
const LIGHT_CAL = { line: tokens.light.divider, panel: "#FCFCFD" }; // the light calibration pair (the desktop's near-white card)

function choose() {
  console.log("M1 divider measurement — CHOOSE (the §192 rule on the M1-rebased panel)\n");
  const cal = ruleEvidence(LIGHT_CAL.line, LIGHT_CAL.panel, "#F7F9FA");
  console.log(
    `light calibration (the owner-approved relationship): ${LIGHT_CAL.line} on ${LIGHT_CAL.panel}` +
    ` = ${cal.ratio.toFixed(3)}:1 / ${cal.relativeStep >= 0 ? "+" : ""}${cal.relativeStep.toFixed(1)}% relative / ΔL* ${cal.dLstar.toFixed(1)}\n`,
  );
  console.log(`search: cool-slate family (hue 214–218°, sat 22–28%) on panel ${M1_PANEL}, under raised ${M1_RAISED}`);
  console.log("rule: 1.05 ≤ ratio ≤ 1.25 (the ~1.1–1.2 whisper band, rounded) AND ratio < the raised tier's own step\n");

  const panelL = lstar(hexToRgb(M1_PANEL));
  const raisedL = lstar(hexToRgb(M1_RAISED));
  const window_ = raisedL - panelL; // the panel→raised L* window
  const candidates = [];
  for (let h = 213; h <= 218; h += 1) {
    for (let s = 22; s <= 28; s += 1) {
      for (let l = Math.ceil(panelL); l <= Math.ceil(raisedL); l += 0.5) {
        const hex = hslToHex(h, s, l);
        const ev = ruleEvidence(hex, M1_PANEL, M1_RAISED);
        const verdict = satisfiesRule(ev);
        // THE FAMILY: the found hex's OWN parsed hsl must sit in the D1
        // ramp's cool-slate family (hue 214–218 — the ramp's 215–217 core
        // plus rounding; sat 22–28) — the search grid rounds, so the hex
        // itself is the honest unit.
        const [hh, ss] = ev.hsl;
        const inFamily = hh >= 214 && hh <= 218 && ss >= 22 && ss <= 28;
        // THE WHISPER POSITION: a hairline at >80% of the panel→raised L*
        // window hugs the raised tier — it reads as an elevation step, not
        // a whisper (the desktop's own §192 answer sits at 75%, restoring
        // "panel 13.5 < hairline 17.7 < raised 19.1" with a real gap).
        const whisperPos = ev.dLstar / window_ <= 0.8;
        if (verdict.ok && whisperPos && inFamily) {
          ev.distFromLight = Math.abs(ev.ratio - 1.16);
          ev.windowPos = ev.dLstar / window_;
          candidates.push(ev);
        }
      }
    }
  }
  candidates.sort((a, b) => a.distFromLight - b.distFromLight || a.windowPos - b.windowPos);
  console.log(`candidates satisfying the rule (incl. the whisper position ≤80% of the L* window): ${candidates.length}\n`);
  console.log("top 5 by closeness to light's own 1.16:1 relationship:");
  for (const c of candidates.slice(0, 5)) {
    console.log(
      `  ${c.line}  ratio ${c.ratio.toFixed(3)}:1  rel ${(c.relativeStep >= 0 ? "+" : "")}${c.relativeStep.toFixed(1)}%` +
      `  ΔL* ${c.dLstar.toFixed(1)} (window ${(c.windowPos * 100).toFixed(0)}%)  (hsl ${c.hsl.join(",")})  |dist ${c.distFromLight.toFixed(3)}|`,
    );
  }
  const best = candidates[0];
  console.log(
    `\nTHE MEASURED ANSWER: ${best.line} on ${M1_PANEL} = ${best.ratio.toFixed(2)}:1 / ` +
    `${best.relativeStep >= 0 ? "+" : ""}${best.relativeStep.toFixed(0)}% relative / ΔL* ${best.dLstar.toFixed(1)}` +
    ` — under the raised tier (${best.raisedRatio.toFixed(2)}:1), family hsl(${best.hsl.join(", ")})\n`,
  );
  console.log(
    `the ramp ordering it restores: panel ${panelL.toFixed(1)} < hairline ${(panelL + best.dLstar).toFixed(1)} < raised ${raisedL.toFixed(1)}`,
  );
  console.log(
    "(for the record — the desktop's own dark answer on the SAME ramp: #222C3A = " +
    contrast(hexToRgb("#222C3A"), hexToRgb(M1_PANEL)).toFixed(3) + ":1; convergence on it is the rule agreeing, not a paste)",
  );
}

function hslToHex(h, s, l) {
  s /= 100; l /= 100;
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const to = (x) => Math.round(255 * x).toString(16).padStart(2, "0");
  return `#${to(f(0))}${to(f(8))}${to(f(4))}`.toUpperCase();
}

/* ---- phase 2: verify — the real tokens must satisfy the rule ----------- */

function verify() {
  console.log("M1 divider measurement — VERIFY (the §192 rule on the LIVE tokens)\n");
  let failed = 0;
  const rows = [
    ["dark", tokens.dark.divider, tokens.dark.glassBg, tokens.dark.solidSurfaceRaised, "between-item hairline (dark)"],
    ["dark", tokens.dark.wellBorder, tokens.dark.wellBg, tokens.dark.solidSurfaceRaised, "member well bound (dark, rides the divider)"],
    ["light", tokens.light.divider, tokens.light.glassBg, tokens.light.solidSurfaceRaised, "between-item hairline (light)"],
  ];
  for (const [theme, line, panel, raised, label] of rows) {
    const ev = ruleEvidence(line, panel, raised);
    const v = satisfiesRule(ev);
    if (!v.ok) failed++;
    console.log(
      `${theme.padEnd(5)} ${label.padEnd(44)} ${line} on ${panel} = ${ev.ratio.toFixed(2)}:1 / ` +
      `${ev.relativeStep >= 0 ? "+" : ""}${ev.relativeStep.toFixed(0)}% / ΔL* ${ev.dLstar.toFixed(1)}` +
      `  raised ${ev.raisedRatio.toFixed(2)}:1  ${v.ok ? "OK (whisper, under raised)" : `FAIL (${v.underRaised ? "" : "AT/ABOVE raised tier; "}${v.quiet ? "" : "outside light's own relationship"})`}`,
    );
  }
  console.log(
    `\nthe light calibration pair: ${LIGHT_CAL.line} on ${LIGHT_CAL.panel} = ` +
    contrast(hexToRgb(LIGHT_CAL.line), hexToRgb(LIGHT_CAL.panel)).toFixed(3) + ":1",
  );
  if (failed > 0) { console.log(`\nFAIL: ${failed} row(s) violate the §192 rule.`); process.exit(1); }
  console.log("\nOK: every hairline seat whispers under its raised tier, in light's own relationship.");
}

const mode = process.argv[2] ?? "verify";
if (mode === "choose") choose();
else if (mode === "verify") verify();
else {
  console.error("usage: node scripts/m1-divider-measure.mjs choose|verify");
  process.exit(1);
}
