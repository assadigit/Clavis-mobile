/**
 * The emoji search (docs/picker/SPEC.md §5) — pure, offline, no model.
 *
 * The rule: match the dataset `name`, across ALL categories. Case does
 * not matter; EVERY typed word must match. Farsi speakers type their own
 * words — the alias table (core/marksAlias.ts) lets «ایمیل» stand for
 * "mail"/"email" before the English names are searched.
 *
 * The module also owns the dataset itself (the full `by-group` set the
 * sheet renders — §178: nothing here ever filters the browse view) and
 * the one-place "is this glyph in the set" check the Recently used list
 * uses to drop unknown values (§6).
 */

import dataByGroup from "unicode-emoji-json/data-by-group.json";
import { queryWords, wordMatchesName } from "./marksAlias";

/** One dataset category — the emoji side's chips (the dataset's own group
 *  names, Android's picker words; data, never localized). */
export interface EmojiCategory {
  readonly name: string;
  readonly emojis: ReadonlyArray<EmojiEntry>;
}

export interface EmojiEntry {
  readonly emoji: string;
  readonly name: string;
}

/** The full dataset, by group — nothing pruned (the §178 rule). */
export const EMOJI_CATEGORIES: ReadonlyArray<EmojiCategory> = (
  dataByGroup as Array<{ name: string; emojis: Array<{ emoji: string; name: string }> }>
).map((g) => ({
  name: g.name,
  emojis: g.emojis.map((e) => ({ emoji: e.emoji, name: e.name })),
}));

/** Every emoji of every category, in dataset order — the search's span. */
const ALL: ReadonlyArray<EmojiEntry> = EMOJI_CATEGORIES.flatMap((c) => c.emojis);

/** Glyph → entry (the dataset has no duplicate glyphs; the first wins). */
export const EMOJI_BY_GLYPH: ReadonlyMap<string, EmojiEntry> = new Map(ALL.map((e) => [e.emoji, e]));

/** Is this glyph in the dataset? (The recent list drops values that are
 *  not — a glyph a newer dataset retired, or a corrupt string.) */
export function isKnownEmoji(glyph: string): boolean {
  return EMOJI_BY_GLYPH.has(glyph);
}

/**
 * Every emoji whose name matches the query — case-insensitive, EVERY
 * typed word must match (a word matches when it, or an English word it
 * stands for through the alias table, is part of the name). An empty or
 * blank query is not a search: the result is empty and the caller shows
 * the browse view instead.
 */
export function searchEmoji(query: string): ReadonlyArray<EmojiEntry> {
  const words = queryWords(query);
  if (words.length === 0) {
    return [];
  }
  return ALL.filter((entry) => words.every((word) => wordMatchesName(word, entry.name)));
}
