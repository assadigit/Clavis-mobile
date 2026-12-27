/**
 * CLAVIS — search & ranking (SPEC §5.1). ONE module folding the two desktop
 * sources into the core (01-ANALYSIS.md §5):
 *
 *  - internal/search/search.go (v1.16.0): the tiers/filters/ranking engine
 *    (BuildEntries, ParseQuery, IsSubsequence, Search). Go line numbers cite
 *    every parity choice; Go-exported names stay PascalCase (D§68).
 *  - frontend/src/lib/clavis/search.ts: the same algorithm the webview
 *    re-typed, plus the frontend-only additions — folders (categories) in
 *    the index, homeEntries, compareRecent, and the Recent-10 default list
 *    (RECENT_LIMIT, desktop D§51 / mobile D14).
 *
 * THE documented algorithm (search.go:1-16 / search.ts:1-19):
 *
 * 1. The query is split on whitespace into tokens. A token starting with
 *    "#" restricts to entries whose tags match (case-insensitive); a token
 *    starting with "@" restricts to a category name; any other token is a
 *    plain word. ALL tokens must match (AND).
 * 2. A plain word matches when it is a case-insensitive PREFIX of, or a
 *    fuzzy SUBSEQUENCE of, any of: name, key, note, category name, tag.
 *    ("ghtk" finds "GitHub token".) S9 (2026-12-18, the S2 §134 repair
 *    mirrored from the desktop) adds the same three guards, symmetric with
 *    the desktop's engine:
 *      a. SHORT-WORD GUARD — a word of 1–2 runes matches only as a name
 *         PREFIX (or an exact name); the subsequence tier and every other
 *         metadata field are closed to it (a single letter was a
 *         subsequence of nearly every row, so "f" matched everything and
 *         the palette stopped being a filter).
 *      b. COVERAGE FLOOR — a subsequence match must cover at least a
 *         quarter of the field's runes (runes(field) ≤ 4 × runes(word));
 *         "gh" inside "GitHub token" stops matching, "ghtk" still finds it.
 *      c. CONTENT TOKEN RULE — a word matches an entry's CONTENT (value +
 *         custom-field values + group document, the §126 W2 scope) only as
 *         a TOKEN match: a case-insensitive prefix of a whole token, the
 *         word as a whole run inside a larger token ("graf" inside
 *         "FAKE-grafana-token"), or — for a separator-bearing word
 *         ("prod-db-7") — an ordered segment walk over the token list. The
 *         unbounded cross-token subsequence ("g"…"r"…"a"…"f" scattered
 *         across a 400-rune document) is CLOSED. The deliberate asymmetry,
 *         documented like the desktop's: a 1–2 rune word still CONTENT-
 *         matches as a token prefix (content tokens are long,
 *         "FAKE-ghp-…", so a 2-rune prefix is a meaningful filter there)
 *         while staying closed on the metadata tier.
 * 3. Secret values are NEVER matched — they are not part of the index.
 * 4. Ranking: exact name match first, then name prefix, then anything
 *    else; within the same tier: pinned, then useCount, then lastUsedAt.
 * 5. Empty query: pinned first, then most-used (Search). The palette home
 *    list shows the 10 most recently used entries topped up with
 *    pinned/most-used (buildTopEntries). The Go header comment's "the
 *    popup shows 8 rows" is doc drift — code wins, RECENT_LIMIT = 10 (D14).
 *
 * Go↔frontend reconciliation (ONE implementation serves both mirrored test
 * files; Go semantics win for the shared engine, frontend semantics for the
 * frontend-only features — every site documents its own resolution):
 *
 *   Entry ≡ SearchEntry    — the frontend's type is the superset (folders);
 *   Search ≡ searchEntries — one engine, two desktop names (aliased);
 *   ParseQuery ≡ parseQuery — same;
 *   BuildEntries ≠ buildSearchEntries — Go's index has NO folder rows
 *       (buildSearchEntries appends them, search.ts:75-94);
 *   compareEntries — Go's strings.Compare name tiebreak, not the frontend's
 *       localeCompare (compareStrings below);
 *   IsSubsequence — Go's rune indexing, not the frontend's UTF-16 units;
 *   epochMillis — Go's RFC3339Nano gate, not bare Date.parse;
 *   ParseQuery splitting — Go's strings.Fields space set, not /\s+/.
 *   compareRecent / homeEntries / buildTopEntries / RECENT_LIMIT —
 *       frontend-only, mirrored verbatim from search.ts / rows.tsx.
 */
import { DocumentPlainText } from "../store/richdoc";
import type { CustomField, EntryKind, Item, VaultData } from "../store/model";
import type { UIVaultData } from "../service/service";

/**
 * The vault shapes the index reads: the store's VaultData (Go's
 * BuildEntries input) OR the service's redacted UIVaultData (the desktop
 * frontend twin's input — the app-side callers pass the state envelope).
 * Both yield the same entries: the index reads names/keys/notes/tags/
 * field-NAMES and metadata only — never values — and the envelope's
 * name-only fields view is exactly the slice it reads (§59; the
 * values-never-matched rule makes the two inputs index-identical).
 */
export type IndexableVault = VaultData | UIVaultData;

/**
 * §126 W2 (the §59 amendment, search-only): the full-content scope. With
 * `content: true` AND a store VaultData input, BuildEntries also carries
 * each entry's CONTENT — the item's value + custom-field VALUES + group
 * document text — in an optional `content` field that matches at TIER 1
 * only (a content hit ranks like a note hit; names keep tiers 3/2). The
 * default (and the UIVaultData path, and content:false) builds TODAY's
 * index byte-identically — no content field at all (§59 intact).
 *
 * The content lives in memory only: never persisted, never rendered; a hit
 * reveals the row (name), never the matched text. G1: this is the search
 * amendment's own surface — the redaction envelope (snapshots, previews,
 * clipboard verdicts) is untouched.
 */
export interface BuildOptions {
  content?: boolean;
}

/**
 * SearchEntry is the indexed view of an item, group or folder — NO values
 * (they are redacted at the boundary and never enter the index). Field
 * names follow the frontend's search.ts:23-38 (the supertype of Go's
 * search.Entry, search.go:28-39).
 */
export interface SearchEntry {
  kind: EntryKind | "category";
  id: string;
  name: string;
  key: string; // "" for groups and categories
  note: string; // "" for groups and categories
  categoryName: string; // "" when no category (folders are not "in" one)
  /**
   * Parent category id for kind "category" ("" = top level); "" for items
   * and groups. Read by the palette's folder navigation (v1.11.0,
   * desktop D§51). (search.ts:30-33)
   */
  parentId: string;
  tags: string[];
  /**
   * The item's custom-field NAMES (desktop v1.17.0 §59) — matched like
   * note. Field VALUES are never part of the index (the
   * values-never-matched rule extends to them).
   */
  fieldNames: string[];
  /**
   * §126 W2: the entry's CONTENT (item value + custom-field values joined,
   * or a document group's text) — present ONLY when BuildOptions.content
   * asked for it AND the input was the store's full VaultData. Absent on
   * the UIVaultData path (the redacted input yields "" — the parity
   * harness unchanged) and when the scope toggle is ON (today's §59 index
   * builds no content field at all). Matched at tier 1 only.
   */
  content?: string;
  pinned: boolean;
  useCount: number;
  lastUsedAt: number; // epoch ms; 0 when never used
}

/**
 * Entry is Go's search.Entry (search.go:28-39), aliased to the frontend's
 * superset SearchEntry: the shared engine reads exactly the Go fields, and
 * the Go surface never sees a folder row (BuildEntries does not emit them),
 * so the widened kind is unreachable through it.
 */
export type Entry = SearchEntry;

/**
 * BuildEntries indexes a vault (skips soft-deleted, skips values).
 * (search.go:42-77) — items first, then groups; folders are NOT part of the
 * Go index (the desktop frontend added them in v1.11.0 — buildSearchEntries
 * below). Go's `DeletedAt != nil` treats a non-nil pointer to "" as deleted
 * and nil as live: `!= null` mirrors both (JSON absent ⇔ undefined ⇔ nil).
 *
 * §126 W2: opts.content builds the optional content field — ONLY when the
 * input is the store's full VaultData (a UIVaultData input yields "" on
 * every content path: its values are redacted to "" and documents absent,
 * so the redacted path is index-identical to today's — the parity harness
 * unchanged). A full-vault string discriminates the two: UIItem's value is
 * always "" for masked items, but VaultData's Item.value may be anything —
 * so the DISCRIMINATOR is the shape itself: data.items carrying `fields`
 * with `value` (CustomField[]), which only VaultData's items can hold
 * (UIItem.fields is the name-only UIField[] shadow). Both shapes are
 * checked before any value is read.
 */
export function BuildEntries(data: IndexableVault, opts: BuildOptions = {}): Entry[] {
  /* §126 W2: the content index is built ONLY for the store's full
   * VaultData — never for the redacted UIVaultData (the desktop twin's
   * input). The test below reads a full-vault-only member; on the
   * envelope's items the property is undefined, so the whole content
   * path is skipped and the entry is byte-identical to today's. */
  const fullVault = isFullVaultData(data);
  const wantContent = opts.content === true && fullVault;
  const catNames = new Map<string, string>();
  for (const c of data.categories) {
    catNames.set(c.id, c.name);
  }
  const entries: Entry[] = [];
  for (const it of data.items) {
    if (it.deletedAt != null) {
      continue;
    }
    const categoryName = it.categoryId != null ? catNames.get(it.categoryId) ?? "" : "";
    entries.push({
      kind: "item",
      id: it.id,
      name: it.name,
      key: it.key,
      note: it.note,
      categoryName,
      parentId: "",
      tags: it.tags,
      // v1.17.0 §59: names only — values never enter the index.
      fieldNames: it.fields !== undefined ? it.fields.map((f) => f.name) : [],
      // §126 W2: the content index (value + custom-field values), built
      // only when asked AND only on the full VaultData path.
      ...(wantContent ? { content: itemContent(it as Item) } : {}),
      pinned: it.pinned,
      useCount: it.useCount,
      lastUsedAt: epochMillis(it.lastUsedAt),
    });
  }
  for (const g of data.groups) {
    if (g.deletedAt != null) {
      continue;
    }
    const categoryName = g.categoryId != null ? catNames.get(g.categoryId) ?? "" : "";
    entries.push({
      kind: "group",
      id: g.id,
      name: g.name,
      key: "",
      note: "",
      categoryName,
      parentId: "",
      tags: g.tags,
      fieldNames: [],
      // §126 W2: a document group's text is its content. On the
      // UIVaultData path `document` is always absent (redacted) — the
      // same full-vault gate holds.
      ...(wantContent && g.document !== undefined ? { content: g.document } : {}),
      pinned: g.pinned,
      useCount: g.useCount,
      lastUsedAt: epochMillis(g.lastUsedAt),
    });
  }
  return entries;
}

/**
 * §126 W2: isFullVaultData discriminates the store's full VaultData from
 * the service's redacted UIVaultData — the ONLY inputs BuildEntries ever
 * receives. The discrimination is honest about its one blind spot: a
 * full-vault string WITH a content-bearing custom field is unmistakable
 * (CustomField carries `value`; the envelope's UIField is name-only), but
 * a vault whose every item is fields-free is structurally identical to
 * its redacted twin on that member. For THAT case the tell is the
 * envelope itself: redactState always emits `value: ""` on every item and
 * NEVER emits a `document` on any group, while the store's real VaultData
 * has no such constraint — so a live item whose `value` is a non-empty
 * string, or a live group whose `document` is present, can only have come
 * from the full shape. All-full/""-everywhere inputs are then treated as
 * full (the safe reading: a genuinely redacted input would yield "" /
 * absent content, so building the field there changes nothing), and the
 * UIVaultData parity harness — whose items are exactly value:"" with
 * name-only fields — still yields NO content field, index-identical to
 * today's (§59).
 */
function isFullVaultData(data: IndexableVault): boolean {
  for (const it of data.items) {
    if (it.fields !== undefined && it.fields.some((f) => (f as CustomField).value !== undefined)) {
      return true;
    }
    if (it.value !== "") {
      return true;
    }
  }
  for (const g of data.groups) {
    if (g.document !== undefined) {
      return true;
    }
  }
  return false;
}

/**
 * §126 W2: one item's content — its value + its custom-field values, joined
 * by newlines so a query's word can match across either surface (the same
 * field-ls shape the desktop's dotenv copy renders). NEVER rendered,
 * NEVER persisted: the index row is memory-only.
 */
function itemContent(it: Item): string {
  /* UX Round 16 A5 (§171 — the desktop search.go:273): a rich value's
   * index text is its PLAIN text (the words, never the markup — a query
   * for "div" must not hit a formatted value). */
  const parts: string[] = [DocumentPlainText(it.value)];
  if (it.fields !== undefined) {
    for (const f of it.fields) {
      parts.push(f.value);
    }
  }
  return parts.filter((p) => p !== "").join("\n");
}

/**
 * buildSearchEntries indexes a vault FOR THE PALETTE (search.ts:40-96): the
 * Go index (BuildEntries) plus one row per category. v1.11.0 (desktop D§51):
 * folders are searchable by name — typing "pro" finds the Prompts folder so
 * you can drill into its subtree. Folders have no category of their own and
 * no usage tracking, so @category and #tag restrictions exclude them (their
 * categoryName/tags are empty), and ranking treats them as never-used
 * entries (pinning is what puts one on the home list).
 */
export function buildSearchEntries(data: IndexableVault, opts: BuildOptions = {}): SearchEntry[] {
  const entries = BuildEntries(data, opts);
  for (const c of data.categories) {
    entries.push({
      kind: "category",
      id: c.id,
      name: c.name,
      key: "",
      note: "",
      categoryName: "",
      parentId: c.parentId ?? "",
      tags: [],
      fieldNames: [],
      pinned: c.pinned ?? false,
      useCount: 0,
      lastUsedAt: 0,
    });
  }
  return entries;
}

/**
 * The palette's default-list pool (v1.11.0 desktop D§51): every live item
 * and group plus the PINNED folders. Unpinned folders stay out of the
 * default palette — they are still found by typing their name
 * (searchEntries), but the home list stays curated: recents plus
 * pinned/most-used, never a wall of every folder the user ever made.
 * (search.ts:105-107)
 */
export function homeEntries(entries: SearchEntry[]): SearchEntry[] {
  return entries.filter((e) => e.kind !== "category" || e.pinned);
}

/**
 * epochMillis (search.go:79-87): nil/"" → 0; a valid RFC3339Nano timestamp
 * → epoch milliseconds; anything else → 0. The regex is RFC3339Nano's shape
 * (the parseISO twin — store.ts:2569's Go-stdlib-shim precedent, D§70); the
 * fraction is cut to milliseconds because Go's UnixMilli truncates and
 * NowISO never emits more. The desktop frontend used `Date.parse(x) || 0`,
 * which also accepts shapes RFC3339Nano rejects ("2026-01-01" parses in JS)
 * — the Go semantics win for the shared index; both agree on every NowISO
 * stamp a Clavis vault can hold.
 */
function epochMillis(s: string | null): number {
  if (s == null || s === "") {
    return 0;
  }
  const m = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})(?:\.(\d+))?(Z|[+-]\d{2}:\d{2})$/.exec(s);
  if (m === null) {
    return 0;
  }
  let frac = "";
  if (m[2] !== undefined) {
    frac = "." + m[2]!.slice(0, 3).padEnd(3, "0");
  }
  const t = new Date(m[1]! + frac + m[3]!);
  return isNaN(t.getTime()) ? 0 : t.getTime();
}

/** ParsedQuery (search.go:89-93): the split query. */
export interface ParsedQuery {
  words: string[];
  tags: string[];
  cats: string[];
}

/**
 * Go strings.Fields: split around runs of unicode.IsSpace (the GO space
 * set — U+0085 in, U+FEFF out; JS trim()/\s swap the two — D§70's
 * trimSpace precedent, store.ts:2511 spells out the same class).
 */
const GO_SPACE_CLASS =
  "\\t\\n\\v\\f\\r \\u0085\\u00a0\\u1680\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000";
const FIELDS_SPLIT = new RegExp(`[${GO_SPACE_CLASS}]+`);

/**
 * A9 (2026-12-22, the eleven asks round): the Latin↔Farsi DIGIT fold.
 * Farsi typing produces Farsi digits (U+06F0–U+06F9), so a Latin-digit
 * query must hit Farsi-digit content and vice versa. ONE canonical
 * direction answers both: query tokens AND fields fold Farsi digits →
 * Latin with the same function beside the case fold, so both sides meet
 * in Latin regardless of which keyboard shaped them. MOBILE-ONLY — the
 * desktop's Go engine has no digit fold (a mobile-only growth beside
 * the parity port; every Latin-only behavior is byte-identical). Latin
 * digits pass through untouched, so no existing match moves.
 */
export function foldDigits(text: string): string {
  return text.replace(/[\u06F0-\u06F9]/g, (d) =>
    String.fromCharCode(0x30 + d.charCodeAt(0) - 0x06f0),
  );
}

/**
 * ParseQuery splits the query into words, #tags and @categories.
 * (search.go:96-111)
 *
 * Reconciliations vs the frontend's parseQuery (search.ts:115-130):
 *  - strings.Fields replaces `query.trim().split(/\s+/)` — the Go space set
 *    wins for the shared engine (the two differ only on U+0085 and U+FEFF).
 *  - Go's len(token) is a byte count, but the > 1 test agrees with UTF-16
 *    length for every token starting with the 1-byte "#"/"@" prefix.
 *  - Case folding is native toLowerCase — the accepted markdown.ts:256
 *    approximation (import.ts:563 uses it for EqualFold too): it differs
 *    from Go's simple mapping only on full-mapping expansions (İ → i +
 *    U+0307), and query and fields fold with the SAME function, so
 *    matches stay consistent.
 *  - A9: the digit fold rides the same seam — every token folds Farsi
 *    digits → Latin beside the case fold (wordTier/Search fold the fields
 *    identically, so the equivalence is symmetric both directions).
 */
export function ParseQuery(query: string): ParsedQuery {
  const q: ParsedQuery = { words: [], tags: [], cats: [] };
  for (const token of query.split(FIELDS_SPLIT)) {
    if (token === "") {
      continue;
    }
    if (token.startsWith("#") && token.length > 1) {
      q.tags.push(foldDigits(token.slice(1).toLowerCase()));
    } else if (token.startsWith("@") && token.length > 1) {
      q.cats.push(foldDigits(token.slice(1).toLowerCase()));
    } else {
      q.words.push(foldDigits(token.toLowerCase()));
    }
  }
  return q;
}

/** The frontend's name for the same split (search.ts:115). One engine. */
export const parseQuery = ParseQuery;

/**
 * IsSubsequence reports whether word is a subsequence of field (runes).
 * (search.go:113-123)
 *
 * Both sides iterate CODE POINTS (Go ranges runes; for..of yields code
 * points). The desktop frontend indexed word by UTF-16 unit (word[i],
 * search.ts:132-138), under which an astral-plane word (an emoji) can never
 * match its own kind; the Go semantics win for the shared engine, so word
 * is exploded to code points first ([]rune(word)).
 */
export function IsSubsequence(word: string, field: string): boolean {
  const wr = Array.from(word);
  let i = 0;
  for (const ch of field) {
    if (i < wr.length && ch === wr[i]) {
      i++;
    }
  }
  return i === wr.length;
}

/**
 * S9 (2026-12-18): the two subsequence guards, mirrored from the desktop's
 * S2 §134 repair (both mirrors' constants agree by documentation). Both are
 * computed on runes, not bytes.
 */
export const SHORT_WORD_MAX = 2; // words of 1–2 runes: name prefix/exact only
export const SUBSEQ_COVER_DIVISOR = 4; // subsequence must cover ≥ 1/4 of field runes

/**
 * S9: may `word` subsequence-match `field`? The short-word guard closes the
 * fuzzy tier to 1–2 rune words entirely (they match only as a name
 * prefix/exact — see wordTier), and the coverage floor demands the word
 * cover at least a quarter of the field's runes (field ≤ 4 × word), so a
 * 4-rune subsequence of a 400-rune document is not a match anyone asked
 * for while "ghtk" still covers a third of "GitHub token".
 */
function subsequenceAllowed(word: string, field: string): boolean {
  if ([...word].length <= SHORT_WORD_MAX) return false;
  return [...field].length <= [...word].length * SUBSEQ_COVER_DIVISOR;
}

/**
 * S9 (2026-12-18): the content token rule — the desktop Go engine's
 * tokenMatch (search.go:272-307) mirrored. A word matches the lowercased
 * content ONLY as a TOKEN match: a prefix of some token, the word as a whole
 * run inside a larger token ("graf" inside "fake-grafana-token"), or — a
 * word carrying its own separators ("prod-db-7") — its segments appear in
 * order across the token list (each segment a token prefix/inner run).
 * What never matches: a cross-token scatter ("proddb" over [prod db …],
 * "g"…"r"…"a"…"f" across a 400-rune document) — the old unbounded
 * subsequence rule this port closes.
 *
 * The separator set is the desktop's isContentSep verbatim: whitespace and
 * the common field punctuation of URLs and KEY=value lines. Exported for the
 * S9 parity pins (the ids-only envelope is SearchEntry.content — never a
 * snippet; the function returns a boolean, the type is the proof).
 */
export function tokenMatch(word: string, lowerContent: string): boolean {
  const toks = contentTokens(lowerContent);
  if (toks.length === 0) {
    return false;
  }
  for (const tok of toks) {
    if (tok.startsWith(word)) {
      return true; // prefix (covers equal)
    }
    const idx = tok.indexOf(word);
    if (idx > 0 && idx + word.length < tok.length) {
      return true; // the word as a whole run inside a larger token
    }
  }
  // A word with separators: its segments must appear, in order, across the
  // token list (each segment a token prefix/inner run — Go's strings.Contains).
  const segs = contentTokens(word);
  if (segs.length > 1) {
    let segIdx = 0;
    for (const tok of toks) {
      const seg = segs[segIdx]!;
      if (tok.startsWith(seg) || tok.includes(seg)) {
        segIdx++;
        if (segIdx === segs.length) {
          return true;
        }
      }
    }
    return false;
  }
  // Single-segment word: NO further fallback. The token rule is deliberately
  // strict (the S2 mandate): a token prefix, a whole run inside a larger
  // token, or nothing.
  return false;
}

/** The content separator set (Go's isContentSep, search.go:310-316). */
const CONTENT_SEPS = " \t\n\r,;=./-_:@#()[]{}\"'!?&+~|<>*%";

/** Splits content into tokens on the separator set (Go's FieldsFunc). */
function contentTokens(text: string): string[] {
  return text.split(new RegExp(`[${CONTENT_SEPS.replace(/[\\^\]-]/g, "\\$&")}]+`)).filter((t) => t !== "");
}

/**
 * wordTier: 0 = no match, 1 = fuzzy/other field, 2 = name prefix, 3 = exact
 * name. (search.go:125-149; the frontend twin search.ts:140-156 is
 * identical — the name is checked once more inside the tier-1 field list,
 * so a non-prefix subsequence of the name still matches at tier 1.)
 *
 * §126 W2: when the entry carries a content field (the full-content
 * scope, default OFF's index), it matches under the S9 TOKEN RULE ONLY —
 * a value hit ranks exactly like a note hit (tier 1). Names keep their
 * tiers 3/2; a content hit can never outrank them.
 */
function wordTier(word: string, e: SearchEntry): number {
  /* A9: the fields fold Farsi digits → Latin beside the case fold — the
   * same fold ParseQuery applies to the query, so a Latin-digit word hits
   * Farsi-digit content and vice versa (symmetric by construction). */
  const name = foldDigits(e.name.toLowerCase());
  if (name === word) {
    return 3;
  }
  if (name.startsWith(word)) {
    return 2;
  }
  /* S9 (2026-12-18) short-word guard: a 1–2 rune word matches ONLY as a
   * name prefix or exact name — every other field is closed to it (a
   * single letter used to subsequence-match nearly every row). The
   * deliberate asymmetry: CONTENT still token-prefix-matches short words
   * (content tokens are long, "FAKE-ghp-…" — a 2-rune prefix filters). */
  if ([...word].length <= SHORT_WORD_MAX) {
    if (e.content !== undefined && tokenMatch(word, foldDigits(e.content.toLowerCase()))) {
      return 1;
    }
    return 0;
  }
  const fields = [
    name,
    foldDigits(e.key.toLowerCase()),
    foldDigits(e.note.toLowerCase()),
    foldDigits(e.categoryName.toLowerCase()),
    ...e.tags.map((t) => foldDigits(t.toLowerCase())),
    // v1.17.0 §59: custom-field NAMES match like note; values never do.
    ...e.fieldNames.map((f) => foldDigits(f.toLowerCase())),
  ];
  for (const f of fields) {
    if (f.startsWith(word)) {
      return 1;
    }
    // S9: the fuzzy tier runs only through the coverage guard.
    if (subsequenceAllowed(word, f) && IsSubsequence(word, f)) {
      return 1;
    }
  }
  // §126 W2 + S9: the content field matches under the token rule — tier 1
  // only, never the scatter.
  if (e.content !== undefined && tokenMatch(word, foldDigits(e.content.toLowerCase()))) {
    return 1;
  }
  return 0;
}

/**
 * Go strings.Compare (search.go:170): byte-wise, i.e. code-point order.
 * JS < compares UTF-16 code units, which reorders astral code points
 * against U+E000–U+FFFF (e.g. U+FFFD vs U+10000 swap); comparing exploded
 * code points restores Go's order — the same fidelity-shim discipline as
 * goToUpper (dotenv.ts:391, D§70). The desktop frontend used
 * name.localeCompare(name) here, a locale-aware order Go never had; the Go
 * semantics win for the shared comparator.
 */
function compareStrings(a: string, b: string): number {
  if (a === b) {
    return 0;
  }
  const ac = Array.from(a);
  const bc = Array.from(b);
  const n = Math.min(ac.length, bc.length);
  for (let i = 0; i < n; i++) {
    const x = ac[i]!.codePointAt(0)!;
    const y = bc[i]!.codePointAt(0)!;
    if (x !== y) {
      return x < y ? -1 : 1;
    }
  }
  return ac.length < bc.length ? -1 : 1;
}

/**
 * The shared order for same-tier rows (and the empty-query default):
 * pinned first, then most-used, then most-recent, name last.
 * (search.go:151-171; exported by the frontend as search.ts:160-165.)
 *
 * Reconciliation: the frontend's arithmetic forms (b.useCount - a.useCount)
 * are kept in Go's comparison shape — identical ordering; the name
 * tiebreak is Go's strings.Compare (see compareStrings), not localeCompare.
 */
export function compareEntries(a: SearchEntry, b: SearchEntry): number {
  if (b.pinned !== a.pinned) {
    return b.pinned ? 1 : -1;
  }
  if (b.useCount !== a.useCount) {
    return b.useCount > a.useCount ? 1 : -1;
  }
  if (b.lastUsedAt !== a.lastUsedAt) {
    return b.lastUsedAt > a.lastUsedAt ? 1 : -1;
  }
  return compareStrings(a.name, b.name);
}

/**
 * Recency order (§5.1): most recently used/copied first — the popup's
 * "Recent" list. Never-used entries never reach this comparator.
 * (search.ts:167-173 — frontend-only, so the frontend's localeCompare name
 * tiebreak is kept verbatim.)
 */
export function compareRecent(a: SearchEntry, b: SearchEntry): number {
  if (b.lastUsedAt !== a.lastUsedAt) return b.lastUsedAt - a.lastUsedAt;
  if (b.useCount !== a.useCount) return b.useCount - a.useCount;
  return a.name.localeCompare(b.name);
}

/** tiered (search.go:173-176; the frontend twin search.ts:181-184). */
interface Tiered {
  tier: number;
  entry: SearchEntry;
}

/** compareRanked (search.ts:175-179): tier first (3 > 2 > 1), then the
 * shared comparator — search.go:249-254 inlines the same pair. */
function compareRanked(a: Tiered, b: Tiered): number {
  if (b.tier !== a.tier) return b.tier - a.tier;
  return compareEntries(a.entry, b.entry);
}

/**
 * Search filters and ranks entries for the query. (search.go:179-260)
 *
 * The desktop frontend ships the identical algorithm as searchEntries
 * (search.ts:186-228); ONE implementation serves both names here. Both
 * sorts are stable (Go sort.SliceStable; Array#sort is stable since
 * ES2019), and the input array is never mutated (Go copies into a fresh
 * slice; the frontend spreads). Tag/category restriction is substring
 * containment — strings.Contains vs includes differ only on lone
 * surrogates, unreachable from a keyboard; the desktop shipped includes.
 */
export function Search(query: string, entries: SearchEntry[]): SearchEntry[] {
  const q = ParseQuery(query);

  let filtered = entries;
  if (q.tags.length > 0) {
    filtered = filtered.filter((e) => {
      for (const t of q.tags) {
        let found = false;
        for (const et of e.tags) {
          if (foldDigits(et.toLowerCase()).includes(t)) {
            found = true;
            break;
          }
        }
        if (!found) {
          return false;
        }
      }
      return true;
    });
  }
  if (q.cats.length > 0) {
    filtered = filtered.filter((e) => {
      const c = foldDigits(e.categoryName.toLowerCase());
      for (const cat of q.cats) {
        if (!c.includes(cat)) {
          return false;
        }
      }
      return true;
    });
  }

  if (q.words.length === 0) {
    // Empty (or filter-only) query: pinned first, then most-used.
    return [...filtered].sort(compareEntries);
  }

  const ranked: Tiered[] = [];
  for (const e of filtered) {
    let tier = 1 << 30; // search.go:233 — any tier value is far below
    let ok = true;
    for (const w of q.words) {
      const t = wordTier(w, e);
      if (t === 0) {
        ok = false;
        break;
      }
      if (t < tier) {
        tier = t;
      }
    }
    if (ok) {
      ranked.push({ tier, entry: e });
    }
  }
  ranked.sort(compareRanked);
  return ranked.map((t) => t.entry);
}

/** The frontend's name for the same engine (search.ts:186). One engine. */
export const searchEntries = Search;

/**
 * How many rows the default (empty-query) list shows (rows.tsx:34, D14 —
 * the Go header comment's "8 rows" is doc drift; code wins).
 */
export const RECENT_LIMIT = 10;

/**
 * buildTopEntries is the pure core of the desktop palette's buildTopRows
 * (rows.tsx:52-81): the empty query shows the RECENT_LIMIT most recently
 * used entries (items AND groups — copying a whole group counts as using
 * it), topped up with pinned/most-used rows so the list is never sparse; a
 * non-empty query is a plain search over EVERY entry (unpinned folders
 * included). The UI mapping (rows, previews, "Recent"/"Favorites & frequent"
 * headers) stays app-side.
 *
 * Frontend-only feature, so the frontend's own gate is kept verbatim:
 * `query.trim() === ""` (rows.tsx:61/64 — JS trim's space set, U+FEFF
 * included). In that branch rows.tsx passes the raw query to
 * searchEntries, whose trim-based split sees no words there — ranking the
 * home pool with "" is the exact equivalent, BOM-only queries included.
 */
export function buildTopEntries(query: string, entries: SearchEntry[]): SearchEntry[] {
  if (query.trim() !== "") {
    return Search(query, entries);
  }
  const results = Search("", homeEntries(entries));
  /* §5.1: the 10 most recently used/copied entries, then pinned/most-used
   * fill so the palette is never sparse. (rows.tsx:63-79) */
  const recent = results
    .filter((e) => e.lastUsedAt > 0)
    .sort(compareRecent)
    .slice(0, RECENT_LIMIT);
  const seen = new Set(recent.map((e) => `${e.kind}:${e.id}`));
  const fill = results
    .filter((e) => !seen.has(`${e.kind}:${e.id}`))
    .sort(compareEntries)
    .slice(0, Math.max(0, RECENT_LIMIT - recent.length));
  return [...recent, ...fill];
}
