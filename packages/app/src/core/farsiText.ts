/**
 * The eleven asks A8's rune predicate — hasFarsiScript — and the fate of
 * the font rule that once lived beside it.
 *
 * UX Round 16 A5 (§171) RETIRED contentFontStyle: the owner's ask ("the
 * font changes which I dont like" — the editor's mono voice died) means
 * every content input now renders the app's ONE reading face (Vazirmatn —
 * AppText/AppTextInput's own default), exactly like the reading surfaces.
 * The helper is gone and its seats dropped the style prop; hasFarsiScript
 * STAYS — the §139 A9 numeral preference's rune gate (farsiDigits) reads
 * it to decide when stored Latin digits shape to ۰-۹.
 *
 * Node-pure (D36): no react-native imports.
 */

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
