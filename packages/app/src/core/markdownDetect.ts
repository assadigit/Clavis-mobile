/**
 * CLAVIS-mobile — "Is this document Markdown?" — the pure detection layer
 * of the styled Markdown view (docs/specs/markdown-import-and-preview.md
 * §6, session M2 — the mobile twin of the desktop's
 * editors/markdown-detect.ts, DECISIONS §217/§218 there; this round's
 * probe record is DECISIONS §189 here). One module, pure text-in /
 * boolean-out: no React Native imports (the app suite's D36 discipline —
 * this file is vitest-loadable), no strings, no side effects.
 *
 * D7: NO new stored fields — Markdown is detected from the content, every
 * time the document is read. Nothing here ever touches the store or
 * converts the stored text (D4: styling is display only; Copy returns the
 * original bytes).
 *
 * THE CONTRACT (fixed by the lead before the build — the renderer, the
 * document screen and the editor sheet all import exactly this; the rule
 * bodies are the desktop's markdown-detect.ts verbatim, sub-agent A's
 * fill carries their mirrored test suite):
 *   MARKDOWN_PREVIEW_LIMIT_BYTES — the tested size from §6's measurement
 *   markdownByteLength(text) — the UTF-8 byte size the limit counts
 *   markdownOverLimit(text) — §6's "above a tested size, open in Source
 *     with a 'Show preview' button"
 *   isEnvStyleBlock(text) — §6's KEY=value block (the .env case)
 *   isMarkdownDoc(text) — §6 "Is Markdown"
 *   splitFrontMatter(text) — the leading `---` block for the quiet
 *     "Properties" render, plus the byte-exact body for the renderer
 */

import { IsRichDocument } from "@clavis/core";

/** §6's tested size — 100 KB (102 400 UTF-8 bytes), MIRRORING the desktop's
 *  §217 decision (the measured instant line there: a full styled mount of
 *  ~91 KB costs ~534 ms in Chromium; the freeze zone starts around
 *  366 KB / ~2 s). This round's own harness measurement is recorded in
 *  DECISIONS §189; a 200 KB document therefore opens in Source/Edit with
 *  the "Show preview" affordance, exactly as on the desktop. */
export const MARKDOWN_PREVIEW_LIMIT_BYTES = 100 * 1024;

/** The UTF-8 byte size the limit counts (TextEncoder — Go len() parity,
 *  folderimport.ts's textEncoder precedent; a lone surrogate encodes to
 *  3 bytes on both sides). */
export function markdownByteLength(text: string): number {
  return new TextEncoder().encode(text).length;
}

/** §6's "above a tested size, open in Source with a 'Show preview'
 *  button" — true when the document's UTF-8 byte length passes the
 *  tested limit. */
export function markdownOverLimit(text: string): boolean {
  return markdownByteLength(text) > MARKDOWN_PREVIEW_LIMIT_BYTES;
}

/* ── §6 "Is Markdown" — the detector rules, the desktop's §218 readings
   ported VERBATIM from its editors/markdown-detect.ts (every regex, every
   threshold, the rules' order; plain text-in / boolean-out, so the port
   needed no mobile adaptation beyond the rich-document import) ─────────── */

/** A dotenv `KEY=value` line (§6's .env case): a key of letters, digits,
 *  `_`, `.`, `-` (first char a letter or `_`), optional spaces, then `=`
 *  (§218's KEY_VALUE_LINE, markdown-detect.ts:34). */
const KEY_VALUE_LINE = /^\s*[A-Za-z_][A-Za-z0-9_.-]*\s*=/;

/** An ATX heading line: up to 3 leading spaces, `#` to `######`, exactly
 *  ONE space after the hashes (§218's reading), then non-space content.
 *  `#nospace`, `####### seven` and `    # four spaces` are all NOT
 *  headings (§6 counts ATX only — a setext underline `=====` never
 *  matches) (markdown-detect.ts:40). */
const ATX_HEADING = /^ {0,3}#{1,6} \S/;

/** A fenced-code line: up to 3 leading spaces, then ``` or ~~~ — "a line
 *  starting with", so an info string after the fence is allowed and an
 *  unclosed fence still signals Markdown (markdown-detect.ts:45). */
const FENCE_LINE = /^ {0,3}(?:```|~~~)/;

/** A list item line — the words never carry a hyphen: the Tailwind
 *  content scanner (packages/app/tailwind.config.ts scans ./src/**) grows
 *  a PHANTOM CLASS from the hyphenated prose spelling, and the css
 *  interop transform dies on the display value it compiles to (the
 *  ui-scale round's phantom class family, this time seeded by a COMMENT —
 *  found by the M2 lead's real bundle build, never by a web-only check):
 *  up to 3 leading spaces, then an unordered marker
 *  (`-`/`*`/`+`) or an ordered marker (one to NINE digits + `.` or `)`, a
 *  space, then non-space content) — §218's reading: the ordered marker is
 *  capped at nine digits (CommonMark's own marker bound), so `10.` IS an
 *  item (two digits) while `1.5 miles` is not (no space after the dot);
 *  `***` is not an item either (no space after the marker)
 *  (markdown-detect.ts:51). */
const LIST_ITEM = /^ {0,3}(?:[-*+] |[0-9]{1,9}[.)] )\S/;

/** A `**text**` pair with non-empty content, on one line. The content may
 *  NOT contain the delimiter char itself (§218's reading), so a horizontal
 *  rule (`***`, `_____`) or bare `**` never reads as a false bold
 *  (markdown-detect.ts:56). */
const BOLD_STAR = /\*\*[^*]+\*\*/;

/** The `__text__` twin of BOLD_STAR (underscore-strong) — the same
 *  no-delimiter-in-content reading, so `_____` is a rule, never a bold
 *  (markdown-detect.ts:59). */
const BOLD_UNDERSCORE = /__[^_]+__/;

/** A blockquote line: up to 3 leading spaces, then `>` (§6 requires only
 *  "starting with" — `>quoted` with no space still quotes)
 *  (markdown-detect.ts:63). */
const QUOTE_LINE = /^ {0,3}>/;

/** An inline text link `[text](url)`: non-empty bracket content, non-empty
 *  url, and the `[` not preceded by `!` — `![alt](url)` is an image, and
 *  an image carries no styling weight here (markdown-detect.ts:68). */
const INLINE_LINK = /(?:^|[^!])\[[^\]]+\]\([^)]+\)/;

/** A GFM table delimiter row: every non-space character of the line is
 *  `-`, `:` or `|`, with at least one dash and at least one pipe — so
 *  `---` (a rule, no pipe) and `|` (no dash) are not tables, but
 *  `| - | - |` and `---|---` are (markdown-detect.ts:74). The check is
 *  the desktop's one-character-class regex spelled as a Set walk — the
 *  class is NEVER written literally in this file, not even in a comment:
 *  the Tailwind content scanner (packages/app/tailwind.config.ts scans
 *  ./src/**) grows a PHANTOM arbitrary-property class from the bracketed
 *  token (a dash, a colon, a pipe inside brackets reads as prop:value),
 *  and the css interop transform dies on the CSS it compiles to — the
 *  whole Android bundle with it (found by the M2 lead's real bundle
 *  build; the list item note above is the same hazard family). */
const TABLE_DELIMITER_CHARS = new Set(["-", ":", "|"]);
function isTableDelimiterRow(line: string): boolean {
  const dense = line.replace(/\s/g, "");
  return (
    dense.length > 0 &&
    dense.includes("-") &&
    dense.includes("|") &&
    [...dense].every((c) => TABLE_DELIMITER_CHARS.has(c))
  );
}

/** Detection lines: split on "\n" and drop ONE trailing "\r" per line, so
 *  a CRLF document is judged by the same rules as an LF one (CommonMark
 *  also reads `\r` as a line ending). §218's reading: ONLY detection
 *  strips the `\r` — splitFrontMatter below does NOT, its body must stay
 *  byte-exact (markdown-detect.ts:83). */
function detectionLines(text: string): string[] {
  return text.split("\n").map((line) => line.replace(/\r$/, ""));
}

/** The five §6 "signs" of Markdown, counted DISTINCT (two list blocks are
 *  one sign; a list plus a bold is two) (markdown-detect.ts:89). */
type MarkdownSign = "list" | "bold" | "quote" | "table" | "link";

/** §6's KEY=value block (the .env case): at least 2 `KEY=value` lines AND
 *  every non-empty line is a KEY=value line, a `#` comment, or blank.
 *  The rule is the desktop's verbatim (markdown-detect.ts:97; sub-agent
 *  A's fill, its mirrored suite in markdownDetect.test.ts). */
export function isEnvStyleBlock(text: string): boolean {
  let keyValueCount = 0;
  for (const line of detectionLines(text)) {
    if (KEY_VALUE_LINE.test(line)) {
      keyValueCount += 1;
      continue;
    }
    const trimmed = line.trim();
    if (trimmed === "") continue; // blank
    if (trimmed.startsWith("#")) continue; // comment
    return false; // any other line (prose, fence, heading) breaks the block
  }
  return keyValueCount >= 2;
}

/** §6 "Is Markdown" — true when the text is not rich, is not a KEY=value
 *  block, and has at least one heading (`#` to `######` followed by a
 *  space) or a fenced code block — or at least two different signs among
 *  list, bold, quote, table, link. The rule is the desktop's verbatim
 *  (markdown-detect.ts:117; sub-agent A's fill, its mirrored suite in
 *  markdownDetect.test.ts). */
export function isMarkdownDoc(text: string): boolean {
  if (text.length === 0) return false; // §6: empty is not Markdown
  // rule 1 — rich documents are never Markdown (the desktop's isRichDoc,
  // the same sentinel check, via the core's IsRichDocument)
  if (IsRichDocument(text)) return false;
  // rule 2 — the .env case (§218: this runs BEFORE the heading rule, so a
  // document that merely embeds KEY=value lines inside a fence is judged
  // by the fence, not stolen by the env rule)
  if (isEnvStyleBlock(text)) return false;
  const signs = new Set<MarkdownSign>();
  for (const line of detectionLines(text)) {
    if (ATX_HEADING.test(line)) return true; // rule 3 — one heading is enough
    if (FENCE_LINE.test(line)) return true; // rule 4 — one fence is enough
    if (LIST_ITEM.test(line)) signs.add("list");
    if (BOLD_STAR.test(line) || BOLD_UNDERSCORE.test(line)) signs.add("bold");
    if (QUOTE_LINE.test(line)) signs.add("quote");
    if (isTableDelimiterRow(line)) signs.add("table");
    if (INLINE_LINK.test(line)) signs.add("link");
  }
  return signs.size >= 2; // rule 5 — two or more DIFFERENT signs
}

/** The leading front-matter block (Obsidian-style `---` fences), for the
 *  quiet "Properties" render: `front` is the block BETWEEN the fences
 *  (null when the document does not start with a `---` fence, the block
 *  never closes, or the fences sit directly on each other); `body` is
 *  everything after the closing fence, BYTE-EXACT (never trimmed), or
 *  the whole text when there is no front matter. The rule is the
 *  desktop's verbatim (markdown-detect.ts:140; sub-agent A's fill, its
 *  mirrored suite in markdownDetect.test.ts). */
export function splitFrontMatter(text: string): { front: string | null; body: string } {
  // Split ONLY on "\n" — "\r" characters stay inside the lines so the
  // body (and front) round-trip byte-exact; nothing is ever trimmed off
  // either side of the body.
  const lines = text.split("\n");
  if ((lines[0] ?? "").trim() !== "---") {
    return { front: null, body: text }; // no opening fence — not front matter
  }
  let close = -1;
  for (let i = 1; i < lines.length; i += 1) {
    if (lines[i].trim() === "---") {
      close = i;
      break;
    }
  }
  if (close === -1) {
    // An unclosed `---` block is NOT front matter — the whole text is body.
    return { front: null, body: text };
  }
  const frontLines = lines.slice(1, close);
  return {
    // Empty front (the fences sit directly on each other) reads as null —
    // no Properties to show; a blank line between them is "".
    front: frontLines.length > 0 ? frontLines.join("\n") : null,
    body: lines.slice(close + 1).join("\n"),
  };
}
