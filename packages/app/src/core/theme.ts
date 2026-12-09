/**
 * The Appearance preference (§86, Build Session 10 — the v0.8.0 device
 * report: "settings options is empty"; the desktop's Settings has the dark
 * mode toggle, so mobile ships the three-way choice).
 *
 * The preference is app-local (the vault's Settings object carries nothing
 * for theme — the desktop's dark mode is html.solid, also app-local), stored
 * in the secure store's KV item namespace next to the wrapped key (its own
 * item name; the key-loss wipe only touches KEY_ITEM). Default: "system" —
 * the v0.8.0-and-earlier behavior (NativeWind followed the OS).
 *
 * Resolution: tailwind.config's `darkMode: "class"` + the `dark` class on
 * the app root (App.tsx) — the manual choice and the OS scheme both funnel
 * into one boolean. Pure module (no React imports) beside its consumer.
 */

import * as SecureStore from "expo-secure-store";

/** The stored preference. "system" follows the OS (the pre-§86 behavior). */
export type ThemePref = "system" | "light" | "dark";

/** The secure-store item (never the keyPort's KEY_ITEM — that one is wiped). */
const THEME_ITEM = "clavis.mobile.theme";

const VALID: ReadonlySet<string> = new Set(["system", "light", "dark"]);

/** Parses a stored value defensively (an unknown string → the default). */
function parsePref(stored: string | null): ThemePref {
  return stored !== null && VALID.has(stored) ? (stored as ThemePref) : "system";
}

/** Reads the persisted preference (null/absent/corrupt → "system"). */
export async function loadThemePref(): Promise<ThemePref> {
  try {
    return parsePref(await SecureStore.getItemAsync(THEME_ITEM));
  } catch {
    // A keystore read failure must never block boot — the default is the
    // OS-following behavior the app always had.
    return "system";
  }
}

/** Persists the choice. A write failure keeps the app on the in-memory
 *  choice for this process (the next launch just re-reads the old value). */
export async function saveThemePref(pref: ThemePref): Promise<void> {
  try {
    await SecureStore.setItemAsync(THEME_ITEM, pref);
  } catch {
    // Same policy as loadThemePref: appearance must never crash the app.
  }
}

/** The effective theme: the manual choice, or the OS scheme under "system". */
export function effectiveDark(pref: ThemePref, osDark: boolean): boolean {
  if (pref === "dark") {
    return true;
  }
  if (pref === "light") {
    return false;
  }
  return osDark;
}
