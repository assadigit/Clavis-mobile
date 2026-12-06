/**
 * The tree's sort-mode preference (the library-UX round): the same five
 * modes the desktop's list header gained, persisted app-locally beside the
 * theme choice — the secure store's KV namespace, never the vault (a
 * per-device display choice; the vault's Settings block carries nothing
 * for it, exactly like the theme).
 *
 * The shape mirrors core/theme.ts verbatim: a parse-defended load (unknown
 * or corrupt values fall back to the default), a never-crashing save (the
 * choice lives for the process on a write failure), and the type imported
 * from the one source (libraryTree.ts's SortMode).
 */

import * as SecureStore from "expo-secure-store";
import { DEFAULT_SORT_MODE, type SortMode } from "./libraryTree";

export type { SortMode };

/** The secure-store item (never the keyPort's KEY_ITEM — that one is wiped). */
const SORT_ITEM = "clavis.mobile.treeSort";

const VALID: ReadonlySet<string> = new Set([
  "manual",
  "name-asc",
  "name-desc",
  "recent-used",
  "recent-added",
]);

/** Parses a stored value defensively (an unknown string → the default). */
function parseMode(stored: string | null): SortMode {
  return stored !== null && VALID.has(stored) ? (stored as SortMode) : DEFAULT_SORT_MODE;
}

/** Reads the persisted mode (null/absent/corrupt → the default). */
export async function loadTreeSort(): Promise<SortMode> {
  try {
    return parseMode(await SecureStore.getItemAsync(SORT_ITEM));
  } catch {
    // A keystore read failure must never block boot — the tree renders in
    // its manual order until a successful read lands.
    return DEFAULT_SORT_MODE;
  }
}

/** Persists the choice. A write failure keeps the app on the in-memory
 *  choice for this process (the next launch re-reads the old value). */
export async function saveTreeSort(mode: SortMode): Promise<void> {
  try {
    await SecureStore.setItemAsync(SORT_ITEM, mode);
  } catch {
    // Same policy as loadTreeSort: display state must never crash the app.
  }
}
