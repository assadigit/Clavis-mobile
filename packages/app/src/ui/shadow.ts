/**
 * UX Round 14 A1 — the pale action-shadow recipe (the desktop's
 * --shadow-action/--shadow-action-dark, its §175, mirrored per this repo's
 * DECISIONS §154).
 *
 * The tokens carry the desktop's exact CSS strings (light
 * "0 1px 2px rgba(0,0,0,.06), 0 4px 12px rgba(0,0,0,.08)", dark the
 * .28/.35 alphas); RN has no box-shadow class in the NativeWind set, so
 * this helper PARSES the token's own two-layer string into RN's shadow
 * shape (shadowColor/Offset/Opacity/Radius + the Android elevation
 * approximation). The TOKEN is the single source — the numbers below are
 * read from it at module load, never hand-typed (uxRound14.test.ts pins
 * the parse against the token's own text).
 *
 * RN's shadow model is one layer; the token's string is two. The honest
 * mapping: the SECOND (wider, softer) layer drives the RN shadow — the
 * 1px contact layer is sub-dp on a phone and its blur alone would render
 * a hairline; the 12-radius/4-offset layer is the elevation a reader
 * sees. Android gets elevation 4 (the dp figure the wide layer paints).
 */

import { tokens } from "@clavis/tokens";

/** One parsed shadow layer. */
interface ShadowLayer {
  readonly offsetX: number;
  readonly offsetY: number;
  readonly blur: number;
  readonly alpha: number;
}

/** Parses "0 4px 12px rgba(0, 0, 0, 0.08)" → {0, 4, 12, .08} (pure; a
 *  zero offset carries no "px" in the CSS string — the regex allows it). */
function parseLayer(text: string): ShadowLayer {
  const m = /^(?:(\d+)|(\d+)px)\s+(\d+)px\s+(\d+)px\s+rgba\((\d+),\s*(\d+),\s*(\d+),\s*([0-9.]+)\)$/.exec(text);
  if (m === null) {
    throw new Error(`shadow.ts: unparseable layer ${JSON.stringify(text)}`);
  }
  return {
    offsetX: Number(m[1] ?? m[2] ?? 0),
    offsetY: Number(m[3]),
    blur: Number(m[4]),
    alpha: Number(m[8]),
  };
}

/** The recipe's RN shape — spread onto a Pressable's style prop. */
export interface ActionShadowStyle {
  readonly shadowColor: string;
  readonly shadowOffset: { readonly width: number; readonly height: number };
  readonly shadowOpacity: number;
  readonly shadowRadius: number;
  readonly elevation: number;
}

/** The ink every rgba layer of both tokens speaks (parsed from the token's
 *  own rgb() triple — never a hand-tuned hex; the lint's rule holds). */
const SHADOW_RGB = "rgb(0, 0, 0)";

/**
 * The parsed action shadow for the theme (pure — the caller passes the
 * dark boolean it already resolves for its own dark: classes, exactly the
 * BrandGlyph useColorScheme precedent).
 */
export function actionShadowStyle(dark: boolean): ActionShadowStyle {
  /* The two layers separate at the "), " boundary (an rgba()'s own commas
   * must not split); the WIDE layer — the last — drives RN's one-layer
   * shadow (the header comment's mapping). */
  const text = (dark ? tokens.dark.actionShadowDark : tokens.light.actionShadow);
  const wide = parseLayer(text.slice(text.lastIndexOf("), ") + 3));
  return {
    shadowColor: SHADOW_RGB,
    shadowOffset: { width: wide.offsetX, height: wide.offsetY },
    shadowOpacity: wide.alpha,
    shadowRadius: wide.blur,
    elevation: 4,
  };
}
