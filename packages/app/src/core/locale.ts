/**
 * The Language preference (§120, the bilingual fa/en round's app-level half)
 * — the theme.ts shape applied to the locale: a SecureStore KV item beside
 * the theme's, parsed defensively, never crashing boot.
 *
 * The preference is per-device (the vault carries no language — the spec's
 * own rule, the theme precedent): stored as `clavis.mobile.locale`, default
 * "en" (v0.21.0 ships with English; the owner flips to fa on their device).
 *
 * THE CURRENT-LOCALE MIRROR (the desktop's i18n-core shape): pure modules
 * that cannot read React context (libraryTree.ts's drag toasts, the import
 * flow's own failures) resolve their strings through this module instead —
 * `mirrorLocale()` at call time. The mirror defaults to "en", so the
 * node-pure suites (which assert the English sentences) stay green without
 * knowing the locale exists; App.tsx keeps it in sync with the UI state.
 */

import type { Locale } from "@clavis/strings";
import * as SecureStore from "expo-secure-store";

/** The secure-store item (never the keyPort's KEY_ITEM — that one is wiped). */
const LOCALE_ITEM = "clavis.mobile.locale";

const VALID: ReadonlySet<string> = new Set(["en", "fa"]);

/** Parses a stored value defensively (an unknown string → the default). */
function parseLocale(stored: string | null): Locale {
  return stored !== null && VALID.has(stored) ? (stored as Locale) : "en";
}

/** Reads the persisted preference (null/absent/corrupt/unreadable → "en"). */
export async function loadLocale(): Promise<Locale> {
  try {
    return parseLocale(await SecureStore.getItemAsync(LOCALE_ITEM));
  } catch {
    // A keystore read failure must never block boot — the default is the
    // English the app always spoke.
    return "en";
  }
}

/** Persists the choice. A write failure keeps the app on the in-memory
 *  choice for this process (the next launch just re-reads the old value). */
export async function saveLocale(locale: Locale): Promise<void> {
  try {
    await SecureStore.setItemAsync(LOCALE_ITEM, locale);
  } catch {
    // Same policy as loadLocale: language must never crash the app.
  }
}

/* ── the current-locale mirror (for pure, context-less consumers) ─────── */

let mirrored: Locale = "en";

/** The locale pure modules resolve their strings against. Defaults to
 *  "en" — the node-pure suites run against it unchanged. */
export function mirrorLocale(): Locale {
  return mirrored;
}

/** App.tsx calls this whenever the UI locale changes, so pure-module
 *  strings (tree toasts, import-flow failures) follow the live choice. */
export function setMirrorLocale(locale: Locale): void {
  mirrored = locale;
}

/* ── the Farsi-numerals preference (§139 A9, the eleven asks round) ──── */

/**
 * The numeral preference rides THIS module's shape (the locale seam's own
 * structure, per the spec): a device-local SecureStore item beside
 * `clavis.mobile.locale` — `clavis.mobile.faNumerals` — loaded at boot
 * beside the locale, never the vault, never synced. Farsi users default
 * ON: typed Latin digits map to ۰-۹ at the content inputs (write), stored
 * Latin digits shape at the content renders (see) — the STORED BYTES are
 * never rewritten (the map applies at input and at render only). The
 * en-locale null path: the toggle is fa-locale-only and every mapping
 * helper checks the mirror's locale first — an English process maps
 * nothing, whatever the item says.
 */
const FA_NUMERALS_ITEM = "clavis.mobile.faNumerals";

/** The stored spelling ("off" opts a fa user out; anything else — absent,
 *  corrupt, unreadable — is the ON default the ask ships with). */
const FA_NUMERALS_OFF = "off";

/** Reads the persisted preference (null/absent/corrupt/unreadable → ON). */
export async function loadFaNumerals(): Promise<boolean> {
  try {
    return (await SecureStore.getItemAsync(FA_NUMERALS_ITEM)) !== FA_NUMERALS_OFF;
  } catch {
    // Same policy as loadLocale: a keystore read failure keeps the ON
    // default — the preference must never block boot.
    return true;
  }
}

/** Persists the choice (a write failure keeps the in-memory choice for
 *  this process; the next launch re-reads the old value). */
export async function saveFaNumerals(on: boolean): Promise<void> {
  try {
    await SecureStore.setItemAsync(FA_NUMERALS_ITEM, on ? "on" : FA_NUMERALS_OFF);
  } catch {
    // Same policy as loadLocale: never crash on the keystore.
  }
}

let mirroredNumerals = true;

/** The numeral preference pure modules consult — its own mirror, kept in
 *  step by App.tsx (beside setMirrorLocale). Defaults to ON; the mapping
 *  helpers compose it with mirrorLocale() === "fa", so the node-pure
 *  suites (English mirrors) never map anything. */
export function mirrorFaNumerals(): boolean {
  return mirroredNumerals;
}

/** App.tsx calls this on boot and on every toggle flip. */
export function setMirrorFaNumerals(on: boolean): void {
  mirroredNumerals = on;
}
