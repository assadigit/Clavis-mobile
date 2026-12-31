/**
 * UX Round 14's phone pins (§154, DECISIONS; the desktop's §175–§176 is
 * the contract). The node-pure + source-scan discipline (the elevenAsks
 * precedent): the React-state surfaces are pinned by source scan.
 *
 * M1 (this block): A1 the copy affordance's prominence; A2 the header
 * identity tile.
 *
 * UX Round 16 (§171) REWORKED A1 IN PLACE per §138: the phone went
 * SHADOW-FREE (the owner's explicit ask) — ui/shadow.ts + its four
 * consumers + the drag chip's elevation retired; the parse pins died with
 * the module; the A1 describes below now pin the RETIREMENT (the census)
 * instead of the recipe. The recorded supersession: the desktop keeps its
 * own shadow language (different repo, different design — the §168
 * platform differences grow by one).
 */

import { describe, expect, it } from "vitest";
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { tokens } from "@clavis/tokens";

const src = (rel: string): string => readFileSync(join(__dirname, rel), "utf8");

/* ── A1 — UX Round 16 (§171): the phone is SHADOW-FREE (the census) ────── */

/** Every .ts/.tsx source under packages/app/src (the UI-reachable tree);
 * *.test.ts files are EXEMPT — they pin the retirement and must be able to
 * name the dead identifiers (the token-lint's own test exemption, and the
 * census is about what RENDERS, not what a pin quotes). */
function uiSources(): string[] {
  const out: string[] = [];
  const walk = (dir: string): void => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      if (e.isDirectory()) {
        walk(join(dir, e.name));
      } else if (/\.(ts|tsx)$/.test(e.name) && !/\.test\.ts$/.test(e.name)) {
        out.push(join(dir, e.name));
      }
    }
  };
  walk(join(__dirname, ".."));
  return out;
}

describe("UX16 A1 — the shadow-free phone (the owner's ask; the module + its tokens retired)", () => {
  it("ui/shadow.ts is gone (the recipe retired with the round)", () => {
    expect(existsSync(join(__dirname, "..", "ui", "shadow.ts"))).toBe(false);
  });

  it("the action-shadow tokens retired from BOTH themes (the §171 open-question default 5)", () => {
    expect(Object.keys(tokens.light)).not.toContain("actionShadow");
    expect(Object.keys(tokens.dark)).not.toContain("actionShadowDark");
  });

  it("the CENSUS: no RN shadow style prop, no elevation style, no Tailwind shadow class, no boxShadow, no actionShadowStyle — anywhere in packages/app/src", () => {
    const shadowStyle = /shadow(?:Color|Offset|Opacity|Radius|Spread)/;
    const elevationStyle = /elevation:\s*\d/;
    const shadowClass = /\bshadow-(?:xs|sm|md|lg|xl|2xl|inner|none)\b/;
    const boxShadow = /boxShadow/;
    const recipe = /actionShadowStyle/;
    const offenders: string[] = [];
    for (const f of uiSources()) {
      const text = readFileSync(f, "utf8");
      const rel = f.slice(f.indexOf("packages"));
      if (shadowStyle.test(text)) offenders.push(`${rel}: shadow style prop`);
      if (elevationStyle.test(text)) offenders.push(`${rel}: elevation style`);
      if (shadowClass.test(text)) offenders.push(`${rel}: shadow-* class`);
      if (boxShadow.test(text)) offenders.push(`${rel}: boxShadow`);
      if (recipe.test(text)) offenders.push(`${rel}: actionShadowStyle`);
    }
    expect(offenders).toEqual([]);
  });

  it("the drag chip keeps its z-order WITHOUT the elevation (zIndex + view order — the chip still floats over the tree)", () => {
    const tree = src("../ui/TreeList.tsx");
    expect(tree).toContain("zIndex: 50");
    expect(tree).not.toMatch(/elevation:\s*\d/);
  });
});

describe("UX14 A1 → UX16 — the copy family keeps the flat bordered language (the source scans)", () => {
  it("EntryRow: the glyph steps to the large form + the 48dp soft-fill square (redesign SPEC §4.2 re-aim — border-free, shadow-free)", () => {
    const row = src("../ui/EntryRow.tsx");
    expect(row).toContain("<CopyGlyph large />");
    expect(row).not.toContain("actionShadowStyle");
    /* Redesign "Comfortable" (SPEC §4.2): the row Copy is the 48dp square
     * in the soft brand fill (brandSoft), border-free, the 22dp glyph —
     * the flat language UX16 established stays (no shadow recipe). */
    expect(row).toContain("h-touch w-touch items-center justify-center rounded-control bg-brandSoft active:opacity-80 dark:bg-brandSoft-night");
  });

  it("the group member row's copy box (EntryDetail): the large glyph, the border, no shadow", () => {
    const detail = src("../ui/EntryDetail.tsx");
    expect(detail).toContain("<CopyGlyph large />");
    expect(detail).not.toContain("actionShadowStyle");
  });

  it("CompactCopyButton speaks the flat bordered language (the disabled dim stays)", () => {
    const compact = src("../ui/CompactCopyButton.tsx");
    expect(compact).toContain("rounded-control border border-line active:opacity-80 dark:border-line-night");
    expect(compact).not.toContain("actionShadowStyle");
  });

  it("CopyGlyph keeps the large prop (the redesign's 22dp copy glyph) and the family's glyph ladder", () => {
    const glyphs = src("../ui/TypeGlyph.tsx");
    expect(glyphs).toContain("export function CopyGlyph({ large }: { large?: boolean })");
    /* Redesign "Comfortable" (SPEC §4.2/§3) — the supersession, recorded:
     * the copy seats ride the 22dp glyph (h-glyph); the tile marks ride the
     * 28/24/22 ladder (2027-01-01 re-aim: the xl tier — h-7 in the 56dp
     * detail-header well, large h-6 in the 40dp editor well, h-glyph in
     * the row tile). */
    expect(glyphs).toContain("${large ? \"h-glyph w-glyph\" : \"h-4 w-4\"}");
    expect(glyphs).toContain("${xl ? \"h-7 w-7\" : large ? \"h-6 w-6\" : \"h-glyph w-glyph\"}");
  });
});

/* ── A2 — the header identity tile ──────────────────────────────────────── */

describe("UX14 A2 — the detail header's identity tile (the source scans)", () => {
  it("the header identity renders inside the xl EntryTile well (§180 ask 2 re-aim: the FULL-STRENGTH line frame; 2027-01-01 re-aim: the tile GROWS to the 64dp frame / 56dp well on the owner's order)", () => {
    const detail = src("../ui/EntryDetail.tsx");
    expect(detail).toContain("function HeaderIdentityTile");
    expect(detail).toContain("h-14 w-14 items-center justify-center"); // the xl well carries the 56dp truth
    /* §180 ask 2 (the v0.46.3 device report) — the supersession, recorded:
     * A2's wellLine whisper border retired; the visible avatar square is
     * the line border + the well fill on a rounded-card frame (the
     * 2027-01-01 order grew it 48→64dp). */
    expect(detail).toContain("rounded-card border border-line bg-well p-1 dark:border-line-night dark:bg-well-night");
    // the chain inside is the family's own — EntryTile xl (brand → lucide → emoji → glyph).
    expect(detail).toContain("<EntryTile\n          kind={kind}\n          isSecret={isSecret}\n          isDocument={isDocument}\n          xl");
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

/* ── A3 — the value seat's edit affordance → §178 U8: the pencil retired, the uniform full-width button rides ── */

describe("UX14 A3 → §178 U8 — the value card's edit affordance (the source scans)", () => {
  const detail = src("../ui/EntryDetail.tsx");

  it("the pencil icon exists in the bridged set (the IcStickyNote precedent — the glyph library stays complete)", () => {
    const icons = src("../ui/icons.tsx");
    expect(icons).toContain('import Pencil from "lucide-react-native/dist/esm/icons/pencil"');
    expect(icons).toContain("export const IcPencil = withClasses(Pencil);");
  });

  it("§180 ask 10 supersession (re-aimed BY NAME over the U8 rule): the Edit button rides the action stack (Copy → Edit → Share) with the pencil as its GLYPH — icon + label, every kind", () => {
    /* §178 U8 made the Edit a full-width labeled button under the card on
     * items + documents (the pencil died). The v0.46.3 device report's
     * ask 10 re-shaped the page: Copy → Edit → Share ABOVE the content,
     * Delete | Export under it, and every action button icon + label — the
     * pencil returns BESIDE the word. Same onEdit routing; read-only still
     * hides it (§86). */
    const editSeat = detail.slice(detail.indexOf("{/* copy — the primary action"), detail.indexOf("<ShareRow"));
    expect(editSeat).toContain("readOnly ? null : (");
    expect(editSeat).toContain("onPress={isShared ? () => setSharedSheet(\"edit\") : onEdit}");
    /* The ui-scale round's Phase-3 sweep re-aimed this pin BY NAME (sc() on the class list; the intent — the Edit seat's toolbar-height bordered shape — holds). */
    expect(editSeat).toContain('className={sc("min-h-toolbar flex-row items-center justify-center gap-2 rounded-control border border-line bg-surface px-screen active:opacity-80 dark:border-line-night dark:bg-surface-night")}');
    expect(editSeat).toContain("accessibilityLabel={t.detail.edit}");
    expect(editSeat).toContain('<IcPencil className={sc("h-glyph w-glyph text-brand dark:text-brandNight")} accessibilityElementsHidden />');
    expect(editSeat).toContain("text-button text-brand");
  });

  it("the reveal stays IN-PLACE unmasking (one card, the content swaps — no container transform)", () => {
    const valueCard = detail.slice(detail.indexOf("the value block: masked by default"), detail.indexOf("the key label"));
    // ONE card wrapper renders both states (the content ternary swaps in place).
    expect(valueCard).toContain('rounded-card border border-line bg-surface p-screen dark:border-line-night dark:bg-surface-night');
    /* UX16 A4 (§171) re-voiced the content arm in place: the ONE card
     * wrapper still renders every state (the content ternary swaps
     * ClampedPlain for the dots — no container transform); the shape
     * digits ride the shown text inside ClampedPlain (pinned by
     * uxRound16.test.ts's A4 describe). */
    expect(valueCard).toContain('rounded-card border border-line bg-surface p-screen dark:border-line-night dark:bg-surface-night');
    expect(valueCard).toContain("{isFull ? (");
    expect(valueCard).toContain("<ClampedPlain text={row.value}");
    expect(valueCard).toContain("<ClampedPlain text={revealed}");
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
    expect(noteBlock).toContain("min-h-touch flex-row items-center gap-1.5 self-start rounded-control border px-3");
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
    expect(block).toContain("rounded-card border border-line bg-surface p-screen dark:border-line-night dark:bg-surface-night");
    // the empty line lives INSIDE (customFieldsNone within the wrapper).
    expect(block.indexOf("customFieldsNone")).toBeGreaterThan(block.indexOf("rounded-card border border-line"));
    // the Add button lives INSIDE too (the wrapper closes after it).
    expect(block.indexOf("t.editorFields.addField")).toBeGreaterThan(block.indexOf("rounded-card border border-line"));
  });
});

/* ── A11 — the chevron honesty ───────────────────────────────────────────── */

describe("UX14 A11 — the chevron honesty (the source scans + the pure truth)", () => {
  it("the tree's folder row gates the chevron on the derived expandable truth (the slot stays — redesign re-aim: the 48dp slot)", () => {
    const tree = src("../ui/TreeList.tsx");
    expect(tree).toContain("{item.expandable ? (\n              item.expanded ?");
    /* Redesign "Comfortable" (SPEC §4.1): the reserved slot is the fixed
     * 48dp touch slot now (a childless folder loses the icon, never the
     * layout — the alignment convention keeps its slot, wider). */
    expect(tree).toContain('<View className="w-touch items-center justify-center">\n            {item.expandable ? (');
  });

  /* UX16 A2 (§171): the QuickSheet's drills chevron died with the sheet —
   * the model's derived truth (the pin below) stays quickSheetModel's
   * contract for its SURVIVING consumers (SharedView's drills). */
  it("the QuickSheet's drills chevron died with the sheet (the model's truth outlives it)", () => {
    expect(existsSync(join(__dirname, "../ui/QuickSheet.tsx"))).toBe(false);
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
