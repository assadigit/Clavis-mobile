/**
 * CLAVIS — the folder-import engine tests, part 3 of 3 (M1): the Safety
 * paragraph of docs/specs/markdown-import-and-preview.md §4 — one
 * pre-import backup and one save per batch, neither when nothing changes,
 * the read-only and unknown-folder refusals, a failed save leaving the
 * vault untouched, the summary counters, and the preview on a read-only
 * vault. One-to-one mirror of the desktop's
 * internal/store/folderimport_safety_test.go at v1.55.0: every Go test
 * function is a Vitest case with the Go name verbatim.
 *
 * The shared fi* helpers live in folderimport-helpers.ts (the Go
 * same-package helpers; the test-utils.ts module-split precedent); this
 * file keeps the fiBreakTheSave family, the Go safety file's own helpers.
 * Failure messages carry labels, counts and names only — never file text.
 */
import { mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  FolderImportCantImport,
  FolderImportDuplicate,
  FolderImportDupDifferent,
  FolderImportKeepBoth,
  FolderImportKindDocument,
  FolderImportNew,
  FolderImportReasonEmpty,
  FolderImportReplace,
  FolderImportSkip,
  ImportFolderApply,
  ImportFolderPreview,
  type FolderImportFile,
  type FolderImportResolution,
} from "./folderimport";
import { kindPreImport } from "./store";
import { cleanupFixtures, newFixture, type Fixture } from "./test-utils";
import {
  fiApply,
  fiDoc,
  fiDocNames,
  fiFile,
  fiFolder,
  fiGrab,
  fiGroupNamed,
  fiNewBackups,
  fiReopenReadOnly,
  fiRow,
  fiWantNames,
  fiWantNoEntry,
  fiWantRow,
  fiWantSummary,
  fiWantUnchanged,
  indexKinds,
} from "./folderimport-helpers";

/** Go time.Minute — the fixture clock step of this suite's failed-save test. */
const timeMinute = 60_000;

/**
 * fiBreakTheSave (safety_test.go:129): the data file's place is taken by an
 * empty DIRECTORY of the same name, so the atomic write's last step —
 * renaming the temp file over the data file — is refused (a file cannot
 * replace a directory) on Linux exactly as on the Go twin's every platform.
 * It returns the data file's original bytes.
 */
function fiBreakTheSave(f: Fixture): Buffer {
  const dataFile = join(f.dir, "clavis-data.json");
  const original = readFileSync(dataFile);
  rmSync(dataFile);
  mkdirSync(dataFile);
  return original;
}

/** fiRestoreTheSave (safety_test.go:147): the directory goes, the original
 *  data file returns byte for byte. */
function fiRestoreTheSave(f: Fixture, original: Buffer): void {
  const dataFile = join(f.dir, "clavis-data.json");
  rmSync(dataFile, { recursive: true, force: true });
  writeFileSync(dataFile, original);
}

/** fiSaveIsBroken (safety_test.go:158): the data file's place is still held
 *  by the stand-in directory — i.e. no save landed anywhere. */
function fiSaveIsBroken(f: Fixture): boolean {
  return statSync(join(f.dir, "clavis-data.json")).isDirectory();
}

describe("folderimport safety (M1)", () => {
  afterEach(cleanupFixtures);

  it("TestFolderImportApplyOneBackupOneSavePerBatch", () => {
    const f = newFixture();
    const folder = fiFolder(f, "prompt");
    const batch = (prefix: string): FolderImportFile[] => {
      const files: FolderImportFile[] = [];
      for (let i = 0; i < 10; i++) {
        files.push(fiFile(`${prefix}-${i}.md`, "text\n"));
      }
      return files;
    };

    // Creating the folder was today's first change, so today's daily backup
    // already exists: the batch must add exactly one more, a pre-import one.
    let backups = f.s.ListBackups().length;
    let version = f.s.Version();
    const kinds = indexKinds(f);
    fiWantSummary("ten files", fiApply(f, folder, { applyToAll: false, choice: "", perFile: [] }, batch("one")), 10, 0, 0, 0);
    let after = f.s.ListBackups().length;
    if (after !== backups + 1) {
      throw new Error(`backups ${backups} → ${after} after ten files, want exactly one pre-import backup`);
    }
    if (f.s.Version() !== version + 1) {
      throw new Error(`save counter ${version} → ${f.s.Version()} after ten files, want exactly one save`);
    }
    const added = fiNewBackups(indexKinds(f), kinds);
    if (Object.keys(added).length !== 1) {
      throw new Error(`the batch added ${Object.keys(added).length} backups, want exactly one`);
    }
    for (const [name, kind] of Object.entries(added)) {
      expect(kind, `backup ${name} is of kind ${kind}, want a pre-import backup`).toBe(kindPreImport);
    }

    // A second batch on the same day still takes its own backup (a daily-kind
    // save would not: today's backup already exists) — and again one save.
    backups = f.s.ListBackups().length;
    version = f.s.Version();
    fiApply(f, folder, { applyToAll: false, choice: "", perFile: [] }, batch("two"));
    after = f.s.ListBackups().length;
    if (after !== backups + 1) {
      throw new Error(`backups ${backups} → ${after} after the second batch, want one more`);
    }
    if (f.s.Version() !== version + 1) {
      throw new Error(`save counter ${version} → ${f.s.Version()} after the second batch, want one more`);
    }
    if (fiDocNames(f, folder).length !== 20) {
      throw new Error(`documents in the folder = ${fiDocNames(f, folder).length}, want 20`);
    }
  });

  it("TestFolderImportApplyAllSkippedTakesNoBackupAndNoSave", () => {
    const f = newFixture();
    const folder = fiFolder(f, "prompt");
    fiDoc(f, "Prompt", "same\n", folder);
    const before = fiGrab(f.s, f.dir);

    const sum = fiApply(f, folder, { applyToAll: false, choice: "", perFile: [] }, [fiFile("Prompt.md", "same\n"), fiFile("empty.md", "")]);
    fiWantSummary("one skipped + one can't import", sum, 0, 0, 1, 1);
    fiWantUnchanged(before, f.s, f.dir, "one skipped + one can't import");

    // An empty batch changes nothing either.
    fiWantSummary("empty batch", fiApply(f, folder, { applyToAll: false, choice: "", perFile: [] }, []), 0, 0, 0, 0);
    fiWantUnchanged(before, f.s, f.dir, "empty batch");
  });

  it("TestFolderImportApplyReadOnlyVaultRefused", () => {
    const f = newFixture();
    const folder = fiFolder(f, "prompt");
    fiDoc(f, "Prompt", "same\n", folder);
    const ro = fiReopenReadOnly(f);
    const before = fiGrab(ro, f.dir);

    const res = ImportFolderApply(ro, folder, [fiFile("new.md", "text\n")], { applyToAll: false, choice: "", perFile: [] });
    if (res.ok) {
      throw new Error("a read-only vault must refuse the import");
    }
    fiWantUnchanged(before, ro, f.dir, "read-only vault");
  });

  it("TestFolderImportUnknownFolderIsAnError", () => {
    const f = newFixture();
    const files = [fiFile("new.md", "text\n")];
    // Go's t.Run loop over ["preview", "apply"]; the mirror iterates the same
    // deterministic array.
    for (const label of ["preview", "apply"]) {
      const before = fiGrab(f.s, f.dir);
      const failed =
        label === "preview"
          ? !ImportFolderPreview(f.s, "no-such-folder", files).ok
          : !ImportFolderApply(f.s, "no-such-folder", files, { applyToAll: false, choice: "", perFile: [] }).ok;
      if (!failed) {
        throw new Error(`${label}: an unknown folder must be an error`);
      }
      fiWantUnchanged(before, f.s, f.dir, "unknown folder");
    }
    fiWantNoEntry(f, "unknown folder");
  });

  // The Safety paragraph's "all or nothing": when the final save fails, the
  // vault is exactly what it was — no appended entry, no replaced document, no
  // save counted — and the same batch later lands exactly once.
  it("TestFolderImportApplyFailedSaveLeavesVaultUnchanged", () => {
    const f = newFixture();
    const folder = fiFolder(f, "prompt");
    fiDoc(f, "Name", "old text\n", folder);
    f.advance(timeMinute);
    const before = fiGrab(f.s, f.dir);
    const oldDoc = f.s.GroupDocument(fiGroupNamed(f, "Name").id);
    if (!oldDoc.ok) {
      throw new Error(`read the document before the import: ${oldDoc.error}`);
    }

    // One batch with both kinds of change — a replace (the one path that
    // overwrites stored text) and a new entry.
    const files = [fiFile("Name.md", "new text\n"), fiFile("one.md", "text\n")];
    const res: FolderImportResolution = { applyToAll: false, choice: "", perFile: [{ index: 0, choice: FolderImportReplace }] };
    const original = fiBreakTheSave(f);
    const failed = ImportFolderApply(f.s, folder, files, res);
    if (failed.ok) {
      throw new Error("a failed save must be an error");
    }
    if (failed.error.includes("new text")) {
      throw new Error("the save error carries file text; it must not");
    }
    // The disk file is the stand-in directory here, so the snapshot is taken
    // from memory and the counters, not through fiGrab.
    const vaultJSON = JSON.stringify(f.s.State().data);
    if (vaultJSON !== before.vault) {
      throw new Error("a failed save changed the vault in memory; it must leave it untouched");
    }
    if (f.s.Version() !== before.version) {
      throw new Error(`a failed save moved the save counter ${before.version} → ${f.s.Version()}; the write it counts never happened`);
    }
    // The injection removes the data file, so the best-effort pre-import
    // backup has nothing to copy and writes none — the backup itself is
    // pinned by TestFolderImportApplyOneBackupOneSavePerBatch; here the
    // count must simply not grow.
    if (f.s.ListBackups().length !== before.backups) {
      throw new Error(`backups ${before.backups} → ${f.s.ListBackups().length} after the failed save`);
    }
    const doc = f.s.GroupDocument(fiGroupNamed(f, "Name").id);
    if (!doc.ok || doc.document !== oldDoc.document) {
      throw new Error("the replaced document kept the new text after the failed save; its old text must be back");
    }
    for (const g of f.s.State().data.groups) {
      // nothing appended
      if (g.deletedAt === null && g.name === "one") {
        throw new Error("the new entry survived the failed save; nothing may stay appended");
      }
    }
    if (!fiSaveIsBroken(f)) {
      throw new Error("the save landed despite the stand-in directory");
    }

    // Nothing half-applied: with the data file back, the same batch lands
    // exactly once.
    fiRestoreTheSave(f, original);
    fiWantSummary("the batch after the failed save", fiApply(f, folder, res, files), 1, 1, 0, 0);
    const landed = f.s.GroupDocument(fiGroupNamed(f, "Name").id);
    if (!landed.ok || landed.document !== "new text\n") {
      throw new Error("the replace did not land after the save was restored");
    }
    fiWantNames("documents in the folder", fiDocNames(f, folder), ["Name", "one"]);
  });

  it("TestFolderImportSummaryCountsTheBatch", () => {
    const f = newFixture();
    const folder = fiFolder(f, "prompt");
    fiDoc(f, "a", "same\n", folder);
    fiDoc(f, "c", "old\n", folder);
    fiDoc(f, "e", "old\n", folder);
    // a: identical, skipped by default · b: new · c: differs, keep both by
    // default · d: empty · e: differs, replaced by a per-file choice.
    const files = [
      fiFile("a.md", "same\n"),
      fiFile("b.md", "new\n"),
      fiFile("c.md", "other\n"),
      fiFile("d.md", ""),
      fiFile("e.md", "replacement\n"),
    ];
    const res: FolderImportResolution = { applyToAll: false, choice: "", perFile: [{ index: 4, choice: FolderImportReplace }] };

    fiWantSummary("mixed batch", fiApply(f, folder, res, files), 2, 1, 1, 1);
    fiWantNames("documents in the folder", fiDocNames(f, folder), ["a", "b", "c", "c (2)", "e"]);
  });

  it("TestFolderImportPreviewWorksOnReadOnlyVault", () => {
    const f = newFixture();
    const folder = fiFolder(f, "prompt");
    fiDoc(f, "Prompt", "old\n", folder);
    const ro = fiReopenReadOnly(f);
    const before = fiGrab(ro, f.dir);

    const p = ImportFolderPreview(ro, folder, [fiFile("new.md", "text\n"), fiFile("Prompt.md", "new\n"), fiFile("empty.md", "")]);
    if (!p.ok) {
      throw new Error(`the preview must work on a read-only vault: ${p.error}`);
    }
    fiWantRow(fiRow(p.preview, "new.md"), FolderImportNew, "", FolderImportKindDocument, null, "");
    fiWantRow(
      fiRow(p.preview, "Prompt.md"),
      FolderImportDuplicate,
      FolderImportDupDifferent,
      FolderImportKindDocument,
      [FolderImportSkip, FolderImportReplace, FolderImportKeepBoth],
      FolderImportKeepBoth,
    );
    fiWantRow(fiRow(p.preview, "empty.md"), FolderImportCantImport, FolderImportReasonEmpty, "", null, "");
    if (p.preview.new !== 1 || p.preview.duplicates !== 1 || p.preview.cantImport !== 1) {
      throw new Error(
        `counts = new ${p.preview.new} / duplicates ${p.preview.duplicates} / can't import ${p.preview.cantImport}, want 1 / 1 / 1`,
      );
    }
    fiWantUnchanged(before, ro, f.dir, "preview on a read-only vault");
  });
});
