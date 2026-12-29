/**
 * The Shared-credentials module preference (§180 ask 4, the v0.46.3 device
 * report): a per-device switch for the W5 shared-credentials module — the
 * scan/merge page (SharedView) and the shared marks/sheets on items. ON is
 * today's behavior (the default); OFF hides the module's surfaces. The
 * vault's bytes are NEVER touched by the switch — "shared" is data-derived
 * (an item living in two or more groups), and the switch only decides
 * whether the phone shows the tools around it.
 *
 * The shape mirrors core/sortPref.ts verbatim: the secure store's KV
 * namespace (never the keyPort's KEY_ITEM — that one is wiped), a
 * parse-defended load (unknown or corrupt values fall back to the default),
 * and a never-crashing save (the choice lives for the process on a write
 * failure).
 */

import * as SecureStore from "expo-secure-store";

export type SharedModulePref = "on" | "off";

/** ON = the module's surfaces show (the behavior every prior version had). */
export const DEFAULT_SHARED_MODULE: SharedModulePref = "on";

const ITEM = "clavis.mobile.sharedModule";

export function sharedModuleOn(pref: SharedModulePref): boolean {
  return pref === "on";
}

function parse(stored: string | null): SharedModulePref {
  return stored === "off" ? "off" : DEFAULT_SHARED_MODULE;
}

/** Reads the persisted choice (null/absent/corrupt → ON). */
export async function loadSharedModule(): Promise<SharedModulePref> {
  try {
    return parse(await SecureStore.getItemAsync(ITEM));
  } catch {
    // A keystore read failure must never block boot — the module shows
    // (the default) until a successful read lands.
    return DEFAULT_SHARED_MODULE;
  }
}

/** Persists the choice. A write failure keeps the in-memory choice for
 *  this process (the next launch re-reads the old value). */
export async function saveSharedModule(pref: SharedModulePref): Promise<void> {
  try {
    await SecureStore.setItemAsync(ITEM, pref);
  } catch {
    // Same policy as loadSharedModule: a display choice must never crash.
  }
}
