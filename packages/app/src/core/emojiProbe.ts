/**
 * The emoji glyph probe (UX Round 15, §157 — the desktop's j.png tofu find,
 * mirrored for the phone). The Unicode 15.1 dataset the picker serves
 * carries codepoints the DEVICE's emoji font may not render — those draw as
 * tofu boxes (the owner's "weird rectangle"). The desktop filters them
 * with a canvas probe: measure each emoji's rendered width against a
 * known-unsupported baseline (a private-use codepoint no font carries —
 * `\uE000`); an equal width means no glyph exists on THIS machine.
 *
 * The phone has no canvas. Its own mirror measures through RN's own text
 * layout: a hidden measuring `<Text>` reports `onTextLayout` widths for
 * the candidate emoji and the PUA baseline, and the SAME equality rule
 * filters. The measure is ASYNC (a layout pass per probe), so the module
 * exposes `probeEmojiSupport(candidates) → Promise<Set<string>>` — the
 * picker awaits it once per mount and filters its dataset; a probe that
 * cannot measure (no layout, SSR, the harness's stubs) resolves EMPTY —
 * the fallback is the UNFILTERED dataset (the desktop's own fallback
 * discipline: no hardcoded list, honest per machine).
 *
 * Node-pure decision logic (testable without RN): `filterSupported` takes
 * the measured unsupported-width baseline + the per-emoji widths and
 * applies the tolerance rule. The tolerance is 0.5 px — the desktop's own
 * constant, mirrored (a half-pixel absorbs rounding; anything above it
 * is a genuinely different glyph).
 */

/** The PUA baseline codepoint: no font carries it — its measured width is
 *  the "no glyph" answer on this machine. */
export const TOFU_BASELINE = "\uE000";

/** The probe's width tolerance (px) — the desktop's own constant. */
export const TOFU_TOLERANCE = 0.5;

/**
 * The pure rule: which candidates render (|width − tofuWidth| > tolerance)?
 * Mirrors the desktop's `supportsGlyph` arithmetic exactly. The caller
 * supplies the measured widths; the map keys are the candidates, and a
 * candidate with no measured width is HONESTLY unsupported (no layout
 * answer = no render claim) — except when the baseline itself failed to
 * measure (tofuWidth ≤ 0), where the probe as a whole failed and NOTHING
 * is filtered.
 */
export function filterSupported(
  tofuWidth: number,
  widths: ReadonlyMap<string, number>,
): Set<string> {
  if (!(tofuWidth > 0)) {
    return new Set(widths.keys()); // the probe failed: everything stands
  }
  const supported = new Set<string>();
  for (const [emoji, width] of widths) {
    if (Math.abs(width - tofuWidth) > TOFU_TOLERANCE) {
      supported.add(emoji);
    }
  }
  return supported;
}
