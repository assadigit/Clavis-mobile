/**
 * CLAVIS — the folder-import engine tests, part 2 of 3 (M1): the duplicate
 * table of docs/specs/markdown-import-and-preview.md §4 — the review rows
 * (same name, same folder; identical text / different text / not a
 * document; twins among the picked files) and the choices at apply (skip,
 * keep both, replace, apply-to-all, per-file). One-to-one mirror of the
 * desktop's internal/store/folderimport_duplicates_test.go at v1.55.0:
 * every Go test function is a Vitest case with the Go name verbatim.
 *
 * The shared fi* helpers live in folderimport-helpers.ts (the Go
 * same-package helpers; the test-utils.ts module-split precedent); the
 * Safety paragraph is in folderimport-safety.test.ts. Failure messages
 * carry labels, counts and names only — never file text.
 */
import { afterEach, describe, expect, it } from "vitest";
import { KindGroup, NowISO, type Group } from "./model";
import {
  FolderImportDuplicate,
  FolderImportDupDifferent,
  FolderImportDupIdentical,
  FolderImportDupNotDocument,
  FolderImportKeepBoth,
  FolderImportKindDocument,
  FolderImportKindGroup,
  FolderImportKindItem,
  FolderImportNew,
  FolderImportReplace,
  FolderImportSkip,
  type FolderImportResolution,
} from "./folderimport";
import { findGroupByID, cleanupFixtures, newFixture, timeHour } from "./test-utils";
import {
  fiApply,
  fiDoc,
  fiDocNames,
  fiFile,
  fiFolder,
  fiGrab,
  fiInFolder,
  fiPreview,
  fiRow,
  fiWantNames,
  fiWantRow,
  fiWantSummary,
  fiWantUnchanged,
  findItemByName,
} from "./folderimport-helpers";

describe("folderimport duplicates (M1)", () => {
  afterEach(cleanupFixtures);

  /* ------------------- duplicates: the review list ------------------- */

  it("TestFolderImportDuplicateIdenticalText", () => {
    const f = newFixture();
    const folder = fiFolder(f, "prompt");
    fiDoc(f, "Prompt", "same text\n", folder);

    // The second file carries a BOM: only the BOM is removed, so its text is identical too.
    const p = fiPreview(f, folder, [fiFile("Prompt.md", "same text\n"), fiFile("Prompt.txt", "\ufeffsame text\n")]);
    for (const name of ["Prompt.md", "Prompt.txt"]) {
      const row = fiRow(p, name);
      fiWantRow(row, FolderImportDuplicate, FolderImportDupIdentical, FolderImportKindDocument, [FolderImportSkip, FolderImportKeepBoth], FolderImportSkip);
      if (row.existingKind !== FolderImportKindDocument || row.existingName !== "Prompt") {
        throw new Error(`row ${name}: existing = ${row.existingKind} / ${row.existingName}, want the document "Prompt"`);
      }
      if (row.twinIsPicked) {
        throw new Error(`row ${name}: twinIsPicked = true, want false (the twin is a live entry)`);
      }
    }
    if (p.duplicates !== 2 || p.new !== 0) {
      throw new Error(`counts = new ${p.new} / duplicates ${p.duplicates}, want 0 / 2`);
    }
  });

  it("TestFolderImportDuplicateDifferentText", () => {
    const f = newFixture();
    const folder = fiFolder(f, "prompt");
    fiDoc(f, "Prompt", "old text\n", folder);

    const row = fiRow(fiPreview(f, folder, [fiFile("Prompt.md", "new text\n")]), "Prompt.md");
    fiWantRow(row, FolderImportDuplicate, FolderImportDupDifferent, FolderImportKindDocument, [FolderImportSkip, FolderImportReplace, FolderImportKeepBoth], FolderImportKeepBoth);
    if (row.existingKind !== FolderImportKindDocument || row.existingName !== "Prompt") {
      throw new Error(`existing = ${row.existingKind} / ${row.existingName}, want the document "Prompt"`);
    }
  });

  it("TestFolderImportDuplicateExistingNotDocument", () => {
    const f = newFixture();
    const folder = fiFolder(f, "prompt");
    const item = f.s.CreateItem({ name: "Item twin", value: "v", categoryId: folder, isSecret: false });
    if (!item.ok) {
      throw new Error(`seed the item: ${item.error}`);
    }
    const group = f.s.CreateGroup({ name: "Group twin", categoryId: folder });
    if (!group.ok) {
      throw new Error(`seed the items group: ${group.error}`);
    }

    const p = fiPreview(f, folder, [fiFile("Item twin.md", "text\n"), fiFile("Group twin.md", "text\n")]);
    // Go iterates a map (ORDER-RANDOM); the mirror iterates a deterministic
    // array of the same pairs (the M1 parity note).
    const want: Array<[string, string]> = [
      ["Item twin.md", FolderImportKindItem],
      ["Group twin.md", FolderImportKindGroup],
    ];
    for (const [name, kind] of want) {
      const row = fiRow(p, name);
      fiWantRow(row, FolderImportDuplicate, FolderImportDupNotDocument, FolderImportKindDocument, [FolderImportSkip, FolderImportKeepBoth], FolderImportKeepBoth);
      expect(row.existingKind, `row ${name}: existingKind`).toBe(kind);
    }
  });

  it("TestFolderImportDuplicateIgnoresCase", () => {
    const f = newFixture();
    const folder = fiFolder(f, "prompt");
    fiDoc(f, "Prompt", "one\n", folder);
    fiDoc(f, "notes", "two\n", folder);

    const p = fiPreview(f, folder, [fiFile("prompt.md", "x\n"), fiFile("Notes.md", "x\n")]);
    // Go iterates a map (ORDER-RANDOM); the mirror iterates a deterministic
    // array of the same pairs (the M1 parity note).
    const want: Array<[string, string]> = [
      ["prompt.md", "Prompt"],
      ["Notes.md", "notes"],
    ];
    for (const [name, existing] of want) {
      const row = fiRow(p, name);
      if (row.status !== FolderImportDuplicate || row.existingName !== existing) {
        throw new Error(`row ${name} = status ${row.status} existing ${row.existingName}, want a duplicate of ${existing}`);
      }
    }
  });

  it("TestFolderImportDuplicateOnlyInTheSameFolder", () => {
    const f = newFixture();
    const folder = fiFolder(f, "prompt");
    const other = fiFolder(f, "archive");
    fiDoc(f, "Prompt", "text\n", other); // the same name, in ANOTHER folder
    // Go seeds CategoryID &"" (the empty id, not the top level); the
    // mobile's create coerces "" to the top level — both sit outside the
    // folder, which is the pin's meaning (sameParent is false either way).
    fiDoc(f, "Notes", "text\n", ""); // the same name, at the top level
    const trashed = fiDoc(f, "Draft", "text\n", folder);
    const del = f.s.DeleteEntry(KindGroup, trashed.id);
    if (!del.ok) {
      throw new Error(`trash the document: ${del.error}`);
    }

    const files = [fiFile("Prompt.md", "x\n"), fiFile("Notes.md", "x\n"), fiFile("Draft.md", "x\n")];
    const p = fiPreview(f, folder, files);
    for (const file of files) {
      fiWantRow(fiRow(p, file.name), FolderImportNew, "", FolderImportKindDocument, null, "");
    }
    if (p.new !== 3 || p.duplicates !== 0) {
      throw new Error(`counts = new ${p.new} / duplicates ${p.duplicates}, want 3 / 0`);
    }

    fiWantSummary("same names elsewhere", fiApply(f, folder, { applyToAll: false, choice: "", perFile: [] }, files), 3, 0, 0, 0);
    fiWantNames("documents in the folder", fiDocNames(f, folder), ["Prompt", "Notes", "Draft"]);
  });

  it("TestFolderImportDuplicateTwoPickedFilesWithTheSameName", () => {
    const f = newFixture();
    const folder = fiFolder(f, "prompt");
    const files = [fiFile("a.md", "same\n"), fiFile("a.md", "same\n"), fiFile("b.md", "same\n")];

    const p = fiPreview(f, folder, files);
    fiWantRow(p.rows[0]!, FolderImportNew, "", FolderImportKindDocument, null, "");
    // The second file with the same name is a duplicate of the FIRST PICKED FILE.
    fiWantRow(p.rows[1]!, FolderImportDuplicate, FolderImportDupIdentical, FolderImportKindDocument, [FolderImportSkip, FolderImportKeepBoth], FolderImportSkip);
    if (!p.rows[1]!.twinIsPicked) {
      throw new Error("twinIsPicked = false, want true (the twin is an earlier picked file)");
    }
    fiWantRow(p.rows[2]!, FolderImportNew, "", FolderImportKindDocument, null, "");
    if (p.new !== 2 || p.duplicates !== 1) {
      throw new Error(`counts = new ${p.new} / duplicates ${p.duplicates}, want 2 / 1`);
    }
  });

  /* ------------------- duplicates: the choices at apply ------------------- */

  it("TestFolderImportApplyDefaultSkipsIdentical", () => {
    const f = newFixture();
    const folder = fiFolder(f, "prompt");
    fiDoc(f, "Prompt", "same\n", folder);
    const before = fiGrab(f.s, f.dir);

    fiWantSummary(
      "identical, default choice",
      fiApply(f, folder, { applyToAll: false, choice: "", perFile: [] }, [fiFile("Prompt.md", "same\n")]),
      0,
      0,
      1,
      0,
    );
    fiWantNames("documents in the folder", fiDocNames(f, folder), ["Prompt"]);
    fiWantUnchanged(before, f.s, f.dir, "identical, default choice");
  });

  it("TestFolderImportApplyKeepBothNumbersTheNewEntry", () => {
    const keepBoth: FolderImportResolution = { applyToAll: true, choice: FolderImportKeepBoth, perFile: [] };
    const f = newFixture();
    const folder = fiFolder(f, "prompt");
    fiDoc(f, "Name", "one\n", folder);

    fiApply(f, folder, keepBoth, [fiFile("Name.md", "two\n")]);
    fiWantNames("after one keep-both", fiDocNames(f, folder), ["Name", "Name (2)"]);
    fiApply(f, folder, keepBoth, [fiFile("Name.md", "three\n")]);
    fiWantNames("after two keep-both", fiDocNames(f, folder), ["Name", "Name (2)", "Name (3)"]);

    // Numbers already taken in the folder are skipped — whatever the entry's
    // kind or letter case — and entries in OTHER folders do not count.
    const f2 = newFixture();
    const folder2 = fiFolder(f2, "prompt");
    const other = fiFolder(f2, "archive");
    fiDoc(f2, "Name", "one\n", folder2);
    // Go: CreateGroup(NewGroup{Name: "name (2)", CategoryID: &folder2}) — the
    // items group sits IN the folder (the mobile's mustGroup helper has no
    // category param, hence the direct call).
    const seeded = f2.s.CreateGroup({ name: "name (2)", categoryId: folder2 });
    if (!seeded.ok) {
      throw new Error(`seed the items group: ${seeded.error}`);
    }
    fiDoc(f2, "Name (3)", "x\n", other);

    fiApply(f2, folder2, keepBoth, [fiFile("Name.md", "two\n")]);
    fiWantNames("taken numbers skipped", fiDocNames(f2, folder2), ["Name", "Name (3)"]);
    fiWantNames("the other folder", fiDocNames(f2, other), ["Name (3)"]);
  });

  it("TestFolderImportApplyReplaceChangesOnlyTextAndUpdatedAt", () => {
    const f = newFixture();
    const folder = fiFolder(f, "prompt");
    // Every field the spec says must survive, set to a distinctive value.
    const created = f.s.CreateGroupFromDoc(
      {
        name: "Prompt",
        icon: "🔑",
        iconName: "lock",
        categoryId: folder,
        tags: ["keep-a", "keep-b"],
        pinned: true,
        isSecret: false,
      },
      "old text\n",
    );
    if (!created.ok) {
      throw new Error(`seed the document: ${created.error}`);
    }
    const g = created.group;
    // Go: `before := *findGroupByID(...)` — a struct VALUE copy. The TS store
    // mutates group objects in place, so the mirror takes a deep copy (one
    // level deeper than Go; the same protection against an aliasing read).
    const before = JSON.parse(JSON.stringify(findGroupByID(f.s.State(), g.id))) as Group;
    if (before.updatedAt === "") {
      throw new Error("the seeded document has no updatedAt");
    }
    f.advance(timeHour); // Go: f.advance(1 * time.Hour)

    const sum = fiApply(f, folder, { applyToAll: true, choice: FolderImportReplace, perFile: [] }, [fiFile("Prompt.md", "new text\n")]);
    fiWantSummary("replace", sum, 0, 1, 0, 0);

    const after = findGroupByID(f.s.State(), g.id);
    if (after === undefined) {
      throw new Error("the existing document is gone");
    }
    if ((after.document ?? "") !== "new text\n") {
      throw new Error(`document length = ${(after.document ?? "").length}, want the new text (${"new text\n".length})`);
    }
    if (after.updatedAt === before.updatedAt || after.updatedAt !== NowISO(f.clock())) {
      throw new Error("updatedAt did not move to the time of the replacement");
    }
    const keep: Array<[string, boolean]> = [
      ["id", after.id === before.id],
      ["name", after.name === before.name],
      ["icon", after.icon === before.icon],
      ["iconName", after.iconName === before.iconName],
      ["tags", JSON.stringify(after.tags) === JSON.stringify(before.tags)],
      ["pinned", after.pinned === before.pinned],
      ["isSecret", after.isSecret === before.isSecret],
      ["createdAt", after.createdAt === before.createdAt],
      ["categoryId", fiInFolder(after.categoryId, folder)],
      ["mode", after.mode === before.mode],
      ["itemIds", JSON.stringify(after.itemIds) === JSON.stringify(before.itemIds)],
    ];
    for (const [label, ok] of keep) {
      expect(ok, `replace changed ${label}; it changes only the document text and updatedAt`).toBe(true);
    }
    fiWantNames("documents in the folder", fiDocNames(f, folder), ["Prompt"]);
  });

  it("TestFolderImportApplyApplyToAllOneChoice", () => {
    const seed = (): { f: ReturnType<typeof newFixture>; folder: string } => {
      const f = newFixture();
      const folder = fiFolder(f, "prompt");
      fiDoc(f, "a", "one\n", folder);
      fiDoc(f, "b", "two\n", folder);
      return { f, folder };
    };
    // a.md is an identical duplicate (default skip); b.md differs (default keep both).
    const files = [fiFile("a.md", "one\n"), fiFile("b.md", "other\n")];

    let seeded = seed();
    fiWantSummary(
      "apply to all: keep both",
      fiApply(seeded.f, seeded.folder, { applyToAll: true, choice: FolderImportKeepBoth, perFile: [] }, files),
      2,
      0,
      0,
      0,
    );
    fiWantNames("keep both for every duplicate", fiDocNames(seeded.f, seeded.folder), ["a", "b", "a (2)", "b (2)"]);

    seeded = seed();
    fiWantSummary(
      "apply to all: skip",
      fiApply(seeded.f, seeded.folder, { applyToAll: true, choice: FolderImportSkip, perFile: [] }, files),
      0,
      0,
      2,
      0,
    );
    fiWantNames("skip for every duplicate", fiDocNames(seeded.f, seeded.folder), ["a", "b"]);
  });

  it("TestFolderImportApplyPerFileChoiceAndDefault", () => {
    const f = newFixture();
    const folder = fiFolder(f, "prompt");
    fiDoc(f, "a", "one\n", folder);
    fiDoc(f, "b", "two\n", folder);
    // Row 0 (a.md) is identical — its default is skip; row 1 (b.md) differs —
    // its default is keep both. One per-file choice flips row 0 only.
    const res: FolderImportResolution = { applyToAll: false, choice: "", perFile: [{ index: 0, choice: FolderImportKeepBoth }] };

    fiWantSummary(
      "per-file choice",
      fiApply(f, folder, res, [fiFile("a.md", "one\n"), fiFile("b.md", "other\n")]),
      2,
      0,
      0,
      0,
    );
    fiWantNames("documents in the folder", fiDocNames(f, folder), ["a", "b", "a (2)", "b (2)"]);
  });

  it("TestFolderImportApplyReplaceFallsBackToKeepBoth", () => {
    // Go iterates a map of resolutions (ORDER-RANDOM); the mirror iterates a
    // deterministic array of the same pairs (the M1 parity note).
    const resolutions: Array<[string, FolderImportResolution]> = [
      ["apply to all", { applyToAll: true, choice: FolderImportReplace, perFile: [] }],
      ["per-file", { applyToAll: false, choice: "", perFile: [{ index: 0, choice: FolderImportReplace }] }],
    ];
    for (const [label, res] of resolutions) {
      const f = newFixture();
      const folder = fiFolder(f, "prompt");
      const item = f.s.CreateItem({ name: "Name", value: "v", categoryId: folder });
      if (!item.ok) {
        throw new Error(`seed the item: ${item.error}`);
      }

      fiWantSummary(
          `${label}: replace on an item twin`,
          fiApply(f, folder, res, [fiFile("Name.md", "text\n")]),
          1,
          0,
          0,
          0,
        );
      fiWantNames("documents in the folder", fiDocNames(f, folder), ["Name (2)"]);
      const got = findItemByName(f.s, "Name");
      if (got === undefined || got.id !== item.item.id || got.value !== "v") {
        throw new Error("the existing item changed; only a document can be replaced");
      }
    }
  });

  it("TestFolderImportApplyTwoPickedFilesWithTheSameName", () => {
    const files = [fiFile("a.md", "same\n"), fiFile("a.md", "same\n"), fiFile("b.md", "same\n")];

    const f = newFixture();
    const folder = fiFolder(f, "prompt");
    // The default for identical text is skip: the twin of the first file is not imported.
    fiWantSummary("twins, default choices", fiApply(f, folder, { applyToAll: false, choice: "", perFile: [] }, files), 2, 0, 1, 0);
    fiWantNames("documents in the folder", fiDocNames(f, folder), ["a", "b"]);

    // Keep both for every duplicate: the twin gets its own number.
    const f2 = newFixture();
    const folder2 = fiFolder(f2, "prompt");
    fiWantSummary(
      "twins, keep both",
      fiApply(f2, folder2, { applyToAll: true, choice: FolderImportKeepBoth, perFile: [] }, files),
      3,
      0,
      0,
      0,
    );
    fiWantNames("documents in the folder", fiDocNames(f2, folder2), ["a", "a (2)", "b"]);
  });

  // Keep both numbers EVERY kind of new entry, an item included: a Clavis
  // item file that meets a same-named live item lands as "Name (2)", not as a
  // second "Name" (the lead's review found the item branch ignoring its new
  // name).
  it("TestFolderImportApplyKeepBothNumbersAnItemAndAGroup", () => {
    const f = newFixture();
    const folder = fiFolder(f, "prompt");
    const liveItem = f.s.CreateItem({ name: "Token", key: "TOKEN", value: "old", categoryId: folder, isSecret: true });
    if (!liveItem.ok) {
      throw new Error(`seed the live item: ${liveItem.error}`);
    }
    const liveGroup = f.s.CreateGroup({ name: "Env", categoryId: folder });
    if (!liveGroup.ok) {
      throw new Error(`seed the live items group: ${liveGroup.error}`);
    }

    const itemMD = "---\ntype: item\nname: Token\nkey: TOKEN\nsecret: true\n---\nnew";
    const groupMD = "---\ntype: group\nname: Env\nsecret: true\n---\nA=1\n";
    const p = fiPreview(f, folder, [fiFile("token.md", itemMD), fiFile("env.md", groupMD)]);
    fiWantRow(fiRow(p, "token.md"), FolderImportDuplicate, FolderImportDupNotDocument, FolderImportKindItem, [FolderImportSkip, FolderImportKeepBoth], FolderImportKeepBoth);
    fiWantRow(fiRow(p, "env.md"), FolderImportDuplicate, FolderImportDupNotDocument, FolderImportKindGroup, [FolderImportSkip, FolderImportKeepBoth], FolderImportKeepBoth);

    fiWantSummary(
      "defaults",
      fiApply(f, folder, { applyToAll: false, choice: "", perFile: [] }, [fiFile("token.md", itemMD), fiFile("env.md", groupMD)]),
      2,
      0,
      0,
      0,
    );

    const names: string[] = [];
    for (const it of f.s.State().data.items) {
      if (fiInFolder(it.categoryId, folder)) {
        names.push(it.name);
      }
    }
    // The items: the live Token, its keep-both twin, and the member of the
    // imported group (named after its key, as ImportFilesApply does).
    fiWantNames("items in the folder", names, ["A", "Token", "Token (2)"]);
    const groups: string[] = [];
    for (const g of f.s.State().data.groups) {
      if (g.deletedAt === null && fiInFolder(g.categoryId, folder)) {
        groups.push(g.name);
      }
    }
    fiWantNames("groups in the folder", groups, ["Env", "Env (2)"]);
  });
});
