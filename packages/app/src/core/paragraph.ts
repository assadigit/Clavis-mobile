/**
 * UX Round 16 A4 (§171) — the one-paragraph rule, node-pure (D36): when a
 * content body exceeds ONE PARAGRAPH the detail cards render that first
 * paragraph and hold the rest behind a View full button (expand in place,
 * Show less to collapse). One paragraph or less renders as today, no
 * button.
 *
 * The boundary, the owner's own words:
 *   - PLAIN text: the first BLANK-LINE boundary (a single \n is a line
 *     break INSIDE a paragraph — the markdown convention; only a blank
 *     line starts a new one).
 *   - RICH documents: the first BLOCK (parseRichBlocks' div/p/li unit).
 *
 * Surrogate safety (the HighlightText discipline): the plain boundary is a
 * blank line — a newline can never sit inside a surrogate pair, so the
 * head/tail slices are rune-safe by construction; the returned tail carries
 * the separator itself so `head + tail === text` byte-exactly (the expand
 * renders the ORIGINAL string, never a re-joined copy).
 */

/** A body that exceeds one paragraph. head is the first paragraph; tail is
 *  everything after it, separator INCLUDED (head + tail === text). */
export interface SplitParagraph {
  readonly head: string;
  readonly tail: string;
}

/** The blank-line separator the rule splits on: two or more newlines with
 *  only whitespace between (2+ \n, spaces/tabs allowed between them). */
const BLANK_LINE = /\n[ \t]*\n/;

/**
 * splitFirstParagraph: null when the body is ONE paragraph or less (no
 * blank line — render as today, no button); else the first paragraph and
 * the remainder (separator inclusive, so the sum is byte-exact).
 */
export function splitFirstParagraph(text: string): SplitParagraph | null {
  const m = BLANK_LINE.exec(text);
  if (m === null) {
    return null;
  }
  const at = m.index;
  return { head: text.slice(0, at), tail: text.slice(at) };
}

/**
 * firstBlockOf: null when the blocks are ONE block or fewer (render as
 * today); else the first block (the rich document's paragraph unit).
 */
export function firstBlockOf<T>(blocks: readonly T[]): { first: T; rest: readonly T[] } | null {
  if (blocks.length <= 1) {
    return null;
  }
  return { first: blocks[0]!, rest: blocks.slice(1) };
}
