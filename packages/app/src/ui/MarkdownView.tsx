/**
 * CLAVIS-mobile — the styled Markdown view (docs/specs/
 * markdown-import-and-preview.md §6, session M2 — the mobile twin of the
 * desktop's editors/markdown-view.tsx, DECISIONS §217/§218 there; this
 * round's probe record is DECISIONS §189 here). One display-only
 * renderer for a document's bytes, drawn with React Native components —
 * NO WebView (§7 M2), NO react-markdown: the SAME parse family the
 * desktop rode (unified + remark-parse + remark-gfm + remark-breaks,
 * exact pins, release dates ≥14 days recorded in DECISIONS §189) parses
 * to mdast, and this component walks the tree drawing Text/View seats:
 * headings, bold/italic/strikethrough, ordered, unordered and task
 * lists, quotes, tables, inline code, fenced code (monospace, LTR always,
 * scrolls sideways, its own copy affordance), horizontal rules — and the
 * leading front matter as a quiet "Properties" box above the rendered
 * body (splitFrontMatter, core/markdownDetect).
 *
 * THE TWO SAFETY RULES (the desktop's §217 probe, re-probed on Hermes
 * for this round — DECISIONS §189):
 *  - Raw XML-style tags (<instructions>…) arrive as mdast `html` nodes
 *    whose value is the RAW TEXT — this view prints that text verbatim,
 *    never interpreting it. No rehype-raw exists on mobile at all (no
 *    react-markdown), and dangerouslySetInnerHTML does not exist in
 *    React Native. Prompts stay visible by construction.
 *  - NO network: no <Image>, no <a>, no Linking — images show their alt
 *    words, links show their address, nothing navigates.
 *
 * D4: the stored text is NEVER converted or rewritten — this component
 * is pure paint over the bytes the caller hands it, and it never caps
 * its own height (the caller owns the scroll container, §5).
 *
 * THE CONTRACT (fixed by the lead before the build — the document screen
 * and DocumentEditorSheet build against exactly this shape; sub-agent B
 * fills the renderer body).
 */

/** THE CONTRACT STUB — sub-agent B fills the renderer. The props are
 *  fixed: `text` is the WHOLE document (front matter included — the view
 *  splits it itself); `onCopyCode` is the fenced block's copy affordance
 *  (the caller owns the copyText dispatch + its toast; absent = no copy
 *  affordance); `className` rides the root View. */
export function MarkdownView({
  text: _text,
  onCopyCode: _onCopyCode,
  className: _className,
}: {
  text: string;
  onCopyCode?: (code: string) => void;
  className?: string;
}): null {
  void _text; void _onCopyCode; void _className; // the fill reads them (the _-prefix precedent)
  return null;
}
