/**
 * CLAVIS — the folder-import parity harness (M1, the mobile port of the
 * desktop's internal/store/folderimport_{rules,duplicates,safety}_test.go,
 * v1.55.0). The Go three files share one `package store`, so the fi*
 * helpers sit in rules_test.go's top section; TS test files are modules
 * whose import would re-register another suite's cases, so the shared
 * surface lives HERE — the test-utils.ts module-split precedent (its
 * header: "TS test files are modules, so the shared surface lives here").
 * The three suites (folderimport-rules/-duplicates/-safety.test.ts) import
 * from this module.
 *
 * House rules (test-utils.ts's conventions): Go's `(T, error)` returns are
 * the result unions; `if err != nil { t.Fatalf }` is a thrown Error (aborts
 * the case exactly like t.Fatalf); t.Errorf is expect(...). FAKE values
 * only; failure messages carry labels, counts and names — never file text.
 * Go function names cite the twin.
 */
import { expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { IsDocumentGroup, type Group, type Item } from "./model";
import { New, type Store } from "./store";
import {
  ImportFolderApply,
  ImportFolderPreview,
  type FolderImportFile,
  type FolderImportPreview,
  type FolderImportResolution,
  type FolderImportRow,
  type FolderImportSummary,
} from "./folderimport";
import { Fixture, mustCategory, nodePersistPort, readDataFile, writeDataFile } from "./test-utils";

/**
 * Go len(string) — UTF-8 BYTES, not UTF-16 code units. The review rows'
 * sizes and the 10 MB cap count this budget on both platforms (the
 * desktop's Size field counts len(); the M1 parity note: never .length).
 */
const utf8 = new TextEncoder();
export function byteLen(s: string): number {
  return utf8.encode(s).length;
}

/** fiFile (rules_test.go:28): one picked file. */
export function fiFile(name: string, content: string): FolderImportFile {
  return { name, content };
}

/** fiFolder (rules_test.go:33): the folder the batch goes into. */
export function fiFolder(f: Fixture, name: string): string {
  return mustCategory(f.s, name);
}

/** fiDoc (rules_test.go:38): a live document entry in the folder ("" = the
 *  Go &"" empty category id, which the mobile's create coerces to the top
 *  level — both sit outside any real folder, which is the pin's meaning). */
export function fiDoc(f: Fixture, name: string, text: string, folderID: string): Group {
  const r = f.s.CreateGroupFromDoc({ name, categoryId: folderID }, text);
  if (!r.ok) {
    throw new Error(`seed the document ${name}: ${r.error}`);
  }
  return r.group;
}

/** fiPreview (rules_test.go:48): run the preview, failing on an error. */
export function fiPreview(f: Fixture, folderID: string, files: FolderImportFile[]): FolderImportPreview {
  const r = ImportFolderPreview(f.s, folderID, files);
  if (!r.ok) {
    throw new Error(`ImportFolderPreview: ${r.error}`);
  }
  return r.preview;
}

/** fiApply (rules_test.go:58): run the apply, failing on an error. */
export function fiApply(
  f: Fixture,
  folderID: string,
  res: FolderImportResolution,
  files: FolderImportFile[],
): FolderImportSummary {
  const r = ImportFolderApply(f.s, folderID, files, res);
  if (!r.ok) {
    throw new Error(`ImportFolderApply: ${r.error}`);
  }
  return r.summary;
}

/** fiRow (rules_test.go:68): the review row of the file with this name. */
export function fiRow(p: FolderImportPreview, name: string): FolderImportRow {
  for (const r of p.rows) {
    if (r.name === name) {
      return r;
    }
  }
  throw new Error(`no review row for ${name} (${p.rows.length} rows)`);
}

/**
 * fiWantRow (rules_test.go:80): status, reason ("" = none), what the file
 * becomes ("" when it can't import), the choices offered in order and the
 * default choice. Go's nil choices slice maps to null (length 0 either way).
 */
export function fiWantRow(
  row: FolderImportRow,
  status: string,
  reason: string,
  kind: string,
  choices: readonly string[] | null,
  def: string,
): void {
  if (row.status !== status || row.reason !== reason || row.kind !== kind) {
    throw new Error(
      `row ${row.name} = ${row.status} / ${row.reason} / ${row.kind}, want ${status} / ${reason} / ${kind} (status / reason / kind)`,
    );
  }
  const want = choices ?? [];
  if (row.choices.length !== want.length) {
    throw new Error(`row ${row.name} choices = ${row.choices.join(" ")}, want ${want.join(" ")}`);
  }
  for (let i = 0; i < want.length; i++) {
    if (row.choices[i] !== want[i]) {
      throw new Error(`row ${row.name} choices = ${row.choices.join(" ")}, want ${want.join(" ")}`);
    }
  }
  if (row.default !== def) {
    throw new Error(`row ${row.name} default choice = ${row.default}, want ${def}`);
  }
}

/** fiWantSummary (rules_test.go:104): the four counters of an apply. */
export function fiWantSummary(
  label: string,
  sum: FolderImportSummary,
  added: number,
  replaced: number,
  skipped: number,
  cantImport: number,
): void {
  expect(
    sum.added === added && sum.replaced === replaced && sum.skipped === skipped && sum.cantImport === cantImport,
    `${label}: summary = added ${sum.added} / replaced ${sum.replaced} / skipped ${sum.skipped} / can't import ${sum.cantImport}, want ${added} / ${replaced} / ${skipped} / ${cantImport}`,
  ).toBe(true);
}

/** fiDocs (rules_test.go:113): the folder's live document entries, in vault order. */
export function fiDocs(f: Fixture, folderID: string): Group[] {
  const out: Group[] = [];
  for (const g of f.s.State().data.groups) {
    if (g.deletedAt === null && g.categoryId === folderID && IsDocumentGroup(g)) {
      out.push(g);
    }
  }
  return out;
}

/** fiDocNames (rules_test.go:125): the names of those entries. */
export function fiDocNames(f: Fixture, folderID: string): string[] {
  return fiDocs(f, folderID).map((g) => g.name);
}

/** fiGroupNamed (rules_test.go:135): the live group with this name, or a throw. */
export function fiGroupNamed(f: Fixture, name: string): Group {
  for (const g of f.s.State().data.groups) {
    if (g.deletedAt === null && g.name === name) {
      return g;
    }
  }
  throw new Error(`no live group named ${name}`);
}

/** fiWantNames (rules_test.go:148): two name lists as sets (the entry order
 *  inside a batch is not part of the spec). */
export function fiWantNames(label: string, got: string[], want: string[]): void {
  const a = [...got].sort();
  const b = [...want].sort();
  expect(a.join("\x00") === b.join("\x00"), `${label} = [${a.join(", ")}], want [${b.join(", ")}]`).toBe(true);
}

/** fiWantNoEntry (rules_test.go:159): no live item or group at all. */
export function fiWantNoEntry(f: Fixture, label: string): void {
  const st = f.s.State();
  expect(
    st.data.items.length === 0 && st.data.groups.length === 0,
    `${label}: ${st.data.items.length} items and ${st.data.groups.length} groups were created, want none`,
  ).toBe(true);
}

/** fiWantNoCategory (rules_test.go:168): no category with this name. */
export function fiWantNoCategory(f: Fixture, name: string): void {
  for (const c of f.s.State().data.categories) {
    if (c.name === name) {
      throw new Error(`a category ${name} was created; the header's category is ignored`);
    }
  }
}

/** fiGrab (rules_test.go:180): everything a refused or empty batch must
 *  leave alone — the backup list, the save counter, the vault in memory and
 *  the data file on disk. The Go struct+method pair becomes an interface +
 *  function (the fiGrabNow name). */
export interface FiGrab {
  backups: number;
  version: number;
  vault: string;
  disk: string;
}

export function fiGrab(s: Store, dir: string): FiGrab {
  return {
    backups: s.ListBackups().length,
    version: s.Version(),
    vault: JSON.stringify(s.State().data),
    disk: readDataFile(dir),
  };
}

/** fiWantUnchanged (rules_test.go:196). */
export function fiWantUnchanged(g: FiGrab, s: Store, dir: string, label: string): void {
  const after = fiGrab(s, dir);
  expect(after.backups, `${label}: backups ${g.backups} → ${after.backups}, want no backup`).toBe(g.backups);
  expect(after.version, `${label}: save counter ${g.version} → ${after.version}, want no save`).toBe(g.version);
  expect(after.vault, `${label}: the vault in memory changed`).toBe(g.vault);
  expect(after.disk, `${label}: the data file on disk changed`).toBe(g.disk);
}

/**
 * fiReopenReadOnly (rules_test.go:216): re-open the fixture's dir over a
 * newer-schema data file — the store's real read-only state — and return
 * the new store. The Go helper swaps f.s (a mutable field); the mobile
 * Fixture.s is readonly, so the caller holds the returned store instead
 * (the store.test.ts TestNewerSchemaReadOnly seam).
 */
export function fiReopenReadOnly(f: Fixture): Store {
  const v = JSON.parse(readDataFile(f.dir)) as Record<string, unknown>;
  v["schemaVersion"] = 99;
  writeDataFile(f.dir, JSON.stringify(v));
  f.s.Close(); // Go: v1.4.1 exclusive lock — release before re-opening; the mobile has no lock (4-D5) but Close stays for parity
  const opened = New(f.dir, "1.0.0", nodePersistPort());
  if (!opened.ok) {
    throw new Error(`re-open read-only: ${opened.error}`);
  }
  if (!opened.store.ReadOnly()) {
    throw new Error("a newer-schema data file must open read-only");
  }
  return opened.store;
}

/** fiInFolder (rules_test.go:240): an entry's categoryId is this folder
 *  (Go's sameParent: null is the top level, never a folder id). */
export function fiInFolder(catID: string | null, folderID: string): boolean {
  return catID === folderID;
}

/** fiNewBackups (rules_test.go:244): the index entries (name → kind) added
 *  since an earlier snapshot. */
export function fiNewBackups(after: Record<string, string>, before: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [name, kind] of Object.entries(after)) {
    if (!(name in before)) {
      out[name] = kind;
    }
  }
  return out;
}

/** indexKinds (backups_w4_test.go:19 — the Go store-package helper; the
 *  mobile's own twin is backups-w4.test.ts's, unreachable from a sibling
 *  test file, so the harness carries a copy): backups/index.json as
 *  name → kind. */
export function indexKinds(f: Fixture): Record<string, string> {
  const text = readFileSync(join(f.dir, "backups", "index.json"), "utf8");
  const parsed: unknown = JSON.parse(text);
  if (typeof parsed !== "object" || parsed === null) {
    throw new Error("index.json is not an object");
  }
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
    if (typeof v !== "string") {
      throw new Error("index.json carries a non-string kind");
    }
    out[k] = v;
  }
  return out;
}

/** findItemByName (vaultseal_test.go:386): the first item with this name. */
export function findItemByName(s: Store, name: string): Item | undefined {
  for (const it of s.State().data.items) {
    if (it.name === name) {
      return it;
    }
  }
  return undefined;
}
