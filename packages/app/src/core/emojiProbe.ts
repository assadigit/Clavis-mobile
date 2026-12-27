/**
 * The emoji glyph probe (UX Round 15, §157 — the desktop's j.png tofu find,
 * mirrored for the phone; REWORKED by UX Round 16 A8, §171; HARDENED by
 * §174 — the v0.46.0 device report: "the emoji/icon picker is still
 * broken, neither loads emojies"). The Unicode 15.1 dataset the picker
 * serves carries codepoints the DEVICE's emoji font may not render — those
 * draw as tofu boxes. The desktop filters them with a canvas probe:
 * measure each emoji's rendered width against a known-unsupported baseline
 * (a private-use codepoint no font carries — `\uE000`); an equal width
 * means no glyph exists on THIS machine. The phone measures through RN's
 * own text layout: a hidden measuring `<Text>` reports `onTextLayout`
 * widths for the candidate emoji and the PUA baseline, and the SAME
 * equality rule filters.
 *
 * §174 — WHY THE HARDENING: the A8 rework (one glyph per line) fixed the
 * harness, but the DEVICE still served an empty picker. The suspected
 * class: on Android, color emoji all ADVANCE at (nearly) the same width —
 * a supported emoji and a tofu box can measure EQUAL, so the equality
 * rule classifies EVERY emoji as unsupported → every tab drops → the grid
 * renders nothing (the owner's exact report). A probe whose verdict is
 * pathological on its face must DISQUALIFY ITSELF — the desktop's own
 * fallback discipline, extended: NO hardcoded list, honest per machine,
 * and when the machine's measurement cannot be trusted, FILTER NOTHING
 * (a rare tofu box is a minor cosmetic defect; an empty picker is the
 * whole feature gone).
 *
 * The disqualification gates (all pure, all testable):
 *   1. a dead baseline (tofuWidth ≤ 0) — as ever, everything stands;
 *   2. a TRUNCATED event — the measured set covers under half the
 *      candidates it was handed (a 1,915-line layout can come back
 *      short on some devices): an unmeasured emoji is NOT unsupported,
 *      it is UNKNOWN — the whole probe's verdict is partial, so nothing
 *      is filtered;
 *   3. a CONTROL that fails — the probe measures a handful of
 *      pre-Unicode-6 glyphs every shipping font carries (EMOJI_PROBE_
 *      CONTROLS): if one of THOSE reads tofu-equal, the machine's
 *      measurement cannot discriminate, and everything stands;
 *   4. a PATHOLOGICAL fraction — under a fifth of the measured
 *      candidates passing reads as the equal-width failure class above,
 *      not as a machine that genuinely lacks 80% of Unicode's oldest
 *      emoji: everything stands.
 *
 * Node-pure decision logic (testable without RN): `filterSupported` takes
 * the measured unsupported-width baseline + the per-emoji widths and
 * applies the tolerance rule. The tolerance is 0.5 px — the desktop's own
 * constant, mirrored (a half-pixel absorbs rounding; anything above it is
 * a genuinely different glyph).
 */

/** The PUA baseline codepoint: no font carries it — its measured width is
 *  the "no glyph" answer on this machine. */
export const TOFU_BASELINE = "\uE000";

/** The probe's width tolerance (px) — the desktop's own constant. */
export const TOFU_TOLERANCE = 0.5;

/**
 * §174: the control set — glyphs from the pre-Unicode-6 core every
 * shipping font carries (Unicode 1.1/3.2-era dingbats and smileys). A
 * probe that measures one of THESE as tofu cannot discriminate between
 * "no glyph" and "glyph" on this machine — its whole verdict is void.
 */
export const EMOJI_PROBE_CONTROLS: ReadonlyArray<string> = ["\u263A", "\u2764", "\u2708"];

/** §174: the coverage floor — a measured set under this fraction of the
 *  handed candidates is a TRUNCATED event, not a verdict. */
export const PROBE_MIN_COVERAGE = 0.5;

/** §174: the pass-rate floor — under this fraction of the measured
 *  candidates passing is the equal-width failure class (no real device
 *  renders fewer than a fifth of the dataset's oldest categories). */
export const PROBE_MIN_PASS_FRACTION = 0.2;

/** Does one measured width read as a real glyph (away from the tofu width)? */
function renders(width: number, tofuWidth: number): boolean {
  return Math.abs(width - tofuWidth) > TOFU_TOLERANCE;
}

/**
 * The pure rule: which candidates render (|width − tofuWidth| > tolerance)?
 * Mirrors the desktop's `supportsGlyph` arithmetic exactly, wrapped in the
 * §174 self-validation gates (see the module header). The caller supplies
 * the measured widths; the map keys are the candidates, and a candidate
 * with no measured width is HONESTLY unsupported (no layout answer = no
 * render claim) — EXCEPT when the probe as a whole is disqualified (the
 * gates below), where NOTHING is filtered.
 *
 * @param tofuWidth   the baseline's measured width (≤ 0 = the probe failed
 *                    to measure it at all — everything stands).
 * @param widths      the per-candidate measured widths (the controls ride
 *                    the same map — the probe text measures them like any
 *                    candidate).
 * @param handedCount the number of candidates the probe was HANDED (the
 *                    §174 truncation gate; undefined = unknown — the gate
 *                    cannot run, as in the old callers and tests).
 */
export function filterSupported(
  tofuWidth: number,
  widths: ReadonlyMap<string, number>,
  handedCount?: number,
): Set<string> {
  if (!(tofuWidth > 0)) {
    return new Set(widths.keys()); // gate 1: the probe failed — everything stands
  }
  /* Gate 2 — the truncated event: the measured set must cover at least
   * half of what the probe was handed, else the verdict is partial and
   * nothing is filtered. */
  if (handedCount !== undefined && widths.size < handedCount * PROBE_MIN_COVERAGE) {
    return new Set(widths.keys());
  }
  /* Gate 3 — the control: a pre-Unicode-6 glyph that measured but reads
   * tofu-equal disqualifies the machine's measurement entirely. */
  let controlsMeasured = 0;
  let controlsPassed = 0;
  for (const c of EMOJI_PROBE_CONTROLS) {
    const w = widths.get(c);
    if (w !== undefined) {
      controlsMeasured++;
      if (renders(w, tofuWidth)) {
        controlsPassed++;
      }
    }
  }
  if (controlsMeasured > 0 && controlsPassed === 0) {
    return new Set(widths.keys());
  }
  const supported = new Set<string>();
  for (const [emoji, width] of widths) {
    if (renders(width, tofuWidth)) {
      supported.add(emoji);
    }
  }
  /* Gate 4 — the pathological fraction: under a fifth of the MEASURED
   * candidates passing is the equal-width failure class, not a machine
   * that genuinely lacks 80% of the oldest emoji. Everything stands. */
  if (widths.size > 0 && supported.size < widths.size * PROBE_MIN_PASS_FRACTION) {
    return new Set(widths.keys());
  }
  return supported;
}
