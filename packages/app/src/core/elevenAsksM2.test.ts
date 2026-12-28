/**
 * The eleven asks M2 pins (A3 the export disclosure + the Copy relabel,
 * A5 the copy/share glyphs, A10 the icon/emoji switcher, A11 the postal
 * placeholder):
 *
 * - A3: the always-on set is exactly Copy/Share/Delete on every detail
 *   surface (source-scanned per the §114 discipline — the rows are React
 *   state, node-untestable); the browser/export/duplicate rows ride
 *   behind the exportOpen disclosure; the Copy label is just "Copy"
 *   (en + fa).
 * - A5: the wiring scans — IcCopy beside the primary Copy's label,
 *   IcShare2 beside the ShareRow's label (one component, all surfaces).
 * - A10: the mutual exclusion (picking Icon clears the emoji and vice
 *   versa), the seed invariant (a both-marks item edits to its iconName
 *   side), the level routing (the trigger opens the ACTIVE side's
 *   picker), the segmented labels en + fa.
 * - A11: the name placeholder is the postal-code example in both
 *   locales, the folder/group twins untouched.
 */

import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { appStringsFor } from "../strings";

const src = (rel: string): string => readFileSync(join(__dirname, rel), "utf8");

describe("§139 M2 — A3 the export disclosure + the action set", () => {
  const detail = src("../ui/EntryDetail.tsx");

  it("the export disclosure row renders the Export… voice with the §122 chevron idiom", () => {
    expect(detail).toContain("function ExportDisclosure");
    expect(detail).toContain("accessibilityLabel={t.exportRows.disclosure}");
    expect(detail).toContain("accessibilityState={{ expanded: open }}");
    // The three surfaces each mount it (item, group, doc group).
    expect(detail.match(/<ExportDisclosure /g)?.length).toBe(3);
  });

  it("the ITEM's browser/export/duplicate rows ride behind the disclosure; the always-on set is Copy/Share/Delete", () => {
    // The three always-on rows render UNGATED on every mount.
    expect(detail).toContain("accessibilityLabel={t.detail.copyValue}");
    expect(detail).toContain("function ShareRow");
    expect(detail).toContain("<DeleteZone name={row.name} onDelete={onDelete} />");
    // The gated three ride inside the item's exportOpen ternary.
    const itemBlock = detail.slice(
      detail.indexOf("{/* §139 A3: the export disclosure — the browser row"),
      detail.indexOf("{/* the key label"),
    );
    expect(itemBlock).toContain("<ExportDisclosure open={exportOpen}");
    expect(itemBlock).toContain("{exportOpen ? (");
    expect(itemBlock).toContain("<OpenInBrowserRow");
    expect(itemBlock).toContain("<EntryExportRows");
    expect(itemBlock).toContain("<DuplicateRow");
    // ShareRow renders OUTSIDE the ternary (always-on).
    const shareIdx = detail.indexOf("sheetTitle={t.detail.shareSheetTitleItem}");
    const gateIdx = detail.indexOf("{exportOpen ? (");
    expect(shareIdx).toBeGreaterThan(-1);
    expect(shareIdx).toBeLessThan(gateIdx);
  });

  it("the GROUP + DOC-GROUP export rows mirror behind the same disclosure", () => {
    expect(detail.match(/\{exportOpen \? \(/g)?.length).toBe(3);
    // The group and doc-group blocks gate exactly their EntryExportRows.
    const groupBlock = detail.slice(
      detail.indexOf("{/* §139 A3: the export disclosure — the group's export rows"),
      detail.indexOf("{/* members: LIVE only"),
    );
    expect(groupBlock).toContain("<EntryExportRows");
    const docBlock = detail.slice(
      detail.indexOf("{/* §139 A3: the export disclosure — the document group's export rows"),
      detail.indexOf("rounded-xl border border-line bg-surface p-4", detail.indexOf("{/* §139 A3: the export disclosure — the document group's export rows")),
    );
    expect(docBlock).toContain("<EntryExportRows");
  });

  it("the Copy label is just \"Copy\" — the value word retired, en + fa", () => {
    expect(appStringsFor("en").detail.copyValue).toBe("Copy");
    expect(appStringsFor("fa").detail.copyValue).toBe("کپی");
    // The a11y label and the visible label ride the same key.
    const copyRow = detail.slice(detail.indexOf("accessibilityLabel={t.detail.copyValue}"), detail.indexOf("t.detail.copyValue}") + 40);
    expect(copyRow).toContain("{t.detail.copyValue}");
  });

  it("the disclosure's own voice lands en + fa (exportRows.disclosure)", () => {
    expect(appStringsFor("en").exportRows.disclosure).toBe("Export…");
    expect(appStringsFor("fa").exportRows.disclosure).toBe("خروجی…");
  });
});

describe("§139 M2 — A5 the copy/share glyphs", () => {
  const detail = src("../ui/EntryDetail.tsx");

  it("the primary Copy carries IcCopy beside its label (glyph hidden from a11y)", () => {
    expect(detail).toContain('<IcCopy className="h-5 w-5 text-onBrand" accessibilityElementsHidden />');
    /* UX Round 14 (§154): the import line re-aimed in place — A3 adds
     * IcPencil, A5 adds IcStickyNote (the §138 discipline for superseded
     * source pins; the SEAT assertions below are untouched).
     * §178 U8: the pencil retired — the line re-aimed again without it. */
    expect(detail).toContain("import { IcChevronLeft, IcChevronDown, IcChevronRight, IcCopy, IcPlus, IcShare2, IcStar, IcStickyNote }");
  });

  it("the ShareRow carries IcShare2 beside its label (one component, every surface)", () => {
    expect(detail).toContain('<IcShare2 className="h-5 w-5 text-brand dark:text-brandNight" accessibilityElementsHidden />');
    // The share label stays the a11y label (A5 changes only the visible row).
    expect(detail).toContain("accessibilityLabel={t.detail.share}");
  });
});

describe("§139 M2 — A10 the icon/emoji switcher (one mark per entry) → UX Round 15 re-aim: the avatar tile is the trigger", () => {
  const sheet = src("../ui/EditorSheet.tsx");

  it("the avatar tile replaces the retired segmented pair (the §139 A10 radio seats died with the round-15 move)", () => {
    /* UX Round 15 (§157): the desktop retired its separate Sticker
     * trigger — the avatar tile IS the picker trigger. The phone's §139
     * A10 segmented Icon|Emoji switcher (the one-mark rule's own seat)
     * retired with the move; the ONE-MARK invariant survives through the
     * picker levels' commits (the re-aimed pin below). */
    expect(sheet).toContain("<EntryTile\n                kind={isFolder ? \"category\" : isItem ? \"item\" : \"group\"}");
    expect(sheet).not.toContain("iconKindIcon");
    expect(sheet).not.toContain('accessibilityState={{ selected: iconMode === opt.mode }}');
  });

  it("the mutual exclusion rides the picker levels' commits (an icon pick clears the emoji; an emoji pick clears the iconName)", () => {
    expect(sheet).toContain("onPick={(name) => {\n              setIconName(name);\n              setIcon(\"\");");
    expect(sheet).toContain("onPick={(emoji) => {\n              setIcon(emoji);\n              setIconName(\"\");");
  });

  it("the seed invariant: a both-marks item edits to its iconName side (the emoji seeds empty)", () => {
    const seed = sheet.slice(
      sheet.indexOf("const [icon, setIcon] = useState(() => {"),
      sheet.indexOf("const [iconPickerOpen, setIconPickerOpen]"),
    );
    expect(seed).toContain('(restoreDraft?.iconName ?? initial.iconName) !== ""');
    expect(seed).toContain('return "";');
    expect(sheet).toContain('(restoreDraft?.iconName ?? initial.iconName) !== "" ? "icon" : "emoji"');
  });

  it("the level routing: the AVATAR TILE opens the ACTIVE side's picker only", () => {
    expect(sheet).toContain(
      "if (iconMode === \"icon\") {\n                  setIconNamePickerOpen(true);\n                } else {\n                  setIconPickerOpen(true);\n                }",
    );
    expect(sheet).toContain(
      "iconMode === \"icon\"\n                    ? t.iconPicker.pickTitle\n                    : t.editorFields.iconTriggerEmoji",
    );
  });

  it("the tile renders the ACTIVE side's mark (the EntryTile chain — icon or emoji)", () => {
    expect(sheet).toContain("large\n                icon={icon}\n                iconName={iconName}");
  });

  it("the trigger's strings land en + fa (the a11y pair survives the seat move)", () => {
    expect(appStringsFor("en").editorFields.iconTriggerEmoji).toBe("Pick an emoji");
    expect(appStringsFor("fa").editorFields.iconTriggerEmoji).toBe("انتخاب ایموجی");
  });
});

describe("§139 M2 — A11 the postal-code name placeholder", () => {
  it("the item-name placeholder is the owner's postal example, en + fa", () => {
    expect(appStringsFor("en").editorFields.namePlaceholder).toBe("e.g. Postal code");
    expect(appStringsFor("fa").editorFields.namePlaceholder).toBe("مثلاً کد پستی");
  });

  it("the folder/group placeholders stay untouched (the §126 W1 targets)", () => {
    expect(appStringsFor("en").editorFields.namePlaceholderFolder).toBe("Folder name");
    expect(appStringsFor("en").editorFields.namePlaceholderGroup).toBe("e.g. Acme API keys");
    expect(appStringsFor("fa").editorFields.namePlaceholderFolder).toBe("نام پوشه");
    expect(appStringsFor("fa").editorFields.namePlaceholderGroup).toBe("مثلاً کلیدهای Acme API");
  });
});
