/**
 * CLAVIS — fragment export/import tests (UI-audit round 1, Phase 4; F-017).
 * One-to-one port of the desktop's `internal/store/fragment_test.go`
 * (v1.16.0): every Go test function is a Vitest case with the Go name
 * verbatim, Go fixtures/literals mirrored verbatim (synthetic parity pins,
 * not secrets).
 *
 * The owner's contract: export one group (or item), import it later or on
 * another machine, lose nothing. Failure messages carry labels, counts and
 * ids only — never values.
 *
 * The Go package's shared helpers (newFixture, mustItem, mustGroup, the
 * fs-backed port, …) live in ./test-utils.ts; fragFixture and the other
 * fragment-file helpers are mirrored below. Go's `(T, error)` returns are
 * the result unions of the house style; `if err != nil { t.Fatalf(...) }`
 * is a thrown Error, which aborts the Vitest case exactly like t.Fatalf
 * aborts the Go test. t.TempDir is a fresh mkdtemp per fixture (afterEach
 * cleanup). Destination stores open with plain New — the real clock, since
 * only the SOURCE fixture freezes time.
 */
import fs from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { KindGroup, KindItem, type Group, type Item } from "./model";
import { New, kindPreImport } from "./store";
import { CurrentFragmentVersion, ExportEntryFragment, fragmentKind } from "./fragment";
import { ExportBackupString, ImportBackup, ImportBackupPreview } from "./import";
import {
  cleanupFixtures,
  exportFragment,
  mustCategory,
  mustGroup,
  mustItem,
  newFixture,
  nodePersistPort,
  tempDir,
  timeHour,
  type Fixture,
} from "./test-utils";

// fragFixture builds a store with a rich group: 3 items, one of them with
// note+tags+isSecret+pinned+useCount+lastUsedAt set, plus the group's category.
function fragFixture(): { f: Fixture; group: Group; items: Item[]; cat: string } {
  const f = newFixture();
  const cat = mustCategory(f.s, "Work");
  const items: Item[] = [
    mustItem(f.s, "FAKE GitHub token", "FAKE-GITHUB-TOKEN-1234567890abcdef"),
    mustItem(f.s, "FAKE Database URL", "postgres://FAKE:pw@db:5432/app"),
    mustItem(f.s, "FAKE Deploy note", "note value FAKE"),
  ];
  // Rich metadata on the first item.
  const up = f.s.UpdateItem(items[0]!.id, {
    key: "GITHUB_TOKEN",
    note: "personal access token — fake",
    tags: ["github", "ci"],
    isSecret: true,
    pinned: true,
  });
  if (!up.ok) {
    throw new Error(`UpdateItem: ${up.error}`);
  }
  const mu = f.s.MarkUsed(KindItem, items[0]!.id);
  if (!mu.ok) {
    throw new Error(`MarkUsed: ${mu.error}`);
  }
  f.advance(1); // Go advances 1ns so later rows get a strictly newer stamp
  let group = mustGroup(f.s, "FAKE Deploy set", [items[0]!.id, items[1]!.id, items[2]!.id]);
  const ug = f.s.UpdateGroup(group.id, { categoryId: cat });
  if (!ug.ok) {
    throw new Error(`UpdateGroup: ${ug.error}`);
  }
  // Re-read everything from state so the callers see the stored (patched)
  // rows — the create-time snapshots don't carry the updates. (The TS store
  // returns live references, so this re-links the very rows the Go copies
  // carried.)
  const state = f.s.State();
  for (const live of state.data.items) {
    for (let j = 0; j < items.length; j++) {
      if (live.id === items[j]!.id) {
        items[j] = live;
      }
    }
  }
  for (const g of state.data.groups) {
    if (g.id === group.id) {
      group = g;
    }
  }
  return { f, group, items, cat };
}

describe("fragment", () => {
  afterEach(cleanupFixtures);

  it("TestFragmentGroupExportIsLossless", () => {
    const { f, group, items, cat } = fragFixture();
    const frag = exportFragment(f.s, KindGroup, group.id);

    if (frag.kind !== fragmentKind || frag.fragmentVersion !== CurrentFragmentVersion) {
      throw new Error(`bad envelope: kind=${frag.kind} fragmentVersion=${frag.fragmentVersion}`);
    }
    if (frag.scope.type !== "group" || frag.scope.id !== group.id || frag.scope.name !== group.name) {
      throw new Error(`bad scope: ${JSON.stringify(frag.scope)}`);
    }
    if (frag.groups.length !== 1 || frag.groups[0]!.id !== group.id) {
      throw new Error(`fragment should carry exactly the group, got ${frag.groups.length} groups`);
    }
    if (frag.items.length !== items.length) {
      throw new Error(`fragment should carry ${items.length} items, got ${frag.items.length}`);
    }
    // Membership order rides along inside the Group row.
    const want = [items[0]!.id, items[1]!.id, items[2]!.id];
    const got = frag.groups[0]!.itemIds;
    if (got.join(",") !== want.join(",")) {
      throw new Error(`itemIds order not preserved: want ${want} got ${got}`);
    }
    // Every Item field byte-equal (incl. note/tags/isSecret/pinned/useCount).
    for (let i = 0; i < frag.items.length; i++) {
      const inc = frag.items[i]!;
      if (inc.id !== items[i]!.id) {
        throw new Error(`item ${i} id mismatch: ${inc.id} vs ${items[i]!.id}`);
      }
      if (inc.note === "" && inc.id === items[0]!.id) {
        throw new Error("note lost in export");
      }
      if (inc.tags.length !== items[i]!.tags.length) {
        throw new Error(`tags lost for ${inc.id}`);
      }
    }
    const first = frag.items[0]!;
    if (first.pinned !== true || first.isSecret !== true || first.useCount === 0 || first.lastUsedAt === null) {
      throw new Error("metadata lost: pinned/isSecret/useCount/lastUsedAt must all ride along");
    }
    if (first.key !== "GITHUB_TOKEN") {
      throw new Error("key lost in export");
    }
    // The referenced category is included.
    const found = frag.categories.some((c) => c.id === cat);
    expect(found, `category ${cat} missing from fragment`).toBe(true);
  });

  it("TestFragmentItemExport", () => {
    const { f, items } = fragFixture();
    const frag = exportFragment(f.s, KindItem, items[0]!.id);
    if (frag.scope.type !== "item" || frag.scope.id !== items[0]!.id) {
      throw new Error(`bad scope: ${JSON.stringify(frag.scope)}`);
    }
    if (frag.groups.length !== 0) {
      throw new Error(`item fragment must carry no group rows, got ${frag.groups.length}`);
    }
    if (frag.items.length !== 1 || frag.items[0]!.id !== items[0]!.id) {
      throw new Error("item fragment must carry exactly the item");
    }
  });

  it("TestFragmentSkipsSoftDeleted", () => {
    const { f, group, items } = fragFixture();
    const del = f.s.DeleteEntry(KindItem, items[2]!.id);
    if (!del.ok) {
      throw new Error(`DeleteEntry: ${del.error}`);
    }
    const frag = exportFragment(f.s, KindGroup, group.id);
    for (const inc of frag.items) {
      expect(inc.id !== items[2]!.id, "soft-deleted member leaked into the fragment").toBe(true);
    }
    expect(frag.items.length, `expected 2 live members in fragment, got ${frag.items.length}`).toBe(2);
  });

  it("TestFragmentExportNotFound", () => {
    const f = newFixture();
    mustItem(f.s, "FAKE one", "FAKE-VALUE");
    expect(ExportEntryFragment(f.s, KindGroup, "no-such-id").ok, "unknown group id must error").toBe(false);
    expect(ExportEntryFragment(f.s, KindItem, "no-such-id").ok, "unknown item id must error").toBe(false);
  });

  it("TestFragmentRoundTripEmptyVault", () => {
    const { f, group } = fragFixture();
    const targetR = ExportEntryFragment(f.s, KindGroup, group.id);
    if (!targetR.ok) {
      throw new Error(`export: ${targetR.error}`);
    }
    const target = targetR.target;

    // A fresh, empty vault in a different directory — another machine.
    const dir2 = tempDir();
    const opened = New(dir2, "1.0.0", nodePersistPort());
    if (!opened.ok) {
      throw new Error(`New: ${opened.error}`);
    }
    const dst = opened.store;
    const imp = ImportBackup(dst, "merge", target.body);
    if (!imp.ok) {
      throw new Error(`ImportBackup(fragment): ${imp.error}`);
    }
    if (imp.summary.added === 0) {
      throw new Error(`expected additions, got ${JSON.stringify(imp.summary)}`);
    }
    const g = dst.State().data.groups;
    if (g.length !== 1 || g[0]!.id !== group.id) {
      throw new Error(`group not restored: ${JSON.stringify(g.map((x) => x.id))}`);
    }
    // Membership order identical.
    const srcGroup = f.s.State().data.groups[0]!;
    if (g[0]!.itemIds.join(",") !== srcGroup.itemIds.join(",")) {
      throw new Error("membership order changed on import");
    }
    // Note/tags/pinned survive.
    let restored: Item | undefined;
    for (const it of dst.State().data.items) {
      if (it.id === srcGroup.itemIds[0]) {
        restored = it;
      }
    }
    if (restored === undefined) {
      throw new Error("member item not restored");
    }
    if (restored.note === "" || restored.tags.length !== 2 || !restored.pinned || !restored.isSecret) {
      throw new Error("metadata lost on round-trip");
    }
    if (restored.useCount === 0 || restored.lastUsedAt === null) {
      throw new Error("useCount/lastUsedAt lost on round-trip");
    }
  });

  it("TestFragmentMergeNewerLocalWins", () => {
    const { f, group } = fragFixture();
    const targetR = ExportEntryFragment(f.s, KindGroup, group.id);
    if (!targetR.ok) {
      throw new Error(`export: ${targetR.error}`);
    }
    const target = targetR.target;

    // Destination has the same ids but NEWER local data.
    const dir2 = tempDir();
    const opened = New(dir2, "1.0.0", nodePersistPort());
    if (!opened.ok) {
      throw new Error(`New: ${opened.error}`);
    }
    const dst = opened.store;
    const first = ImportBackup(dst, "merge", target.body);
    if (!first.ok) {
      throw new Error(`first import: ${first.error}`);
    }
    const localName = "FAKE local newer name";
    const memberID = dst.State().data.groups[0]!.itemIds[0]!;
    const up = dst.UpdateItem(memberID, { name: localName });
    if (!up.ok) {
      throw new Error(`UpdateItem: ${up.error}`);
    }

    // Re-export from the (unchanged) source → older rows; local must win.
    const reimport = ImportBackup(dst, "merge", target.body);
    if (!reimport.ok) {
      throw new Error(`re-import: ${reimport.error}`);
    }
    for (const it of dst.State().data.items) {
      if (it.id === memberID) {
        expect(it.name, "newer local item was downgraded by an older fragment").toBe(localName);
      }
    }
    expect(reimport.summary.updated, `older fragment must not update newer local rows, got ${JSON.stringify(reimport.summary)}`).toBe(0);
  });

  it("TestFragmentMergeOlderLocalWins", () => {
    const { f, group } = fragFixture();
    // First import seeds the destination with the fragment's rows.
    const dir2 = tempDir();
    const opened = New(dir2, "1.0.0", nodePersistPort());
    if (!opened.ok) {
      throw new Error(`New: ${opened.error}`);
    }
    const dst = opened.store;
    const targetR = ExportEntryFragment(f.s, KindGroup, group.id);
    if (!targetR.ok) {
      throw new Error(`export: ${targetR.error}`);
    }
    const seed = ImportBackup(dst, "merge", targetR.target.body);
    if (!seed.ok) {
      throw new Error(`seed import: ${seed.error}`);
    }

    // The source moves on: edit an item so its updatedAt is strictly newer
    // (the fixture clock is frozen — advancing it bumps every later stamp).
    f.advance(timeHour);
    const memberID = f.s.State().data.groups[0]!.itemIds[1]!;
    const newName = "FAKE renamed upstream";
    const up = f.s.UpdateItem(memberID, { name: newName });
    if (!up.ok) {
      throw new Error(`UpdateItem: ${up.error}`);
    }
    const target2R = ExportEntryFragment(f.s, KindGroup, group.id);
    if (!target2R.ok) {
      throw new Error(`re-export: ${target2R.error}`);
    }

    const reimport = ImportBackup(dst, "merge", target2R.target.body);
    if (!reimport.ok) {
      throw new Error(`re-import: ${reimport.error}`);
    }
    if (reimport.summary.updated === 0) {
      throw new Error(`newer fragment rows must update older local rows, got ${JSON.stringify(reimport.summary)}`);
    }
    let found = false;
    for (const it of dst.State().data.items) {
      if (it.id === memberID && it.name === newName) {
        found = true;
      }
    }
    expect(found, "value from newer fragment not applied").toBe(true);
  });

  it("TestFragmentReimportSkips", () => {
    const { f, group } = fragFixture();
    const targetR = ExportEntryFragment(f.s, KindGroup, group.id);
    if (!targetR.ok) {
      throw new Error(`export: ${targetR.error}`);
    }
    const target = targetR.target;
    const frag = exportFragment(f.s, KindGroup, group.id);
    const dir2 = tempDir();
    const opened = New(dir2, "1.0.0", nodePersistPort());
    if (!opened.ok) {
      throw new Error(`New: ${opened.error}`);
    }
    const dst = opened.store;
    const first = ImportBackup(dst, "merge", target.body);
    if (!first.ok) {
      throw new Error(`import 1: ${first.error}`);
    }
    const second = ImportBackup(dst, "merge", target.body);
    if (!second.ok) {
      throw new Error(`import 2: ${second.error}`);
    }
    const n = frag.items.length + frag.groups.length;
    expect(
      second.summary.added === 0 && second.summary.updated === 0 && second.summary.skipped === n,
      `second import of the same fragment = {0 added, 0 updated, ${n} skipped}, got ${JSON.stringify(second.summary)}`,
    ).toBe(true);
  });

  it("TestFragmentPreviewDistinguishes", () => {
    const { f, group } = fragFixture();
    const targetR = ExportEntryFragment(f.s, KindGroup, group.id);
    if (!targetR.ok) {
      throw new Error(`export: ${targetR.error}`);
    }
    const target = targetR.target;

    // Fragment preview: valid + scope set.
    const fragPreview = ImportBackupPreview(f.s, target.body);
    if (!fragPreview.valid || fragPreview.fragment === undefined || fragPreview.fragment.type !== "group") {
      throw new Error(`fragment preview should be valid with a scope, got ${JSON.stringify(fragPreview)}`);
    }

    // Full backup preview: valid, no fragment scope.
    const full = ExportBackupString(f.s);
    const fullPreview = ImportBackupPreview(f.s, full);
    if (!fullPreview.valid || fullPreview.fragment !== undefined) {
      throw new Error(`full backup preview must not claim a fragment scope: ${JSON.stringify(fullPreview)}`);
    }

    // Garbage: invalid.
    const garbage = ImportBackupPreview(f.s, "not json at all");
    if (garbage.valid || garbage.fragment !== undefined) {
      throw new Error(`garbage must be invalid, got ${JSON.stringify(garbage)}`);
    }
  });

  it("TestFullBackupStillImports", () => {
    const { f, group, items } = fragFixture();
    const full = ExportBackupString(f.s);

    // Replace into a fresh store.
    const dir2 = tempDir();
    const opened = New(dir2, "1.0.0", nodePersistPort());
    if (!opened.ok) {
      throw new Error(`New: ${opened.error}`);
    }
    const dst = opened.store;
    const replace = ImportBackup(dst, "replace", full);
    if (!replace.ok) {
      throw new Error(`replace import: ${replace.error}`);
    }
    if (dst.State().data.items.length !== items.length || dst.State().data.groups.length !== 1) {
      throw new Error(`replace lost rows: ${dst.State().data.items.length} items, ${dst.State().data.groups.length} groups`);
    }

    // Merge into a store that already has an overlapping id.
    const dir3 = tempDir();
    const opened3 = New(dir3, "1.0.0", nodePersistPort());
    if (!opened3.ok) {
      throw new Error(`New: ${opened3.error}`);
    }
    const dst3 = opened3.store;
    const merge = ImportBackup(dst3, "merge", full);
    if (!merge.ok) {
      throw new Error(`merge import: ${merge.error}`);
    }
    if (dst3.State().data.groups[0]!.id !== group.id) {
      throw new Error("merge lost the group id");
    }
  });

  it("TestFragmentRejectsFutureVersion", () => {
    const { f, group } = fragFixture();
    const targetR = ExportEntryFragment(f.s, KindGroup, group.id);
    if (!targetR.ok) {
      throw new Error(`export: ${targetR.error}`);
    }
    const raw = JSON.parse(targetR.target.body) as Record<string, unknown>;
    raw["fragmentVersion"] = CurrentFragmentVersion + 1;
    const bad = JSON.stringify(raw);

    const preview = ImportBackupPreview(f.s, bad);
    if (preview.valid) {
      throw new Error("future fragment version must be rejected in preview");
    }
    if (!(preview.error ?? "").includes("newer version")) {
      throw new Error(`wrong error: ${preview.error ?? ""}`);
    }
    expect(ImportBackup(f.s, "merge", bad).ok, "future fragment version must be rejected on import").toBe(false);
    // Nothing changed: the group is still there exactly once.
    let count = 0;
    for (const g of f.s.State().data.groups) {
      if (g.id === group.id) {
        count++;
      }
    }
    expect(count, `store must be untouched, group count = ${count}`).toBe(1);
  });

  it("TestFragmentImportTakesPreImportBackup", () => {
    const { f, group } = fragFixture();
    const targetR = ExportEntryFragment(f.s, KindGroup, group.id);
    if (!targetR.ok) {
      throw new Error(`export: ${targetR.error}`);
    }
    const target = targetR.target;

    const dir2 = tempDir();
    const opened = New(dir2, "1.0.0", nodePersistPort());
    if (!opened.ok) {
      throw new Error(`New: ${opened.error}`);
    }
    const dst = opened.store;
    // Make the destination non-empty so the pre-import backup has content.
    mustItem(dst, "FAKE local item", "FAKE-LOCAL-1");
    const before = dst.ListBackups().length;

    const imp = ImportBackup(dst, "merge", target.body);
    if (!imp.ok) {
      throw new Error(`import: ${imp.error}`);
    }

    // The newest backup's kind must be pre-import — proven by the index.
    const indexRaw = fs.readFileSync(path.join(dir2, "backups", "index.json"), "utf8");
    const index = JSON.parse(indexRaw) as Record<string, string>;
    const backups = dst.ListBackups();
    if (backups.length !== before + 1) {
      throw new Error(`import must add exactly one backup, before=${before} after=${backups.length}`);
    }
    const newest = backups[backups.length - 1]!.name;
    if (index[newest] !== kindPreImport) {
      throw new Error(`newest backup kind = ${index[newest] ?? ""}, want pre-import`);
    }
  });
});
