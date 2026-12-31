/**
 * CLAVIS — the folder-import verbs through the dispatcher (M1): the review
 * list (importFolderPreview), the apply (importFolderApply), the
 * unknown-folder error, the resolution pass-through, and the "file contents
 * never appear in an error" rule. One-to-one mirror of the desktop's
 * internal/service/folder_import_test.go at v1.55.0: every Go test function
 * is a Vitest case with the Go name verbatim, read through its JSON wire
 * shape, so the keys and values pinned here are the contract's JSON tags
 * (internal/store/folderimport.go) spelled as literals — what the frontend
 * matches on.
 *
 * NOT mirrored: TestImportFolderLockParityWithImportFiles — the desktop's
 * app lock (securitySetPin / SecurityBootLock / the 423 refusal gate at the
 * top of dispatch(), DECISIONS §214) has no mobile counterpart in the
 * Service (no lock verbs, no gate), so the parity twin has nothing to pin
 * here; the mobile's lock screens are app-shell views (packages/strings's
 * "Clavis is locked" title) over the same store.
 *
 * Go iterates two case MAPS (order-random); every such loop here iterates a
 * deterministic array of the same pairs (the M1 parity note). Failure
 * messages carry labels, counts and names only — never file text.
 */
import { afterEach, describe, expect, it } from "vitest";
import { New } from "../store/store";
import { cleanupFixtures, nodePersistPort, readDataFile, tempDir, writeDataFile } from "../store/test-utils";
import { Service } from "./service";

/* newTestService (service.test.ts:22): a Service over a fresh store on a
   t.TempDir, appVersion "test". */
function newTestService(): Service {
  const opened = New(tempDir(), "test", nodePersistPort());
  if (!opened.ok) {
    throw new Error(`New: ${opened.error}`);
  }
  return new Service(opened.store);
}

/* dispatchJSON (service.test.go:31): dispatch + the Go nil guard. */
function dispatchJSON(s: Service, action: string, payload: string): Record<string, unknown> {
  const res = s.Dispatch(action, payload);
  if (res === null || res === undefined) {
    throw new Error(`dispatch "${action}" returned nil`);
  }
  return res;
}

/* wireShape (content_test.go:35): the answer through its JSON wire shape. */
function wireShape(res: Record<string, unknown>): Record<string, unknown> {
  return JSON.parse(JSON.stringify(res)) as Record<string, unknown>;
}

/** Go len(string) — UTF-8 bytes (the M1 parity note; never .length). */
const utf8 = new TextEncoder();
function byteLen(s: string): number {
  return utf8.encode(s).length;
}

/** str (vault_seal_test.go:363). */
function str(v: unknown): string {
  return typeof v === "string" ? v : "";
}

/** fiFolder (folder_import_test.go:31): the folder straight in the store. */
function fiFolder(s: Service, name: string): string {
  const r = s.store.CreateCategory(name, null);
  if (!r.ok) {
    throw new Error(`create the folder ${name}: ${r.error}`);
  }
  return r.category.id;
}

/** fiDoc (folder_import_test.go:40): a live document in the folder. */
function fiDoc(s: Service, name: string, text: string, folderID: string): string {
  const r = s.store.CreateGroupFromDoc({ name, categoryId: folderID }, text);
  if (!r.ok) {
    throw new Error(`seed the document ${name}: ${r.error}`);
  }
  return r.group.id;
}

/** fiPayload (folder_import_test.go:50): {folderId, files[, resolution]}. */
function fiPayload(
  folderID: string,
  files: Array<{ name: string; content: string }>,
  resolution: Record<string, unknown> | null,
): string {
  const p: Record<string, unknown> = { folderId: folderID, files };
  if (resolution !== null) {
    p["resolution"] = resolution;
  }
  return JSON.stringify(p);
}

/** fiInt (folder_import_test.go:64): a count out of a decoded answer. */
function fiInt(m: Record<string, unknown>, key: string): number {
  const v = m[key];
  return typeof v === "number" ? v : 0;
}

/** fiObject / fiList (folder_import_test.go:70/80): decode one object/list. */
function fiObject(label: string, v: unknown): Record<string, unknown> {
  if (typeof v !== "object" || v === null || Array.isArray(v)) {
    throw new Error(`${label} must be an object, got ${typeof v}`);
  }
  return v as Record<string, unknown>;
}

function fiList(label: string, v: unknown): unknown[] {
  if (!Array.isArray(v)) {
    throw new Error(`${label} must be a list, got ${typeof v}`);
  }
  return v;
}

/** fiStrings (folder_import_test.go:90): a list of strings. */
function fiStrings(label: string, v: unknown): string[] {
  return fiList(label, v).map(str);
}

/** fiWantKeys (folder_import_test.go:100): a decoded object's exact key set. */
function fiWantKeys(label: string, got: Record<string, unknown>, want: string[]): void {
  const keys = Object.keys(got).sort().join(" ");
  const w = [...want].sort().join(" ");
  expect(keys, `${label}: keys`).toBe(w);
}

/** fiDocNamesInState (folder_import_test.go:114): the folder's document
 *  entries as the answer's embedded state carries them. */
function fiDocNamesInState(res: Record<string, unknown>, folderID: string): string[] {
  const state = res["state"];
  if (typeof state !== "object" || state === null) {
    throw new Error(`the answer must embed the state, got ${typeof state}`);
  }
  const data = fiObject("state.data", (state as Record<string, unknown>)["data"]);
  const out: string[] = [];
  for (const x of fiList("state.data.groups", data["groups"])) {
    const g = fiObject("state.data.groups[]", x);
    if (g["categoryId"] === folderID && g["mode"] === "document") {
      out.push(str(g["name"]));
    }
  }
  return out;
}

/** fiWantNames (folder_import_test.go:132): two name lists as sets. */
function fiWantNames(label: string, got: string[], want: string[]): void {
  const a = [...got].sort();
  const b = [...want].sort();
  expect(a.join("\x00") === b.join("\x00"), `${label} = [${a.join(", ")}], want [${b.join(", ")}]`).toBe(true);
}

/**
 * fiReopenReadOnly (folder_import_test.go:143): re-open the vault over a
 * newer-schema data file — the real read-only state — and return a Service
 * over the new store. The Go helper swaps s.Store (a mutable field); the
 * mobile Service's store is readonly, so the mirror returns a NEW Service
 * over the reopened store (the same thin wrapper over the same bytes).
 */
function fiReopenReadOnly(s: Service): Service {
  const dir = s.store.DataDir();
  const v = JSON.parse(readDataFile(dir)) as Record<string, unknown>;
  v["schemaVersion"] = 99;
  writeDataFile(dir, JSON.stringify(v));
  s.store.Close(); // Go: release the data-folder lock before re-opening it
  const opened = New(dir, "test", nodePersistPort());
  if (!opened.ok) {
    throw new Error(`re-open read-only: ${opened.error}`);
  }
  if (!opened.store.ReadOnly()) {
    throw new Error("a newer-schema data file must open read-only");
  }
  return new Service(opened.store);
}

afterEach(cleanupFixtures);

describe("folderimport dispatcher (M1)", () => {
  it("TestImportFolderPreviewAnswersRowsAndCounts", () => {
    const s = newTestService();
    const folder = fiFolder(s, "prompt");
    fiDoc(s, "Prompt", "old text\n", folder);
    const files = [
      { name: "new.md", content: "# New\n" },
      { name: "Prompt.md", content: "new text\n" },
      { name: "empty.md", content: "" },
    ];

    const res = dispatchJSON(s, "importFolderPreview", fiPayload(folder, files, null));
    if (res["ok"] !== true) {
      throw new Error(`importFolderPreview failed: ${res["error"]}`);
    }
    const preview = fiObject("preview", wireShape(res)["preview"]);
    fiWantKeys("preview", preview, ["rows", "new", "duplicates", "cantImport"]);
    if (fiInt(preview, "new") !== 1 || fiInt(preview, "duplicates") !== 1 || fiInt(preview, "cantImport") !== 1) {
      throw new Error(
        `counts = new ${fiInt(preview, "new")} / duplicates ${fiInt(preview, "duplicates")} / can't import ${fiInt(preview, "cantImport")}, want 1 / 1 / 1`,
      );
    }

    const rows = fiList("rows", preview["rows"]);
    if (rows.length !== 3) {
      throw new Error(`rows = ${rows.length}, want one per picked file (3)`);
    }
    const newRow = fiObject("row 0", rows[0]);
    fiWantKeys("row 0", newRow, ["index", "name", "size", "status", "kind", "entryName", "choices", "default"]);
    if (
      newRow["status"] !== "new" ||
      newRow["kind"] !== "document" ||
      newRow["entryName"] !== "new" ||
      newRow["name"] !== "new.md" ||
      fiInt(newRow, "index") !== 0 ||
      fiInt(newRow, "size") !== byteLen("# New\n")
    ) {
      throw new Error(`row 0 mismatch, want the new document "new"`);
    }

    const dupRow = fiObject("row 1", rows[1]);
    fiWantKeys("row 1", dupRow, [
      "index",
      "name",
      "size",
      "status",
      "reason",
      "kind",
      "entryName",
      "existingKind",
      "existingName",
      "choices",
      "default",
    ]);
    if (
      dupRow["status"] !== "duplicate" ||
      dupRow["reason"] !== "differentText" ||
      dupRow["kind"] !== "document" ||
      dupRow["existingKind"] !== "document" ||
      dupRow["existingName"] !== "Prompt" ||
      dupRow["default"] !== "keepBoth"
    ) {
      throw new Error(`row 1 mismatch, want a duplicate of the document "Prompt" with different text`);
    }
    const got = fiStrings("row 1 choices", dupRow["choices"]);
    if (got.join(" ") !== "skip replace keepBoth") {
      throw new Error(`row 1 choices = ${got.join(" ")}, want skip / replace / keepBoth`);
    }

    const cantRow = fiObject("row 2", rows[2]);
    fiWantKeys("row 2", cantRow, ["index", "name", "size", "status", "reason", "kind", "entryName", "choices", "default"]);
    if (cantRow["status"] !== "cantImport" || cantRow["reason"] !== "empty" || cantRow["kind"] !== "") {
      throw new Error(`row 2 mismatch, want can't import / empty`);
    }

    // The preview changes nothing.
    const groups = s.store.State().data.groups;
    if (groups.length !== 1) {
      throw new Error(`groups after the preview = ${groups.length}, want the 1 seeded document`);
    }
  });

  it("TestImportFolderApplyAnswersSummaryAndState", () => {
    const s = newTestService();
    const folder = fiFolder(s, "prompt");
    const files = [{ name: "new.md", content: "# New\n" }];

    const res = dispatchJSON(s, "importFolderApply", fiPayload(folder, files, null));
    if (res["ok"] !== true) {
      throw new Error(`importFolderApply failed: ${res["error"]}`);
    }
    const wire = wireShape(res);
    fiWantKeys("the apply answer", wire, ["ok", "summary", "state"]);
    const summary = fiObject("summary", wire["summary"]);
    fiWantKeys("summary", summary, ["added", "replaced", "skipped", "cantImport"]);
    if (
      fiInt(summary, "added") !== 1 ||
      fiInt(summary, "replaced") !== 0 ||
      fiInt(summary, "skipped") !== 0 ||
      fiInt(summary, "cantImport") !== 0
    ) {
      throw new Error(`summary mismatch, want added 1 / replaced 0 / skipped 0 / can't import 0`);
    }

    // The embedded state is the done() shape and already shows the import.
    fiWantNames("documents in the folder (embedded state)", fiDocNamesInState(res, folder), ["new"]);
    const groups = s.store.State().data.groups;
    if (groups.length !== 1 || groups[0]!.document !== "# New\n") {
      throw new Error(`the store holds ${groups.length} groups, want the one imported document with its text`);
    }
  });

  it("TestImportFolderUnknownFolderIsAnError", () => {
    const s = newTestService();
    const files = [{ name: "new.md", content: "# New\n" }];
    for (const action of ["importFolderPreview", "importFolderApply"]) {
      const res = dispatchJSON(s, action, fiPayload("no-such-folder", files, null));
      if (res["ok"] !== false) {
        throw new Error(`${action} for an unknown folder: ok = ${res["ok"]}, want false`);
      }
      if (str(res["error"]) === "") {
        throw new Error(`${action} for an unknown folder: the error message is empty`);
      }
    }
    const groups = s.store.State().data.groups;
    if (groups.length !== 0) {
      throw new Error(`${groups.length} groups after an import into an unknown folder, want none`);
    }
  });

  it("TestImportFolderResolutionPassesThrough", () => {
    // "applyToAll keepBoth"
    {
      const s = newTestService();
      const folder = fiFolder(s, "prompt");
      fiDoc(s, "Name", "same text\n", folder);
      // Identical text: the row's default is skip, so only a choice that
      // truly arrives at the store can create the second entry.
      const files = [{ name: "Name.md", content: "same text\n" }];
      const res = dispatchJSON(s, "importFolderApply", fiPayload(folder, files, { applyToAll: true, choice: "keepBoth" }));
      if (res["ok"] !== true) {
        throw new Error(`importFolderApply failed: ${res["error"]}`);
      }
      fiWantNames("documents in the folder", fiDocNamesInState(res, folder), ["Name", "Name (2)"]);
    }

    // "perFile choice"
    {
      const s = newTestService();
      const folder = fiFolder(s, "prompt");
      fiDoc(s, "a", "one\n", folder);
      fiDoc(s, "b", "two\n", folder);
      // Both rows are identical duplicates (default skip); keepBoth for row 0 only.
      const files = [
        { name: "a.md", content: "one\n" },
        { name: "b.md", content: "two\n" },
      ];
      const res = dispatchJSON(s, "importFolderApply", fiPayload(folder, files, { perFile: [{ index: 0, choice: "keepBoth" }] }));
      if (res["ok"] !== true) {
        throw new Error(`importFolderApply failed: ${res["error"]}`);
      }
      fiWantNames("documents in the folder", fiDocNamesInState(res, folder), ["a", "a (2)", "b"]);
      const summary = fiObject("summary", wireShape(res)["summary"]);
      if (fiInt(summary, "added") !== 1 || fiInt(summary, "skipped") !== 1) {
        throw new Error(`summary mismatch, want added 1 / skipped 1`);
      }
    }
  });

  it("TestImportFolderErrorsNeverCarryFileContents", () => {
    const needle = "NEEDLE-the-file-content-must-never-appear";
    const files = [{ name: "secret.md", content: needle }];
    const s = newTestService();
    // The desktop's Categories[0] comes from its seeded StarterVault (§22);
    // the mobile's clean slate (§137) starts with zero categories, so the
    // live folder is created here — the pin's meaning (a valid folder id on a
    // read-only vault) is unchanged.
    fiFolder(s, "prompt");
    // Go collects the answers in a map (order-random); the mirror iterates
    // a deterministic array of the same pairs (the M1 parity note).
    const answers: Array<[string, Record<string, unknown>]> = [
      ["preview, unknown folder", s.Dispatch("importFolderPreview", fiPayload("no-such-folder", files, null))],
      ["apply, unknown folder", s.Dispatch("importFolderApply", fiPayload("no-such-folder", files, null))],
    ];
    const ro = fiReopenReadOnly(s);
    const liveFolder = ro.store.State().data.categories[0]!.id;
    answers.push(["apply, read-only vault", ro.Dispatch("importFolderApply", fiPayload(liveFolder, files, null))]);

    for (const [label, res] of answers) {
      if (res["ok"] !== false) {
        throw new Error(`${label}: ok = ${res["ok"]}, want an error answer`);
      }
      if (str(res["error"]) === "") {
        throw new Error(`${label}: the error message is empty`);
      }
      if (JSON.stringify(res).includes(needle)) {
        throw new Error(`${label}: the answer carries the file's content`);
      }
    }
  });
});
