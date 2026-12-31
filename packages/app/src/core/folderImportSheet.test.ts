/**
 * M1 (the markdown-import spec's mobile round) — the folder-import review
 * sheet's source pins: the row vocabulary, the resolution wire, the context
 * seam, the flow, and the en/fa voices. The desktop pinned its review window
 * with 12 component tests + axe; the mobile's node-pure suite pins the same
 * contract surfaces through source scans (the loginSheet.test.ts pattern)
 * beside the live harness walk (the folderimport stage — the lead's DOM
 * verification + the nine shots in docs/assets/).
 *
 * Written after the independent reviewer's finding 1: the round's plan
 * promised this file; nothing else re-pins the word mappings, the envelope
 * parsers, or the apply wire — a regression there would stay green without
 * these.
 */
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { appStringsFor } from "../strings";

const here = dirname(fileURLToPath(import.meta.url));
const src = (rel: string) => readFileSync(join(here, rel), "utf8");

describe("M1 — the folder-import review sheet (the desktop's modal twin)", () => {
  it("words every code the engine can send — the six can't-import reasons, the three duplicate reasons, the three choices, the three statuses", () => {
    const sheet = src("../ui/FolderImportSheet.tsx");
    /* §4's can't-import reasons — the engine's stable codes, each with its
     * word; an unknown code words nothing (the default arm). */
    for (const [code, key] of [
      ["empty", "reasonEmpty"],
      ["notText", "reasonNotText"],
      ["tooManyFiles", "reasonTooManyFiles"],
      ["overSizeLimit", "reasonOverSizeLimit"],
      ["unsupported", "reasonUnsupported"],
      ["brokenHeader", "reasonBrokenHeader"],
    ] as const) {
      expect(sheet, `the reason ${code} worded`).toContain(`case "${code}":`);
      expect(sheet, `the reason ${code} keyed`).toContain(`t.folderImport.${key}`);
    }
    /* The desktop's two honest edges are worded (§213): the type: header
     * Clavis does not understand, and keep-both's numbering. */
    expect(sheet).toContain("t.folderImport.reasonBrokenHeader");
    expect(sheet).toContain("t.folderImport.keepBothHint");
    expect(sheet).toContain("t.folderImport.replaceHint");
    /* The duplicate reasons and the choices. */
    expect(sheet).toContain("t.folderImport.dupIdentical");
    expect(sheet).toContain("t.folderImport.dupDifferent");
    expect(sheet).toContain("t.folderImport.dupNotDocument");
    for (const choice of ["skip", "replace", "keepBoth"]) {
      expect(sheet, `the choice ${choice}`).toContain(`"${choice}"`);
    }
    /* The statuses + the picked-twin line + the "as <name>" line. */
    expect(sheet).toContain("t.folderImport.statusNew");
    expect(sheet).toContain("t.folderImport.statusDuplicate");
    expect(sheet).toContain("t.folderImport.statusCantImport");
    expect(sheet).toContain("row.twinIsPicked");
    expect(sheet).toContain("t.folderImport.duplicatePicked(");
    expect(sheet).toContain("t.folderImport.duplicateOf(");
    expect(sheet).toContain("t.folderImport.entryAs(");
    /* The limits, surfaced honestly (§4 rule 1). */
    expect(sheet).toContain("t.folderImport.limitsNote");
    /* The unknown code words nothing — never invented. */
    expect(sheet).toContain('return "";');
  });

  it("the apply wire: applyToAll rides the global choice; else every duplicate row rides its effective choice (the override, else the row's default)", () => {
    const sheet = src("../ui/FolderImportSheet.tsx");
    expect(sheet).toContain("applyToAll: true, choice: draft.globalChoice, perFile: []");
    expect(sheet).toContain(
      "choice: override !== undefined ? override : row.default",
    );
    /* The locked rows' muted word follows the engine's own fallback: the
     * global choice where the row offers it, else the row's default. */
    expect(sheet).toContain("row.choices.includes(draft.globalChoice) ? draft.globalChoice : row.default");
    /* The apply speaks the verb the service answers. */
    expect(sheet).toContain('dispatch("importFolderApply", {');
    expect(sheet).toContain("folderId: draft.folder.id");
    /* The failed apply keeps the choices for a retry (the in-sheet toast). */
    expect(sheet).toContain('typeof r["error"] === "string"');
  });

  it("the envelope parsers: the preview and the summary out of the dispatch shape, missing keys coerced — never fabricated", () => {
    const sheet = src("../ui/FolderImportSheet.tsx");
    /* The preview parser reads the wire's camelCase fields and coerces
     * every missing one to its empty form ("" / false / 0 / []). */
    expect(sheet).toContain('r["preview"]');
    expect(sheet).toContain('twinIsPicked: c["twinIsPicked"] === true,');
    expect(sheet).toContain("parseFolderImportSummary");
    /* A null preview (the envelope's error) is the caller's error path. */
    expect(sheet).toContain("return null;");
  });

  it("the context seam: the folder's action card reaches App's flow; the draft lives at App and survives the picker's cycle", () => {
    const tree = src("../ui/TreeList.tsx");
    expect(tree).toContain('import { useFolderImport } from "./FolderImportSheet";');
    expect(tree).toContain("const folderImport = useFolderImport();");
    /* The row is the FIRST row of the card, before New subfolder. */
    const card = tree.slice(tree.indexOf("folderCard !== null"));
    const importAt = card.indexOf("t.folderImport.contextImportFiles");
    const subfolderAt = card.indexOf("t.folders.newSubfolder");
    expect(importAt, "the Import row leads the folder card").toBeGreaterThan(-1);
    expect(importAt).toBeLessThan(subfolderAt);
    expect(tree).toContain("folderImport.start({ id: target.id, name: target.name })");

    const app = src("../App.tsx");
    expect(app).toContain("FolderImportContext.Provider");
    expect(app).toContain("emptyFolderImportDraft");
    /* The mount is conditional on the draft (the sheet is a pure function
     * of it); the busy ref sits in the §83 boot-suppression guard. */
    expect(app).toMatch(/folderImportDraft !== null \? \(\s*<FolderImportSheet/);
    expect(app).toContain("!folderImportBusyRef.current");
    /* A cancelled pick is not an error; the failed pick keeps the folder. */
    expect(app).toContain("if (picked.kind === \"cancelled\")");
    /* The preview goes through the real verb; the null preview (an error
     * envelope) is readFailed, never a fabricated review. */
    expect(app).toContain('sessionRef.current?.dispatch("importFolderPreview", {');
    /* The apply toast words the summary with the check glyph. */
    expect(app).toContain("folderImport.importedToast(");
  });

  it("the en and fa tables carry the section with the desktop's wording (the two apps agree for the same files)", () => {
    const en = appStringsFor("en").folderImport;
    const fa = appStringsFor("fa").folderImport;
    /* The row codes are the desktop's own words, en and fa (locales/en.ts +
     * fa.ts of assadigit/Clavis at v1.55.0). */
    expect(en.statusCantImport).toBe("Can't import");
    expect(fa.statusCantImport).toBe("درون‌ریزی نمی‌شود");
    expect(en.reasonBrokenHeader).toBe("Its type: header is not one Clavis understands.");
    expect(en.choiceKeepBoth).toBe("Keep both");
    expect(fa.choiceKeepBoth).toBe("نگه‌داشتن هر دو");
    expect(en.limitsNote).toBe("Up to 100 files, 10 MB in total.");
    expect(fa.limitsNote).toBe("تا ۱۰۰ پرونده، در مجموع ۱۰ مگابایت.");
    expect(en.importedToast(1, 2, 3)).toContain("added 1, replaced 2, skipped 3");
    expect(fa.importedToast(1, 2, 3)).toContain("۱ افزوده");
    /* The title and the entry row, both voices. */
    expect(en.title("prompt")).toContain("Import into");
    expect(fa.title("prompt")).toContain("درون‌ریزی");
    expect(en.contextImportFiles).toBe("Import files…");
    expect(fa.contextImportFiles).toBe("درون‌ریزی پرونده‌ها…");
    /* Import N: the singular/plural pair en, the fa-IR numerals fa. */
    expect(en.importN(1)).toBe("Import 1 file");
    expect(en.importN(2)).toBe("Import 2 files");
    expect(fa.importN(6)).toBe("درون‌ریزی ۶ پرونده");
  });

  it("the service seam wires the two verbs with the omitempty wire the desktop marshals", () => {
    const service = src("../../../core/src/service/service.ts");
    expect(service).toContain('case "importFolderPreview":');
    expect(service).toContain('case "importFolderApply":');
    /* The wire row omits the empty keys — the Go omitempty tags. */
    expect(service).toContain('if (row.reason !== "") {');
    expect(service).toContain('if (row.twinIsPicked) {');
    /* The mobile has no lock gate by architecture (the desktop's §214/§216
     * refusal is mirrored by the session drop) — the documented parity. */
    expect(service).toContain("service-level lock gate BY ARCHITECTURE");
  });
});
