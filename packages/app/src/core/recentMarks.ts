/**
 * Recently used marks (docs/picker/SPEC.md §6): the last seven picks,
 * newest first, no duplicates — persisted app-locally, NEVER in the vault
 * (a per-device convenience, exactly like the sort preference).
 *
 * The shape mirrors core/sortPref.ts verbatim: a parse-defended load
 * (absent, corrupt or unknown values fall away; a read failure never
 * crashes), a never-crashing save, and no React. The stored shape is a
 * JSON array of mark values — the emoji itself, a lucide export name, or
 * "brand:<slug>" — so the vault's own vocabulary is the only one here.
 *
 * "Drop unknown values when loading": this module cannot know the icon
 * packs (they live in ui/, with the lucide components), so the caller
 * hands in the one predicate that does (`isKnown`). Everything that
 * touches the store takes it; the pure helpers are testable alone.
 */

import * as SecureStore from "expo-secure-store";

/** The secure-store item (never the keyPort's KEY_ITEM — that one is wiped). */
export const RECENT_ITEM = "clavis.mobile.recentMarks";

/** The spec's count: the last seven picks. */
export const RECENT_LIMIT = 7;

/** Does the value belong to the known set? (The caller's predicate.) */
export type KnownMark = (value: string) => boolean;

/** Newest first, no duplicates, capped at the limit — the pure rule. */
export function pushRecent(marks: ReadonlyArray<string>, value: string): string[] {
  if (value === "") {
    return [...marks];
  }
  return [value, ...marks.filter((m) => m !== value)].slice(0, RECENT_LIMIT);
}

/** Parses a stored value defensively: not JSON → empty; not an array →
 *  empty; non-strings dropped; unknown values dropped (the caller's
 *  predicate); duplicates collapsed (first occurrence wins); capped. */
export function parseRecent(stored: string | null, isKnown: KnownMark): string[] {
  if (stored === null) {
    return [];
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(stored);
  } catch {
    return [];
  }
  if (!Array.isArray(parsed)) {
    return [];
  }
  const out: string[] = [];
  for (const raw of parsed) {
    if (typeof raw !== "string" || raw === "" || !isKnown(raw)) {
      continue;
    }
    if (!out.includes(raw)) {
      out.push(raw);
    }
    if (out.length === RECENT_LIMIT) {
      break;
    }
  }
  return out;
}

/** Reads the persisted list (absent/corrupt/unknown → fewer or none; a
 *  read failure → none — display state must never block the sheet). */
export async function loadRecentMarks(isKnown: KnownMark): Promise<string[]> {
  try {
    return parseRecent(await SecureStore.getItemAsync(RECENT_ITEM), isKnown);
  } catch {
    return [];
  }
}

/** Persists the list. A write failure keeps the in-memory list for this
 *  process (the next open re-reads the old value). */
export async function saveRecentMarks(marks: ReadonlyArray<string>): Promise<void> {
  try {
    await SecureStore.setItemAsync(RECENT_ITEM, JSON.stringify(marks.slice(0, RECENT_LIMIT)));
  } catch {
    // Same policy as the sort preference: display state must never crash.
  }
}
