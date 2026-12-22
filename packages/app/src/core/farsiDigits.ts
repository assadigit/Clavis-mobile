/**
 * The eleven asks A9 — the Farsi-numerals preference's pure mechanism
 * (§139's recorded shape): the digit map the content seats use at INPUT
 * (write) and at RENDER (display) when a Farsi user keeps the preference
 * ON. THE STORED-BYTES RULE: the map never touches the store — it is
 * applied at the onChangeText seam (what the owner typed is what the
 * vault keeps) and at the read-only content renders (see), never at
 * save, never inside the store, never on a controlled input's value prop
 * (a shaped display text fed back through onChangeText would rewrite the
 * bytes the owner never typed).
 *
 * The rune rule (A8's own precedent at the same seats): digits map ONLY
 * when the text carries Farsi script — the owner's ask is "farsi content
 * texts with farsi numerals", so a pure-Latin secret/key value keeps its
 * Latin digits exactly (the Latin voice A8 preserved for the same
 * inputs), while "کد 123" maps its digits. The chrome (ISO dates, the
 * §88 counts) is Latin by construction — pure digits and dates never
 * carry script, the gate leaves them alone.
 *
 * Node-pure (D36): no react-native imports — the mirrors (locale.ts) are
 * the only stateful seam, and their English defaults keep every pure
 * suite mapping nothing.
 */

import { hasFarsiScript } from "./farsiText";
import { mirrorFaNumerals, mirrorLocale } from "./locale";

/** Latin 0-9 → Farsi ۰-۹ (U+06F0–U+06F9) — rune-count-preserving (1:1), so
 *  rune ranges (the A6 match accents) stay valid over the shaped text. */
export function toFarsiDigits(text: string): string {
  return text.replace(/[0-9]/g, (d) => String.fromCharCode(0x06f0 + d.charCodeAt(0) - 0x30));
}

/** The preference's active composition: a fa locale with the numeral
 *  preference ON. The en-locale null path answers here — an English
 *  process maps nothing, whatever the stored item says. */
export function faNumeralsActive(): boolean {
  return mirrorLocale() === "fa" && mirrorFaNumerals();
}

/** The WRITE map — the content inputs' onChangeText applies this to the
 *  live text: Farsi-scripted text maps its Latin digits to ۰-۹ as the
 *  owner types; every other text passes through untouched. */
export function mapTypedDigits(text: string): string {
  return faNumeralsActive() && hasFarsiScript(text) ? toFarsiDigits(text) : text;
}

/** The DISPLAY shape — the content-bearing renders apply this to the
 *  STORED text (read-only: the bytes never change): stored Latin digits
 *  shape to ۰-۹ when the rendered text carries Farsi script. Rune-wise
 *  identical to the write map (one rule, two named entry points — the
 *  pins and the seats each say which path they ride). */
export function shapeDigits(text: string): string {
  return faNumeralsActive() && hasFarsiScript(text) ? toFarsiDigits(text) : text;
}
