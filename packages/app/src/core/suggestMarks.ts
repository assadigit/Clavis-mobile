/**
 * Suggestions from the name (docs/picker/SPEC.md §7) — pure, offline,
 * no model, no network.
 *
 * `suggestMarks(name, mode, catalog)` returns up to seven marks that
 * match the words of an entry's or a custom field's NAME — never its
 * value, password or notes (the caller passes the name alone; this
 * module cannot reach anything else). A suggestion is never applied
 * automatically: the sheet shows the row and a tap is the only commit.
 *
 * The rule: split the name into words; ignore words under three letters;
 * match WHOLE words, never fragments. The order is the spec's — a brand
 * match first, then the alias table's marks (core/marksAlias.ts), then
 * lucide and emoji names that hold the word.
 *
 * The catalog (the brands' labels + aliases, the lucide names, the emoji
 * entries) is injected by the caller: the icon pack lives in ui/ with
 * the lucide components, which core never imports. Any alias mark the
 * catalog does not carry is dropped, so a pack change never surfaces a
 * dead cell.
 */

import { aliasGroupFor } from "./marksAlias";

/** What the sheet may suggest: both kinds, or emoji only (the
 *  custom-field seat — SPEC §4's third row). */
export type SuggestMode = "both" | "emoji";

export interface BrandWords {
  readonly slug: string;
  /** The label and every alias, as given (lowercased here). */
  readonly words: readonly string[];
}

export interface SuggestCatalog {
  readonly brands: readonly BrandWords[];
  /** The 2027-01-01 round: the Iran pack's own words (the fa label + the
   *  en label + the aliases) — an entry named «بانک ملت» or "Mellat"
   *  suggests iran:bank-mellet the way "Gmail" suggests brand:gmail. */
  readonly iran?: readonly BrandWords[];
  /** Every lucide export name the pack carries. */
  readonly lucide: ReadonlySet<string>;
  /** Glyph → its dataset entry (the name is what matches). */
  readonly emoji: ReadonlyMap<string, { readonly name: string }>;
}

/** The limit (SPEC §7: "up to 7 marks"). */
export const SUGGEST_LIMIT = 7;

/** A suggestion in the sheet's own vocabulary: a lucide export name, a
 *  "brand:<slug>", or an emoji glyph. */
export type Suggestion = string;

/** Splits a NAME into the words that may match: lowercase, letters of any
 *  script only (digits and punctuation separate), three letters or more. */
export function nameWords(name: string): readonly string[] {
  return name
    .toLowerCase()
    .split(/[^\p{L}\u200C]+/u)
    .flatMap((w) => w.split("\u200C"))
    .filter((w) => w.length >= 3);
}

/** A candidate text's whole words (a lucide name splits on its camel
 *  humps: "CreditCard" → credit, card; a brand label on spaces). */
function wordsOf(text: string): readonly string[] {
  const spaced = text.replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase();
  return spaced.split(/[^a-z0-9\u0600-\u06FF]+/u).filter((w) => w !== "");
}

/** Does the candidate text hold the word as a WHOLE word? */
function holdsWord(text: string, word: string): boolean {
  return wordsOf(text).includes(word);
}

/**
 * The marks that match the name's words, in the spec's order, deduped,
 * capped at seven. Empty when nothing matches (the row hides) or the
 * name is blank.
 */
export function suggestMarks(name: string, mode: SuggestMode, catalog: SuggestCatalog): Suggestion[] {
  const words = nameWords(name);
  if (words.length === 0) {
    return [];
  }
  const out: Suggestion[] = [];
  const seen = new Set<string>();
  const wants = (value: string): boolean => {
    if (seen.has(value)) {
      return false;
    }
    if (mode === "emoji" && !catalog.emoji.has(value)) {
      return false;
    }
    return true;
  };
  const add = (value: string): void => {
    if (out.length >= SUGGEST_LIMIT || !wants(value)) {
      return;
    }
    seen.add(value);
    out.push(value);
  };
  /** Is a value live in the catalog? (An alias mark the packs dropped.)
   *  The vocabulary decides the lookup: "brand:<slug>" → the brands;
   *  "iran:<slug>" → the Iran pack; a Capitalised identifier → the
   *  lucide names; anything else → emoji. */
  const live = (value: string): boolean =>
    value.startsWith("brand:")
      ? catalog.brands.some((b) => b.slug === value.slice("brand:".length))
      : value.startsWith("iran:")
        ? (catalog.iran ?? []).some((b) => b.slug === value.slice("iran:".length))
        : /^[A-Z]/.test(value)
          ? catalog.lucide.has(value)
          : catalog.emoji.has(value);

  /* 1. Brand match — the name's words against every word of every label
   *    and alias (an alias may be a phrase: "git hub"). The Iran pack
   *    (the 2027-01-01 round) answers the SAME rule with its own
   *    vocabulary — Persian words match whole («ملت», «اسنپ») because
   *    nameWords splits on any script's letters. */
  for (const word of words) {
    for (const brand of catalog.brands) {
      if (brand.words.some((w) => w.toLowerCase().split(/\s+/).includes(word))) {
        add("brand:" + brand.slug);
      }
    }
    for (const iran of catalog.iran ?? []) {
      if (iran.words.some((w) => w.toLowerCase().split(/\s+/).includes(word))) {
        add("iran:" + iran.slug);
      }
    }
  }
  /* 2. The alias table — each word's concept marks. */
  for (const word of words) {
    const group = aliasGroupFor(word);
    if (group !== undefined) {
      for (const value of group.marks) {
        if (live(value)) {
          add(value);
        }
      }
    }
  }
  /* 3. Lucide and emoji names that hold the word. */
  for (const word of words) {
    for (const name_ of catalog.lucide) {
      if (holdsWord(name_, word)) {
        add(name_);
      }
    }
    for (const [glyph, entry] of catalog.emoji) {
      if (holdsWord(entry.name, word)) {
        add(glyph);
      }
    }
  }
  return out;
}
