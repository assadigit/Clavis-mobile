/**
 * CLAVIS — the Settings → Data import path's S1 tests (M1): a plain .md
 * imports as a document, a broken Clavis header is not imported, empty and
 * non-text .md files are skipped, a .txt of KEY=value lines still imports
 * as a group, DECISIONS §214's reuse-skips-document rule with its four
 * cases, reuse still importing a new document, and keep-both numbering.
 * One-to-one mirror of the desktop's internal/store/import_documents_test.go
 * at v1.55.0: every Go test function is a Vitest case with the Go name
 * verbatim.
 *
 * The mobile's ImportFilesPreview / ImportFilesApply live in ./import.ts
 * (the standalone-function house style: Go's *Store methods take the store
 * as their first argument); the mobile's ImportedFile is {name, content}.
 *
 * Go iterates several case MAPS (order-random); every such loop here
 * iterates a deterministic array of the same pairs (the M1 parity note).
 * FAKE values only. Failure messages carry labels, counts and names only —
 * never file text (the Go twin's two map-dumping messages are re-worded to
 * counts + names for that house rule).
 */
import { afterEach, describe, expect, it } from "vitest";
import { IsDocumentGroup, type Group } from "./model";
import { KindGroup } from "./model";
import { ExportEntryMarkdown, ImportFilesApply, ImportFilesPreview } from "./import";
import type { ImportedFile, ImportResolution, Store } from "./store";
import { cleanupFixtures, mustGroup, newFixture } from "./test-utils";
import type { Fixture } from "./test-utils";

/** mustDocGroup (import_documents_test.go:138): a live document group. */
function mustDocGroup(s: Store, name: string, text: string): Group {
  const r = s.CreateGroupFromDoc({ name }, text);
  if (!r.ok) {
    throw new Error(`seed the document ${name}: ${r.error}`);
  }
  return r.group;
}

/** keepBoth / reuse resolutions in the mobile's ImportResolution shape. */
const keepBoth = (perFile: ImportResolution["perFile"] = []): ImportResolution => ({
  choice: "keepBoth",
  applyAll: false,
  perFile,
});
const reuse = (): ImportResolution => ({ choice: "reuse", applyAll: false, perFile: [] });

describe("settings import documents (M1, S1)", () => {
  afterEach(cleanupFixtures);

  // The S1 reproduction: on the pre-S1 tree this failed with
  // "parsedCount = 0, want 1" and "0 documents imported, want 1" — the skip
  // the spec describes (§4 rule 7).
  it("TestPlainMarkdownImportsAsDocument", () => {
    const f = newFixture();
    const files: ImportedFile[] = [{ name: "prompt.md", content: "# Title\n\nBody text.\n" }];

    const preview = ImportFilesPreview(f.s, files);
    if (preview.parsedCount !== 1) {
      throw new Error(`plain .md skipped by the preview: parsedCount = ${preview.parsedCount}, want 1`);
    }

    const applied = ImportFilesApply(f.s, files, keepBoth());
    if (!applied.ok) {
      throw new Error(`ImportFilesApply: ${applied.error}`);
    }
    const docs: Group[] = [];
    for (const g of f.s.State().data.groups) {
      if (IsDocumentGroup(g)) {
        docs.push(g);
      }
    }
    if (docs.length !== 1) {
      throw new Error(`plain .md skipped by the apply: ${docs.length} documents imported, want 1`);
    }
    expect(docs[0]!.name, "document name = the file name without its extension").toBe("prompt");
    expect(applied.summary.added, "summary.Added").toBe(1);
  });

  /* ---- §4 rule 7, the rest of the rule: what must NOT change ---- */

  // A file with a Clavis `type:` header that is broken is still reported, not
  // silently turned into a document: the preview's parsedCount excludes it,
  // the apply creates nothing for it, and a good file beside it still imports.
  it("TestSettingsImportBrokenClavisHeaderIsNotImported", () => {
    // Go iterates a map of cases (order-random); the mirror iterates a
    // deterministic array of the same pairs (the M1 parity note).
    const cases: Array<[string, string]> = [
      ["unknown type", "---\ntype: widget\nname: X\n---\nbody"],
      ["missing closing fence", "---\ntype: item\nname: X\nkey: K\nbody"],
    ];
    for (const [label, content] of cases) {
      const f = newFixture();
      const broken: ImportedFile[] = [{ name: "broken.md", content }];
      if (ImportFilesPreview(f.s, broken).parsedCount !== 0) {
        throw new Error(`${label}: parsedCount != 0 (a broken header is not a document)`);
      }
      ImportFilesApply(f.s, broken, keepBoth());
      let st = f.s.State();
      if (st.data.items.length !== 0 || st.data.groups.length !== 0) {
        throw new Error(
          `${label}: the broken header created ${st.data.items.length} items and ${st.data.groups.length} groups, want none`,
        );
      }

      // Beside a plain .md it still does not import; the plain one does.
      const mixed: ImportedFile[] = [
        { name: "broken.md", content },
        { name: "good.md", content: "# Good\n" },
      ];
      if (ImportFilesPreview(f.s, mixed).parsedCount !== 1) {
        throw new Error(`${label}: mixed batch parsedCount != 1 (the plain .md only)`);
      }
      ImportFilesApply(f.s, mixed, keepBoth());
      st = f.s.State();
      if (st.data.items.length !== 0 || st.data.groups.length !== 1 || st.data.groups[0]!.name !== "good") {
        throw new Error(
          `${label}: mixed batch created ${st.data.items.length} items and ${st.data.groups.length} groups, want only the document "good"`,
        );
      }
    }
  });

  // An empty .md and a .md that is not text are skipped here too (§4 rule 3).
  it("TestSettingsImportSkipsEmptyAndNonTextMarkdown", () => {
    // Go iterates a map of cases (order-random); the mirror iterates a
    // deterministic array of the same pairs (the M1 parity note).
    const cases: Array<[string, string]> = [
      ["empty file", ""],
      ["NUL byte", "text\x00more"],
    ];
    for (const [label, content] of cases) {
      const f = newFixture();
      const files: ImportedFile[] = [{ name: "skip.md", content }];
      if (ImportFilesPreview(f.s, files).parsedCount !== 0) {
        throw new Error(`${label}: parsedCount != 0`);
      }
      ImportFilesApply(f.s, files, keepBoth());
      const st = f.s.State();
      if (st.data.items.length !== 0 || st.data.groups.length !== 0) {
        throw new Error(
          `${label}: ${st.data.items.length} items and ${st.data.groups.length} groups were created, want none`,
        );
      }
    }
  });

  // A .txt of KEY=value lines still imports as a group with its members — the
  // Settings path's behaviour is unchanged (§4 rules 6 and 7).
  it("TestSettingsImportTxtKeyValuesStillImportsAsGroup", () => {
    const f = newFixture();
    const files: ImportedFile[] = [{ name: "env.txt", content: "ALPHA=1\nBETA=two words" }];

    if (ImportFilesPreview(f.s, files).parsedCount !== 1) {
      throw new Error("parsedCount != 1");
    }
    const applied = ImportFilesApply(f.s, files, keepBoth());
    if (!applied.ok) {
      throw new Error(`ImportFilesApply: ${applied.error}`);
    }
    const st = f.s.State();
    const g = st.data.groups[0];
    if (
      st.data.groups.length !== 1 ||
      g === undefined ||
      g.name !== "env" ||
      g.itemIds.length !== 2 ||
      IsDocumentGroup(g)
    ) {
      throw new Error(`the .txt should import as the items group env with 2 members; groups = ${st.data.groups.length}`);
    }
    const keys = new Set(st.data.items.map((it) => it.key));
    if (!keys.has("ALPHA") || !keys.has("BETA") || st.data.items.length !== 2) {
      throw new Error(`members = ${st.data.items.length} items, want ALPHA and BETA`);
    }
    expect(applied.summary.added, "the group + its 2 members").toBe(3);
  });

  /* ---- DECISIONS §214, decision 1 (session S1b): "Reuse existing" SKIPS
     a document file in the Settings import ---- */

  // The conflict dialog's default choice, "Reuse existing", SKIPS a document
  // file whose name matches a live group and counts it as skipped — exactly
  // what the item branch always did. Before S1b this branch created a
  // same-named COPY instead (DECISIONS §213, review finding (a); the owner
  // picked the skip, §214). The conflict is by NAME, so the existing group's
  // kind does not matter: a live document, a live items group, and the live
  // original of a Clavis document export all answer the same, and a per-file
  // "reuse" counts like the global one.
  it("TestSettingsImportReuseSkipsDocumentFile", () => {
    const original = "the ORIGINAL text\n";
    const plainDoc = (name: string, text: string): ImportedFile => ({ name, content: text });
    const cases: Array<{ label: string; seed: (f: Fixture) => ImportedFile; liveDoc: string; resolve: () => ImportResolution }> = [
      {
        label: "a plain .md beside a live document",
        seed: (f) => {
          mustDocGroup(f.s, "prompt", original);
          return plainDoc("prompt.md", "# Title\n\nBody text.\n");
        },
        liveDoc: original,
        resolve: reuse,
      },
      {
        label: "a plain .md beside a live items group",
        seed: (f) => {
          mustGroup(f.s, "prompt", []);
          return plainDoc("prompt.md", "# Title\n\nBody text.\n");
        },
        liveDoc: "",
        resolve: reuse,
      },
      {
        label: "a Clavis document export beside its live original",
        seed: (f) => {
          const g = mustDocGroup(f.s, "prompt", original);
          const target = ExportEntryMarkdown(f.s, KindGroup, g.id);
          if (!target.ok) {
            throw new Error(`export the document: ${target.error}`);
          }
          return { name: target.target.filename, content: target.target.body };
        },
        liveDoc: original,
        resolve: reuse,
      },
      {
        label: "a per-file reuse under a global keep both",
        seed: (f) => {
          mustDocGroup(f.s, "prompt", original);
          return plainDoc("prompt.md", "# Title\n");
        },
        liveDoc: original,
        resolve: () => ({ choice: "keepBoth", applyAll: false, perFile: [{ fileIndex: 0, choice: "reuse" }] }),
      },
    ];
    for (const c of cases) {
      const f = newFixture();
      const files: ImportedFile[] = [c.seed(f)];
      if (ImportFilesPreview(f.s, files).conflicts.length !== 1) {
        throw new Error(`${c.label}: conflicts != 1 (the file's name matches a live group)`);
      }
      const before = f.s.State().data.groups.length;

      const applied = ImportFilesApply(f.s, files, c.resolve());
      if (!applied.ok) {
        throw new Error(`${c.label}: ImportFilesApply: ${applied.error}`);
      }
      const st = f.s.State();
      if (st.data.groups.length !== before) {
        throw new Error(
          `${c.label}: "Reuse existing" added a group: ${before} before → ${st.data.groups.length} after, want ${before}`,
        );
      }
      if (applied.summary.added !== 0 || applied.summary.updated !== 0 || applied.summary.skipped !== 1) {
        throw new Error(
          `${c.label}: summary = added ${applied.summary.added} / updated ${applied.summary.updated} / skipped ${applied.summary.skipped}, want 0 / 0 / 1`,
        );
      }
      if (c.liveDoc !== "") {
        for (const g of st.data.groups) {
          if (g.name === "prompt" && (!IsDocumentGroup(g) || (g.document ?? "") !== c.liveDoc)) {
            // The Go twin prints the group's mode and text here; the house
            // rule words the failure without the text.
            throw new Error(`${c.label}: a live group named "prompt" is not the untouched document`);
          }
        }
      }
    }
  });

  // "Reuse existing" only answers conflicts: in the same batch a file with no
  // conflict still lands, and the counts tell the two apart.
  it("TestSettingsImportReuseStillImportsANewDocument", () => {
    const f = newFixture();
    mustDocGroup(f.s, "prompt", "original\n");
    const files: ImportedFile[] = [
      { name: "prompt.md", content: "# A\n" },
      { name: "new.md", content: "# B\n" },
    ];

    const applied = ImportFilesApply(f.s, files, reuse());
    if (!applied.ok) {
      throw new Error(`ImportFilesApply: ${applied.error}`);
    }
    const st = f.s.State();
    if (st.data.groups.length !== 2) {
      throw new Error(`groups after the batch = ${st.data.groups.length}, want 2 (the live prompt + the new document)`);
    }
    let fresh: Group | undefined;
    for (const g of st.data.groups) {
      if (g.name === "new") {
        fresh = g;
      }
    }
    if (fresh === undefined || !IsDocumentGroup(fresh) || fresh.document !== "# B\n") {
      throw new Error(`new.md did not land as the document "new"`);
    }
    if (applied.summary.added !== 1 || applied.summary.skipped !== 1) {
      throw new Error(
        `summary = added ${applied.summary.added} / skipped ${applied.summary.skipped}, want added 1 (new.md), skipped 1 (prompt.md)`,
      );
    }
  });

  // "Keep both" is unchanged (§5.8B): the same file beside the same live
  // document lands as the numbered copy "prompt (2)", and the original keeps
  // its own text.
  it("TestSettingsImportKeepBothStillNumbersDocumentFile", () => {
    const f = newFixture();
    mustDocGroup(f.s, "prompt", "the ORIGINAL text\n");
    const files: ImportedFile[] = [{ name: "prompt.md", content: "# Title\n" }];

    const applied = ImportFilesApply(f.s, files, keepBoth());
    if (!applied.ok) {
      throw new Error(`ImportFilesApply: ${applied.error}`);
    }
    const st = f.s.State();
    const docs = new Map(st.data.groups.map((g) => [g.name, g.document ?? ""]));
    if (
      st.data.groups.length !== 2 ||
      docs.get("prompt") !== "the ORIGINAL text\n" ||
      docs.get("prompt (2)") !== "# Title\n"
    ) {
      // The Go twin prints the documents map; the house rule words the
      // failure with counts and names only.
      throw new Error(
        `groups = ${st.data.groups.length}, want the original "prompt" and the numbered copy "prompt (2)" with their own texts`,
      );
    }
    if (applied.summary.added !== 1 || applied.summary.skipped !== 0) {
      throw new Error(`summary = added ${applied.summary.added} / skipped ${applied.summary.skipped}, want added 1, skipped 0`);
    }
  });
});
