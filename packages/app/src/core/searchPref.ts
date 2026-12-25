/**
 * The search-scope preference (§126 W2, the §59 amendment's setting): the
 * "Redact content from search" toggle — DEVICE-LOCAL, never the vault (the
 * §105 locale/appearance precedent: a privacy preference belongs to the
 * device; G3 holds — a vault import/export carries no trace).
 *
 * The semantics are the owner's own: OFF (the DEFAULT) = nothing redacted
 * = the full content search (the original mandate's intent); ON = today's
 * §59 metadata-only index. The engine gates on it LIVE — an instant
 * re-index on flip, no restart (the model re-reads the store the moment
 * the toggle moves).
 *
 * The shape mirrors core/locale.ts + core/sortPref.ts verbatim: a
 * parse-defended load (an unknown or corrupt value falls back to the
 * default OFF), a never-crashing save (the choice lives for this process
 * on a write failure), SecureStore KV — never the keyPort's KEY_ITEM.
 */

import * as SecureStore from "expo-secure-store";

/** The secure-store item (never the keyPort's KEY_ITEM — that one is wiped). */
const SCOPE_ITEM = "clavis.mobile.searchRedact";

/**
 * Reads the persisted preference (null/absent/corrupt/unreadable → false,
 * the default OFF = the full content search).
 */
export async function loadSearchRedact(): Promise<boolean> {
  try {
    const stored = await SecureStore.getItemAsync(SCOPE_ITEM);
    return stored === "true";
  } catch {
    // A keystore read failure must never block boot — the default is the
    // full-content search (nothing redacted).
    return false;
  }
}

/**
 * Persists the choice. A write failure keeps the app on the in-memory
 * choice for this process (the next launch re-reads the old value).
 */
export async function saveSearchRedact(redact: boolean): Promise<void> {
  try {
    await SecureStore.setItemAsync(SCOPE_ITEM, redact ? "true" : "false");
  } catch {
    // Same policy as loadSearchRedact: a display preference must never
    // crash the app.
  }
}
