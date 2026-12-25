/**
 * UX Round 14's phone pins (§154, DECISIONS; the desktop's §175–§176 is
 * the contract). The node-pure + source-scan discipline (the elevenAsks
 * precedent): the React-state surfaces are pinned by source scan, the
 * pure helpers (shadow.ts's parse) by direct assertion against the
 * TOKEN's own text — never a hand-typed second value.
 *
 * M1 (this block): A1 the copy affordance's prominence + the pale
 * action-shadow tokens; A2 the header identity tile.
 */

import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { actionShadowStyle } from "../ui/shadow";
import { tokens } from "@clavis/tokens";

const src = (rel: string): string => readFileSync(join(__dirname, rel), "utf8");

/* ── A1 — the pale action-shadow tokens + the parsed recipe ─────────────── */

describe("UX14 A1 — the action-shadow tokens (the desktop's --shadow-action verbatim)", () => {
  it("the light token carries the desktop's exact two-layer string (.06/.08)", () => {
    expect(tokens.light.actionShadow).toBe("0 1px 2px rgba(0, 0, 0, 0.06), 0 4px 12px rgba(0, 0, 0, 0.08)");
  });

  it("the dark token carries the desktop's .28/.35 alphas", () => {
    expect(tokens.dark.actionShadowDark).toBe("0 1px 2px rgba(0, 0, 0, 0.28), 0 4px 12px rgba(0, 0, 0, 0.35)");
  });
});

describe("UX14 A1 — actionShadowStyle parses the token (never a hand-typed second value)", () => {
  it("the light recipe's numbers come from the LIGHT token's wide layer (4/12/.08)", () => {
    const style = actionShadowStyle(false);
    expect(style.shadowOffset).toEqual({ width: 0, height: 4 });
    expect(style.shadowRadius).toBe(12);
    expect(style.shadowOpacity).toBe(0.08);
    expect(style.elevation).toBeGreaterThan(0); // Android paints the elevation
  });

  it("the dark recipe's numbers come from the DARK token's wide layer (4/12/.35)", () => {
    const style = actionShadowStyle(true);
    expect(style.shadowOffset).toEqual({ width: 0, height: 4 });
    expect(style.shadowRadius).toBe(12);
    expect(style.shadowOpacity).toBe(0.35);
  });

  it("the helper keeps NO hand-typed hex (the token-lint rule, source-scanned)", () => {
    const helper = src("../ui/shadow.ts");
    expect(helper).not.toMatch(/#[0-9a-fA-F]{3,8}/);
  });
});

describe("UX14 A1 — the three row-copy seats + the compact button (the source scans)", () => {
  it("EntryRow: the glyph steps to the large form + the shadow rides + the 44dp box unchanged", () => {
    const row = src("../ui/EntryRow.tsx");
    expect(row).toContain("<CopyGlyph large />");
    expect(row).toContain("style={actionShadowStyle(useColorScheme() === \"dark\")}");
    // The platform rule holds: the box keeps its 44dp minimums (never grows).
    expect(row).toContain("min-h-11 min-w-11 items-center justify-center rounded-lg border border-line px-2.5");
  });

  it("the group member row's copy box (EntryDetail): the large glyph + the shadow", () => {
    const detail = src("../ui/EntryDetail.tsx");
    expect(detail).toContain("<CopyGlyph large />");
    expect(detail).toContain("style={actionShadowStyle(useColorScheme() === \"dark\")}");
  });

  it("the QuickSheet's group-row copy box: the large glyph + the shadow", () => {
    const sheet = src("../ui/QuickSheet.tsx");
    expect(sheet).toContain("<CopyGlyph large />");
    expect(sheet).toContain("style={actionShadowStyle(useColorScheme() === \"dark\")}");
  });

  it("CompactCopyButton joins the family (the disabled state drops the shadow)", () => {
    const compact = src("../ui/CompactCopyButton.tsx");
    expect(compact).toContain("style={disabled ? undefined : actionShadowStyle(useColorScheme() === \"dark\")}");
  });

  it("CopyGlyph grows the large prop (the family's 20dp form) without losing the default", () => {
    const glyphs = src("../ui/TypeGlyph.tsx");
    expect(glyphs).toContain("export function CopyGlyph({ large }: { large?: boolean })");
    expect(glyphs).toContain("${large ? \"h-5 w-5\" : \"h-4 w-4\"}");
  });
});

/* ── A2 — the header identity tile ──────────────────────────────────────── */

describe("UX14 A2 — the detail header's identity tile (the source scans)", () => {
  it("the header identity renders inside the lg EntryTile well with the stronger line + the elevation", () => {
    const detail = src("../ui/EntryDetail.tsx");
    expect(detail).toContain("function HeaderIdentityTile");
    expect(detail).toContain("h-10 w-10 items-center justify-center"); // the lg well carries the 40dp truth
    expect(detail).toContain("border-wellLine bg-well dark:border-wellLine-night dark:bg-well-night");
    // the pale elevation carries the identity's prominence (A1's recipe).
    expect(detail).toContain("style={actionShadowStyle(useColorScheme() === \"dark\")}");
    // the chain inside is the family's own — EntryTile large (brand → lucide → emoji → glyph).
    expect(detail).toContain("<EntryTile\n          kind={kind}\n          isSecret={isSecret}\n          isDocument={isDocument}\n          large");
  });

  it("the bare-glyph header cluster retires (the emoji-at-text-xl / brand-at-h-5 seats die)", () => {
    const detail = src("../ui/EntryDetail.tsx");
    expect(detail).not.toContain("<BrandGlyph slug={resolveBrandIcon(iconName)!} large />");
    expect(detail).not.toMatch(/\{icon !== undefined && icon !== "" \|\| null \? \(\s*<Text className="text-xl"/);
  });

  it("the three DetailShell call sites carry the tile's kind truth", () => {
    const detail = src("../ui/EntryDetail.tsx");
    expect(detail).toContain('iconKind="item"');
    expect(detail.match(/iconKind="group"/g)?.length).toBe(2); // GroupDetail + DocumentGroupDetail
  });

  it("the ROW tiles stay compact (prominence is a heading-only concept)", () => {
    const row = src("../ui/EntryRow.tsx");
    // the row's own tile call carries no `large` — rows keep the 32dp well.
    expect(row).not.toMatch(/<EntryTile[^>]*large/);
  });
});

/* ── A3 — the value seat's explicit Edit pencil ─────────────────────────── */

describe("UX14 A3 — the value card's Edit pencil (the source scans)", () => {
  const detail = src("../ui/EntryDetail.tsx");

  it("the pencil icon exists in the bridged set (the IcStickyNote precedent)", () => {
    const icons = src("../ui/icons.tsx");
    expect(icons).toContain('import Pencil from "lucide-react-native/dist/esm/icons/pencil"');
    expect(icons).toContain("export const IcPencil = withClasses(Pencil);");
  });

  it("the pencil rides the value card's header row in the REVEALED state only (the desktop's rule)", () => {
    expect(detail).toContain("{isFull || revealed !== null ? (");
    expect(detail).toContain('<IcPencil className="h-5 w-5 text-brand dark:text-brandNight" accessibilityElementsHidden />');
    // the masked state shows Reveal alone — the pencil is INSIDE the revealed branch.
    const valueCard = detail.slice(detail.indexOf("the value block: masked by default"), detail.indexOf("copy — the primary action"));
    expect(valueCard).toContain("readOnly ? null : (");
    expect(valueCard).toContain("onPress={isShared ? () => setSharedSheet(\"edit\") : onEdit}");
  });

  it("the reveal stays IN-PLACE unmasking (one card, the content swaps — no container transform)", () => {
    const valueCard = detail.slice(detail.indexOf("the value block: masked by default"), detail.indexOf("copy — the primary action"));
    // ONE card wrapper renders both states (the content ternary inside a single <Text>).
    expect(valueCard).toContain('rounded-xl border border-line bg-surface p-4 dark:border-line-night dark:bg-surface-night');
    expect(valueCard).toContain("{isFull\n            ? shapeDigits(row.value)\n            : revealed !== null\n              ? shapeDigits(revealed)");
  });
});

/* ── A4 — the note pill's label ─────────────────────────────────────────── */

describe("UX14 A4 — the editor's note pill (the source scans)", () => {
  it("the pill carries the glyph + the WORD (zero new strings — the existing key)", () => {
    const sheet = src("../ui/EditorSheet.tsx");
    const noteBlock = sheet.slice(sheet.indexOf("§122: the note — one clickable"), sheet.indexOf("§122: Advanced options"));
    expect(noteBlock).toContain("<IcStickyNote");
    expect(noteBlock).toContain("{t.editorFields.note}\n                  </Text>");
    // the pill's full box stays the pressable (the whole pill toggles).
    expect(noteBlock).toContain("min-h-11 flex-row items-center gap-1.5 self-start rounded-lg border px-3");
    // the two-way state + the content-seeded open + the filled state unchanged.
    expect(noteBlock).toContain("onPress={() => setNoteOpen((v) => !v)}");
    expect(noteBlock).toContain('accessibilityState={{ expanded: noteOpen }}');
  });

  it("the note word exists in BOTH dictionaries (the §120 rule — no new key was needed)", () => {
    expect(src("../strings.ts")).toContain('note: "Note"');
    expect(src("../strings-fa.ts")).toContain('note: "یادداشت"');
  });
});

/* ── A5 — the note chip on the detail's meta row ────────────────────────── */

describe("UX14 A5 — the meta row's note chip (the source scans)", () => {
  const detail = src("../ui/EntryDetail.tsx");

  it("the chip renders only when a note exists, LAST in the meta row, glyph + the existing word", () => {
    const metaRow = detail.slice(detail.indexOf("meta chips: category · shared · tags"), detail.indexOf("the value block: masked by default"));
    expect(metaRow).toContain('{row.note !== "" ? (');
    expect(metaRow).toContain("<IcStickyNote");
    expect(metaRow).toContain("{t.detail.note}</Text>");
    // the chip rides AFTER the tags (the row's last segment — the desktop's rule).
    const noteIdx = metaRow.indexOf('{row.note !== "" ? (');
    const tagIdx = metaRow.indexOf("{row.tags.map((tag) => (");
    expect(noteIdx).toBeGreaterThan(tagIdx);
  });

  it("the note word is a signal, not a control (no onPress on the chip)", () => {
    const metaRow = detail.slice(detail.indexOf("meta chips: category · shared · tags"), detail.indexOf("the value block: masked by default"));
    const chipBlock = metaRow.slice(metaRow.indexOf('{row.note !== "" ? ('));
    expect(chipBlock.slice(0, chipBlock.indexOf("</View>"))).not.toContain("onPress");
  });
});

/* ── A10 — the custom-fields bordered wrapper ────────────────────────────── */

describe("UX14 A10 — the editor's custom-fields wrapper (the source scans)", () => {
  it("the whole section (label + empty line + rows + Add button) wraps in the bordered card family", () => {
    const sheet = src("../ui/EditorSheet.tsx");
    const block = sheet.slice(sheet.indexOf("UX Round 14 A10"), sheet.indexOf("UX Round 14 A10") + 6000);
    expect(block).toContain("rounded-xl border border-line bg-surface p-4 dark:border-line-night dark:bg-surface-night");
    // the empty line lives INSIDE (customFieldsNone within the wrapper).
    expect(block.indexOf("customFieldsNone")).toBeGreaterThan(block.indexOf("rounded-xl border border-line"));
    // the Add button lives INSIDE too (the wrapper closes after it).
    expect(block.indexOf("t.editorFields.addField")).toBeGreaterThan(block.indexOf("rounded-xl border border-line"));
  });
});

/* ── A11 — the chevron honesty ───────────────────────────────────────────── */

describe("UX14 A11 — the chevron honesty (the source scans + the pure truth)", () => {
  it("the tree's folder row gates the chevron on the derived expandable truth (the slot stays)", () => {
    const tree = src("../ui/TreeList.tsx");
    expect(tree).toContain("{item.expandable ? (\n              item.expanded ?");
    // the reserved slot keeps the alignment (the childless folder keeps the min-w-6 slot).
    expect(tree).toContain('<View className="min-w-6 items-center justify-center">\n            {item.expandable ? (');
  });

  it("the QuickSheet's drills chevron gates on the model's truth", () => {
    const sheet = src("../ui/QuickSheet.tsx");
    expect(sheet).toContain("{drills && row.drillsHasContent ? (");
  });

  it("the model derives the truth: documents always drill; classic groups on members; folders on entries; items never", () => {
    const model = src("../core/quickSheetModel.ts");
    expect(model).toContain("drillsHasContent: (g?.isDocument ?? false) || (g?.memberCount ?? 0) > 0,");
    expect(model).toContain("drillsHasContent: (cat?.entryCount ?? 0) > 0,");
    expect(model.match(/drillsHasContent: false,/g)?.length).toBe(2); // item rows + member rows
  });
});

/* ── the N/A set — A6/A7/A8 (no silent skips) ───────────────────────────── */

describe("UX14 A6/A7/A8 — the N/A records, pinned (the audit's own findings)", () => {
  it("A6 N/A-built: the phone's NewSheet already carries the folder create (since §86)", () => {
    const menu = src("../ui/NewSheet.tsx");
    expect(menu).toContain("label: t.newMenu.folder, target: { mode: \"newFolder\" }");
  });

  it("A7 N/A-checked: the long-press cards carry Copy/Edit/Delete (+pin) — the phone's superset", () => {
    const home = src("../ui/LibraryHome.tsx");
    expect(home).toContain("t.quick.actionEdit");
    expect(home).toContain("t.quick.actionDelete");
    const tree = src("../ui/TreeList.tsx");
    expect(tree).toContain("label={t.folders.rename}");
    expect(tree).toContain("label={t.folders.delete}");
  });

  it("A8 N/A-built: the detail's heading carries the copy affordance + star + Edit (the desktop's destination shape already)", () => {
    const detail = src("../ui/EntryDetail.tsx");
    expect(detail).toContain("nameAction");
    expect(detail).toContain("favoriteAction");
    expect(detail).toContain("action={readOnly ? undefined : <EditAction");
  });
});
