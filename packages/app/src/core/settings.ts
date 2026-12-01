/**
 * App settings (§79) — the non-secret preferences file, `settings.json` in
 * the app-sandbox root. A SIBLING of `vault/`, deliberately: the key-loss
 * "start fresh" and every import wipes `vault/` only — the lock preference
 * must survive a re-key (the desktop keeps its settings through a reset the
 * same way). Nothing here is secret; plain JSON, synchronous
 * (expo-file-system/next), best-effort read: a corrupt or missing file
 * falls back to the defaults and never blocks the vault.
 */

import { File, Paths } from "expo-file-system/next";

export interface AppSettings {
  /**
   * §79 — the OPT-IN lock: fingerprint (or device-passcode) gate before the
   * vault opens. Default false: the app opens normally, with no PIN and no
   * fingerprint prompt (owner instruction on the v0.1.0 device report).
   */
  readonly biometricLock: boolean;
}

export const DEFAULT_SETTINGS: AppSettings = { biometricLock: false };

/** The one file this module owns. */
const NAME = "settings.json";

function settingsFile(): File {
  return new File(Paths.document, NAME);
}

/** Reads the settings; missing/corrupt ⇒ the defaults (never throws). */
export function readSettings(): AppSettings {
  const file = settingsFile();
  if (!file.exists) {
    return DEFAULT_SETTINGS;
  }
  try {
    const parsed = JSON.parse(file.textSync()) as { biometricLock?: unknown };
    return { biometricLock: parsed.biometricLock === true };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

/** Writes the settings atomically-enough for a boolean (single small file). */
export function writeSettings(next: AppSettings): void {
  settingsFile().writeSync(JSON.stringify(next));
}
