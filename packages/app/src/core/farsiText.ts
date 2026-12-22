/**
 * The eleven asks A8 — the rune-wise font rule ("vazir font must be entirely
 * applied anytime user writes farsi"): the content inputs render Vazirmatn
 * whenever the text carries Farsi script runes, and keep the caller's
 * monospace voice otherwise (the secret/key Latin voice survives).
 *
 * Node-pure (D36): no react-native imports — the UI seats call
 * contentFontStyle(text) inline in their style props.
 */

/** The one family the app registers (AppText's APP_FONT_FAMILY twin —
 *  repeated here so the module stays node-pure, no react-native import). */
const VAZIR = "Vazirmatn";
/** The content inputs' Latin voice (the editor's MONO_STYLE idiom). */
const MONO = "monospace";

/**
 * hasFarsiScript: true when the text carries at least one Arabic-script
 * rune — the Farsi alphabet's own blocks (Arabic U+0600–U+06FF, the
 * supplements U+0750–U+077F, the presentation forms U+FB50–U+FDFF and
 * U+FE70–U+FEFF). ZWNJ (U+200C) is a JOINER, not a letter — it never
 * counts alone (the half-space inside Farsi words is typography, not
 * script). Farsi digits (U+06F0–U+06F9) live INSIDE the Arabic block and
 * count — a Farsi-numeral value is Farsi content.
 */
export function hasFarsiScript(text: string): boolean {
  return /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/.test(text);
}

/**
 * contentFontStyle: the per-input font pick — Vazirmatn the moment the
 * text carries Farsi script (the owner's ask: Farsi never falls to the
 * system's ugly default face), the caller's monospace otherwise (the
 * secret/key Latin voice). The style is derived from the LIVE text, so
 * the input re-faces as the owner types.
 */
export function contentFontStyle(text: string): { fontFamily: string } {
  return { fontFamily: hasFarsiScript(text) ? VAZIR : MONO };
}
