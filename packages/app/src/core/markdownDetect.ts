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

/** §6's KEY=value block (the .env case): at least 2 `KEY=value` lines AND
 *  every non-empty line is a KEY=value line, a `#` comment, or blank.
 *  THE CONTRACT STUB — sub-agent A fills the desktop's rule verbatim
 *  (markdown-detect.ts:97). */
export function isEnvStyleBlock(_text: string): boolean {
  void _text; // the fill reads it (folderImportVerb's _-prefix precedent)
  throw new Error("markdownDetect: M2 sub-agent A fills isEnvStyleBlock");
}

/** §6 "Is Markdown" — true when the text is not rich, is not a KEY=value
 *  block, and has at least one heading (`#` to `######` followed by a
 *  space) or a fenced code block — or at least two different signs among
 *  list, bold, quote, table, link. THE CONTRACT STUB — sub-agent A fills
 *  the desktop's rule verbatim (markdown-detect.ts:117). */
export function isMarkdownDoc(_text: string): boolean {
  void _text; void IsRichDocument; // the rule bodies ride the fill (the _-prefix precedent)
  throw new Error("markdownDetect: M2 sub-agent A fills isMarkdownDoc");
}

/** The leading front-matter block (Obsidian-style `---` fences), for the
 *  quiet "Properties" render: `front` is the block BETWEEN the fences
 *  (null when the document does not start with a `---` fence, the block
 *  never closes, or the fences sit directly on each other); `body` is
 *  everything after the closing fence, BYTE-EXACT (never trimmed), or
 *  the whole text when there is no front matter. THE CONTRACT STUB —
 *  sub-agent A fills the desktop's rule verbatim (markdown-detect.ts:140). */
export function splitFrontMatter(_text: string): { front: string | null; body: string } {
  void _text; // the fill reads it (the _-prefix precedent)
  throw new Error("markdownDetect: M2 sub-agent A fills splitFrontMatter");
}
