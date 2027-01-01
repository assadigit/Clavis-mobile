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
    /* §180 ask 10 re-aim: the Export button is the bottom row's second half
     * on every kind — each of the three kinds mounts it twice (the row
     * beside Delete, and the read-only vault's lone half — §86: read-only
     * never sees Delete, but the exports are reads and stay). The voice is
     * "Export" (no ellipsis — it is a button now). */
    expect(detail.match(/<ExportDisclosure /g)?.length).toBe(6);
    /* The ui-scale round's Phase-3 sweep re-aimed this pin BY NAME: the glyph's class list rides sc() now (the glyph scales with the interface); the intent — the Export row's IcDownload glyph, brand ink, hidden from a11y — holds. */
    expect(detail).toContain('<IcDownload className={sc("h-glyph w-glyph text-brand dark:text-brandNight")} accessibilityElementsHidden />');
  });

  it("the ITEM's browser/export/duplicate rows ride behind the disclosure; the always-on set is Copy/Share/Delete", () => {
    // The three always-on rows render UNGATED on every mount.
    expect(detail).toContain("accessibilityLabel={t.detail.copyValue}");
    expect(detail).toContain("function ShareRow");
    expect(detail).toContain("function DeleteZone");
    // §180 ask 10 re-aim: the gated three ride inside the item's exportOpen
    // ternary, UNDER the Delete | Export row (the bottom of the body).
    const itemBlock = detail.slice(
      detail.indexOf("§180 ask 10 (the v0.46.3 device report): the bottom row"),
      detail.indexOf("the shared-item sheets (§5.6)"),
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
    /* §180 ask 10 re-aim: each kind's block runs from its bottom row to the
     * shell's close; the export rows gate behind the row's disclosure. */
    const g = detail.indexOf("§180 ask 10: the bottom row — Delete | Export (each with its glyph)\n       * under the members");
    const groupBlock = detail.slice(g, detail.indexOf("</DetailShell>", g));
    expect(groupBlock).toContain("<EntryExportRows");
    const d = detail.indexOf("§180 ask 10: the bottom row — Delete | Export (each with its glyph)\n       * under the content");
    const docBlock = detail.slice(d, detail.indexOf("</DetailShell>", d));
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
    /* §180 ask 10 re-aim: the disclosure is a BUTTON in the bottom row now —
     * the voice drops the ellipsis. */
    expect(appStringsFor("en").exportRows.disclosure).toBe("Export");
    expect(appStringsFor("fa").exportRows.disclosure).toBe("خروجی");
  });
});

describe("§139 M2 — A5 the copy/share glyphs", () => {
  const detail = src("../ui/EntryDetail.tsx");

  it("the primary Copy carries IcCopy beside its label (glyph hidden from a11y)", () => {
    /* The ui-scale round's Phase-3 sweep re-aimed this pin BY NAME (sc() on the class list; the intent — the primary Copy's IcCopy beside its label, on-brand ink, a11y-hidden — holds). */
    expect(detail).toContain('<IcCopy className={sc("h-glyph w-glyph text-onBrand")} accessibilityElementsHidden />');
    /* UX Round 14 (§154): the import line re-aimed in place — A3 adds
     * IcPencil, A5 adds IcStickyNote (the §138 discipline for superseded
     * source pins; the SEAT assertions below are untouched).
     * §178 U8: the pencil retired — the line re-aimed again without it.
     * §180 ask 10: the pencil is back as the Edit glyph, IcDownload joins
     * for Export, IcTrash2 for Delete — re-aimed once more. */
    expect(detail).toContain("import { IcChevronLeft, IcChevronDown, IcChevronRight, IcCopy, IcDownload, IcPencil, IcPlus, IcShare2, IcStar, IcStickyNote, IcTrash2 }");
  });

  it("the ShareRow carries IcShare2 beside its label (one component, every surface)", () => {
    /* The ui-scale round's Phase-3 sweep re-aimed this pin BY NAME (sc() on the class list; the intent — one Share glyph on every surface — holds). */
    expect(detail).toContain('<IcShare2 className={sc("h-glyph w-glyph text-brand dark:text-brandNight")} accessibilityElementsHidden />');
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
    expect(sheet).toContain(    /* UX Round 17 (§194 ask 8) re-aim BY NAME: the tile rides the xl 56dp tier inside its bordered frame (one level deeper — the hint line joined the column); the intent — the header tile IS the trigger, the chain renders inside it — holds. */
"<EntryTile\n                  kind={isFolder ? \"category\" : isItem ? \"item\" : \"group\"}");
    expect(sheet).not.toContain("iconKindIcon");
    expect(sheet).not.toContain('accessibilityState={{ selected: iconMode === opt.mode }}');
  });

  it("the mutual exclusion rides the picker sheet's commit (an icon pick clears the emoji; an emoji pick clears the iconName)", () => {
    /* docs/picker/SPEC.md (the 2026-12-30 picker spec) re-aim: the two
     * levels became ONE sheet with one commit seam — exactly one side
     * receives the value, the other is cleared, by construction. */
    expect(sheet).toContain("setIconName(side === \"icon\" ? value : \"\");");
    expect(sheet).toContain("setIcon(side === \"emoji\" ? value : \"\");");
  });

  it("the seed invariant: a both-marks item edits to its iconName side (the emoji seeds empty)", () => {
    const seed = sheet.slice(
      sheet.indexOf("const [icon, setIcon] = useState(() => {"),
      sheet.indexOf("const [iconName, setIconName]"),
    );
    expect(seed).toContain('(restoreDraft?.iconName ?? initial.iconName) !== ""');
    expect(seed).toContain('return "";');
    /* docs/picker/SPEC.md §3 re-aim: the opening tab — Icons if iconName is
     * set (a both-marks item still edits to its iconName side), Emoji if
     * only icon is set, Icons if neither. */
    expect(sheet).toContain('(restoreDraft?.iconName ?? initial.iconName) !== "" || (restoreDraft?.icon ?? initial.icon) === "" ? "icon" : "emoji"');
  });

  it("the level routing: the AVATAR TILE opens the ONE sheet on the ACTIVE side's tab", () => {
    /* docs/picker/SPEC.md re-aim: one sheet replaces both levels; the tile
     * opens it on the tab the a11y label names (initialTab={iconMode}). */
    expect(sheet).toContain("setPicker({ seat: \"entry\" });");
    expect(sheet).toContain("initialTab={iconMode}");
    expect(sheet).toContain(
          /* UX Round 17 (§194 ask 8) re-aim BY NAME: the tile column deepened by one level (the hint line) — the label's indentation followed; the labels never collide. */
"iconMode === \"icon\"\n                      ? t.iconPicker.pickTitle\n                      : t.editorFields.iconTriggerEmoji",
    );
  });

  it("the tile renders the ACTIVE side's mark (the EntryTile chain — icon or emoji)", () => {
    expect(sheet).toContain("xl\n                  icon={icon}\n                  iconName={iconName}");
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
