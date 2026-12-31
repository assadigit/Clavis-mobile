/**
 * §178 — the remaining UI/UX queue's pin suite (the v0.46.2 device report's
 * round, part II; the audit's Part II plans ride HANDOFF's late-II entry).
 * NODE-PURE source scans under the §110/D36 discipline (no
 * react-native imports in the suite; the composer's own import graph
 * carries react-native, so its behavior is pinned at the source seam —
 * the uxRound16 precedent). The CORE-side round-trips pin where the logic
 * is pure (the sanitizer's `mark` keeplist gain lives in
 * packages/core/src/store/richtext-sanitize.test.ts).
 *
 * The queue (the owner's order): U1 the rich-text selection-collapse fix ·
 * U2 the Eraser + the highlighter · U3 the align stack · U4 the icon grid's
 * 8-across balance + growth · U8 the uniform edit affordance.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

function src(...parts: string[]): string {
  return readFileSync(join(...parts), "utf8");
}

describe("§178 U1 — the rich-text B/I/U selection-collapse fix", () => {
  it("the last non-collapsed selection is remembered in a ref at the selection event", () => {
    const rich = src("packages/app/src/ui/RichDocEditor.tsx");
    expect(rich).toContain("const lastRange = useRef<Caret | null>(null);");
    expect(rich).toContain(
      "lastRange.current = { block: i, start: sel.start, end: sel.end };",
    );
  });

  it("the remembered range is bounds-checked against the live block text before use", () => {
    const rich = src("packages/app/src/ui/RichDocEditor.tsx");
    expect(rich).toContain("const usableLastRange = (): Caret | null => {");
    expect(rich).toContain(
      "if (r.start < 0 || r.end <= r.start || r.end > blockText(b).length) return null;",
    );
  });

  it("the flag toggles fall back to the remembered range when the caret is collapsed/null (the Android toolbar tap's blur)", () => {
    const rich = src("packages/app/src/ui/RichDocEditor.tsx");
    expect(rich).toContain("const effectiveRange: Caret | null =");
    expect(rich).toContain("? caret : usableLastRange();");
    expect(rich).toContain("const range = effectiveRange;");
    /* the old collapsed-only branch is gone: the toggle no longer reads
     * caret.end > caret.start as its ONLY range gate. */
    expect(rich).not.toContain(
      "if (focusBlock !== null && caret !== null && caret.end > caret.start) {",
    );
  });

  it("an external value re-parse clears the remembered range with the caret", () => {
    const rich = src("packages/app/src/ui/RichDocEditor.tsx");
    const effect = rich.match(/useEffect\(\(\) => \{[\s\S]*?\}, \[value\]\);/);
    expect(effect).not.toBeNull();
    expect(effect![0]).toContain("setCaret(null);");
    expect(effect![0]).toContain("lastRange.current = null;");
  });

  it("the pressed states follow the toggle's own effective range (the display previews what a tap does)", () => {
    const rich = src("packages/app/src/ui/RichDocEditor.tsx");
    expect(rich).toContain(
      "? flagsAt(pressedBlock, effectiveRange.start, effectiveRange.end)\n      : activeFlags;",
    );
  });
});

describe("§178 U2 — the Eraser + the highlighter (the run flag h)", () => {
  it("the run model carries the h flag end-to-end (flags + parse + serialize + render)", () => {
    const rich = src("packages/app/src/ui/RichDocEditor.tsx");
    expect(rich).toContain("export type RunFlags = { b: boolean; i: boolean; u: boolean; s: boolean; h: boolean };");
    expect(rich).toContain("h: inline.includes(\"mark\"),");
    expect(rich).toContain("case \"mark\":");
    expect(rich).toContain("if (r.flags.h) piece = `<mark>${piece}</mark>`;");
    expect(rich).toContain('if (f.h) c.push("bg-highlight dark:bg-highlight-night");');
    expect(rich).toContain("h: touched.length > 0 && touched.every((r) => r.flags.h),");
  });

  it("the read-side renderer paints the same amber well (RichBlocksView)", () => {
    const view = src("packages/app/src/ui/RichBlocksView.tsx");
    expect(view).toContain('if (f.h) c.push("bg-highlight dark:bg-highlight-night");');
  });

  it("the trailing ✕ is gone — Clear formatting draws the Eraser, its a11y label stays", () => {
    const rich = src("packages/app/src/ui/RichDocEditor.tsx");
    expect(rich).toContain(
      '<ToolButton label={t.richDoc.clearFormatting} Icon={IcEraser} onPress={clearFormatting} />',
    );
    expect(rich).not.toContain('<ToolButton label={t.richDoc.clearFormatting} Icon={IcX} onPress={clearFormatting} />');
  });

  it("the highlighter control rides the run-flags row with its own pressed state", () => {
    const rich = src("packages/app/src/ui/RichDocEditor.tsx");
    expect(rich).toContain(
      '<ToolButton label={t.richDoc.highlighter} Icon={IcHighlighter} pressedState={pressed.h} onPress={() => toggleFlag("h")} />',
    );
  });

  it("the marks live in icons.tsx through the one withClasses bridge", () => {
    const icons = src("packages/app/src/ui/icons.tsx");
    expect(icons).toContain('import Eraser from "lucide-react-native/dist/esm/icons/eraser";');
    expect(icons).toContain('import Highlighter from "lucide-react-native/dist/esm/icons/highlighter";');
    expect(icons).toContain("export const IcEraser = withClasses(Eraser);");
    expect(icons).toContain("export const IcHighlighter = withClasses(Highlighter);");
  });

  it("the amber well is a token pair with slots + contrast rows (never a hex literal)", () => {
    const tokens = src("packages/tokens/src/tokens.ts");
    expect(tokens.match(/highlightBg: "#F9E9C0"/)).not.toBeNull();
    expect(tokens.match(/highlightBg: "#332B18"/)).not.toBeNull();
    const cfg = src("packages/app/tailwind.config.ts");
    expect(cfg).toContain('highlight: "light.highlightBg"');
    expect(cfg).toContain('"highlight-night": "dark.highlightBg"');
    const mirror = src("harness/tailwind.config.cjs");
    expect(mirror).toContain('highlight: "#F9E9C0"');
    expect(mirror).toContain('"highlight-night": "#332B18"');
    const tool = src("tools/check-contrast.mjs");
    expect(tool).toContain('fg: "text",            bg: "highlightBg"');
  });

  it("the sanitizer's keeplist carries mark (the phone's vocabulary extension; the sanitize suite owns the round-trip)", () => {
    const sanitize = src("packages/core/src/store/richtext-sanitize.ts");
    expect(sanitize).toContain('"div", "p", "br", "b", "strong", "i", "em", "u", "s", "strike", "ul", "ol", "li", "span", "mark"');
  });

  it("the label speaks both languages (the Widen mirror is the compile gate)", () => {
    const en = src("packages/app/src/strings.ts");
    expect(en).toContain('highlighter: "Highlight",');
    const fa = src("packages/app/src/strings-fa.ts");
    expect(fa).toContain('highlighter: "هایلایت",');
  });
});

describe("§178 U3 — the align stack (the trio collapses into one button)", () => {
  it("the collapsed button reads the focused block's CURRENT align glyph and opens the stack", () => {
    const rich = src("packages/app/src/ui/RichDocEditor.tsx");
    expect(rich).toContain("const [alignStackOpen, setAlignStackOpen] = useState(false);");
    expect(rich).toContain(
      "const currentAlign: BlockAlign = focusBlock?.align ?? \"left\";",
    );
    expect(rich).toContain(
      'const CurrentAlignIcon =\n    currentAlign === "center" ? IcAlignCenter : currentAlign === "right" ? IcAlignRight : IcAlignLeft;',
    );
    expect(rich).toContain(
      '<ToolButton label={t.richDoc.alignGroup} Icon={CurrentAlignIcon} pressedState={alignStackOpen} onPress={() => setAlignStackOpen((v) => !v)} />',
    );
  });

  it("the stack renders the three FULL-SIZE aligns; a pick applies + folds", () => {
    const rich = src("packages/app/src/ui/RichDocEditor.tsx");
    expect(rich).toContain("{alignStackOpen ? (");
    expect(rich).toContain("const pickAlign = (align: BlockAlign): void => {");
    expect(rich).toContain("setAlignStackOpen(false);");
    expect((rich.match(/pickAlign\(/g) ?? []).length).toBe(3);
    /* the stack's buttons are the family's own boxes — the D28 44dp floor
     * is the box itself (the §174 shape, unchanged). */
    expect((rich.match(/alignStackOpen \? \(\n          <View className="flex-row gap-1">/g) ?? []).length).toBe(1);
  });

  it("the old three-seat align row is gone (3 cells → 1)", () => {
    const rich = src("packages/app/src/ui/RichDocEditor.tsx");
    expect((rich.match(/onPress={() => setAlign\(/g) ?? []).length).toBe(0);
  });

  it("the group label speaks both languages", () => {
    const en = src("packages/app/src/strings.ts");
    expect(en).toContain('alignGroup: "Alignment",');
    const fa = src("packages/app/src/strings-fa.ts");
    expect(fa).toContain('alignGroup: "تراز",');
  });
});

describe("§178 U4 — the icon grid's 8-across + the grown pack (balanced rows)", () => {
  it("the picker grid's column count is pinned at the source — 7-across, fixed-width cells (the ragged-short-row fix, docs/picker/SPEC.md §3)", () => {
    /* §178 U4 pinned 8-across (the report's ragged 6/6/4 rows). The
     * 2026-12-30 picker spec re-aims it: ONE sheet, 7 columns, every cell
     * the same fixed width so a short last row lines up — the ragged-row
     * intent is kept and strengthened (the count is still pinned). */
    const picker = src("packages/app/src/ui/IconPickerSheet.tsx");
    expect(picker).toContain("const COLUMNS = 7;");
    expect(picker).not.toContain("const COLUMNS = 8;");
    expect(picker).not.toContain("const COLUMNS = 6;");
    expect(picker).toContain("Math.max(CELL_MIN, Math.floor((listW - 32) / COLUMNS))");
  });

  it("the pack grew desktop-142 to 176, every category a full 8-across multiple (pinned at the source seam — this suite's node purity)", () => {
    const pack = src("packages/app/src/ui/icon-pack.ts");
    const imports = pack.match(/^import \w+ from "lucide-react-native\/dist\/esm\/icons\/[a-z0-9-]+";$/gm) ?? [];
    expect(imports.length).toBe(176);
    const rowOf = (id: string): string | undefined =>
      pack.split("\n").find((l) => l.trim().startsWith(`{ id: "${id}",`))?.trim();
    for (const id of ["food", "tech", "work", "home", "travel", "money", "people", "nature", "health", "symbols"]) {
      const row = rowOf(id);
      expect(row, `${id}'s row exists`).toBeDefined();
      const count = row!.match(/"(\w+)"/g)?.length ?? 0;
      /* the quoted words in a row: the id + the labelKey + the icon names. */
      expect((count - 2) % 8, `${id}'s icons a full 8-across multiple`).toBe(0);
    }
    expect((rowOf("food")!.match(/"(\w+)"/g)?.length ?? 0) - 2).toBe(24);
    expect((rowOf("tech")!.match(/"(\w+)"/g)?.length ?? 0) - 2).toBe(24);
    /* the growth's everyday names are in the emitted pack */
    for (const name of ["Banana", "Cherry", "Citrus", "Grape", "Salad", "Donut", "Cookie", "CupSoda", "Watch", "Tv", "Speaker", "Video", "Usb", "Cable", "Scan", "Paperclip", "Fan", "Box", "Sailboat", "Backpack", "CircleDollarSign", "Bitcoin", "Calculator", "Scale", "UserSearch", "ThumbsUp", "Flower", "Rabbit", "Microscope", "Hospital", "Weight", "Dna", "Hash", "Infinity"]) {
      expect(pack, `${name} rides the grown pack`).toContain(`"${name}"`);
    }
  });

  it("the generator's window rides the growth (120-180, re-aimed BY NAME — the §138 discipline)", () => {
    const gen = src("tools/generate-icon-pack.mjs");
    expect(gen).toContain("if (total < 120 || total > 180) {");
    expect(gen).not.toContain("total > 150");
  });

  it("the pack is the generator's own output — the curation table and the emitted rows agree verbatim (never hand-edited)", () => {
    const gen = src("tools/generate-icon-pack.mjs");
    const pack = src("packages/app/src/ui/icon-pack.ts");
    expect(pack).toContain("GENERATED by");
    const rowOf = (text: string, id: string): string | undefined =>
      text.split("\n").find((l) => l.trim().startsWith(`{ id: "${id}",`))?.trim();
    for (const id of ["food", "tech", "work", "home", "travel", "money", "people", "nature", "health", "symbols"]) {
      expect(rowOf(pack, id), `${id}: the emitted row matches the generator's table`).toBe(rowOf(gen, id));
    }
  });
});

describe("§178 U8 — the uniform edit affordance (the ONE rule: header Edit + the full-width labeled button)", () => {
  it("§180 ask 10 supersession (re-aimed BY NAME): the pencil RETURNS as the labeled Edit button's GLYPH — icon + label on every kind, never a pencil-only affordance", () => {
    const detail = src("packages/app/src/ui/EntryDetail.tsx");
    /* §178 U8 retired the pencil-ONLY affordance; the v0.46.3 device report's
     * ask 10 made every action button icon + label — the pencil rides BESIDE
     * the word "Edit" on the item, the group, and the document (the import
     * line carries the fourth mention). */
    /* The ui-scale round's Phase-3 sweep re-aimed this pin BY NAME: the glyph's class list rides sc(); the intent — the pencil as the labeled Edit's glyph, brand ink, a11y-hidden — holds. */
    expect(detail).toContain('<IcPencil className={sc("h-glyph w-glyph text-brand dark:text-brandNight")} accessibilityElementsHidden />');
    expect((detail.match(/IcPencil/g) ?? []).length).toBe(4);
    expect(detail).not.toContain('accessibilityLabel={t.detail.edit}\n          onPress={isShared ? () => setSharedSheet("edit") : onEdit}\n          className="min-h-touch min-w-touch');
  });

  it("items: the SAME full-width labeled button — §180 ask 10 re-aim: it rides the action stack (Copy → Edit → Share) ABOVE the content card, routing the header's own edit seam", () => {
    const detail = src("packages/app/src/ui/EntryDetail.tsx");
    const itemSeat = detail.slice(detail.indexOf("{/* copy — the primary action"), detail.indexOf("<ShareRow"));
    expect(itemSeat).toContain("accessibilityLabel={t.detail.edit}");
    expect(itemSeat).toContain('onPress={isShared ? () => setSharedSheet("edit") : onEdit}');
    expect(itemSeat).toContain('className={sc("min-h-toolbar flex-row items-center justify-center gap-2 rounded-control border border-line bg-surface px-screen active:opacity-80 dark:border-line-night dark:bg-surface-night")}');
    expect(itemSeat).toContain("readOnly ? null : (");
    expect(itemSeat).toContain("text-button text-brand");
  });

  it("documents: the same labeled button — §180 ask 10 re-aim: the glyph + label shape, the THREE edit buttons (item, group, document) speaking the ONE shape", () => {
    const detail = src("packages/app/src/ui/EntryDetail.tsx");
    const docStart = detail.indexOf("The library-UX round: the whole-document editor");
    const docSeat = detail.slice(docStart, detail.indexOf("§111.1: the share row", docStart));
    expect(docSeat).toContain("accessibilityLabel={t.detail.editDocument}");
    expect(docSeat).toContain('className={sc("min-h-toolbar flex-row items-center justify-center gap-2 rounded-control border border-line bg-surface px-screen active:opacity-80 dark:border-line-night dark:bg-surface-night")}');
    /* the quiet labeled-with-glyph family: the item's Edit, the group's
     * Edit (new in §180), the document's Edit — and the Share button, which
     * wears the SAME shape by design (one action shape for every kind). */
    const shape = 'className={sc("min-h-toolbar flex-row items-center justify-center gap-2 rounded-control border border-line bg-surface px-screen active:opacity-80 dark:border-line-night dark:bg-surface-night")}';
    expect(detail.split(shape).length - 1).toBe(4);
  });

  it("§180 ask 10 supersession (re-aimed BY NAME): groups gain the Edit body button too — the header Edit stays, the ONE action shape holds for every kind", () => {
    const detail = src("packages/app/src/ui/EntryDetail.tsx");
    const groupSeat = detail.slice(
      detail.indexOf("const members = membersOf"),
      detail.indexOf("</DetailShell>", detail.indexOf("const members = membersOf")),
    );
    expect(groupSeat).toContain("action={readOnly ? undefined : <EditAction onPress={onEdit} />");
    expect(groupSeat).toContain("accessibilityLabel={t.detail.edit}");
    expect(groupSeat).not.toContain("t.detail.editDocument}");
  });

  it("the header Edit stays uniform: every shell speaks EditAction, read-only hides it (no behavior changes)", () => {
    const detail = src("packages/app/src/ui/EntryDetail.tsx");
    expect((detail.match(/action=\{readOnly \? undefined : <EditAction onPress=/g) ?? []).length).toBe(3);
    /* the item's button routes the same seam the header speaks (shared
     * items keep their sheet flow — the isShared ternary, verbatim). */
    expect(detail).toContain("onPress={isShared ? () => setSharedSheet(\"edit\") : onEdit}");
  });
});
