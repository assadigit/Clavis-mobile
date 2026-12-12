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
 *    ("ghtk" finds "GitHub token".)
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
import type { EntryKind, VaultData } from "../store/model";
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
 */
export function BuildEntries(data: IndexableVault): Entry[] {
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
      pinned: g.pinned,
      useCount: g.useCount,
      lastUsedAt: epochMillis(g.lastUsedAt),
    });
  }
  return entries;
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
export function buildSearchEntries(data: IndexableVault): SearchEntry[] {
  const entries = BuildEntries(data);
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
 */
export function ParseQuery(query: string): ParsedQuery {
  const q: ParsedQuery = { words: [], tags: [], cats: [] };
  for (const token of query.split(FIELDS_SPLIT)) {
    if (token === "") {
      continue;
    }
    if (token.startsWith("#") && token.length > 1) {
      q.tags.push(token.slice(1).toLowerCase());
    } else if (token.startsWith("@") && token.length > 1) {
      q.cats.push(token.slice(1).toLowerCase());
    } else {
      q.words.push(token.toLowerCase());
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
 * wordTier: 0 = no match, 1 = fuzzy/other field, 2 = name prefix, 3 = exact
 * name. (search.go:125-149; the frontend twin search.ts:140-156 is
 * identical — the name is checked once more inside the tier-1 field list,
 * so a non-prefix subsequence of the name still matches at tier 1.)
 */
function wordTier(word: string, e: SearchEntry): number {
  const name = e.name.toLowerCase();
  if (name === word) {
    return 3;
  }
  if (name.startsWith(word)) {
    return 2;
  }
  const fields = [
    name,
    e.key.toLowerCase(),
    e.note.toLowerCase(),
    e.categoryName.toLowerCase(),
    ...e.tags.map((t) => t.toLowerCase()),
    // v1.17.0 §59: custom-field NAMES match like note; values never do.
    ...e.fieldNames.map((f) => f.toLowerCase()),
  ];
  for (const f of fields) {
    if (f.startsWith(word) || IsSubsequence(word, f)) {
      return 1;
    }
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
          if (et.toLowerCase().includes(t)) {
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
      const c = e.categoryName.toLowerCase();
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
