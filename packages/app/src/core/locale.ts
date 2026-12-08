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
