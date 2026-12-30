/**
 * The mark alias table (docs/picker/SPEC.md §5 + §7): the small set of
 * everyday concepts the picker knows by name in BOTH languages.
 *
 * The emoji dataset's names are English. A Farsi speaker types «ایمیل»,
 * not "mail" — this table is the bridge: a typed word that belongs to a
 * group counts as every word of that group (search, §5), and a word of
 * the entry's name picks the group's marks (suggestions, §7).
 *
 * Pure data + pure helpers — no React, no store, no network. The table
 * is the spec's own (extend as sensible): every group carries its English
 * words and, where the language has a word for it, its Farsi twin.
 */

export interface AliasGroup {
  /** Every word of the concept — English AND Farsi, lowercase. Farsi
   *  compound words keep their ZWNJ (‌) as written («وای‌فای»); the
   *  lookup compares word by word, so «وای فای» typed with a space
   *  resolves too. */
  readonly words: readonly string[];
  /** The concept's marks (SPEC §7's "the alias table" step): a lucide
   *  export name, a "brand:<slug>", or an emoji glyph — the sheet's own
   *  vocabulary. Suggestions drop any value the packs no longer carry,
   *  so a pack change never surfaces a dead cell. */
  readonly marks: readonly string[];
}

export const ALIAS_GROUPS: readonly AliasGroup[] = [
  { words: ["mail", "email", "ایمیل"], marks: ["brand:gmail", "📧"] },
  { words: ["bank", "بانک"], marks: ["Landmark", "PiggyBank", "🏦"] },
  { words: ["card", "کارت"], marks: ["CreditCard", "💳"] },
  { words: ["password", "رمز"], marks: ["Key", "Lock", "🔑"] },
  { words: ["key", "token", "api", "کلید", "توکن"], marks: ["Key", "Hash", "🔑", "🔐"] },
  { words: ["server", "hosting", "سرور"], marks: ["Cloud", "HardDrive", "🖥️"] },
  { words: ["wifi", "wi-fi", "وای‌فای"], marks: ["Wifi", "📶"] },
  { words: ["phone", "تلفن"], marks: ["Smartphone", "☎️", "📱"] },
  { words: ["work", "کار"], marks: ["Briefcase", "💼"] },
  { words: ["home", "خانه"], marks: ["Home", "🏠"] },
  { words: ["shop", "store", "فروشگاه"], marks: ["Receipt", "🛒", "🛍️"] },
  { words: ["money", "finance", "پول"], marks: ["Coins", "Banknote", "Wallet", "💰"] },
  { words: ["currency", "ارز"], marks: ["Bitcoin", "CircleDollarSign", "💱"] },
  { words: ["prompt", "پرامپت"], marks: ["Sparkles", "Brain", "✨"] },
  { words: ["note", "یادداشت"], marks: ["Notebook", "ClipboardList", "📝"] },
  { words: ["travel", "سفر"], marks: ["Plane", "Luggage", "Map", "✈️"] },
];

/** The ZWNJ (zero-width non-joiner) — Farsi's compound-word glue. */
const ZWNJ = "\u200C";

/** One lookup word: lowercase, ZWNJ kept (the exact form is a key). */
function norm(word: string): string {
  return word.trim().toLowerCase();
}

/** Every word of every group, each pointing at its group — the lookup
 *  index (built once; exact-word matches only, never substrings, so
 *  «کار» (work) never fires on «کاربر» (user)). A ZWNJ compound indexes
 *  BOTH its whole form and its parts, so «وای‌فای» resolves whether it is
 *  typed joined or with a space. */
const BY_WORD: ReadonlyMap<string, AliasGroup> = new Map(
  ALIAS_GROUPS.flatMap((group) =>
    group.words.flatMap((word) => {
      const parts = norm(word).split(ZWNJ).filter((part) => part.length >= 2);
      return [norm(word), ...parts].map((key) => [key, group] as const);
    }),
  ),
);

/** The group a typed word belongs to (exact match, case-insensitive), or
 *  undefined when the word is not in the table. */
export function aliasGroupFor(word: string): AliasGroup | undefined {
  return BY_WORD.get(norm(word));
}

/** Is this character a Farsi letter? (The script range without the
 *  Arabic-script digits and punctuation.) Used to tell the two halves of
 *  a group apart. */
function isFarsiWord(word: string): boolean {
  return /[\u0600-\u06FF]/.test(word);
}

/** The group's ENGLISH words — what a Farsi typed word resolves to before
 *  it searches the English dataset names. */
export function englishWordsOf(group: AliasGroup): readonly string[] {
  return group.words.filter((w) => !isFarsiWord(w)).map(norm);
}

/** The English words a typed word stands for: the word itself, plus the
 *  English words of its group when it belongs to one. (A word with no
 *  group stands for itself alone — the plain §5 rule.) */
export function searchTermsFor(word: string): readonly string[] {
  const own = norm(word);
  const group = aliasGroupFor(own);
  if (group === undefined) {
    return [own];
  }
  return Array.from(new Set([own, ...englishWordsOf(group)]));
}

/** The marks a typed/checked word's group carries (the concept's own
 *  suggestions); empty for a word outside the table. */
export function marksFor(word: string): readonly string[] {
  return aliasGroupFor(word)?.marks ?? [];
}

/** Splits a typed query into lookup words: lowercase, ZWNJ read as a word
 *  break (so «وای‌فای» is looked up as «وای» + «فای», each resolving to
 *  the wifi group), whitespace-separated, empties dropped. */
export function queryWords(query: string): readonly string[] {
  return query
    .toLowerCase()
    .split(new RegExp(`[\\s${ZWNJ}]+`))
    .map((w) => w.trim())
    .filter((w) => w !== "");
}

/** Does a single lookup word match a text (an English dataset name), by
 *  the §5 rule: the word, or any English word it stands for, is a
 *  substring of the text. Both sides lowercase. */
export function wordMatchesName(word: string, name: string): boolean {
  const haystack = name.toLowerCase();
  return searchTermsFor(word).some((term) => haystack.includes(term));
}
