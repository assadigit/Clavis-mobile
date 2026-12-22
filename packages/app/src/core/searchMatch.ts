/**
 * The eleven asks A6 — the search-match derivation (the desktop's
 * search-match.ts pattern, mobile-shaped): for one query + one SearchEntry,
 * the row's MATCH INFO — (a) the NAME ranges (every query word's occurrence
 * accented) and (b) the bounded, word-boundary SNIPPET line with the keyword
 * accented, or the NEUTRAL label for secret/redacted hits.
 *
 * NODE-PURE (the §110 discipline): no RN imports — the screens render what
 * this module derives; the derivation is unit-pinned beside its consumers.
 *
 * THE MOBILE DIVERGENCE (DECISIONS §139, the W2 content-render amendment):
 * the snippet derives ONLY from DISPLAYABLE content — a non-secret item's
 * value/fields/note or a non-secret group's note/document. A SECRET item or a
 * masked/partial item (values the state envelope never carried — D12) keeps
 * the NEUTRAL "Matched in secret value" label: never a snippet, never the
 * matched text. The desktop's S4 widening (every content hit carries a
 * snippet) does NOT ride. The redaction red line stands: nothing the owner
 * has not chosen to display ever derives a snippet.
 *
 * Range convention (the desktop's): [start, end) over CODE POINTS (runes) —
 * JS [...str] iterates code points exactly like Go's range; astral emoji ride
 * as one unit, and the render slices on the same unit so the marks can never
 * split a surrogate pair.
 */

import {
  foldDigits,
  ParseQuery,
  type SearchEntry,
} from "@clavis/core";

/* ── the shape ─────────────────────────────────────────────────────────── */

/** A [start, end) rune range inside a text. */
export interface MatchRange {
  readonly start: number;
  readonly end: number;
}

/** The per-row match info the rows render. */
export interface RowMatchInfo {
  /** The name's accent ranges (empty = no name highlight). */
  readonly nameRanges: ReadonlyArray<MatchRange>;
  /** The snippet LINE (null = no second line: no content hit, or the hit
   * is a name/key/note-only match the meta already carries). */
  readonly snippet: string | null;
  /** The snippet's accent ranges (rune indices into `snippet`). */
  readonly snippetRanges: ReadonlyArray<MatchRange>;
  /** True when the content hit was SECRET/redacted — the row renders the
   * NEUTRAL label (matchedInSecret), never a snippet. */
  readonly secretHit: boolean;
}

/* ── the bound ─────────────────────────────────────────────────────────── */

/** The desktop's SNIPPET_RADIUS (search-match.ts:142) — ±32 runes around
 * the anchor. Kept identical: one language across both clients. */
const SNIPPET_RADIUS = 32;

/* ── the helpers ────────────────────────────────────────────────────────── */

/** Every query word (lowercased, the engine's own parse). */
function queryWords(query: string): string[] {
  return ParseQuery(query).words;
}

/** The needle of one word: the word itself, or its first separator-free
 * segment ("prod-db-7" → "prod" — the desktop's firstSegment rule). */
function needleOf(word: string): string {
  const segs = word.split(/[\s,;=./\-_:@#()[\]{}"'!?&+~|<>*%]+/).filter((s) => s !== "");
  return segs.length > 0 ? segs[0]! : word;
}

/** Case-insensitive first index of `needle` in `runes` from `from` — rune
 *  indices in/out (the desktop's indexFoldFirst, fold via toLowerCase).
 *  A9: the fold carries the engine's DIGIT fold — each haystack rune folds
 *  Farsi digits → Latin beside its case fold, so a Latin-digit needle
 *  accents Farsi-digit text (the engine's own equivalence, mirrored at
 *  the display side). The ranges still index the ORIGINAL runes — the
 *  fold is comparison-only, never a re-write. */
function indexFoldFirst(needle: string, runes: string[], from: number): number {
  const n = [...needle.toLowerCase()];
  for (let i = from; i + n.length <= runes.length; i++) {
    let ok = true;
    for (let j = 0; j < n.length; j++) {
      if (foldDigits(runes[i + j]!.toLowerCase()) !== n[j]) {
        ok = false;
        break;
      }
    }
    if (ok) {
      return i;
    }
  }
  return -1;
}

/** Every case-insensitive occurrence of `needle` in `runes` (rune ranges,
 * [start, end)). */
function indexFoldAll(needle: string, runes: string[]): MatchRange[] {
  const out: MatchRange[] = [];
  let from = 0;
  for (;;) {
    const at = indexFoldFirst(needle, runes, from);
    if (at < 0) {
      break;
    }
    out.push({ start: at, end: at + [...needle].length });
    from = at + 1;
  }
  return out;
}

/** Merges overlapping/adjacent ranges (the desktop's mergeRanges). */
function mergeRanges(ranges: MatchRange[]): MatchRange[] {
  if (ranges.length === 0) {
    return [];
  }
  const sorted = [...ranges].sort((a, b) => a.start - b.start || a.end - b.end);
  const out: Array<{ start: number; end: number }> = [{ start: sorted[0]!.start, end: sorted[0]!.end }];
  for (const r of sorted.slice(1)) {
    const last = out[out.length - 1]!;
    if (r.start <= last.end) {
      last.end = Math.max(last.end, r.end);
    } else {
      out.push({ start: r.start, end: r.end });
    }
  }
  return out;
}

/** The word's accent ranges inside one field (name or snippet flank) —
 * every occurrence of every query word's needle, clamped to the text. */
function wordRanges(words: string[], runes: string[]): MatchRange[] {
  const out: MatchRange[] = [];
  for (const w of words) {
    for (const r of indexFoldAll(needleOf(w), runes)) {
      if (r.start >= 0 && r.end > r.start && r.end <= runes.length) {
        out.push(r);
      }
    }
  }
  return mergeRanges(out);
}

/* ── the name ranges ───────────────────────────────────────────────────── */

/** The name's accent ranges (a rune-index map over the name). */
export function nameRangesOf(query: string, name: string): MatchRange[] {
  const words = queryWords(query);
  if (words.length === 0 || name === "") {
    return [];
  }
  return wordRanges(words, [...name]);
}

/* ── the snippet ────────────────────────────────────────────────────────── */

/**
 * The bounded, word-boundary snippet around the earliest query-word hit —
 * the desktop's snippetAround shape: a ±SNIPPET_RADIUS window, the edges
 * walked OUT to word boundaries (prose only; a space-less token never
 * walks the whole value in), one leading `…` + one trailing `…` as needed
 * (a leading ellipsis SHIFTS every range by its 1-rune pad), every word's
 * needle accented inside the window.
 */
export function snippetAround(query: string, text: string): { snippet: string; ranges: MatchRange[] } | null {
  const words = queryWords(query);
  if (words.length === 0 || text.trim() === "") {
    return null;
  }
  const runes = [...text];
  // The anchor: the EARLIEST first occurrence among the words' needles.
  let anchorStart = -1;
  let anchorEnd = -1;
  for (const w of words) {
    const at = indexFoldFirst(needleOf(w), runes, 0);
    if (at >= 0 && (anchorStart < 0 || at < anchorStart)) {
      anchorStart = at;
      anchorEnd = at + [...needleOf(w)].length;
    }
  }
  if (anchorStart < 0) {
    return null;
  }
  // The window (±radius), then the word-boundary walk (the desktop's
  // snippetAround: back to the previous space, forward past the next).
  let start = Math.max(0, anchorStart - SNIPPET_RADIUS);
  let end = Math.min(runes.length, anchorEnd + SNIPPET_RADIUS);
  if (start > 0) {
    while (start > 0 && runes[start] !== " ") {
      start--;
    }
    if (start > 0) {
      start += 1; // past the space — the flank starts at a word edge
    }
  }
  if (end < runes.length) {
    while (end < runes.length && runes[end] !== " ") {
      end++;
    }
  }
  const window = runes.slice(start, end);
  const pad = start > 0 ? 1 : 0;
  const prefix = start > 0 ? "…" : "";
  const suffix = end < runes.length ? "…" : "";
  const snippet = prefix + window.join("") + suffix;
  // The accent ranges inside the window (shifted by the pad).
  const ranges = wordRanges(words, window).map((r) => ({ start: r.start + pad, end: r.end + pad }));
  if (ranges.length === 0) {
    return null; // the needle never survived the fold inside the window
  }
  return { snippet, ranges };
}

/* ── the content eligibility (the W2 amendment's displayable rule) ───────── */

/** The inputs the snippet derives from — carried by the caller (the model
 * hands the row + the entry's displayable text); `null` content = the hit
 * was secret/redacted (or the scope never built the content index). */
export interface MatchInputs {
  /** The entry (the engine's own SearchEntry — name/key/note/content). */
  readonly entry: SearchEntry;
  /** The row's visibility level (§139 A4: "" = absent = FULL on the phone —
   * the value crossed the envelope; "masked" is the spelled level that
   * keeps the value redacted; "partial" too). A masked/partial item's
   * value never crossed the envelope. */
  readonly visibility: string;
  /** The row's isSecret flag (a secret item's content never displays). */
  readonly isSecret: boolean;
}

/**
 * The full per-row derivation. Priority: the NOTE snippet (notes are
 * displayable metadata on both kinds), then the content snippet — a
 * GROUP's document (non-secret documents display in the doc view; a
 * secret one never does) or an ITEM's value/field-value class (displayable
 * only when the value crossed the envelope: FULL visibility, or ABSENT
 * under the §139 A4 flip — absent reads full on the phone, the exception
 * that already renders the value in the row). The NEUTRAL label
 * answers every secret/redacted hit: a secret item or group, or a
 * masked/partial item's value-class hit (the value never crossed the
 * envelope — D12). Name hits always accent the name.
 */
export function rowMatchInfo(query: string, inputs: MatchInputs): RowMatchInfo {
  const { entry } = inputs;
  const nameRanges = nameRangesOf(query, entry.name);
  const words = queryWords(query);
  const empty: RowMatchInfo = { nameRanges, snippet: null, snippetRanges: [], secretHit: false };
  if (words.length === 0) {
    return empty;
  }
  // Where did the hit land? The engine matched tier fields in order:
  // name (already accented), key, note, category, tags, fieldNames — then
  // content. Derive the snippet ONLY from the note (displayable metadata)
  // and the content field; a key/category/tag/fieldName hit renders
  // through the row's own meta line exactly as today. The digit fold
  // (A9) rides the text side here too — the engine matched through it.
  const lowerWords = words.map((w) => w.toLowerCase());
  const hitsNote =
    entry.note !== "" &&
    lowerWords.some((w) => foldDigits(entry.note.toLowerCase()).includes(needleOf(w)));
  const hasContent = entry.content !== undefined && entry.content !== "";
  const contentHit =
    hasContent && lowerWords.some((w) => tokenHit(w, foldDigits(entry.content!.toLowerCase())));

  if (hitsNote) {
    const note = snippetAround(query, entry.note);
    if (note !== null) {
      return { nameRanges, snippet: note.snippet, snippetRanges: note.ranges, secretHit: false };
    }
  }
  if (!contentHit) {
    return empty;
  }
  // A content hit. THE W2 AMENDMENT'S CEILING: secret rows and redacted
  // values keep the neutral label — never a snippet, never the text.
  if (inputs.isSecret) {
    return { nameRanges, snippet: null, snippetRanges: [], secretHit: true };
  }
  if (entry.kind === "item") {
    // An item's content is value + field values (BuildEntries' itemContent)
    // — displayable only when the value crossed the envelope: FULL
    // visibility, or ABSENT under the §139 A4 flip (absent reads full —
    // the envelope carries the value). The spelled "masked" level and
    // "partial" never crossed (D12) — the neutral label answers them.
    if (inputs.visibility !== "full" && inputs.visibility !== "") {
      return { nameRanges, snippet: null, snippetRanges: [], secretHit: true };
    }
  }
  const snippet = snippetAround(query, entry.content!);
  if (snippet === null) {
    return { nameRanges, snippet: null, snippetRanges: [], secretHit: false };
  }
  return { nameRanges, snippet: snippet.snippet, snippetRanges: snippet.ranges, secretHit: false };
}

/** A word hits content under the engine's own TOKEN rule (a prefix or a
 * whole run inside a larger token — the S9 mandate); the rowMatchInfo
 * reuses the ENGINE's match, this is only the display-side re-derivation,
 * so a simple token check answers (the engine already ranked the row). */
function tokenHit(word: string, lowerContent: string): boolean {
  const toks = lowerContent.split(/[\s,;=./\-_:@#()[\]{}"'!?&+~|<>*%]+/).filter((t) => t !== "");
  for (const tok of toks) {
    if (tok.startsWith(word)) {
      return true;
    }
    const idx = tok.indexOf(word);
    if (idx > 0 && idx + word.length < tok.length) {
      return true;
    }
  }
  return false;
}
