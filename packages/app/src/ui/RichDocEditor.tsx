/**
 * The rich-text composer (W5 round, A8 — the §57 editor, mobile-shaped).
 * The desktop twin is the contentEditable rich-text-editor.tsx; RN has no
 * rich TextInput, so the composer is a CONTROLLED block editor over the
 * same vault vocabulary: the document parses into blocks (one per div/p/li;
 * list items carry their ul/ol kind; text runs carry b/i/u/s; blocks carry
 * align), the toolbar toggles the model at the caret, and every edit
 * re-serializes to the keeplist HTML the desktop writes — the caller
 * (DocumentEditorSheet) guards saves with sanitizeRichHtml.
 *
 * The one honest visual constraint: RN cannot style runs INSIDE a
 * TextInput, so the focused block edits as plain text (its align and list
 * prefix still render — they are block-level) and every other block
 * renders as a styled View: b → font-bold, i → italic, u → underline,
 * s → line-through, h → the soft amber well (§178 U2), align →
 * textAlign, lists → bullet/number prefixes. The bytes and the
 * toolbar's pressed states are always the truth; the line under the
 * caret temporarily shows unstyled.
 *
 * Blocks (the desktop's div semantics): Enter in the change stream splits
 * the block at the newline; backspace at position 0 merges into the
 * previous block (onKeyPress — the software keyboards' best-effort
 * channel). One TextInput per block keeps the caret still: the value only
 * ever becomes what the user typed; external values re-parse only when
 * they differ from our own last emission (the desktop's contract).
 *
 * §81: toolbar/button roles + labels on every Pressable. Tokens only,
 * dark via classes (the sheet's Modal carries the dark class).
 */

import { useEffect, useRef, useState } from "react";
import { Pressable, View } from "react-native";
import { AppText as Text, AppTextInput as TextInput } from "./AppText";
import {
  IcAlignCenter,
  IcAlignLeft,
  IcAlignRight,
  IcBold,
  IcEraser,
  IcHighlighter,
  IcItalic,
  IcList,
  IcListOrdered,
  IcStrikethrough,
  IcUnderline,
  IcX,
} from "./icons";
import { useStrings } from "../strings";
import { escapeHtml } from "@clavis/core/src/store/richtext-sanitize";
import { useSc } from "../core/uiScale";

/* ─── the block model (the sanitizer's vocabulary, structured) ───────────── */

/** The five inline flags the toolbar writes (strong/em/strike normalize
 *  onto b/i/s; §178 U2 adds h — the highlighter, serialized as <mark>). */
export type RunFlags = { b: boolean; i: boolean; u: boolean; s: boolean; h: boolean };

/** One styled text run — the model between two tag boundaries. */
export type Run = { text: string; flags: RunFlags };

/** none | ul | ol — the two list kinds the desktop toolbar writes. */
export type ListKind = "none" | "ul" | "ol";

/** left is the DOM default (no style attribute); center/right write
 *  style="text-align: …" — exactly the sanitizer's kept vocabulary. */
export type BlockAlign = "left" | "center" | "right";

/** One line of the document: a div/p (list none) or an li (list ul/ol). */
export type RichBlock = {
  id: number;
  runs: Run[];
  list: ListKind;
  align: BlockAlign;
};

const NO_FLAGS: RunFlags = { b: false, i: false, u: false, s: false, h: false };

let blockSeq = 1;
const freshId = (): number => blockSeq++;

const makeEmptyBlock = (): RichBlock => ({ id: freshId(), runs: [], list: "none", align: "left" });

const sameFlags = (a: RunFlags, b: RunFlags): boolean =>
  a.b === b.b && a.i === b.i && a.u === b.u && a.s === b.s && a.h === b.h;

/** Collapse adjacent same-flag runs and drop empties (the canonical form). */
function mergeRuns(runs: Run[]): Run[] {
  const out: Run[] = [];
  for (const r of runs) {
    if (r.text === "") continue;
    const last = out.length > 0 ? out[out.length - 1] : null;
    if (last !== null && sameFlags(last.flags, r.flags)) {
      last.text += r.text;
      continue;
    }
    out.push({ text: r.text, flags: r.flags });
  }
  return out;
}

/** The block's plain text (the TextInput's value). */
function blockText(b: RichBlock): string {
  let t = "";
  for (const r of b.runs) t += r.text;
  return t;
}

/** Runs clipped to [from, to) over the concatenated text. */
function sliceRuns(runs: Run[], from: number, to: number): Run[] {
  const out: Run[] = [];
  let pos = 0;
  for (const r of runs) {
    const start = pos;
    const end = pos + r.text.length;
    pos = end;
    if (end <= from || start >= to) continue;
    const lo = Math.max(from, start) - start;
    const hi = Math.min(to, end) - start;
    if (hi > lo) out.push({ text: r.text.slice(lo, hi), flags: r.flags });
  }
  return out;
}

/* ─── the scanner (the sanitizer's tag walker, sibling edition) ─────────── */

type Token =
  | { t: "open"; name: string; attrs: string; selfClose: boolean }
  | { t: "close"; name: string }
  | { t: "text"; raw: string };

/** The sanitizer's scanTokens rules, read-only edition: "<" + [a-zA-Z]
 *  opens a tag, "</" closes, a "<" that starts no tag is text, malformed
 *  input falls back to text (never a crash, never a lost character). */
function scanHtml(html: string): Token[] {
  const out: Token[] = [];
  let i = 0;
  while (i < html.length) {
    const lt = html.indexOf("<", i);
    if (lt === -1) {
      out.push({ t: "text", raw: html.slice(i) });
      break;
    }
    if (lt > i) out.push({ t: "text", raw: html.slice(i, lt) });
    const nameStart = lt + 1;
    const c = html[nameStart];
    if (c !== "/" && !(c >= "a" && c <= "z") && !(c >= "A" && c <= "Z")) {
      out.push({ t: "text", raw: "<" });
      i = nameStart;
      continue;
    }
    let j = nameStart;
    let closing = false;
    if (html[j] === "/") {
      closing = true;
      j++;
    }
    const nameLo = j;
    while (j < html.length && /[a-zA-Z0-9]/.test(html[j])) j++;
    const name = html.slice(nameLo, j).toLowerCase();
    const gt = html.indexOf(">", j);
    if (gt === -1) break; // eof-in-tag: nothing renders past this
    if (closing) {
      out.push({ t: "close", name });
    } else {
      const attrs = html.slice(j, gt);
      const selfClose = attrs.endsWith("/");
      out.push({ t: "open", name, attrs: selfClose ? attrs.slice(0, -1) : attrs, selfClose });
    }
    i = gt + 1;
  }
  return out;
}

/** The style rule the sanitizer keeps, read for the composer: the block's
 *  text-align keyword ("left" parses to the default and re-serializes
 *  without the attribute). */
function alignFromAttrs(attrs: string): BlockAlign {
  const m = /style\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/i.exec(attrs);
  if (m === null) return "left";
  const style = m[0].slice(m[0].indexOf("=") + 1).replace(/^["']|["']$/g, "");
  for (const decl of style.split(";")) {
    const colon = decl.indexOf(":");
    if (colon < 0) continue;
    if (decl.slice(0, colon).trim().toLowerCase() !== "text-align") continue;
    const v = decl.slice(colon + 1).trim().toLowerCase();
    if (v === "center") return "center";
    if (v === "right") return "right";
    return "left";
  }
  return "left";
}

/** The five entities escapeHtml emits, reversed (the sanitizer's whole
 *  text vocabulary — anything else stays literal, like Go's scanner). */
function unescapeText(text: string): string {
  return text
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&");
}

/**
 * parseRichBlocks — the sanitizer's walker, block edition: div/p/li open
 * block boundaries (a div inside an li is a container, not a boundary —
 * Chromium's own list output), ul/ol carry the li kind, b/strong/i/em/u/
 * s/strike set run flags (a union — nesting order is not kept), br is a
 * newline inside the block (plainToRich's empty line round-trips), and
 * text outside any block opens an implicit one.
 */
export function parseRichBlocks(html: string): RichBlock[] {
  const blocks: RichBlock[] = [];
  let cur: RichBlock | null = null;
  const listStack: ("ul" | "ol")[] = [];
  let liDepth = 0;
  const inline: string[] = [];

  const flags = (): RunFlags => ({
    b: inline.includes("b") || inline.includes("strong"),
    i: inline.includes("i") || inline.includes("em"),
    u: inline.includes("u"),
    s: inline.includes("s") || inline.includes("strike"),
    h: inline.includes("mark"),
  });
  const openBlock = (list: ListKind, align: BlockAlign): void => {
    cur = { id: freshId(), runs: [], list, align };
  };
  const closeBlock = (): void => {
    if (cur === null) return;
    blocks.push(cur);
    cur = null;
  };
  const addText = (raw: string): void => {
    if (cur === null) {
      openBlock(listStack.length > 0 ? listStack[listStack.length - 1] : "none", "left");
    }
    if (cur === null) return; // for TS: never taken
    const f = flags();
    const last = cur.runs.length > 0 ? cur.runs[cur.runs.length - 1] : null;
    if (last !== null && sameFlags(last.flags, f)) last.text += raw;
    else cur.runs.push({ text: raw, flags: f });
  };

  for (const tok of scanHtml(html)) {
    if (tok.t === "text") {
      addText(unescapeText(tok.raw));
      continue;
    }
    if (tok.t === "close") {
      if (tok.name === "div" || tok.name === "p") {
        if (liDepth === 0) closeBlock();
        continue;
      }
      if (tok.name === "li") {
        liDepth = Math.max(0, liDepth - 1);
        closeBlock();
        continue;
      }
      if (tok.name === "ul" || tok.name === "ol") {
        listStack.pop();
        continue;
      }
      const k = inline.lastIndexOf(tok.name);
      if (k >= 0) inline.splice(k, 1);
      continue;
    }
    switch (tok.name) {
      case "div":
      case "p":
        if (liDepth === 0) {
          closeBlock();
          openBlock("none", alignFromAttrs(tok.attrs));
        }
        break;
      case "ul":
      case "ol":
        listStack.push(tok.name);
        break;
      case "li":
        closeBlock();
        openBlock(listStack.length > 0 ? listStack[listStack.length - 1] : "none", alignFromAttrs(tok.attrs));
        liDepth++;
        break;
      case "br":
        addText("\n");
        break;
      case "b":
      case "strong":
      case "i":
      case "em":
      case "u":
      case "s":
      case "mark":
      case "strike": {
        if (tok.selfClose) break;
        const norm = tok.name === "strong" ? "b" : tok.name === "em" ? "i" : tok.name === "strike" ? "s" : tok.name;
        inline.push(norm);
        break;
      }
      default:
        break; // span and anything else: transparent (text keeps its flags)
    }
  }
  closeBlock();
  return blocks;
}

/* ─── serialization (blocks → the keeplist HTML, no sentinel) ────────────── */

function runsToHtml(runs: Run[]): string {
  let inner = "";
  for (const r of mergeRuns(runs)) {
    const parts = r.text.split("\n");
    let piece = "";
    for (let k = 0; k < parts.length; k++) {
      if (k > 0) piece += "<br>";
      piece += escapeHtml(parts[k]);
    }
    if (r.flags.h) piece = `<mark>${piece}</mark>`;
    if (r.flags.b) piece = `<b>${piece}</b>`;
    if (r.flags.i) piece = `<i>${piece}</i>`;
    if (r.flags.u) piece = `<u>${piece}</u>`;
    if (r.flags.s) piece = `<s>${piece}</s>`;
    inner += piece;
  }
  return inner;
}

/** blocksToHtml — div/p with style="text-align: …" (center/right only;
 *  left is the default and writes nothing), b/i/u/s runs, ul/ol/li, br.
 *  An empty block writes <br> (plainToRich's empty-line shape), so the
 *  round-trip is byte-stable; a document that is one empty block (or no
 *  blocks) is the EMPTY string — the desktop editor's placeholder state,
 *  so a flip to rich never dirties an untouched empty document. */
export function blocksToHtml(blocks: RichBlock[]): string {
  if (blocks.length === 0) return "";
  if (blocks.length === 1 && blockText(blocks[0]) === "") return "";
  const blockInner = (b: RichBlock): string => {
    const t = blockText(b);
    return t === "" ? "<br>" : runsToHtml(b.runs);
  };
  const alignAttr = (a: BlockAlign): string =>
    a === "center" ? ' style="text-align: center"' : a === "right" ? ' style="text-align: right"' : "";
  let out = "";
  let i = 0;
  while (i < blocks.length) {
    const b = blocks[i];
    if (b.list === "none") {
      out += `<div${alignAttr(b.align)}>${blockInner(b)}</div>`;
      i++;
      continue;
    }
    let j = i;
    while (j < blocks.length && blocks[j].list === b.list) j++;
    out += `<${b.list}>`;
    for (let k = i; k < j; k++) {
      out += `<li${alignAttr(blocks[k].align)}>${blockInner(blocks[k])}</li>`;
    }
    out += `</${b.list}>`;
    i = j;
  }
  return out;
}

/* ─── the composer ───────────────────────────────────────────────────────── */

/** The caret/selection in block coordinates (the focused block's index +
 *  the selection inside its concatenated text). */
type Caret = { block: number; start: number; end: number };

type FlagKey = keyof RunFlags;

const ALIGN_CLASS: Record<BlockAlign, string> = {
  left: "text-left",
  center: "text-center",
  right: "text-right",
};

/** The per-run inline classes (the styled-View half of the display) —
 *  §178 U2: the highlighter's run rides the soft amber well (the h flag's
 *  class-only seat; the focused block's TextInput still edits plain). */
function runClasses(f: RunFlags): string {
  const c = [];
  if (f.b) c.push("font-bold");
  if (f.i) c.push("italic");
  if (f.u) c.push("underline");
  if (f.s) c.push("line-through");
  if (f.h) c.push("bg-highlight dark:bg-highlight-night");
  return c.join(" ");
}

/** One toolbar button — §81 button role, the richDoc label, the pressed
 *  state, and the control's REAL lucide mark (UX Round 16 A10, §171: the
 *  text-glyph dots and the slash-italic die; every control draws its own
 *  official stroke through the one withClasses bridge).
 *  §174 (the report's ask 4: "the rich text editor tools are too small
 *  (they should fill the full-width row, also designed bigger for better
 *  tap/finger selecting them)"): the box grows to the finger — 48dp tall,
 *  flex-1 so each row of five FILLS the full content lane (≈62dp wide at
 *  360 — the §172 "designed two-row split" lever, taken), the glyph to
 *  the family's large size. The D28 floor is met by the box itself now —
 *  48 ≥ 44 — no hitSlop needed. */
function ToolButton({
  label,
  Icon,
  pressedState,
  onPress,
}: {
  label: string;
  Icon: React.ComponentType<React.ComponentProps<typeof IcX>>;
  pressedState?: boolean;
  onPress: () => void;
}) {
  const sc = useSc();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={pressedState === undefined ? undefined : { selected: pressedState }}
      onPress={onPress}
      className={sc(`min-h-toolbar flex-1 items-center justify-center rounded-control border active:opacity-80 ${
        pressedState
          ? "border-brand bg-brandSoft dark:border-brand dark:bg-brandSoft-night"
          : "border-line bg-surface dark:border-line-night dark:bg-surface-night"
      }`)}
    >
      <Icon className={sc("h-glyph w-glyph text-ink dark:text-ink-night")} accessibilityElementsHidden />
    </Pressable>
  );
}

export function RichDocEditor({
  value,
  onChange,
  ariaLabel,
  placeholder,
}: {
  /** The document's HTML body, NO sentinel — the caller owns the
   *  boundaries (sanitize at save; the desktop loads its own stored
   *  bytes unsanitized too). External changes re-parse; the editor's
   *  own emissions never bounce back (the lastEmitted contract). */
  value: string;
  onChange: (html: string) => void;
  /** §81: the editing surface's label. */
  ariaLabel: string;
  /** richPlaceholder — shown while the document has no words. */
  placeholder?: string;
}) {
  const sc = useSc();
  const t = useStrings();

  /* One seeded block minimum, so an empty document can take a caret. */
  const [blocks, setBlocks] = useState<RichBlock[]>(() => {
    const parsed = parseRichBlocks(value);
    return parsed.length > 0 ? parsed : [makeEmptyBlock()];
  });
  const [caret, setCaret] = useState<Caret | null>(null);
  const [activeFlags, setActiveFlags] = useState<RunFlags>(NO_FLAGS);
  /* §178 U3: the align stack's disclosure state — the trio collapses into
   * ONE button (the current align's glyph) opening an inline row of the
   * three full-size aligns (3 cells → 1; the stack's own row rides the
   * ToolButton family's 48dp boxes, the D28 floor kept by the box). */
  const [alignStackOpen, setAlignStackOpen] = useState(false);
  /* The focus/selection request for a block being mounted or re-seated:
   * autoFocus + the controlled selection land the caret, then the first
   * onSelectionChange releases control back to the keyboard. */
  const [spawnSel, setSpawnSel] = useState<{ id: number; caret: number; full?: boolean } | null>(null);
  const lastEmitted = useRef<string | null>(null);
  /* §178 U1: the LAST non-collapsed selection, remembered for the toolbar
   * taps Android blurs away — a Pressable press takes focus off the
   * TextInput and the selection reports COLLAPSED (or lost), so a flag
   * toggle would land in the typing-flags branch and nothing visible
   * changes (the exact reported asymmetry: lists/aligns act on the whole
   * block and always worked). Bounds-checked against the live block text
   * at use time; cleared when an external value re-parses the blocks. */
  const lastRange = useRef<Caret | null>(null);

  /* External value → blocks. Only when it is not our own echo — the
   * typing caret stays put (the desktop's discipline, verbatim). */
  useEffect(() => {
    if (value !== lastEmitted.current) {
      const parsed = parseRichBlocks(value);
      setBlocks(parsed.length > 0 ? parsed : [makeEmptyBlock()]);
      setCaret(null);
      lastRange.current = null;
    }
  }, [value]);

  const emit = (next: RichBlock[]): void => {
    setBlocks(next);
    const html = blocksToHtml(next);
    lastEmitted.current = html;
    onChange(html);
  };

  /* The focused block's model entry (null before the first focus). */
  const focusBlock: RichBlock | null = caret !== null ? (blocks[caret.block] ?? null) : null;

  /** The last non-collapsed selection, still valid inside its block's
   *  live text — the Android blur's fallback range (§178 U1). */
  const usableLastRange = (): Caret | null => {
    const r = lastRange.current;
    if (r === null) return null;
    const b = blocks[r.block] ?? null;
    if (b === null) return null;
    if (r.start < 0 || r.end <= r.start || r.end > blockText(b).length) return null;
    return r;
  };

  /* The range the toolbar's flag toggles act on: the LIVE selection when
   * one exists, else the remembered one when the caret is collapsed or
   * null (the Android toolbar tap's blur signature — U1's fix). A stale
   * range outside its block's live text falls back to the typing flags. */
  const effectiveRange: Caret | null =
    caret !== null && caret.end > caret.start ? caret : usableLastRange();

  /** The uniform flags over [from, to): true only when EVERY touched run
   *  carries the flag (queryCommandState's "the whole selection is"). */
  const flagsAt = (b: RichBlock, from: number, to: number): RunFlags => {
    const touched = sliceRuns(b.runs, from, Math.max(to, from + 1));
    return {
      b: touched.length > 0 && touched.every((r) => r.flags.b),
      i: touched.length > 0 && touched.every((r) => r.flags.i),
      u: touched.length > 0 && touched.every((r) => r.flags.u),
      s: touched.length > 0 && touched.every((r) => r.flags.s),
      h: touched.length > 0 && touched.every((r) => r.flags.h),
    };
  };

  const runsTextLen = (runs: Run[]): number => {
    let n = 0;
    for (const r of runs) n += r.text.length;
    return n;
  };

  /* Typing: the change stream diffed against the block's text — the
   * inserted span takes the toolbar's active flags; Enter (a newline in
   * the stream) splits the block at the caret, the tail joining the last
   * spawned line (the desktop's div semantics). */
  const changeBlockText = (index: number, newText: string): void => {
    const b = blocks[index];
    if (b === undefined) return;
    const old = blockText(b);
    if (newText === old) return;
    let p = 0;
    while (p < old.length && p < newText.length && old[p] === newText[p]) p++;
    let s = 0;
    while (s < old.length - p && s < newText.length - p && old[old.length - 1 - s] === newText[newText.length - 1 - s]) s++;
    const inserted = newText.slice(p, newText.length - s);
    const before = sliceRuns(b.runs, 0, p);
    const after = sliceRuns(b.runs, old.length - s, old.length);
    const nl = inserted.indexOf("\n");
    if (nl === -1) {
      const runs = mergeRuns([...before, ...(inserted === "" ? [] : [{ text: inserted, flags: activeFlags }]), ...after]);
      const next = [...blocks];
      next[index] = { ...b, runs };
      emit(next);
      return;
    }
    const segments = inserted.split("\n");
    const head = mergeRuns([...before, ...(segments[0] === "" ? [] : [{ text: segments[0], flags: activeFlags }])]);
    const spawned: RichBlock[] = [];
    for (let k = 1; k < segments.length; k++) {
      const isLast = k === segments.length - 1;
      const seg = segments[k];
      const runs = mergeRuns([
        ...(seg === "" ? [] : [{ text: seg, flags: activeFlags }]),
        ...(isLast ? after : []),
      ]);
      spawned.push({ id: freshId(), runs, list: b.list, align: b.align });
    }
    if (spawned.length === 0) {
      spawned.push({ id: freshId(), runs: mergeRuns(after), list: b.list, align: b.align });
    }
    const next = [...blocks];
    next.splice(index, 1, { ...b, runs: head }, ...spawned);
    emit(next);
    const spawnCaret = blockText(spawned[0]).length - runsTextLen(after);
    setSpawnSel({ id: spawned[0].id, caret: spawnCaret });
    setCaret({ block: index + 1, start: spawnCaret, end: spawnCaret });
  };

  /* Backspace at position 0 merges into the previous block (the desktop
   * div-join). onKeyPress is the software keyboards' best-effort channel. */
  const mergeWithPrevious = (index: number): void => {
    if (index === 0) return;
    const prev = blocks[index - 1];
    const b = blocks[index];
    if (prev === undefined || b === undefined) return;
    const at = blockText(prev).length;
    const runs = mergeRuns([...prev.runs, ...b.runs]);
    const next = [...blocks];
    next.splice(index - 1, 2, { ...prev, runs });
    emit(next);
    setSpawnSel({ id: prev.id, caret: at });
    setCaret({ block: index - 1, start: at, end: at });
  };

  /* ── the toolbar (the richText.* vocabulary, labels from the table) ── */

  /** A selection spanning text applies the flag over the range; an empty
   *  caret toggles the typing flags (the desktop's two-mode toggle).
   *  §178 U1: when the caret is collapsed or null — the Android toolbar
   *  tap's blur — the toggle falls back to the LAST non-collapsed
   *  selection, bounds-checked against the live block text, so the tap
   *  the owner reported as "does nothing" now lands on the selected
   *  words. */
  const toggleFlag = (flag: FlagKey): void => {
    const range = effectiveRange;
    const b = range !== null ? blocks[range.block] ?? null : null;
    if (range !== null && b !== null) {
      const inRange = flagsAt(b, range.start, range.end);
      const on = !(inRange[flag] === true);
      const head = sliceRuns(b.runs, 0, range.start);
      const mid = sliceRuns(b.runs, range.start, range.end).map((r) => ({
        text: r.text,
        flags: { ...r.flags, [flag]: on },
      }));
      const tail = sliceRuns(b.runs, range.end, blockText(b).length);
      const next = [...blocks];
      next[range.block] = { ...b, runs: mergeRuns([...head, ...mid, ...tail]) };
      emit(next);
      return;
    }
    setActiveFlags((f) => ({ ...f, [flag]: !f[flag] }));
  };

  const setList = (kind: "ul" | "ol"): void => {
    if (focusBlock === null || caret === null) return;
    const next = [...blocks];
    next[caret.block] = { ...focusBlock, list: focusBlock.list === kind ? "none" : kind };
    emit(next);
  };

  const setAlign = (align: BlockAlign): void => {
    if (focusBlock === null || caret === null) return;
    const next = [...blocks];
    next[caret.block] = { ...focusBlock, align };
    emit(next);
  };

  /* §178 U3: the collapsed align control — the glyph is the focused
   *  block's CURRENT align (the button reads state), the press opens the
   *  stack; picking one applies it and folds the stack closed. */
  const currentAlign: BlockAlign = focusBlock?.align ?? "left";
  const CurrentAlignIcon =
    currentAlign === "center" ? IcAlignCenter : currentAlign === "right" ? IcAlignRight : IcAlignLeft;
  const pickAlign = (align: BlockAlign): void => {
    setAlign(align);
    setAlignStackOpen(false);
  };

  /** Clear formatting strips the focused block's run flags + align (the
   *  frozen design; the list kind stays — the desktop's removeFormat
   *  leaves lists alone too). */
  const clearFormatting = (): void => {
    if (focusBlock === null || caret === null) return;
    const text = blockText(focusBlock);
    const next = [...blocks];
    next[caret.block] = {
      ...focusBlock,
      runs: text === "" ? [] : [{ text, flags: NO_FLAGS }],
      align: "left",
    };
    emit(next);
  };

  /* The pressed states: the state of what a tap will act on — the
   * selection's (or the remembered range's) uniform state, else the typing
   * flags (which onSelectionChange keeps tracking the caret's context —
   * the mobile stand-in for queryCommandState). §178 U1: the display
   * follows the toggle's own effective range, so the button previews
   * exactly what a tap does. */
  const pressedBlock = effectiveRange !== null ? blocks[effectiveRange.block] ?? null : null;
  const pressed: RunFlags =
    effectiveRange !== null && pressedBlock !== null
      ? flagsAt(pressedBlock, effectiveRange.start, effectiveRange.end)
      : activeFlags;

  const docEmpty = blocks.every((b) => blockText(b) === "");

  /* The list prefix of block i: bullets for ul, the 1-based position in
   * the consecutive same-kind run for ol (the composer's flat lists). */
  const listPrefix = (i: number): string => {
    const b = blocks[i];
    if (b === undefined || b.list === "none") return "";
    if (b.list === "ul") return "•";
    let n = 1;
    let k = i - 1;
    while (k >= 0 && blocks[k] !== undefined && blocks[k].list === b.list) {
      n++;
      k--;
    }
    return `${n}.`;
  };

  return (
    <View className="gap-2">
      {/* the toolbar — §81 (the M3 fix): the toolbar role is NOT in
       * Android's ReactAccessibilityDelegate whitelist (the crash class
       * the v0.3.0 device report diagnosed) — the container keeps its
       * accessibilityLabel and drops the role, the LibraryHome precedent.
       * UX Round 16 A10: the real-glyph controls.
       * §174 (the report's ask 4): TWO designed full-width rows, each
       * FILLING the full content lane (flex-1 boxes, 48dp tall, the h-5
       * glyphs; nothing wraps, every control a finger-sized target).
       * §178 U2 (the report's ✕ + highlighter): row one is the FIVE run
       * flags (bold/italic/underline/strikethrough/highlighter); row two
       * is the block structures (the lists, the three aligns, and the
       * clear-formatting Eraser — the trailing ✕ glyph read as "close";
       * the label stays the richDoc word, the glyph now says what it
       * does). */}
      <View className="gap-2">
        <View
          accessibilityLabel={t.richDoc.toolbarAria}
          className="flex-row gap-1"
        >
          <ToolButton label={t.richDoc.bold} Icon={IcBold} pressedState={pressed.b} onPress={() => toggleFlag("b")} />
          <ToolButton label={t.richDoc.italic} Icon={IcItalic} pressedState={pressed.i} onPress={() => toggleFlag("i")} />
          <ToolButton label={t.richDoc.underline} Icon={IcUnderline} pressedState={pressed.u} onPress={() => toggleFlag("u")} />
          <ToolButton label={t.richDoc.strikethrough} Icon={IcStrikethrough} pressedState={pressed.s} onPress={() => toggleFlag("s")} />
          <ToolButton label={t.richDoc.highlighter} Icon={IcHighlighter} pressedState={pressed.h} onPress={() => toggleFlag("h")} />
        </View>
        <View className="flex-row gap-1">
          <ToolButton label={t.richDoc.bulletedList} Icon={IcList} pressedState={focusBlock?.list === "ul"} onPress={() => setList("ul")} />
          <ToolButton label={t.richDoc.numberedList} Icon={IcListOrdered} pressedState={focusBlock?.list === "ol"} onPress={() => setList("ol")} />
          {/* §178 U3: the align trio collapses into ONE button (the current
              align's glyph) opening the inline stack of the three
              full-size aligns — 3 cells → 1, the toolbar keeps breathing
              room for the highlighter's row without wrapping. */}
          <ToolButton label={t.richDoc.alignGroup} Icon={CurrentAlignIcon} pressedState={alignStackOpen} onPress={() => setAlignStackOpen((v) => !v)} />
          <ToolButton label={t.richDoc.clearFormatting} Icon={IcEraser} onPress={clearFormatting} />
        </View>
        {/* §178 U3: the stack — the three full-size aligns at the D28 44dp
            floors (the ToolButton family's own 48dp boxes), a pick applies
            + folds; the glyph on the collapsed button reads the block's
            live align. */}
        {alignStackOpen ? (
          <View className="flex-row gap-1">
            <ToolButton label={t.richDoc.alignLeft} Icon={IcAlignLeft} pressedState={focusBlock === null ? undefined : focusBlock.align === "left"} onPress={() => pickAlign("left")} />
            <ToolButton label={t.richDoc.alignCenter} Icon={IcAlignCenter} pressedState={focusBlock === null ? undefined : focusBlock.align === "center"} onPress={() => pickAlign("center")} />
            <ToolButton label={t.richDoc.alignRight} Icon={IcAlignRight} pressedState={focusBlock === null ? undefined : focusBlock.align === "right"} onPress={() => pickAlign("right")} />
          </View>
        ) : null}
      </View>

      {/* the document: one row per block — a styled View when idle, the
       * per-block TextInput when focused (RN cannot style runs inside a
       * TextInput; the caret's line edits plain, the rest renders true). */}
      <View
        accessibilityLabel={ariaLabel}
        className={sc("min-h-80 rounded-card border border-line bg-surface p-screen dark:border-line-night dark:bg-surface-night")}
      >
        {blocks.map((b, i) => {
          const focused = caret?.block === i;
          const prefix = listPrefix(i);
          const spawnTarget = spawnSel !== null && spawnSel.id === b.id;
          const text = blockText(b);
          return (
            <View key={b.id} className={`min-h-7 flex-row items-start ${b.list === "none" ? "pl-0" : "pl-6"}`}>
              {prefix === "" ? null : (
                <Text className={sc("min-h-7 pr-2 text-body text-ink dark:text-ink-night")}>{prefix}</Text>
              )}
              {focused ? (
                <TextInput
                  accessibilityLabel={ariaLabel}
                  value={text}
                  placeholder={docEmpty && i === 0 ? placeholder : undefined}
                  autoFocus={spawnTarget}
                  /* UX Round 17 (§194 ask 9): a HOLD spawns the block's
                   * WHOLE text selected ({0, length}); a toolbar spawn keeps
                   * the collapsed caret at the landing. Spawn-scoped only
                   * (undefined while typing — #33697). */
                  selection={spawnTarget && spawnSel !== null ? (spawnSel.full === true ? { start: 0, end: text.length } : { start: spawnSel.caret, end: spawnSel.caret }) : undefined}
                  onChangeText={(next: string) => changeBlockText(i, next)}
                  onSelectionChange={(e) => {
                    const sel = e.nativeEvent.selection;
                    setCaret({ block: i, start: sel.start, end: sel.end });
                    /* §178 U1: remember every non-collapsed selection — the
                     * toolbar tap that blurs the TextInput will fall back
                     * to it. */
                    if (sel.start !== sel.end) {
                      lastRange.current = { block: i, start: sel.start, end: sel.end };
                    }
                    if (spawnTarget) setSpawnSel(null);
                    if (sel.start === sel.end) {
                      /* Keep the typing flags tracking the caret's context
                       * (position 0 reads the run that follows). */
                      setActiveFlags(
                        sel.start > 0 ? flagsAt(b, sel.start - 1, sel.start) : flagsAt(b, 0, 1),
                      );
                    }
                  }}
                  onKeyPress={(e) => {
                    if (
                      e.nativeEvent.key === "Backspace" &&
                      caret !== null &&
                      caret.block === i &&
                      caret.start === 0 &&
                      caret.end === 0
                    ) {
                      mergeWithPrevious(i);
                    }
                  }}
                  multiline
                  autoCorrect={false}
                  autoCapitalize="none"
                  /* The 2027-01-01 round (the owner's order: "when you hold
                   * it must show options like paste/select all like the
                   * native android"): the focused block keeps the NATIVE
                   * long-press context menu EXPLICITLY on — the block
                   * inputs are plain RN multiline TextInputs, so the
                   * platform's own selection toolbar (Paste / Select all /
                   * Copy) is the mechanism; the JS layer never suppresses
                   * it. The one RN-platform caveat recorded in DECISIONS:
                   * a field that is NOT focused may answer the first
                   * long-press with nothing (the ReactEditText
                   * textIsSelectable path — react/react-native#57470), and
                   * a CONTROLLED selection prop can swallow the first
                   * menu (react/react-native#33697) — this editor passes
                   * `selection` ONLY at toolbar-spawn time (undefined
                   * while typing), and the unfocused block rows below
                   * answer a HOLD by focusing the block, so the native
                   * menu is always one hold away from a focused field. */
                  contextMenuHidden={false}
                  className={sc(`min-h-7 flex-1 items-start py-0 text-left text-body text-ink dark:text-ink-night ${ALIGN_CLASS[b.align]}`)}
                />
              ) : (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={ariaLabel}
                  onPress={() => {
                    setSpawnSel({ id: b.id, caret: text.length });
                    setCaret({ block: i, start: text.length, end: text.length });
                  }}
                  /* The 2027-01-01 round (the owner's order: hold shows the
                   * native paste/select-all menu): an UNFOCUSED block is a
                   * Pressable, so a HOLD on it used to do NOTHING until a
                   * tap focused it first — now onLongPress walks the SAME
                   * spawn-focus path as the tap, so "hold the text" always
                   * lands in the focused TextInput where Android's own
                   * selection toolbar lives (the second hold — or the
                   * first, on a focused block — is the native menu).
                   * UX Round 17 (§194 ask 9): the hold now selects the
                   * block's WHOLE text at spawn (focus + selection {0,
                   * length}) — on Android a programmatic selection on a
                   * just-focused field raises the native toolbar, so "hold
                   * anywhere → Select All is one tap away on the FIRST
                   * hold", empty or not. The honest boundary: the menu is
                   * Android's to draw; the device walk is the closing
                   * check. */
                  onLongPress={() => {
                    setSpawnSel({ id: b.id, caret: text.length, full: true });
                    setCaret({ block: i, start: 0, end: text.length });
                    /* §178 U1: the remembered range is the whole block —
                     * the toolbar's fallback after a blur. */
                    lastRange.current = { block: i, start: 0, end: text.length };
                  }}
                  /* M3 (D28): the block row's own height is the text's
                   * line rhythm (28 — the focused TextInput renders the
                   * same, so focus never jumps the layout); hitSlop grows
                   * the touch area to the 48 floor around it (the
                   * redesign raised D28's 44 — Phase 1's remainder). RNW
                   * cannot render hitSlop — the census carries the min-h-7
                   * block rows as the recorded boundary, the source pin
                   * owns the guarantee. */
                  hitSlop={{ top: 10, bottom: 10, left: 0, right: 0 }}
                  className="min-h-7 flex-1"
                >
                  {text === "" && docEmpty && i === 0 ? (
                    <Text className={sc("min-h-7 text-body text-ink-muted dark:text-ink-muted-night")}>
                      {placeholder ?? ""}
                    </Text>
                  ) : (
                    <Text className={sc(`min-h-7 text-body text-ink dark:text-ink-night ${ALIGN_CLASS[b.align]}`)}>
                      {b.runs.map((r, k) => (
                        <Text key={k} className={runClasses(r.flags)}>
                          {r.text}
                        </Text>
                      ))}
                    </Text>
                  )}
                </Pressable>
              )}
            </View>
          );
        })}
      </View>
    </View>
  );
}
