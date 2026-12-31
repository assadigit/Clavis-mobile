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
 * and DocumentEditorSheet build against exactly this shape; the props
 * are fixed: `text` is the WHOLE document, front matter included — the
 * view splits it itself; `onCopyCode` is the fenced block's copy
 * affordance, the caller owning the copyText dispatch + its toast;
 * `className` rides the root View).
 *
 * THE FILL (sub-agent B): splitFrontMatter first — `front` draws the
 * quiet "Properties" box (mono, ALWAYS ltr: front matter is machine
 * syntax, like code), `body` rides the pinned pipeline. The parse is
 * memoized on the text alone (useMemo): the editor re-renders per
 * keystroke, and an unchanged document never re-parses. The pipeline is
 * parse → runSync, in that order — DECISIONS §189's load-bearing find:
 * remark-breaks 4.0.0 is a TRANSFORM plugin (newlineToBreak over the
 * mdast), so .parse() alone leaves soft breaks unpromoted; runSync is
 * the desktop's react-markdown order, verbatim.
 *
 * THE WALK: blocks draw View seats, inline runs nest AppText. §6's
 * "each block uses dir=auto" is the first-strong rule (blockDir below):
 * per BLOCK — paragraph, heading, list item, quote's inner blocks,
 * table cell, a flow-level html run — the direction drives ABSOLUTE
 * textAlign left/right + writingDirection (iOS-effective, harmless
 * elsewhere), and on the WEB ONLY the Text carries a `dir` prop
 * (react-native-web maps it to the DOM attribute; RN's TextProps has no
 * such key, so the spread is empty on native and the harness's browser
 * bidi is driven exactly). Code fences and the Properties box are
 * ALWAYS ltr — a fixed seat, never per-block.
 *
 * MOBILE-SHAPED CALLS (no DOM — the honest RN equivalents, desktop
 * semantics kept): the mdast node types are declared here as a
 * structural slice (@types/mdast resolves only inside the remark deps'
 * own node_modules, unreachable from app source); the table is a
 * fixed-width cell grid inside a horizontal ScrollView (the desktop's
 * max-content table needs text measurement RN does not have — columns
 * align by grid, wide tables scroll sideways); the list marker is a
 * flex-row seat whose direction crosses the app layout so the marker
 * sits at the BLOCK's own start edge (I18nManager.isRTL at render, the
 * icons.tsx seam — `row` already lays the first child at the app's
 * start edge, row-reverse crosses when block and app disagree); the
 * quote bar is borderStartWidth + paddingStart (logical — mirrors with
 * the app direction, never left/right); the code copy affordance is the
 * repo's CompactCopyButton pinned over the card's end corner (the
 * desktop's absolute .clavis-md-code-copy — it stays put while the code
 * scrolls under it); footnotes print their label words (remark keeps
 * references unresolved — no address is ever invented).
 */

import { useMemo } from "react";
import type { Key, ReactNode } from "react";
import { I18nManager, Platform, ScrollView, View, type TextProps } from "react-native";
import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import remarkBreaks from "remark-breaks";
import { AppText } from "./AppText";
import { CompactCopyButton } from "./CompactCopyButton";
import { splitFrontMatter } from "../core/markdownDetect";
import { useSc } from "../core/uiScale";
import { useStrings, type AppStrings } from "../strings";

/* ── The mdast slice this walk reads ───────────────────────────────────── */

/** One mdast node, structurally (the @types/mdast shapes inlined — the
 *  types package resolves only inside the remark deps' own node_modules,
 *  so the slice the pinned stack emits is declared here: every field is
 *  optional because the union's members each carry their own). */
type MdNode = {
  type: string;
  /** text/inlineCode/html/code: the raw run or block text. */
  value?: string;
  /** heading: 1–6. */
  depth?: number;
  /** list: ordered + the first item's number. */
  ordered?: boolean;
  start?: number | null;
  /** listItem: the GFM task flag (null when the item is not a task). */
  checked?: boolean | null;
  /** link/image: the address; image's alt words. */
  url?: string | null;
  alt?: string | null;
  /** footnote/reference nodes: their label. */
  label?: string | null;
  children?: MdNode[];
};

/** A block's direction (§6: dir=auto per block — see blockDir). */
type MdDir = "ltr" | "rtl";

/** The walk's render context: the scale mapper (every sized seat rides
 *  sc()), the strings (only t.markdown.* — no English literals in JSX),
 *  the caller's copy seam, and the quote-muted flag (the desktop's
 *  blockquote { color: text-muted } inheritance). */
type Ctx = {
  sc: (classes: string) => string;
  t: AppStrings;
  onCopyCode?: (code: string) => void;
  muted: boolean;
};

/** RN's TextProps carries no `dir` (react-native-web's does — it maps to
 *  the DOM attribute the capture harness renders); the web-only spread
 *  below is typed as the seam it is and native never sees the key. */
type DirProps = TextProps & { dir?: MdDir };

/* ── Direction: §6's "each block uses dir=auto", the first-strong rule ─── */

/** §6's per-block direction: the first character with a strong bidi
 *  class picks the block's direction — the RTL script blocks (Hebrew
 *  0590–05FF, Arabic 0600–06FF and every RTL script through 08FF, the
 *  Hebrew/Arabic presentation forms) → rtl; the Latin/Greek/Cyrillic
 *  letter blocks → ltr; digits and punctuation are weak and skipped; a
 *  run with no strong character → ltr (HTML dir=auto's own default). */
function blockDir(text: string): MdDir {
  for (const ch of text) {
    const c = ch.codePointAt(0);
    if (c === undefined) continue;
    if (
      (c >= 0x0590 && c <= 0x08ff) || // Hebrew, Arabic, Syriac, Thaana, NKO, Samaritan, Mandaic, the Arabic supplements
      (c >= 0xfb1d && c <= 0xfdff) || // the Hebrew and Arabic presentation forms A
      (c >= 0xfe70 && c <= 0xfeff) // the Arabic presentation forms B
    ) {
      return "rtl";
    }
    if (
      (c >= 0x0041 && c <= 0x024f) || // Latin, the Latin-1 letters and extensions
      (c >= 0x0370 && c <= 0x052f) || // Greek, Coptic, Cyrillic (stops below Hebrew's 0590)
      (c >= 0x1e00 && c <= 0x1eff) // Latin extended additional
    ) {
      return "ltr";
    }
  }
  return "ltr";
}

/** The per-block direction as RN styles: ABSOLUTE left/right alignment
 *  (dir=auto semantics, app-direction independent — never start/end) +
 *  writingDirection (RN's own style, iOS-effective, harmless elsewhere;
 *  the web carries the dir prop instead). */
function dirStyle(dir: MdDir): { textAlign: "left" | "right"; writingDirection: "ltr" | "rtl" } {
  return dir === "rtl"
    ? { textAlign: "right", writingDirection: "rtl" }
    : { textAlign: "left", writingDirection: "ltr" };
}

/** The WEB-ONLY `dir` seat: react-native-web maps it to the DOM
 *  attribute (the browser's own first-strong engine then lays the run
 *  out); RN native has no such prop, so the spread is empty there —
 *  native never sees an unknown key. */
function webDir(dir: MdDir): DirProps {
  return Platform.OS === "web" ? { dir } : {};
}

/** Code and front matter are machine syntax: ALWAYS ltr (even inside a
 *  Persian document), monospace, left-aligned — a fixed seat, the same
 *  at every call. The desktop's `dir="ltr"` pre + front box, verbatim.
 *  ("monospace" resolves on Android and the web; iOS falls back to the
 *  system face — recorded here, the honest ceiling of a generic name.) */
const MONO_LTR = { fontFamily: "monospace", writingDirection: "ltr", textAlign: "left" } as const;

/** The ordered-list marker keeps its own ltr run so "3." never bidi-
 *  folds inside an rtl item (the digits stay Latin — the owner's
 *  "english numerals" rule). */
const MARKER_LTR = { writingDirection: "ltr" } as const;

/** The plain text inside a node — the values of text/inlineCode/html
 *  runs plus every descendant's, in order: the link-address twin check
 *  (a bare autolink's children already ARE the address) and the
 *  per-block direction source. */
function nodeText(node: MdNode): string {
  let out = node.type === "text" || node.type === "inlineCode" || node.type === "html" ? node.value ?? "" : "";
  for (const child of node.children ?? []) out += nodeText(child);
  return out;
}

/** The list marker row's flex direction: `row` lays the FIRST child at
 *  the START edge of the APP layout (I18nManager flips it for fa), but
 *  the marker must sit at the BLOCK's own start edge (dir=auto) — when
 *  the two disagree, row-reverse crosses them. */
function markerRow(dir: MdDir): "row" | "row-reverse" {
  return (I18nManager.isRTL ? dir === "rtl" : dir === "ltr") ? "row" : "row-reverse";
}

/* ── The inline walk (nested AppText runs) ─────────────────────────────── */

/** §6's raw-XML rule, the inline arm: an mdast `html` node's value is
 *  RAW TEXT — printed verbatim in a text run, NEVER interpreted (no
 *  rehype-raw exists on mobile at all; prompts stay visible by
 *  construction). The run inherits its paragraph's direction, exactly
 *  as the escaped text did on the desktop. */
function htmlRun(node: MdNode, key: Key): ReactNode {
  return <AppText key={key}>{node.value ?? ""}</AppText>;
}

function renderInline(node: MdNode, ctx: Ctx, key: Key): ReactNode {
  const t = ctx.t;
  switch (node.type) {
    case "text":
      return node.value ?? "";
    /* The three marks — the desktop's b/i/del twins, class-only. */
    case "strong":
      return (
        <AppText key={key} className="font-semibold">
          {renderInlines(node.children ?? [], ctx)}
        </AppText>
      );
    case "emphasis":
      return (
        <AppText key={key} className="italic">
          {renderInlines(node.children ?? [], ctx)}
        </AppText>
      );
    case "delete":
      return (
        <AppText key={key} className="line-through">
          {renderInlines(node.children ?? [], ctx)}
        </AppText>
      );
    /* Inline code — monospace on the quiet well chip (the desktop's
       tinted chip has no mobile token twin; the well is the repo's
       recessed voice, both themes). The block fence below is the LTR
       seat — a short inline run inherits its paragraph's direction. */
    case "inlineCode":
      return (
        <AppText key={key} className="bg-well dark:bg-well-night" style={{ fontFamily: "monospace" }}>
          {node.value ?? ""}
        </AppText>
      );
    /* remark-breaks' promoted soft break + the hard break: single line
       breaks SHOW as breaks (§6 — the desktop's remark-breaks pin). */
    case "break":
      return "\n";
    /* Images — NO Image element, NO fetch: the quiet stand-in
       "[image]" / "[image: the alt words]" (§6: "images show their alt
       text"). No element means no resource is ever declared. */
    case "image": {
      const alt = node.alt ?? "";
      return (
        <AppText key={key} className="text-ink-muted dark:text-ink-muted-night">
          [{t.markdown.image}
          {alt !== "" ? `: ${alt}` : ""}]
        </AppText>
      );
    }
    /* An unresolved image reference: the alt words it carries, the same
       stand-in shape — the definition is never fetched or invented. */
    case "imageReference": {
      const alt = node.alt ?? node.label ?? "";
      return (
        <AppText key={key} className="text-ink-muted dark:text-ink-muted-night">
          [{t.markdown.image}
          {alt !== "" ? `: ${alt}` : ""}]
        </AppText>
      );
    }
    /* Links — NO anchor, NO navigation: the children, then the address
       in muted parentheses (§6: "links show their address and do not
       navigate the app"). A bare autolink's children already ARE the
       address — the parenthetical is skipped so it is not printed
       twice. */
    case "link": {
      const address = node.url ?? "";
      const shown = nodeText(node);
      return (
        <AppText key={key}>
          {renderInlines(node.children ?? [], ctx)}
          {address !== "" && shown !== address ? (
            <AppText className="text-ink-muted dark:text-ink-muted-night">{` (${address})`}</AppText>
          ) : null}
        </AppText>
      );
    }
    /* An unresolved link reference: the label words render, no address
       (remark keeps references unresolved; nothing invents one). */
    case "linkReference":
      return <AppText key={key}>{renderInlines(node.children ?? [], ctx)}</AppText>;
    /* A GFM footnote reference: its label, muted (the desktop's
       superscript twin — a quiet bracketed word, never a link). */
    case "footnoteReference":
      return (
        <AppText key={key} className="text-ink-muted dark:text-ink-muted-night">
          [{node.label ?? ""}]
        </AppText>
      );
    /* Raw inline HTML — the safety rule's inline arm: verbatim text. */
    case "html":
      return htmlRun(node, key);
    default:
      /* An unknown run never blanks content: children walk, a value
         prints, an empty leaf renders nothing. */
      if ((node.children ?? []).length > 0) {
        return <AppText key={key}>{renderInlines(node.children ?? [], ctx)}</AppText>;
      }
      return node.value ?? "";
  }
}

function renderInlines(nodes: ReadonlyArray<MdNode>, ctx: Ctx): ReactNode[] {
  return nodes.map((node, i) => renderInline(node, ctx, i));
}

/* ── The block walk (View seats) ───────────────────────────────────────── */

/** The heading seat — §6's own type scale: 1→title, 2→section, 3→row,
 *  4-6→body, the desktop's semibold ceiling for 1-4 and medium 5/6 (the
 *  weight classes ride beside the role — the repo's own
 *  text-body+font-medium precedent). Every branch is its own sc() seat:
 *  the sized roles never appear outside the call. */
function headingClass(sc: Ctx["sc"], depth: number): string {
  if (depth <= 1) return sc("text-title text-ink dark:text-ink-night");
  if (depth === 2) return sc("text-section text-ink dark:text-ink-night");
  if (depth === 3) return sc("text-row font-semibold text-ink dark:text-ink-night");
  if (depth === 4) return sc("text-body font-semibold text-ink dark:text-ink-night");
  return sc("text-body font-medium text-ink dark:text-ink-night");
}

/** The table's cell grid width — the mobile-shaped table call: the
 *  desktop's max-content table needs text measurement RN does not have,
 *  so columns align by a fixed grid and a wide table scrolls sideways
 *  inside its own block (the horizontal ScrollView below). dp. */
const TABLE_CELL_DP = 160;

function renderBlock(node: MdNode, ctx: Ctx, key: Key): ReactNode {
  const sc = ctx.sc;
  switch (node.type) {
    case "heading": {
      const dir = blockDir(nodeText(node));
      return (
        <AppText
          key={key}
          accessibilityRole="header"
          selectable
          className={headingClass(sc, node.depth ?? 1)}
          style={dirStyle(dir)}
          {...webDir(dir)}
        >
          {renderInlines(node.children ?? [], ctx)}
        </AppText>
      );
    }
    case "paragraph": {
      const dir = blockDir(nodeText(node));
      return (
        <AppText
          key={key}
          selectable
          className={sc(
            ctx.muted
              ? "text-body text-ink-muted dark:text-ink-muted-night"
              : "text-body text-ink dark:text-ink-night",
          )}
          style={dirStyle(dir)}
          {...webDir(dir)}
        >
          {renderInlines(node.children ?? [], ctx)}
        </AppText>
      );
    }
    /* A horizontal rule — the hairline divider View (the desktop's
       border-block-start hairline). */
    case "thematicBreak":
      return <View key={key} className="border-t border-divider dark:border-divider-night" />;
    /* A quote — the START-edge rule + start padding (logical: mirrors
       with the app direction, never left/right) and the muted voice the
       desktop's blockquote carries into every descendant. */
    case "blockquote":
      return (
        <View
          key={key}
          className="gap-2 border-line dark:border-line-night"
          style={{ borderStartWidth: 3, paddingStart: 12 }}
        >
          {renderBlocks(node.children ?? [], { ...ctx, muted: true })}
        </View>
      );
    case "list":
      return (
        <View key={key} className="gap-1" style={{ paddingStart: 12 }}>
          {(node.children ?? []).map((item, i) => renderListItem(node, item, i, ctx))}
        </View>
      );
    case "code":
      return renderCode(node, ctx, key);
    /* Flow-level raw HTML — the safety rule's block arm: its own line,
       verbatim, per-block direction like any prose block. */
    case "html": {
      const dir = blockDir(node.value ?? "");
      return (
        <AppText
          key={key}
          selectable
          className={sc("text-body text-ink dark:text-ink-night")}
          style={dirStyle(dir)}
          {...webDir(dir)}
        >
          {node.value}
        </AppText>
      );
    }
    case "table":
      return renderTable(node, ctx, key);
    /* A footnote definition: its content blocks, nothing invented. */
    case "footnoteDefinition":
      return <View key={key} className="gap-2">{renderBlocks(node.children ?? [], ctx)}</View>;
    /* A link/image definition — machine syntax, never a visible seat. */
    case "definition":
      return null;
    default:
      /* An unknown block never blanks content: children walk as blocks,
         a value prints as a run, an empty leaf renders nothing. */
      if ((node.children ?? []).length > 0) {
        return <View key={key} className="gap-2">{renderBlocks(node.children ?? [], ctx)}</View>;
      }
      if (node.value !== undefined) {
        return (
          <AppText key={key} selectable className={sc("text-body text-ink dark:text-ink-night")}>
            {node.value}
          </AppText>
        );
      }
      return null;
  }
}

function renderBlocks(nodes: ReadonlyArray<MdNode>, ctx: Ctx): ReactNode[] {
  return nodes.map((node, i) => renderBlock(node, ctx, i));
}

/** One list item: the marker seat + the content column. The marker is
 *  the ordered number (the list's OWN start + position — "3." items
 *  number from 3), the GFM task glyph (a text glyph — the repo has no
 *  checkbox seat; the desktop's accent-color checkbox rides the brand
 *  foreground), or the bullet; an ordered task item keeps both, GitHub's
 *  own shape. The row's direction crosses the app layout (markerRow) so
 *  the marker sits at the block's OWN start edge; the content column
 *  walks the item's blocks (nested lists, fences — the general case). */
function renderListItem(list: MdNode, item: MdNode, index: number, ctx: Ctx): ReactNode {
  const sc = ctx.sc;
  const dir = blockDir(nodeText(item));
  const task = item.checked === true || item.checked === false;
  const start = typeof list.start === "number" ? list.start : 1;
  return (
    <View key={index} className="items-start gap-2" style={{ flexDirection: markerRow(dir) }}>
      <AppText selectable className={sc("text-body text-ink dark:text-ink-night")} style={MARKER_LTR}>
        {list.ordered === true ? `${start + index}.` : ""}
        {task ? (
          <AppText className="text-brand dark:text-brandNight">{item.checked === true ? "☑" : "☐"}</AppText>
        ) : null}
        {list.ordered !== true && !task ? "•" : null}
      </AppText>
      <View className="flex-1 gap-1">{renderBlocks(item.children ?? [], ctx)}</View>
    </View>
  );
}

/** The fenced code block — ALWAYS ltr (even inside a Persian document),
 *  monospace, scrolling sideways, with its OWN copy affordance when the
 *  caller passed onCopyCode (the read-only panel has none). The copied
 *  payload is the code node's value, BYTE-EXACT — never a re-join of
 *  whatever styling the renderer applied. The button is pinned over the
 *  card's end corner (after the scroller in the tree, so it paints above
 *  and stays put while the code scrolls under it — the desktop's
 *  absolute .clavis-md-code-copy, CompactCopyButton's 48dp floor). */
function renderCode(node: MdNode, ctx: Ctx, key: Key): ReactNode {
  const sc = ctx.sc;
  const code = node.value ?? "";
  const copy = ctx.onCopyCode;
  return (
    <View key={key} className="rounded-card border border-line bg-well dark:border-line-night dark:bg-well-night">
      {/* The content's minHeight keeps a one-line fence tall enough for
          the 48dp copy overlay (top 4 + 48) — a short card would
          otherwise let the button spill past its bottom edge. The cross
          axis GROWS with the code's wrapped lines (a fixed height would
          clip multi-line code) and the tag carries NO flexGrow/flex-1 —
          a scroller that neither stretches nor floats cannot pull its
          content mid-frame, the §89 risk the guard exists to bar (the
          guard's marker arm, topAlign.test.ts — the check-tokens
          "ui-scale: consumed via sc()" precedent).
          §89: content-bounded horizontal scroller */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ padding: 12, paddingEnd: 64, minHeight: 56 }}
      >
        <AppText selectable className={sc("text-detail text-ink dark:text-ink-night")} style={MONO_LTR} {...webDir("ltr")}>
          {code}
        </AppText>
      </ScrollView>
      {copy !== undefined ? (
        <View style={{ position: "absolute", top: 4, end: 4 }}>
          <CompactCopyButton
            ariaLabel={ctx.t.markdown.copyCode}
            copiedAriaLabel={ctx.t.markdown.copiedCode}
            onPress={() => copy(code)}
            disabled={code === ""}
          />
        </View>
      ) : null}
    </View>
  );
}

/** The GFM table — rows of cells in a fixed-width grid inside a
 *  HORIZONTAL ScrollView (§6's "a wide table scrolls inside its own
 *  block"): the header row semibold on the well fill (the desktop's th),
 *  row separators on the divider tokens, every cell its own dir=auto
 *  block. The desktop's per-column alignment is dropped with the
 *  measurement it needs — cells align to their own first strong rune. */
function renderTable(node: MdNode, ctx: Ctx, key: Key): ReactNode {
  const sc = ctx.sc;
  /* The rows GROW with their wrapped cells (a fixed height would clip
     them) and the tag carries no flexGrow/flex-1 — renderCode's seat
     note carries the full reasoning (the guard's marker arm).
     §89: content-bounded horizontal scroller */
  return (
    <ScrollView key={key} horizontal showsHorizontalScrollIndicator={false}>
      <View>
        {(node.children ?? []).map((row, ri) => (
          <View
            key={ri}
            className={`flex-row${ri === 0 ? " bg-well dark:bg-well-night" : " border-t border-divider dark:border-divider-night"}`}
          >
            {(row.children ?? []).map((cell, ci) => {
              const dir = blockDir(nodeText(cell));
              return (
                <View key={ci} style={{ width: TABLE_CELL_DP, padding: 8 }}>
                  <AppText
                    selectable
                    className={sc(
                      ri === 0
                        ? "text-detail font-semibold text-ink dark:text-ink-night"
                        : "text-detail text-ink dark:text-ink-night",
                    )}
                    style={dirStyle(dir)}
                    {...webDir(dir)}
                  >
                    {renderInlines(cell.children ?? [], ctx)}
                  </AppText>
                </View>
              );
            })}
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

/* ── The component ─────────────────────────────────────────────────────── */

export function MarkdownView({
  text,
  onCopyCode,
  className,
}: {
  /** The WHOLE document, front matter included — the view splits it. */
  text: string;
  /** The fenced block's copy affordance (the caller owns the copyText
   *  dispatch + its toast; absent = no copy affordance). */
  onCopyCode?: (code: string) => void;
  /** Rides the root View. */
  className?: string;
}) {
  const t = useStrings();
  const sc = useSc();

  /* The parse, memoized on the text alone: the pipeline is the pinned
     stack with parse → runSync in that order (remark-breaks is a
     TRANSFORM — DECISIONS §189; parse alone leaves soft breaks
     unpromoted). The pinned stack is total over strings (the probe's
     own finding — no defensive catch exists to write). */
  const parsed = useMemo(() => {
    const { front, body } = splitFrontMatter(text);
    const processor = unified().use(remarkParse).use(remarkGfm).use(remarkBreaks);
    const tree = processor.runSync(processor.parse(body)) as MdNode;
    return { front, body, tree };
  }, [text]);

  const ctx: Ctx = { sc, t, onCopyCode, muted: false };

  return (
    /* The root never caps its height — the caller owns the scroll
       container (§5). The gap is the block rhythm (the desktop rode
       per-block margins; RN has no margin collapsing, one uniform gap
       is the honest equivalent — the RichBlocksView voice). */
    <View className={`gap-3${className ? " " + className : ""}`}>
      {/* The quiet front-matter "Properties" box — only when the
          document carries one. The raw lines ride a mono box,
          left-to-right like code: front matter is machine syntax
          (title: …), not prose. */}
      {parsed.front ? (
        <View className="gap-1 rounded-card border border-line bg-well p-3 dark:border-line-night dark:bg-well-night">
          <AppText className="text-tab text-ink-muted dark:text-ink-muted-night">{t.markdown.properties}</AppText>
          <AppText
            selectable
            className={sc("text-detail text-ink-muted dark:text-ink-muted-night")}
            style={MONO_LTR}
            {...webDir("ltr")}
          >
            {parsed.front}
          </AppText>
        </View>
      ) : null}
      {renderBlocks(parsed.tree.children ?? [], ctx)}
    </View>
  );
}
