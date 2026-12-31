/**
 * CLAVIS — the folder-import engine tests, part 1 of 3 (M1): the import
 * rules 1–6 (docs/specs/markdown-import-and-preview.md §4, the desktop's
 * session S1) and the "copies back identical" check (§8). One-to-one
 * mirror of the desktop's internal/store/folderimport_rules_test.go at
 * v1.55.0: every Go test function is a Vitest case with the Go name
 * verbatim, payloads and expectations mirrored exactly. The duplicate table
 * and its choices live in folderimport-duplicates.test.ts; the Safety
 * paragraph in folderimport-safety.test.ts. The shared fi* helpers live in
 * folderimport-helpers.ts (the test-utils.ts module-split precedent).
 *
 * Written from the spec and the contract in folderimport.ts (the types,
 * the constant values and the documented behaviour of ImportFolderPreview
 * and ImportFolderApply) — not from the engine's body.
 *
 * FAKE values only. Failure messages carry labels, counts and names only —
 * never file text.
 */
import { afterEach, describe, expect, it } from "vitest";
import { IsDocumentGroup, KindGroup } from "./model";
import { ExportEntryText } from "./import";
import {
  FolderImportCantImport,
  FolderImportKindDocument,
  FolderImportKindGroup,
  FolderImportKindItem,
  FolderImportNew,
  FolderImportReasonBrokenHeader,
  FolderImportReasonEmpty,
  FolderImportReasonNotText,
  FolderImportReasonOverSizeLimit,
  FolderImportReasonTooManyFiles,
  FolderImportReasonUnsupported,
  ImportFolderMaxBytes,
  ImportFolderMaxFiles,
  type FolderImportFile,
} from "./folderimport";
import { cleanupFixtures, newFixture } from "./test-utils";
import {
  byteLen,
  fiApply,
  fiDocNames,
  fiFile,
  fiFolder,
  fiGroupNamed,
  fiInFolder,
  fiPreview,
  fiRow,
  fiWantNames,
  fiWantNoCategory,
  fiWantNoEntry,
  fiWantRow,
  fiWantSummary,
  findItemByName,
} from "./folderimport-helpers";

describe("folderimport rules (M1)", () => {
  afterEach(cleanupFixtures);

  /* ------------------- rule 1: limits ------------------- */

  it("TestFolderImportLimitHundredFiles", () => {
    const f = newFixture();
    const folder = fiFolder(f, "prompt");
    const files: FolderImportFile[] = [];
    for (let i = 0; i <= ImportFolderMaxFiles; i++) {
      files.push(fiFile(`p${String(i).padStart(3, "0")}.md`, "text\n"));
    }

    const p = fiPreview(f, folder, files);
    if (p.rows.length !== ImportFolderMaxFiles + 1) {
      throw new Error(`rows = ${p.rows.length}, want one per picked file (${ImportFolderMaxFiles + 1})`);
    }
    if (p.new !== ImportFolderMaxFiles || p.cantImport !== 1 || p.duplicates !== 0) {
      throw new Error(
        `counts = new ${p.new} / duplicates ${p.duplicates} / can't import ${p.cantImport}, want ${ImportFolderMaxFiles} / 0 / 1`,
      );
    }
    // The 101st file is past the cap; the first 100 are new.
    fiWantRow(p.rows[ImportFolderMaxFiles]!, FolderImportCantImport, FolderImportReasonTooManyFiles, "", null, "");
    for (let i = 0; i < ImportFolderMaxFiles; i++) {
      if (p.rows[i]!.status !== FolderImportNew || p.rows[i]!.index !== i) {
        throw new Error(`row ${i} = status ${p.rows[i]!.status} index ${p.rows[i]!.index}, want new at its own index`);
      }
    }

    const sum = fiApply(f, folder, { applyToAll: false, choice: "", perFile: [] }, files);
    fiWantSummary("101 files", sum, ImportFolderMaxFiles, 0, 0, 1);
    if (fiDocNames(f, folder).length !== ImportFolderMaxFiles) {
      throw new Error(`documents in the folder = ${fiDocNames(f, folder).length}, want ${ImportFolderMaxFiles}`);
    }
  });

  it("TestFolderImportLimitTenMegabytesTotal", () => {
    const f = newFixture();
    const folder = fiFolder(f, "prompt");
    // Half the cap plus one byte each: the first fits, the second is the
    // file that pushes the batch past the cap, and the file after it still
    // imports. PARITY NOTE: the cap counts UTF-8 BYTES (Go's len()), the
    // same budget byteLen counts — never the JS .length.
    const over = "a".repeat(ImportFolderMaxBytes / 2 + 1);
    const files = [fiFile("big-1.md", over), fiFile("big-2.md", over), fiFile("small.md", "small\n")];

    const p = fiPreview(f, folder, files);
    fiWantRow(fiRow(p, "big-1.md"), FolderImportNew, "", FolderImportKindDocument, null, "");
    fiWantRow(fiRow(p, "big-2.md"), FolderImportCantImport, FolderImportReasonOverSizeLimit, "", null, "");
    fiWantRow(fiRow(p, "small.md"), FolderImportNew, "", FolderImportKindDocument, null, "");

    const sum = fiApply(f, folder, { applyToAll: false, choice: "", perFile: [] }, files);
    fiWantSummary("over the cap", sum, 2, 0, 0, 1);
    fiWantNames("documents in the folder", fiDocNames(f, folder), ["big-1", "small"]);

    // "10 MB in total" is the cap itself: a batch of exactly
    // ImportFolderMaxBytes is not past it and imports whole.
    const f2 = newFixture();
    const folder2 = fiFolder(f2, "notes");
    const half = ImportFolderMaxBytes / 2;
    const exact = [fiFile("half-a.md", "a".repeat(half)), fiFile("half-b.txt", "b".repeat(half))];
    const sum2 = fiApply(f2, folder2, { applyToAll: false, choice: "", perFile: [] }, exact);
    fiWantSummary("exactly 10 MB", sum2, 2, 0, 0, 0);
  });

  /* ------------- rules 2–3: text as read, can't import ------------- */

  it("TestFolderImportStoresTextAsReadOnlyBOMRemoved", () => {
    const f = newFixture();
    const folder = fiFolder(f, "notes");
    // CRLF line ends, blank lines, trailing spaces and a trailing newline.
    const want = "# Title\r\n\r\nLine with trailing spaces.  \r\n\r\n- one\r\n- two\r\n";
    const files = [fiFile("crlf.md", "\ufeff" + want), fiFile("plain.txt", want)];

    fiWantSummary("BOM + CRLF", fiApply(f, folder, { applyToAll: false, choice: "", perFile: [] }, files), 2, 0, 0, 0);
    for (const name of ["crlf", "plain"]) {
      const doc = f.s.GroupDocument(fiGroupNamed(f, name).id);
      if (!doc.ok) {
        throw new Error(`document ${name}: ${doc.error}`);
      }
      if (doc.document !== want) {
        throw new Error(
          `document ${name}: stored text differs from the file text (lengths ${doc.document.length} vs ${want.length})`,
        );
      }
    }
  });

  it("TestFolderImportCantImportReasons", () => {
    const cases: Array<{ label: string; name: string; content: string; reason: string }> = [
      { label: "empty file", name: "empty.md", content: "", reason: FolderImportReasonEmpty },
      { label: "BOM only", name: "bom-only.md", content: "\ufeff", reason: FolderImportReasonEmpty },
      { label: "NUL byte", name: "nul.md", content: "text\x00more", reason: FolderImportReasonNotText },
      { label: "U+FFFD", name: "replacement.md", content: "text \uFFFD more", reason: FolderImportReasonNotText },
      { label: "other extension", name: "notes.pdf", content: "some text", reason: FolderImportReasonUnsupported },
      { label: "no extension", name: "README", content: "some text", reason: FolderImportReasonUnsupported },
    ];
    const f = newFixture();
    const folder = fiFolder(f, "prompt");
    const files = cases.map((c) => fiFile(c.name, c.content));

    const p = fiPreview(f, folder, files);
    for (let i = 0; i < cases.length; i++) {
      const c = cases[i]!;
      const row = fiRow(p, c.name);
      fiWantRow(row, FolderImportCantImport, c.reason, "", null, "");
      expect(row.index, `${c.label}: index`).toBe(i);
    }
    if (p.cantImport !== cases.length || p.new !== 0 || p.duplicates !== 0) {
      throw new Error(
        `counts = new ${p.new} / duplicates ${p.duplicates} / can't import ${p.cantImport}, want 0 / 0 / ${cases.length}`,
      );
    }

    fiWantSummary(
      "all can't import",
      fiApply(f, folder, { applyToAll: false, choice: "", perFile: [] }, files),
      0,
      0,
      0,
      cases.length,
    );
    fiWantNoEntry(f, "all can't import");
  });

  it("TestFolderImportCantImportNeverBlocksTheOthers", () => {
    const f = newFixture();
    const folder = fiFolder(f, "prompt");
    const files = [fiFile("binary.md", "a\x00b"), fiFile("good.md", "# Good\n")];

    fiWantSummary(
      "one can't import + one good",
      fiApply(f, folder, { applyToAll: false, choice: "", perFile: [] }, files),
      1,
      0,
      0,
      1,
    );
    fiWantNames("documents in the folder", fiDocNames(f, folder), ["good"]);
  });

  /* ---------- rules 4–5: Clavis headers and other front matter ---------- */

  it("TestFolderImportClavisItemHeaderBecomesItemInTheFolder", () => {
    const f = newFixture();
    const folder = fiFolder(f, "prompt");
    const categories = f.s.State().data.categories.length;
    // The header names another folder: it is ignored here.
    const md =
      "---\ntype: item\nname: GitHub token\nkey: GITHUB_TOKEN\ncategory: NoSuchFolder\ntags: [github, ci]\nsecret: false\n---\nthe-value";

    const row = fiRow(fiPreview(f, folder, [fiFile("token-file.md", md)]), "token-file.md");
    fiWantRow(row, FolderImportNew, "", FolderImportKindItem, null, "");
    expect(row.entryName, "entryName").toBe("GitHub token");

    fiApply(f, folder, { applyToAll: false, choice: "", perFile: [] }, [fiFile("token-file.md", md)]);
    const it = findItemByName(f.s, "GitHub token");
    if (it === undefined) {
      throw new Error("the item was not imported");
    }
    if (it.key !== "GITHUB_TOKEN" || it.value !== "the-value") {
      throw new Error(
        `item key/value = ${it.key} / (length ${it.value.length}), want the header's key and the body as the value`,
      );
    }
    expect(it.tags, "item tags").toEqual(["github", "ci"]);
    if (it.isSecret) {
      throw new Error("item isSecret = true, want the header's false");
    }
    if (!fiInFolder(it.categoryId, folder)) {
      throw new Error("the item is not in the chosen folder");
    }
    if (f.s.State().data.groups.length !== 0) {
      throw new Error(
        `${f.s.State().data.groups.length} groups were created, want none (the file is the item)`,
      );
    }
    fiWantNoCategory(f, "NoSuchFolder");
    expect(f.s.State().data.categories.length, "categories; the header's category must not be created").toBe(categories);
  });

  it("TestFolderImportClavisGroupHeaderBecomesGroupAndMembersInTheFolder", () => {
    const f = newFixture();
    const folder = fiFolder(f, "prompt");
    const md = "---\ntype: group\nname: Team credentials\ncategory: NoSuchFolder\ntags: [team]\n---\nGITHUB_TOKEN=ghp_one\nDATABASE_URL=postgres://db\n";

    const row = fiRow(fiPreview(f, folder, [fiFile("team.md", md)]), "team.md");
    fiWantRow(row, FolderImportNew, "", FolderImportKindGroup, null, "");

    fiApply(f, folder, { applyToAll: false, choice: "", perFile: [] }, [fiFile("team.md", md)]);
    const g = fiGroupNamed(f, "Team credentials");
    if (!fiInFolder(g.categoryId, folder)) {
      throw new Error("the group is not in the chosen folder");
    }
    expect(g.tags, "group tags").toEqual(["team"]);
    const want: Record<string, string> = { GITHUB_TOKEN: "ghp_one", DATABASE_URL: "postgres://db" };
    if (g.itemIds.length !== Object.keys(want).length) {
      throw new Error(`group members = ${g.itemIds.length}, want ${Object.keys(want).length}`);
    }
    const byID = new Map(f.s.State().data.items.map((it) => [it.id, it]));
    for (const id of g.itemIds) {
      const it = byID.get(id);
      if (it === undefined) {
        throw new Error(`member ${id} is not an item`);
      }
      const value = want[it.key];
      if (value === undefined || it.name !== it.key || it.value !== value) {
        throw new Error(
          `member ${it.key}: name ${it.name} / value matches ${it.value === value}, want name = key and the body's value`,
        );
      }
      if (!fiInFolder(it.categoryId, folder)) {
        throw new Error(`member ${it.key} is not in the chosen folder`);
      }
    }
    fiWantNoCategory(f, "NoSuchFolder");
  });

  it("TestFolderImportClavisDocumentHeaderBecomesDocumentInTheFolder", () => {
    const f = newFixture();
    const folder = fiFolder(f, "notes");
    const body = "# Runbook\n\nStep one.\n";
    const md = "---\ntype: group\nname: Runbook\nmode: document\ncategory: NoSuchFolder\ntags: []\n---\n" + body;

    fiApply(f, folder, { applyToAll: false, choice: "", perFile: [] }, [fiFile("runbook.md", md)]);
    const g = fiGroupNamed(f, "Runbook");
    if (!IsDocumentGroup(g)) {
      throw new Error(`mode = ${g.mode}, want a document`);
    }
    if (!fiInFolder(g.categoryId, folder)) {
      throw new Error("the document is not in the chosen folder");
    }
    if ((g.document ?? "") !== body) {
      throw new Error(
        `document length = ${(g.document ?? "").length}, want the body after the closing fence (${body.length})`,
      );
    }
  });

  it("TestFolderImportBrokenClavisHeaderIsCantImport", () => {
    const cases: Array<[string, string]> = [
      ["unknown type", "---\ntype: widget\nname: X\n---\nbody"],
      ["missing closing fence", "---\ntype: item\nname: X\nkey: K\nbody"],
    ];
    for (const [label, content] of cases) {
      const f = newFixture();
      const folder = fiFolder(f, "prompt");
      const row = fiRow(fiPreview(f, folder, [fiFile("broken.md", content)]), "broken.md");
      fiWantRow(row, FolderImportCantImport, FolderImportReasonBrokenHeader, "", null, "");

      const sum = fiApply(f, folder, { applyToAll: false, choice: "", perFile: [] }, [fiFile("broken.md", content)]);
      fiWantSummary(`${label}: broken header alone`, sum, 0, 0, 0, 1);
      fiWantNoEntry(f, `${label}: broken header alone`);
    }

    // A broken header never blocks the others.
    const f = newFixture();
    const folder = fiFolder(f, "prompt");
    const files = [
      fiFile("broken.md", "---\ntype: widget\nname: X\n---\nbody"),
      fiFile("good.md", "# Good\n"),
    ];
    fiWantSummary("broken + good", fiApply(f, folder, { applyToAll: false, choice: "", perFile: [] }, files), 1, 0, 0, 1);
    fiWantNames("documents in the folder", fiDocNames(f, folder), ["good"]);
  });

  it("TestFolderImportOtherFrontMatterStaysInTheDocument", () => {
    const f = newFixture();
    const folder = fiFolder(f, "notes");
    // Obsidian-style front matter: no Clavis type, so it is part of the document.
    const text = "---\ntitle: Weekly note\ntags: [journal, work]\naliases: [Monday]\n---\n\n# Monday\n\nFirst line.\n";

    const row = fiRow(fiPreview(f, folder, [fiFile("weekly-note.md", text)]), "weekly-note.md");
    fiWantRow(row, FolderImportNew, "", FolderImportKindDocument, null, "");

    fiApply(f, folder, { applyToAll: false, choice: "", perFile: [] }, [fiFile("weekly-note.md", text)]);
    const doc = f.s.GroupDocument(fiGroupNamed(f, "weekly-note").id);
    if (!doc.ok) {
      throw new Error(`document: ${doc.error}`);
    }
    if (doc.document !== text) {
      throw new Error(
        `document length = ${doc.document.length}, want the whole file including the front matter (${text.length})`,
      );
    }
  });

  /* ------------------- rule 6: .txt is a document ------------------- */

  it("TestFolderImportTxtIsAlwaysADocument", () => {
    const f = newFixture();
    const folder = fiFolder(f, "prompt");
    const text = "ALPHA=1\nBETA=two words\n";

    const row = fiRow(fiPreview(f, folder, [fiFile("env.txt", text)]), "env.txt");
    fiWantRow(row, FolderImportNew, "", FolderImportKindDocument, null, "");

    fiApply(f, folder, { applyToAll: false, choice: "", perFile: [] }, [fiFile("env.txt", text)]);
    const g = fiGroupNamed(f, "env");
    if (!IsDocumentGroup(g)) {
      throw new Error(`mode = ${g.mode}, want a document (a .txt never becomes a KEY=value group here)`);
    }
    const doc = f.s.GroupDocument(g.id);
    if (!doc.ok) {
      throw new Error(`document: ${doc.error}`);
    }
    if (doc.document !== text) {
      throw new Error(`document length = ${doc.document.length}, want the file text verbatim (${text.length})`);
    }
    if (f.s.State().data.items.length !== 0) {
      throw new Error(`${f.s.State().data.items.length} items were created, want none`);
    }
  });

  /* ------------------- copies back identical (§8) ------------------- */

  it("TestFolderImportCopiesBackIdentical", () => {
    const f = newFixture();
    const folder = fiFolder(f, "notes");
    const crlf = "# Prompt\r\n\r\nBody line.\r\n";
    // Persian and English mixed, with a leading BOM and CRLF line ends.
    const mixed = "\ufeff# درخواست\r\n\r\nThis is **bold** English text.\r\n\r\n- یک\r\n- two\r\n";
    // No BOM here: the row's size is the file's size in BYTES, not characters.
    const fa = "# یادداشت\nمتن فارسی\n";
    // PARITY NOTE (Go len counts UTF-8 bytes): "# یادداشت\nمتن فارسی\n"
    // is 35 bytes — 1 ("#") + 1 (space) + 7×2 (یادداشت) + 1 (\n) + 3×2
    // (متن) + 1 (space) + 5×2 (فارسی) + 1 (\n). byteLen is pinned to that
    // number so a wrong encoder can never make a wrong .length pass.
    expect(byteLen(fa), "the Farsi fixture's UTF-8 byte count").toBe(35);
    const files = [fiFile("crlf.md", crlf), fiFile("mixed.md", mixed), fiFile("fa.md", fa)];

    const p = fiPreview(f, folder, files);
    for (const file of files) {
      const row = fiRow(p, file.name);
      expect(row.size, `row ${file.name}: size in bytes`).toBe(byteLen(file.content));
    }

    fiApply(f, folder, { applyToAll: false, choice: "", perFile: [] }, files);
    // Go iterates a map (ORDER-RANDOM); the mirror iterates a deterministic
    // array of the same pairs (the M1 parity note).
    const want: Array<[string, string]> = [
      ["crlf", crlf],
      ["mixed", mixed.slice(1)], // strings.TrimPrefix(mixed, "\ufeff")
      ["fa", fa],
    ];
    for (const [name, wantText] of want) {
      const id = fiGroupNamed(f, name).id;
      const doc = f.s.GroupDocument(id);
      if (!doc.ok) {
        throw new Error(`document ${name}: ${doc.error}`);
      }
      const target = ExportEntryText(f.s, KindGroup, id);
      if (!target.ok) {
        throw new Error(`export ${name}: ${target.error}`);
      }
      if (doc.document !== wantText || target.target.body !== wantText) {
        throw new Error(
          `${name}: the copied-back text differs from the file text (document ${doc.document.length} / export ${target.target.body.length} / file ${wantText.length} bytes)`,
        );
      }
    }
  });

  // The limits are the spec's numbers (§4 rule 1), not whatever the constants
  // drift to: 100 files, 10 MB in total.
  it("TestFolderImportLimitsAreTheSpecsNumbers", () => {
    expect(ImportFolderMaxFiles, "ImportFolderMaxFiles").toBe(100);
    expect(ImportFolderMaxBytes, "ImportFolderMaxBytes").toBe(10 << 20);
  });

  // A .txt document is named after its file, trimmed like a typed name — a
  // file " Notes.txt" is "Notes" (the S1 review finding).
  it("TestFolderImportTxtNameIsTrimmed", () => {
    const f = newFixture();
    const folder = fiFolder(f, "prompt");
    fiApply(f, folder, { applyToAll: false, choice: "", perFile: [] }, [fiFile(" Notes.txt", "KEY=value\n")]);
    fiWantNames("documents in the folder", fiDocNames(f, folder), ["Notes"]);
  });
});
