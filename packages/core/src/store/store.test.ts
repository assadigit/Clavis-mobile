/**
 * CLAVIS — store engine tests (SPEC §10). One-to-one port of the desktop's
 * `internal/store/store_test.go` (v1.16.0): every Go test function is a
 * Vitest case with the Go name verbatim, Go fixtures and literals mirrored
 * verbatim (synthetic parity pins, not secrets), assertions one-to-one.
 * FAKE values only; failure messages carry labels, counts and ids — never
 * values.
 *
 * The Go package's shared helpers (newFixture, mustItem, mustGroup,
 * readDataFile, …) live in ./test-utils.ts — same Go package, TS modules.
 * Go's `(T, error)` returns are the result unions of the house style;
 * `if err != nil { t.Fatalf(...) }` is a thrown Error (aborts the case
 * exactly like t.Fatalf), t.Errorf is expect(...). t.TempDir is a fresh
 * mkdtemp per fixture (afterEach cleanup); SetClock/NewWithClock map to
 * SetClock/newWithClock — the clock is installed BEFORE the load.
 *
 * TestDataFolderLockExclusive mirrors as LOCK-ABSENCE assertions (mobile
 * deviation 4-D5: no lock file — the OS app model is single-instance, so
 * New never creates clavis.lock and a second New on the same dir succeeds;
 * Close is a semantic no-op, store.ts's header).
 */
import fs from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  CurrentSchemaVersion,
  DailyKeep,
  DefaultSettings,
  type Item,
  type ManagerBounds,
  KindItem,
  KindGroup,
  MaxCategoryDepth,
  NewerVersionMessage,
} from "./model";
import { New, maxUndoRecords, type ImportedFile } from "./store";
import { ExportBackupString, ImportBackup, ImportBackupPreview, ImportFilesApply, ImportFilesPreview } from "./import";
import { ExportEntryFragment } from "./fragment";
import { NewUUID, NormalizeVault } from "./normalize";
import {
  backdateDeletedAt,
  categoryDepth,
  cleanupFixtures,
  findGroupByID,
  isDeleted,
  liveifyEntry,
  mustCategory,
  mustItem,
  mustGroup,
  newFixture,
  newWithClock,
  nodePersistPort,
  parentOf,
  readDataFile,
  readDeletionsFile,
  resurrectEntry,
  stripAppVersion,
  tempDir,
  timeHour,
  writeDataFile,
  writeTempBackup,
} from "./test-utils";

describe("store", () => {
  afterEach(cleanupFixtures);

  /* ------------------------- basics ------------------------- */

  it("TestStarterVault", () => {
    // §137 the clean slate: a new vault begins with ZERO categories — the
    // owner's 2026-12-21 ask ("user must begin with a clean slate for a new
    // vault"), superseding §22's desktop parity for new-vault content.
    const f = newFixture();
    const st = f.s.State();
    if (st.data.categories.length !== 0) {
      throw new Error(`starter categories = ${st.data.categories.length}, want 0 (the §137 clean slate)`);
    }
    expect(st.data.items.length === 0 && st.data.groups.length === 0, "starter should have no items/groups").toBe(true);
    expect(st.data.settings.shortcut, `default shortcut = ${st.data.settings.shortcut}`).toBe("Ctrl+Shift+Space");
  });

  it("TestCRUDAndGroupReferences", () => {
    const f = newFixture();
    const a = mustItem(f.s, "GitHub token", "v1");
    const b = mustItem(f.s, "Cloudflare token", "v2");
    const g1 = mustGroup(f.s, "Project A", [a.id]);
    const g2 = mustGroup(f.s, "Project B", [a.id, b.id]);

    // Groups hold references, not copies.
    let st = f.s.State();
    if (st.data.groups.length !== 2) {
      throw new Error(`groups = ${st.data.groups.length}`);
    }
    expect(st.data.groups[0]!.itemIds[0] === a.id, "group 1 should reference item A").toBe(true);

    // Update everywhere: editing the shared item is visible in both groups.
    const up = f.s.UpdateItem(a.id, { value: "v1-new" });
    if (!up.ok) {
      throw new Error(`UpdateItem: ${up.error}`);
    }
    st = f.s.State();
    let got: Item | undefined;
    for (const it of st.data.items) {
      if (it.id === a.id) {
        got = it;
      }
    }
    expect(got !== undefined && got.value === "v1-new", "shared item edit did not apply").toBe(true);
    for (const g of st.data.groups) {
      for (const id of g.itemIds) {
        if (id === a.id && g.id === g2.id) {
          // reference intact
        }
      }
    }

    // Split for group (§5.6 "Only for this group").
    const split = f.s.SplitItemForGroup(a.id, g1.id, { value: "v1-variant" });
    if (!split.ok) {
      throw new Error(`SplitItemForGroup: ${split.error}`);
    }
    const copyItem = split.item;
    expect(copyItem.id !== a.id, "split should create a new id").toBe(true);
    st = f.s.State();
    const g1fresh = findGroupByID(st, g1.id)!;
    expect(g1fresh.itemIds[0] === copyItem.id, "group 1 should now reference the copy").toBe(true);
    const g2fresh = findGroupByID(st, g2.id)!;
    expect(g2fresh.itemIds[0] === a.id, "group 2 should keep the original").toBe(true);
    let origValue = "";
    for (const it of st.data.items) {
      if (it.id === a.id) {
        origValue = it.value;
      }
    }
    expect(origValue, "original should keep its value in the other group").toBe("v1-new");
  });

  it("TestDeleteUndoTrash", () => {
    const f = newFixture();
    const a = mustItem(f.s, "GitHub token", "v1");
    const b = mustItem(f.s, "Other", "v2");
    const g = mustGroup(f.s, "G", [a.id, b.id]);

    const del = f.s.DeleteEntry(KindItem, a.id);
    if (!del.ok) {
      throw new Error(`DeleteEntry: ${del.error}`);
    }
    const token = del.token;
    let st = f.s.State();
    expect(isDeleted(st, KindItem, a.id), "item should be soft-deleted").toBe(true);
    // Live group members skip deleted items.
    const members = f.s.GroupMembers(g.id);
    if (!members.ok) {
      throw new Error(`GroupMembers: ${members.error}`);
    }
    expect(members.members.length === 1 && members.members[0]!.item.id === b.id, "deleted item should not be a live member").toBe(true);

    // Undo restores exactly, including memberships.
    const undo = f.s.UndoDelete(token);
    if (!undo.ok) {
      throw new Error(`UndoDelete: ${undo.error}`);
    }
    st = f.s.State();
    expect(isDeleted(st, KindItem, a.id), "item should be restored").toBe(false);
    const gfresh = findGroupByID(st, g.id)!;
    expect(gfresh.itemIds.length === 2 && gfresh.itemIds[0] === a.id, "undo should restore the original membership position").toBe(true);

    // Purge after 30 days.
    const del2 = f.s.DeleteEntry(KindItem, a.id);
    if (!del2.ok) {
      throw new Error(`DeleteEntry 2: ${del2.error}`);
    }
    f.advance(31 * 24 * timeHour);
    f.s.Close(); // v1.4.1: the data-folder lock is exclusive — simulate the process ending
    const reopened = newWithClock(f.dir, "1.0.0", () => f.clock());
    if (!reopened.ok) {
      throw new Error(`reopen: ${reopened.error}`);
    }
    const s2 = reopened.store;
    st = s2.State();
    for (const it of st.data.items) {
      expect(it.id !== a.id, "purged item should be gone after 30 days").toBe(true);
    }
    for (const gg of st.data.groups) {
      for (const id of gg.itemIds) {
        expect(id !== a.id, "group should drop purged references").toBe(true);
      }
    }

    // Restore + delete-forever + empty trash.
    const restore = s2.RestoreEntry(KindItem, b.id);
    if (!restore.ok) {
      throw new Error(`RestoreEntry: ${restore.error}`);
    }
    const purge = s2.PurgeEntry(KindItem, b.id);
    if (!purge.ok) {
      throw new Error(`PurgeEntry: ${purge.error}`);
    }
    const c = mustItem(s2, "Temp", "x");
    const del3 = s2.DeleteEntry(KindItem, c.id);
    if (!del3.ok) {
      throw new Error(`DeleteEntry 3: ${del3.error}`);
    }
    const empty = s2.EmptyTrash();
    if (!empty.ok) {
      throw new Error(`EmptyTrash: ${empty.error}`);
    }
    st = s2.State();
    for (const it of st.data.items) {
      expect(it.deletedAt, "trash should be empty").toBeNull();
    }
  });

  it("TestGroupDeleteKeepsItems", () => {
    const f = newFixture();
    const a = mustItem(f.s, "Item", "v");
    const g = mustGroup(f.s, "G", [a.id]);
    const del = f.s.DeleteEntry(KindGroup, g.id);
    if (!del.ok) {
      throw new Error(`DeleteEntry: ${del.error}`);
    }
    const st = f.s.State();
    expect(st.data.items.length, "deleting a group must not delete its items").toBe(1);
  });

  it("TestCategoryLifecycle", () => {
    const f = newFixture();
    const catR = f.s.CreateCategory("Servers", null);
    if (!catR.ok) {
      throw new Error(`CreateCategory: ${catR.error}`);
    }
    const cat = catR.category;
    const a = mustItem(f.s, "SSH host", "v");
    const up = f.s.UpdateItem(a.id, { categoryId: cat.id });
    if (!up.ok) {
      throw new Error(`UpdateItem: ${up.error}`);
    }
    const del = f.s.DeleteCategory(cat.id);
    if (!del.ok) {
      throw new Error(`DeleteCategory: ${del.error}`);
    }
    const st = f.s.State();
    expect(st.data.items[0]!.categoryId, "items should become uncategorized when their category is deleted").toBeNull();
  });

  it("TestIsSecretDefaultPerCategory", () => {
    const f = newFixture();
    // §137: the starter no longer seeds categories — the test creates its
    // own, keeping the per-category-name behavior pin intact.
    const cred = mustCategory(f.s, "Credentials");
    const notes = mustCategory(f.s, "Notes");
    const secret = f.s.CreateItem({ name: "Token", value: "v", categoryId: cred });
    const plain = f.s.CreateItem({ name: "Note", value: "v", categoryId: notes });
    expect(secret.ok && secret.item.isSecret, "Credentials items default to secret").toBe(true);
    expect(plain.ok && plain.item.isSecret, "Notes items default to non-secret").toBe(false);
  });

  /* ------------------------- atomic write ------------------------- */

  it("TestAtomicWriteCrashSafety", () => {
    const f = newFixture();
    mustItem(f.s, "Item", "value-1");
    const good = readDataFile(f.dir);

    // Simulate a crash mid-write: leave a truncated tmp file behind.
    const tmp = path.join(f.dir, "clavis-data.json.tmp");
    fs.writeFileSync(tmp, `{"schemaVersion":1,"items":[{"id":"x","va`);
    // The real file must still be valid JSON.
    try {
      JSON.parse(good);
    } catch (e) {
      throw new Error(`original file corrupted: ${e instanceof Error ? e.message : String(e)}`);
    }
    // And a store re-open must ignore the leftover tmp.
    f.s.Close(); // v1.4.1: exclusive lock — release before re-opening the folder
    const reopened = New(f.dir, "1.0.0", nodePersistPort());
    if (!reopened.ok) {
      throw new Error(`reopen with leftover tmp: ${reopened.error}`);
    }
    expect(reopened.store.State().data.items.length, "reopen lost items").toBe(1);
  });

  /* ------------------------- backups ------------------------- */

  it("TestDailyBackupOncePerDay", () => {
    const f = newFixture();
    mustItem(f.s, "A", "1"); // first change today → daily backup
    mustItem(f.s, "B", "2"); // same day → no new daily backup
    let backups = f.s.ListBackups();
    if (backups.length !== 1) {
      throw new Error(`daily backups = ${backups.length}, want 1`);
    }
    f.advance(24 * timeHour);
    mustItem(f.s, "C", "3"); // next day → new daily backup
    backups = f.s.ListBackups();
    if (backups.length !== 2) {
      throw new Error(`daily backups after a new day = ${backups.length}, want 2`);
    }
  });

  it("TestPreImportBackup", () => {
    const f = newFixture();
    mustItem(f.s, "A", "1");
    const before = f.s.ListBackups().length;
    const vault = ExportBackupString(f.s);
    const imp = ImportBackup(f.s, "merge", vault);
    if (!imp.ok) {
      throw new Error(`ImportBackup: ${imp.error}`);
    }
    const after = f.s.ListBackups();
    if (after.length !== before + 1) {
      throw new Error(`pre-import backup not created (${before} → ${after.length})`);
    }
  });

  it("TestBackupRetention", () => {
    const f = newFixture();
    // 12 days of changes → 12 daily backups; only newest 10 stay.
    for (let i = 0; i < 12; i++) {
      f.advance(24 * timeHour);
      mustItem(f.s, `Item ${String.fromCharCode("A".charCodeAt(0) + i)}`, "v");
    }
    const got = f.s.ListBackups().length;
    if (got !== DailyKeep) {
      throw new Error(`retention: ${got} backups, want ${DailyKeep}`);
    }
  });

  it("TestRestoreBackupByName", () => {
    const f = newFixture();
    mustItem(f.s, "A", "1");
    f.advance(24 * timeHour);
    mustItem(f.s, "B", "2"); // creates a backup of the day before
    const backups = f.s.ListBackups();
    if (backups.length === 0) {
      throw new Error("no backups to restore");
    }
    const restore = f.s.RestoreBackup(backups[0]!.name);
    if (!restore.ok) {
      throw new Error(`RestoreBackup: ${restore.error}`);
    }
    const st = f.s.State();
    for (const it of st.data.items) {
      expect(it.name !== "B", "restored state should predate item B").toBe(true);
    }
  });

  /* ----------------- migration / read-only / recovery ----------------- */

  it("TestNewerSchemaReadOnly", () => {
    const f = newFixture();
    mustItem(f.s, "A", "1");
    const before = readDataFile(f.dir);

    const v = JSON.parse(before) as Record<string, unknown>;
    v["schemaVersion"] = 99;
    const b = JSON.stringify(v);
    writeDataFile(f.dir, b);

    f.s.Close(); // v1.4.1: exclusive lock — release before re-opening the folder
    const reopened = New(f.dir, "1.0.0", nodePersistPort());
    if (!reopened.ok) {
      throw new Error(`New: ${reopened.error}`);
    }
    const s2 = reopened.store;
    const st = s2.State();
    expect(
      st.readOnly && st.readOnlyReason === NewerVersionMessage,
      "newer schema should be read-only with the spec message",
    ).toBe(true);
    // Mutations refuse; the file is untouched.
    expect(s2.CreateItem({ name: "X", value: "y" }).ok, "mutation should fail in read-only mode").toBe(false);
    expect(readDataFile(f.dir), "read-only mode must not touch the file").toBe(b);
  });

  it("TestCorruptFileRecovery", () => {
    const f = newFixture();
    mustItem(f.s, "A", "1");
    f.advance(24 * timeHour);
    mustItem(f.s, "B", "2"); // makes a daily backup containing A only

    writeDataFile(f.dir, `{ this is not json `);
    f.s.Close(); // v1.4.1: exclusive lock — release before re-opening the folder
    const reopened = New(f.dir, "1.0.0", nodePersistPort());
    if (!reopened.ok) {
      throw new Error(`New with corrupt file: ${reopened.error}`);
    }
    const st = reopened.store.State();
    if (st.recoveredNotice === null) {
      throw new Error("corrupt file should raise the recovery banner");
    }
    let hasA = false;
    let hasB = false;
    for (const it of st.data.items) {
      if (it.name === "A") {
        hasA = true;
      }
      if (it.name === "B") {
        hasB = true;
      }
    }
    expect(hasA, "recovery should restore the newest valid backup (A)").toBe(true);
    expect(hasB, "backup predates B; B should be gone").toBe(false);
    // The broken file is kept.
    const matches = fs.readdirSync(f.dir).filter((n) => n.startsWith("clavis-data.broken-") && n.endsWith(".json"));
    expect(matches.length, "the damaged file should be kept as clavis-data.broken-<ts>.json").toBeGreaterThan(0);
  });

  it("TestCorruptFileNoBackupStartsFresh", () => {
    const dir = tempDir();
    fs.mkdirSync(path.join(dir, "backups"), { recursive: true });
    writeDataFile(dir, "not json");
    const opened = New(dir, "1.0.0", nodePersistPort());
    if (!opened.ok) {
      throw new Error(`New: ${opened.error}`);
    }
    const st = opened.store.State();
    if (st.recoveredNotice === null || st.data.categories.length !== 0) {
      throw new Error("no valid backup → fresh starter vault + banner (the §137 clean slate: zero categories)");
    }
  });

  it("TestMigrationFromV0", () => {
    const dir = tempDir();
    fs.mkdirSync(path.join(dir, "backups"), { recursive: true });
    writeDataFile(
      dir,
      `{"schemaVersion":0,"appVersion":"0.9.0","settings":{"shortcut":"Ctrl+Shift+Space","startWithWindows":true,"solidMode":false,"glassIntensity":100,"showLast4":true,"managerBounds":null},"categories":[{"id":"c1","name":"Credentials","sortOrder":0}],"items":[{"id":"i1","name":"Old","key":"OLD","value":"v","note":"","categoryId":"c1","tags":[],"isSecret":true,"pinned":false,"useCount":0,"lastUsedAt":null,"createdAt":"2026-01-01T00:00:00.000Z","updatedAt":"2026-01-01T00:00:00.000Z","deletedAt":null}],"groups":[]}`,
    );
    const opened = New(dir, "1.0.0", nodePersistPort());
    if (!opened.ok) {
      throw new Error(`New: ${opened.error}`);
    }
    const st = opened.store.State();
    expect(st.data.schemaVersion, `schemaVersion = ${st.data.schemaVersion}, want ${CurrentSchemaVersion}`).toBe(CurrentSchemaVersion);
    expect(st.data.items.length, "migration should keep items").toBe(1);
    expect(opened.store.ListBackups().length, `pre-migration backup not created (${opened.store.ListBackups().length})`).toBe(1);
  });

  /* ------------------------- copy ------------------------- */

  it("TestCopyItemAndGroup", () => {
    const f = newFixture();
    const a = mustItem(f.s, "GitHub token", "plain");
    const multi = mustItem(f.s, "QT", 'multi\nline "quoted" \\ back');
    const g = mustGroup(f.s, "Env", [a.id, multi.id]);

    let res = f.s.Copy(KindItem, a.id);
    if (!res.ok) {
      throw new Error(`Copy item: ${res.error}`);
    }
    expect(
      res.copy.text === "plain" && res.copy.lineCount === 1 && res.copy.containsSecret,
      `Copy item mismatch (lineCount=${res.copy.lineCount} secret=${res.copy.containsSecret})`,
    ).toBe(true);
    /* Copy only prepares the payload — the counter moves on MarkUsed,
       after the caller's clipboard write succeeded (never on intent). */
    let st = f.s.State();
    for (const it of st.data.items) {
      if (it.id === a.id) {
        expect(it.useCount === 0 && it.lastUsedAt === null, "Copy alone must not increment useCount or set lastUsedAt").toBe(true);
      }
    }
    const mu = f.s.MarkUsed(KindItem, a.id);
    if (!mu.ok) {
      throw new Error(`MarkUsed item: ${mu.error}`);
    }
    st = f.s.State();
    for (const it of st.data.items) {
      if (it.id === a.id) {
        expect(it.useCount === 1 && it.lastUsedAt !== null, "MarkUsed should increment useCount and set lastUsedAt").toBe(true);
      }
    }

    res = f.s.Copy(KindGroup, g.id);
    if (!res.ok) {
      throw new Error(`Copy group: ${res.error}`);
    }
    const want = 'GITHUB_TOKEN=plain\nQT="multi\\nline \\"quoted\\" \\\\ back"';
    expect(res.copy.text, `group copy mismatch (len ${res.copy.text.length} vs ${want.length})`).toBe(want);
    expect(res.copy.lineCount, `lineCount = ${res.copy.lineCount}, want 2`).toBe(2);
    const mug = f.s.MarkUsed(KindGroup, g.id);
    if (!mug.ok) {
      throw new Error(`MarkUsed group: ${mug.error}`);
    }
    st = f.s.State();
    for (const gr of st.data.groups) {
      if (gr.id === g.id) {
        expect(gr.useCount === 1 && gr.lastUsedAt !== null, "MarkUsed group should increment useCount and set lastUsedAt").toBe(true);
      }
    }
  });

  // TestMarkUsedEdgeCases pins MarkUsed's best-effort contract: missing or
  // deleted entries (a delete can race the clipboard write) are silent no-ops.
  it("TestMarkUsedEdgeCases", () => {
    const f = newFixture();
    const a = mustItem(f.s, "A", "v");

    let mu = f.s.MarkUsed(KindItem, "missing");
    if (!mu.ok) {
      throw new Error(`MarkUsed missing item must be a no-op, got ${mu.error}`);
    }
    mu = f.s.MarkUsed(KindGroup, "missing");
    if (!mu.ok) {
      throw new Error(`MarkUsed missing group must be a no-op, got ${mu.error}`);
    }

    const del = f.s.DeleteEntry(KindItem, a.id);
    if (!del.ok) {
      throw new Error(`DeleteEntry: ${del.error}`);
    }
    mu = f.s.MarkUsed(KindItem, a.id);
    if (!mu.ok) {
      throw new Error(`MarkUsed deleted item must be a no-op, got ${mu.error}`);
    }
    const st = f.s.State();
    for (const it of st.data.items) {
      if (it.id === a.id) {
        expect(it.useCount, "MarkUsed must not touch a deleted item's use stats").toBe(0);
      }
    }
  });

  /* ------------------------- import/export ------------------------- */

  it("TestFullBackupRoundTrip", () => {
    const f = newFixture();
    mustItem(f.s, "A", "value-a");
    const b = mustItem(f.s, "B", "value-b");
    mustGroup(f.s, "G", [b.id]);
    const backup = ExportBackupString(f.s);

    // Replace mode on a fresh dir.
    const dir2 = tempDir();
    const opened = New(dir2, "1.0.0", nodePersistPort());
    if (!opened.ok) {
      throw new Error(`New: ${opened.error}`);
    }
    const s2 = opened.store;
    const p = ImportBackupPreview(s2, backup);
    if (!p.valid) {
      throw new Error("preview says invalid");
    }
    let imp = ImportBackup(s2, "replace", backup);
    if (!imp.ok) {
      throw new Error(`ImportBackup replace: ${imp.error}`);
    }
    expect(imp.summary.added, `replace summary added = ${imp.summary.added}, want 3`).toBe(3);
    const st = s2.State();
    expect(st.data.items.length === 2 && st.data.groups.length === 1, "replace lost entries").toBe(true);
    // Byte-identical re-export (modulo appVersion).
    const backup2 = ExportBackupString(s2);
    expect(stripAppVersion(backup), "full backup round-trip is not byte-identical").toBe(stripAppVersion(backup2));

    // Merge with identical data: everything skipped.
    imp = ImportBackup(s2, "merge", backup);
    if (!imp.ok) {
      throw new Error(`ImportBackup merge: ${imp.error}`);
    }
    expect(
      imp.summary.skipped === 3 && imp.summary.added === 0 && imp.summary.updated === 0,
      `merge summary = ${JSON.stringify(imp.summary)}, want skipped 3`,
    ).toBe(true);
  });

  it("TestImportFilesPreviewAndApply", () => {
    const f = newFixture();
    mustItem(f.s, "GitHub token", "existing");

    const md = "---\ntype: item\nname: GitHub token\nkey: GITHUB_TOKEN\ncategory: Credentials\ntags: [github]\nsecret: true\n---\nnewvalue";
    const txt = "ALPHA=1\nBETA=two";
    const files: ImportedFile[] = [
      { name: "github-token.md", content: md },
      { name: "env.txt", content: txt },
    ];

    const preview = ImportFilesPreview(f.s, files);
    if (preview.parsedCount !== 2) {
      throw new Error(`parsedCount = ${preview.parsedCount}, want 2`);
    }
    if (preview.conflicts.length !== 1 || preview.conflicts[0]!.reason !== "name") {
      throw new Error(`conflicts = ${JSON.stringify(preview.conflicts)}`);
    }

    // keepBoth → no reuse, everything imports (md item + 2 txt members +
    // the txt group itself).
    let imp = ImportFilesApply(f.s, files, { choice: "keepBoth", applyAll: false, perFile: [] });
    if (!imp.ok) {
      throw new Error(`ImportFilesApply keepBoth: ${imp.error}`);
    }
    expect(imp.summary.added, `keepBoth summary = ${JSON.stringify(imp.summary)}`).toBe(4);

    // reuse on an identical .txt → group merges into existing, members skipped.
    const dir = tempDir();
    const opened = New(dir, "1.0.0", nodePersistPort());
    if (!opened.ok) {
      throw new Error(`New: ${opened.error}`);
    }
    const s2 = opened.store;
    imp = ImportFilesApply(s2, files, { choice: "reuse", applyAll: false, perFile: [] });
    if (!imp.ok) {
      throw new Error(`ImportFilesApply reuse: ${imp.error}`);
    }
    const st = s2.State();
    const groups = st.data.groups;
    expect(
      groups.length === 1 && groups[0]!.name === "env" && groups[0]!.itemIds.length === 2,
      `txt should import as group env with 2 members; summary=${JSON.stringify(imp.summary)}`,
    ).toBe(true);
  });

  it("TestImportRejectsNewerBackup", () => {
    const f = newFixture();
    mustItem(f.s, "A", "1");
    const vault = ExportBackupString(f.s);
    const v = JSON.parse(vault) as Record<string, unknown>;
    v["schemaVersion"] = 2;
    const b = JSON.stringify(v);
    expect(ImportBackup(f.s, "merge", b).ok, "newer backup must be rejected").toBe(false);
  });

  it("TestSettingsPatch", () => {
    const f = newFixture();
    const gi = 42;
    let r = f.s.UpdateSettings({ glassIntensity: gi, shortcut: "Ctrl+Alt+K" });
    if (!r.ok) {
      throw new Error(`UpdateSettings: ${r.error}`);
    }
    let st = f.s.State();
    expect(st.data.settings.glassIntensity === 42 && st.data.settings.shortcut === "Ctrl+Alt+K", "settings patch did not apply").toBe(true);
    // Bounds round-trip.
    const mb: ManagerBounds = { x: 10, y: 20, w: 1000, h: 680 };
    r = f.s.UpdateSettings({ managerBounds: mb, managerBoundsSet: true });
    if (!r.ok) {
      throw new Error(`UpdateSettings bounds: ${r.error}`);
    }
    st = f.s.State();
    expect(st.data.settings.managerBounds !== null && st.data.settings.managerBounds.w === 1000, "managerBounds did not round-trip").toBe(true);
  });

  it("TestDuplicateItem", () => {
    const f = newFixture();
    const a = mustItem(f.s, "Orig", "v");
    const r = f.s.DuplicateItem(a.id);
    if (!r.ok) {
      throw new Error(`DuplicateItem: ${r.error}`);
    }
    expect(r.item.name === "Orig (copy)" && r.item.id !== a.id, "duplicate mismatch").toBe(true);
  });

  // TestUndoRingIsCapped: every delete kept a full item snapshot (value
  // included) in RAM for the whole app lifetime. The ring is capped at 50
  // newest records; undo still works for the newest and reports "Nothing to
  // undo" for evicted tokens.
  it("TestUndoRingIsCapped", () => {
    const dir = tempDir();
    const opened = newWithClock(dir, "test", () => new Date(Date.UTC(2025, 0, 1, 10, 0, 0)));
    if (!opened.ok) {
      throw new Error(opened.error);
    }
    const st = opened.store;

    let firstToken = "";
    for (let i = 0; i < maxUndoRecords + 10; i++) {
      const item = st.CreateItem({ name: `item ${i}`, value: `value ${i}` });
      if (!item.ok) {
        throw new Error(item.error);
      }
      const token = st.DeleteEntry(KindItem, item.item.id);
      if (!token.ok) {
        throw new Error(token.error);
      }
      if (i === 0) {
        firstToken = token.token;
      }
    }

    const ringSize = st.undoRing.size;
    if (ringSize > maxUndoRecords) {
      throw new Error(`undo ring holds ${ringSize} records, want at most ${maxUndoRecords}`);
    }

    // The oldest token was evicted — undoing it must fail cleanly.
    expect(st.UndoDelete(firstToken).ok, "evicted undo token must not restore").toBe(false);
    // A fresh delete (the newest) must still undo perfectly.
    const items = st.State().data.items;
    const newest = items[items.length - 1]!;
    const tok = st.DeleteEntry(KindItem, newest.id);
    if (!tok.ok) {
      throw new Error(tok.error);
    }
    const undo = st.UndoDelete(tok.token);
    if (!undo.ok) {
      throw new Error(`undo of the newest delete failed: ${undo.error}`);
    }
    const value = st.ItemValue(newest.id);
    if (!value.ok) {
      throw new Error(`restored item is missing: ${value.error}`);
    }
  });

  // TestVersionBumpsOnEveryStateChange pins the memoization invalidation
  // contract for service.stateMap: every path that can change a State()
  // snapshot must bump the store version — persisted writes, notice clears,
  // reopens — while pure reads never do.
  it("TestVersionBumpsOnEveryStateChange", () => {
    const f = newFixture();

    const v0 = f.s.Version();
    mustItem(f.s, "A", "v"); // create → save → bump
    expect(f.s.Version() > v0, "a persisted create must bump the version").toBe(true);

    const v1 = f.s.Version();
    f.s.ClearRecoveredNotice(); // in-memory snapshot change → bump
    expect(f.s.Version() > v1, "ClearRecoveredNotice must bump the version").toBe(true);

    const v2 = f.s.Version();
    const ro = f.s.Reopen(); // re-read from disk → bump
    if (!ro.ok) {
      throw new Error(`Reopen: ${ro.error}`);
    }
    expect(f.s.Version() > v2, "Reopen must bump the version").toBe(true);

    const v3 = f.s.Version();
    f.s.State();
    f.s.ListBackups();
    f.s.ReadOnly();
    expect(f.s.Version() === v3, "pure reads must not bump the version").toBe(true);
  });

  /* ── Hierarchical categories (v1.4.0, DECISIONS.md §41) ─────────────── */

  it("TestCreateCategoryNested", () => {
    const f = newFixture();
    const projectsR = f.s.CreateCategory("Projects", null);
    if (!projectsR.ok) {
      throw new Error(`CreateCategory top: ${projectsR.error}`);
    }
    const projects = projectsR.category;
    const leafR = f.s.CreateCategory("Hibana", projects.id);
    if (!leafR.ok) {
      throw new Error(`CreateCategory nested: ${leafR.error}`);
    }
    const leaf = leafR.category;
    const p = parentOf(f.s, leaf.id);
    expect(p !== undefined && p === projects.id, `nested category should point at its parent, got ${p}`).toBe(true);
    // Empty-string parent is the JSON "absent" form — must behave as top level.
    const topR = f.s.CreateCategory("Lonely", "");
    if (!topR.ok) {
      throw new Error(`CreateCategory empty parent: ${topR.error}`);
    }
    expect(parentOf(f.s, topR.category.id), "empty parent should mean top level").toBeUndefined();
    // Unknown parent is refused loudly.
    expect(f.s.CreateCategory("Ghost", "no-such-id").ok, "unknown parent must be rejected").toBe(false);
  });

  it("TestSetCategoryPinned", () => {
    const f = newFixture();
    const promptsR = f.s.CreateCategory("Prompts", null);
    if (!promptsR.ok) {
      throw new Error(`CreateCategory: ${promptsR.error}`);
    }
    const prompts = promptsR.category;
    const plainR = f.s.CreateCategory("Notes", null);
    if (!plainR.ok) {
      throw new Error(`CreateCategory: ${plainR.error}`);
    }
    const plain = plainR.category;
    let r = f.s.SetCategoryPinned(prompts.id, true);
    if (!r.ok) {
      throw new Error(`SetCategoryPinned: ${r.error}`);
    }

    // On disk the flag is omitempty (v1.11.0 §51): the pinned folder carries
    // it, the unpinned one writes no key at all — vaults from older versions
    // stay byte-identical, and older builds ignore the unknown key.
    const onDisk = JSON.parse(readDataFile(f.dir)) as { categories: Array<{ id: string; pinned?: boolean }> };
    const byID: Record<string, boolean | undefined> = {};
    for (const c of onDisk.categories) {
      byID[c.id] = c.pinned;
    }
    expect(byID[prompts.id], `pinned category should carry pinned:true on disk, got ${byID[prompts.id]}`).toBe(true);
    expect(byID[plain.id], "unpinned category must omit the key entirely").toBeUndefined();

    // Pin + unpin round-trips through a reopen.
    r = f.s.SetCategoryPinned(plain.id, true);
    if (!r.ok) {
      throw new Error(`SetCategoryPinned plain: ${r.error}`);
    }
    r = f.s.SetCategoryPinned(plain.id, false);
    if (!r.ok) {
      throw new Error(`SetCategoryPinned unpin: ${r.error}`);
    }
    f.s.Close();
    const reopened = New(f.dir, "1.0.0", nodePersistPort());
    if (!reopened.ok) {
      throw new Error(`reopen: ${reopened.error}`);
    }
    const s2 = reopened.store;
    const st = s2.State();
    let pinned = 0;
    for (const c of st.data.categories) {
      if (c.pinned) {
        pinned++;
        expect(c.id, `wrong category survived pinned: ${c.id}`).toBe(prompts.id);
      }
    }
    expect(pinned, `reopen should keep exactly the pinned folder, got ${pinned}`).toBe(1);

    // Unknown ids are refused loudly.
    expect(s2.SetCategoryPinned("no-such-id", true).ok, "unknown category id must be rejected").toBe(false);
    s2.Close();

    // A newer-version file (read-only) refuses the mutation untouched.
    const before = readDataFile(f.dir);
    const v = JSON.parse(before) as Record<string, unknown>;
    v["schemaVersion"] = 99;
    const b = JSON.stringify(v);
    writeDataFile(f.dir, b);
    const reopened3 = New(f.dir, "1.0.0", nodePersistPort());
    if (!reopened3.ok) {
      throw new Error(`reopen read-only: ${reopened3.error}`);
    }
    expect(reopened3.store.SetCategoryPinned(prompts.id, false).ok, "read-only store must refuse SetCategoryPinned").toBe(false);
    reopened3.store.Close();
  });

  it("TestSetCategoryParent", () => {
    const f = newFixture();
    const aR = f.s.CreateCategory("A", null);
    if (!aR.ok) {
      throw new Error(aR.error);
    }
    const a = aR.category;
    const bR = f.s.CreateCategory("B", a.id);
    if (!bR.ok) {
      throw new Error(bR.error);
    }
    const b = bR.category;
    const cR = f.s.CreateCategory("C", b.id);
    if (!cR.ok) {
      throw new Error(cR.error);
    }
    const c = cR.category;

    let r = f.s.SetCategoryParent(c.id, null);
    if (!r.ok) {
      throw new Error(`move to top: ${r.error}`);
    }
    expect(parentOf(f.s, c.id), "C should now be top level").toBeUndefined();
    r = f.s.SetCategoryParent(c.id, a.id);
    if (!r.ok) {
      throw new Error(`move under A: ${r.error}`);
    }
    const p = parentOf(f.s, c.id);
    expect(p !== undefined && p === a.id, "C should be under A").toBe(true);

    expect(f.s.SetCategoryParent(a.id, a.id).ok, "self-parent must be rejected").toBe(false);
    expect(f.s.SetCategoryParent(a.id, c.id).ok, "moving A under its own descendant C must be rejected").toBe(false);
    expect(f.s.SetCategoryParent(a.id, "no-such-id").ok, "unknown parent must be rejected").toBe(false);
    expect(f.s.SetCategoryParent("no-such-id", null).ok, "unknown category must be rejected").toBe(false);

    // Depth cap: build a MaxCategoryDepth chain under A, then verify both
    // creation and re-parenting refuse to go one level deeper.
    let deep = a.id;
    for (let i = 1; i < MaxCategoryDepth; i++) {
      const next = f.s.CreateCategory(`d${i}`, deep);
      if (!next.ok) {
        throw new Error(`chain build at ${i}: ${next.error}`);
      }
      deep = next.category.id; // ends at depth MaxCategoryDepth
    }
    expect(f.s.CreateCategory("over", deep).ok, "creating beyond the depth cap must be rejected").toBe(false);
    // c is a leaf under A; moving it under deep (depth 8) would make it 9.
    expect(f.s.SetCategoryParent(c.id, deep).ok, "re-parenting beyond the depth cap must be rejected").toBe(false);
    // Moving under the grandparent-ish level that still fits is allowed:
    // climb from deep until depth(parent)+1 <= cap-… find depth-7 ancestor.
    let fit = deep;
    while (categoryDepth(f.s, fit) > MaxCategoryDepth - 1) {
      fit = parentOf(f.s, fit)!;
    }
    r = f.s.SetCategoryParent(c.id, fit);
    if (!r.ok) {
      throw new Error(`move to depth ${categoryDepth(f.s, fit) + 1} should be allowed: ${r.error}`);
    }
  });

  it("TestCreateCategoryDepthCap", () => {
    const f = newFixture();
    const rootR = f.s.CreateCategory("root", null);
    if (!rootR.ok) {
      throw new Error(rootR.error);
    }
    let parent = rootR.category;
    for (let i = 1; i < MaxCategoryDepth; i++) {
      const next = f.s.CreateCategory(`lvl${i}`, parent.id);
      if (!next.ok) {
        throw new Error(`depth ${i} should be fine: ${next.error}`);
      }
      parent = next.category;
    }
    expect(f.s.CreateCategory("too deep", parent.id).ok, `creating beyond depth ${MaxCategoryDepth} must be rejected`).toBe(false);
  });

  it("TestDeleteCategoryPromotesChildren", () => {
    const f = newFixture();
    const topR = f.s.CreateCategory("Projects", null);
    if (!topR.ok) {
      throw new Error(topR.error);
    }
    const top = topR.category;
    const midR = f.s.CreateCategory("Client work", top.id);
    if (!midR.ok) {
      throw new Error(midR.error);
    }
    const mid = midR.category;
    const leafR = f.s.CreateCategory("Hibana", mid.id);
    if (!leafR.ok) {
      throw new Error(leafR.error);
    }
    const leaf = leafR.category;

    mustItem(f.s, "i-top", "v");
    const it = mustItem(f.s, "i-leaf", "v");
    const up = f.s.UpdateItem(it.id, { categoryId: leaf.id });
    if (!up.ok) {
      throw new Error(`UpdateItem: ${up.error}`);
    }

    // Delete the MIDDLE category: its child lifts to top's level; the item in
    // the deleted category becomes uncategorized; nothing else is deleted.
    const del = f.s.DeleteCategory(mid.id);
    if (!del.ok) {
      throw new Error(`DeleteCategory: ${del.error}`);
    }
    const p = parentOf(f.s, leaf.id);
    expect(p !== undefined && p === top.id, "orphaned child should lift to the deleted category's parent").toBe(true);
    let st = f.s.State();
    const ids = new Set(st.data.categories.map((cc) => cc.id));
    expect(ids.has(top.id) && ids.has(leaf.id), "delete must not cascade to other categories").toBe(true);
    expect(ids.has(mid.id), "deleted category must be gone").toBe(false);
    for (const i of st.data.items) {
      if (i.id === it.id) {
        // The item lives in the LEAF, which survived the mid-level delete
        // (promoted, not removed) — so it must still be categorized there.
        expect(i.categoryId === leaf.id, "items in a surviving (promoted) subcategory must keep their category").toBe(true);
      }
    }

    // Deleting a TOP category sends its grandchildren to the top level.
    const delTop = f.s.DeleteCategory(top.id);
    if (!delTop.ok) {
      throw new Error(`DeleteCategory top: ${delTop.error}`);
    }
    expect(parentOf(f.s, leaf.id), "children of a deleted top category become top level").toBeUndefined();

    // Deleting the LEAF itself uncategorizes only its own items.
    const delLeaf = f.s.DeleteCategory(leaf.id);
    if (!delLeaf.ok) {
      throw new Error(`DeleteCategory leaf: ${delLeaf.error}`);
    }
    st = f.s.State();
    for (const i of st.data.items) {
      if (i.id === it.id) {
        expect(i.categoryId, "items of the deleted category become uncategorized").toBeNull();
      }
    }
  });

  // UX Round 15 (§157, the desktop's j.png delete rule mirror): the
  // category delete joins the undo ring — the folder restores EXACTLY
  // (itself, its re-parented children, its unfiled entries), the
  // desktop's own restore-exactly contract pinned the same way its
  // ux-round15 Go test pins it.
  it("TestDeleteCategoryUndoRestoresExactly", () => {
    const f = newFixture();
    const topR = f.s.CreateCategory("Projects", null);
    if (!topR.ok) {
      throw new Error(topR.error);
    }
    const top = topR.category;
    const victimR = f.s.CreateCategory("Client work", top.id);
    if (!victimR.ok) {
      throw new Error(victimR.error);
    }
    const victim = victimR.category;
    const subR = f.s.CreateCategory("Hibana", victim.id);
    if (!subR.ok) {
      throw new Error(subR.error);
    }
    const sub = subR.category;

    const it = mustItem(f.s, "i-in-victim", "v");
    const upIt = f.s.UpdateItem(it.id, { categoryId: victim.id });
    if (!upIt.ok) {
      throw new Error(`UpdateItem: ${upIt.error}`);
    }
    const g = mustGroup(f.s, "G", []);
    const upG = f.s.UpdateGroup(g.id, { categoryId: victim.id });
    if (!upG.ok) {
      throw new Error(`UpdateGroup: ${upG.error}`);
    }

    const del = f.s.DeleteCategory(victim.id);
    if (!del.ok) {
      throw new Error(`DeleteCategory: ${del.error}`);
    }
    const token = del.token;
    let st = f.s.State();
    expect(st.data.categories.some((c) => c.id === victim.id), "deleted folder must be gone").toBe(false);
    expect(parentOf(f.s, sub.id), "the subfolder lifts to the victim's parent").toBe(top.id);
    for (const i of st.data.items) {
      if (i.id === it.id) {
        expect(i.categoryId, "the victim's items become unfiled").toBeNull();
      }
    }
    for (const gg of st.data.groups) {
      if (gg.id === g.id) {
        expect(gg.categoryId, "the victim's groups become unfiled").toBeNull();
      }
    }

    // Undo restores exactly: the folder, the re-parented child, the
    // unfiled item AND group all come back to their original homes.
    const undo = f.s.UndoDelete(token);
    if (!undo.ok) {
      throw new Error(`UndoDelete: ${undo.error}`);
    }
    st = f.s.State();
    expect(st.data.categories.some((c) => c.id === victim.id), "undo restores the folder itself").toBe(true);
    expect(parentOf(f.s, sub.id), "undo re-files the re-parented child under the restored folder").toBe(victim.id);
    for (const i of st.data.items) {
      if (i.id === it.id) {
        expect(i.categoryId, "undo re-files the unfiled item").toBe(victim.id);
      }
    }
    for (const gg of st.data.groups) {
      if (gg.id === g.id) {
        expect(gg.categoryId, "undo re-files the unfiled group").toBe(victim.id);
      }
    }

    // A deleted-again entry is skipped (its own trash rules own it): the
    // folder's unfiled entry going to trash between delete and undo does
    // not resurrect it INTO the folder.
    const del2 = f.s.DeleteCategory(victim.id);
    if (!del2.ok) {
      throw new Error(`DeleteCategory 2: ${del2.error}`);
    }
    const softDel = f.s.DeleteEntry(KindItem, it.id);
    if (!softDel.ok) {
      throw new Error(`DeleteEntry: ${softDel.error}`);
    }
    const undo2 = f.s.UndoDelete(del2.token);
    if (!undo2.ok) {
      throw new Error(`UndoDelete 2: ${undo2.error}`);
    }
    st = f.s.State();
    for (const i of st.data.items) {
      if (i.id === it.id) {
        expect(i.deletedAt !== null, "a trashed entry is not resurrected by the folder's undo").toBe(true);
      }
    }
  });

  it("TestNormalizeCategoryTreeSanitization", () => {
    // Dangling parent, self-parent, and a 2-cycle all drop to top level.
    const raw: Record<string, unknown> = {
      schemaVersion: 1,
      categories: [
        { id: "a", name: "A", sortOrder: 0 },
        { id: "b", name: "B", sortOrder: 1, parentId: "ghost" },
        { id: "c", name: "C", sortOrder: 2, parentId: "c" },
        { id: "d", name: "D", sortOrder: 3, parentId: "e" },
        { id: "e", name: "E", sortOrder: 4, parentId: "d" },
        { id: "f", name: "F", sortOrder: 5, parentId: "a" },
      ],
      items: [],
      groups: [],
    };
    const [v, ok] = NormalizeVault(raw, "1.4.0", "2025-01-01T00:00:00.000Z", NewUUID);
    if (!ok) {
      throw new Error("NormalizeVault: expected ok");
    }
    for (const c of v.categories) {
      switch (c.id) {
        case "b":
        case "c":
        case "d":
        case "e":
          expect(c.parentId, `${c.id}: broken parent should be cleared`).toBeUndefined();
          break;
        case "f":
          expect(c.parentId, "f: healthy parent must survive").toBe("a");
          break;
      }
    }
  });

  it("TestNormalizeCategoryDepthLift", () => {
    // A hand-written 12-deep chain must be lifted to at most MaxCategoryDepth.
    const cats: Array<Record<string, unknown>> = [{ id: "n0", name: "n0", sortOrder: 0 }];
    for (let i = 1; i <= 12; i++) {
      cats.push({ id: `n${i}`, name: `n${i}`, sortOrder: i, parentId: `n${i - 1}` });
    }
    const raw: Record<string, unknown> = {
      schemaVersion: 1,
      categories: cats,
      items: [],
      groups: [],
    };
    const [v, ok] = NormalizeVault(raw, "1.4.0", "2025-01-01T00:00:00.000Z", NewUUID);
    if (!ok) {
      throw new Error("NormalizeVault: expected ok");
    }
    const byID = new Map(v.categories.map((c) => [c.id, c] as const));
    const depth = (id: string): number => {
      let d = 1;
      let cur = byID.get(id);
      while (cur !== undefined && cur.parentId != null) {
        cur = byID.get(cur.parentId);
        d++;
      }
      return d;
    };
    for (const c of v.categories) {
      expect(depth(c.id) <= MaxCategoryDepth, `${c.id} ends up at depth ${depth(c.id)} (cap ${MaxCategoryDepth})`).toBe(true);
    }
    // The chain order itself must survive (each node still has a parent).
    expect(byID.get("n12")!.parentId, "deep nodes must be lifted, not detached to top level").toBeDefined();
  });

  /* ── v1.4.1: deletions stick (DECISIONS.md §42) ─────────────────────── */

  it("TestDeletedEntriesStayDeleted", () => {
    const f = newFixture();
    const a = mustItem(f.s, "Ghost key", "v");
    const del = f.s.DeleteEntry(KindItem, a.id);
    if (!del.ok) {
      throw new Error(`DeleteEntry: ${del.error}`);
    }

    // The reported mechanism: the file gets rewritten with the entry live.
    resurrectEntry(f.dir, a.id);
    f.s.Close();
    const reopened = New(f.dir, "1.0.0", nodePersistPort());
    if (!reopened.ok) {
      throw new Error(`reopen: ${reopened.error}`);
    }
    const s2 = reopened.store;
    const st = s2.State();
    if (!isDeleted(st, KindItem, a.id)) {
      throw new Error("a deleted entry that reappeared in the file must be moved back to the Trash (v1.4.1 tombstones)");
    }
    if (st.recoveredNotice === null) {
      throw new Error("the re-applied deletions must be explained by a banner");
    }
    // And the correction must be persisted, not just in-memory.
    const onDisk = JSON.parse(readDataFile(f.dir)) as Record<string, unknown>;
    const items = onDisk["items"];
    if (!Array.isArray(items)) {
      throw new Error("disk parse: items missing");
    }
    for (const e of items) {
      if (typeof e === "object" && e !== null && (e as Record<string, unknown>)["id"] === a.id) {
        expect((e as Record<string, unknown>)["deletedAt"], "the resurrected entry must be re-deleted ON DISK").not.toBeNull();
      }
    }
  });

  it("TestTombstoneClearedByRestoreEntry", () => {
    const f = newFixture();
    const a = mustItem(f.s, "Keep me", "v");
    const del = f.s.DeleteEntry(KindItem, a.id);
    if (!del.ok) {
      throw new Error(`DeleteEntry: ${del.error}`);
    }
    const restore = f.s.RestoreEntry(KindItem, a.id);
    if (!restore.ok) {
      throw new Error(`RestoreEntry: ${restore.error}`);
    }
    // Even if an old copy later resurrects the file entry, the user's
    // explicit restore must win: no tombstone is left to fight it.
    resurrectEntry(f.dir, a.id);
    f.s.Close();
    const reopened = New(f.dir, "1.0.0", nodePersistPort());
    if (!reopened.ok) {
      throw new Error(`reopen: ${reopened.error}`);
    }
    expect(isDeleted(reopened.store.State(), KindItem, a.id), "an intentionally restored entry must stay live").toBe(false);
  });

  it("TestTombstoneClearedByUndo", () => {
    const f = newFixture();
    const a = mustItem(f.s, "Undo me", "v");
    const del = f.s.DeleteEntry(KindItem, a.id);
    if (!del.ok) {
      throw new Error(`DeleteEntry: ${del.error}`);
    }
    const undo = f.s.UndoDelete(del.token);
    if (!undo.ok) {
      throw new Error(`UndoDelete: ${undo.error}`);
    }
    resurrectEntry(f.dir, a.id);
    f.s.Close();
    const reopened = New(f.dir, "1.0.0", nodePersistPort());
    if (!reopened.ok) {
      throw new Error(`reopen: ${reopened.error}`);
    }
    expect(isDeleted(reopened.store.State(), KindItem, a.id), "an undone delete must stay live").toBe(false);
  });

  it("TestEmptyTrashKeepsTombstones", () => {
    const f = newFixture();
    const a = mustItem(f.s, "Gone for good", "v");
    const del = f.s.DeleteEntry(KindItem, a.id);
    if (!del.ok) {
      throw new Error(`DeleteEntry: ${del.error}`);
    }
    // Snapshot while the entry is still in the file (in Trash) — the state a
    // stale copy of the app would still hold in memory.
    const stale = liveifyEntry(readDataFile(f.dir), a.id);
    const empty = f.s.EmptyTrash();
    if (!empty.ok) {
      throw new Error(`EmptyTrash: ${empty.error}`);
    }
    // The stale copy rewrites its older snapshot, entry live.
    writeDataFile(f.dir, stale);
    f.s.Close();
    const reopened = New(f.dir, "1.0.0", nodePersistPort());
    if (!reopened.ok) {
      throw new Error(`reopen: ${reopened.error}`);
    }
    expect(isDeleted(reopened.store.State(), KindItem, a.id), "an emptied-trash entry that reappears must be re-deleted").toBe(true);
  });

  it("TestRestoreBackupClearsTombstones", () => {
    const f = newFixture();
    const a = mustItem(f.s, "Before backup", "v");
    f.advance(24 * timeHour);
    mustItem(f.s, "Triggers daily backup", "v"); // backup contains a live
    const backups = f.s.ListBackups();
    if (backups.length === 0) {
      throw new Error("expected a daily backup");
    }
    const name = backups[backups.length - 1]!.name; // newest

    const del = f.s.DeleteEntry(KindItem, a.id);
    if (!del.ok) {
      throw new Error(`DeleteEntry: ${del.error}`);
    }
    const restore = f.s.RestoreBackup(name);
    if (!restore.ok) {
      throw new Error(`RestoreBackup: ${restore.error}`);
    }
    // The user explicitly chose the past state: the restored entry must be
    // live now AND stay live across reloads (tombstones were cleared).
    f.s.Close();
    const reopened = New(f.dir, "1.0.0", nodePersistPort());
    if (!reopened.ok) {
      throw new Error(`reopen: ${reopened.error}`);
    }
    expect(isDeleted(reopened.store.State(), KindItem, a.id), "RestoreBackup is an explicit user choice — the entry must stay live").toBe(false);
  });

  it("TestDataFolderLockExclusive", () => {
    const dir = tempDir();
    const first = New(dir, "1.0.0", nodePersistPort());
    if (!first.ok) {
      throw new Error(`first New: ${first.error}`);
    }
    // Mobile deviation 4-D5: there is no clavis.lock — the OS app model is
    // single-instance — so a second store on the same data folder must
    // SUCCEED (the desktop refuses with its "already running" error), and
    // New must never create the lock file.
    const second = New(dir, "1.0.0", nodePersistPort());
    expect(second.ok, "a second New on the same data folder must succeed (4-D5: no lock file)").toBe(true);
    expect(fs.existsSync(path.join(dir, "clavis.lock")), "New must never create clavis.lock (4-D5)").toBe(false);
    first.store.Close();
    if (second.ok) {
      second.store.Close();
    }
    const third = New(dir, "1.0.0", nodePersistPort());
    if (!third.ok) {
      throw new Error(`New after Close: ${third.error}`);
    }
    third.store.Close();
    expect(fs.existsSync(path.join(dir, "clavis.lock")), "Close must not create clavis.lock either (4-D5)").toBe(false);
  });

  it("TestTmpFilesUniqueAndSwept", () => {
    const dir = tempDir();
    const opened = New(dir, "1.0.0", nodePersistPort());
    if (!opened.ok) {
      throw new Error(`New: ${opened.error}`);
    }
    const s = opened.store;
    mustItem(s, "A", "1");
    mustItem(s, "B", "2");
    // No plain shared tmp file may linger after writes.
    expect(fs.existsSync(path.join(dir, "clavis-data.json.tmp")), "writes must not leave a shared clavis-data.json.tmp behind").toBe(false);
    // A dead writer's tmp file is garbage and must be swept on next open.
    const stale = path.join(dir, "clavis-data.json.tmp-999-1");
    fs.writeFileSync(stale, "garbage");
    s.Close();
    const reopened = New(dir, "1.0.0", nodePersistPort());
    if (!reopened.ok) {
      throw new Error(`New after sweep: ${reopened.error}`);
    }
    expect(fs.existsSync(stale), "a leftover tmp file from a dead writer must be swept on open").toBe(false);
    reopened.store.Close();
  });

  /* ── v1.6.0: tombstones are final (DECISIONS.md §46) ────────────────── */

  // Delete forever is FINAL: even a backup that still carries the entry (or a
  // stale file rewrite) can never bring it back live.
  it("TestPurgeEntryIsFinalAgainstImports", () => {
    const f = newFixture();
    const a = mustItem(f.s, "GitHub token", "v");
    const backup = ExportBackupString(f.s);
    const del = f.s.DeleteEntry(KindItem, a.id);
    if (!del.ok) {
      throw new Error(`DeleteEntry: ${del.error}`);
    }
    const purge = f.s.PurgeEntry(KindItem, a.id);
    if (!purge.ok) {
      throw new Error(`PurgeEntry: ${purge.error}`);
    }

    // The old backup still carries the entry live — importing it back must
    // NOT resurrect it into the live list.
    const imp = ImportBackup(f.s, "replace", backup);
    if (!imp.ok) {
      throw new Error(`ImportBackup replace: ${imp.error}`);
    }
    const st = f.s.State();
    if (!isDeleted(st, KindItem, a.id)) {
      throw new Error("a purged entry that an import brings back must land in the Trash, never live");
    }
    if (st.recoveredNotice === null) {
      throw new Error("the correction must be explained by a banner");
    }
  });

  it("TestImportMergeEnforcesTombstones", () => {
    const f = newFixture();
    const a = mustItem(f.s, "Shared API key", "v");
    const backup = ExportBackupString(f.s);
    const del = f.s.DeleteEntry(KindItem, a.id);
    if (!del.ok) {
      throw new Error(`DeleteEntry: ${del.error}`);
    }
    const imp = ImportBackup(f.s, "merge", backup);
    if (!imp.ok) {
      throw new Error(`ImportBackup merge: ${imp.error}`);
    }
    expect(isDeleted(f.s.State(), KindItem, a.id), "merge import must not resurrect a deleted entry as live").toBe(true);
  });

  // A fragment (per-entry JSON export) is not an intentional un-delete either.
  it("TestFragmentImportEnforcesTombstones", () => {
    const f = newFixture();
    const a = mustItem(f.s, "Fragment key", "v");
    const frag = ExportEntryFragment(f.s, KindItem, a.id);
    if (!frag.ok) {
      throw new Error(`ExportEntryFragment: ${frag.error}`);
    }
    const del = f.s.DeleteEntry(KindItem, a.id);
    if (!del.ok) {
      throw new Error(`DeleteEntry: ${del.error}`);
    }
    const purge = f.s.PurgeEntry(KindItem, a.id);
    if (!purge.ok) {
      throw new Error(`PurgeEntry: ${purge.error}`);
    }
    const imp = ImportBackup(f.s, "merge", frag.target.body);
    if (!imp.ok) {
      throw new Error(`ImportBackup(fragment) merge: ${imp.error}`);
    }
    expect(isDeleted(f.s.State(), KindItem, a.id), "a fragment that carries a purged entry back must see it go to the Trash").toBe(true);
  });

  // Restoring a backup forgets tombstones ONLY for entries the backup itself
  // contains — older deletions (entries absent from the backup) keep their
  // tombstones and cannot sneak back live through a later resurrection.
  it("TestRestoreBackupKeepsAbsentTombstones", () => {
    const f = newFixture();
    const old = mustItem(f.s, "Deleted before backup", "v");
    const del = f.s.DeleteEntry(KindItem, old.id);
    if (!del.ok) {
      throw new Error(`DeleteEntry: ${del.error}`);
    }
    f.advance(24 * timeHour);
    const keep = mustItem(f.s, "Alive in backup", "v");
    const backup = ExportBackupString(f.s);
    // The backup contains: old (deleted, absent-from-live) + keep (live).
    const restore = f.s.RestoreBackup(writeTempBackup(f.dir, backup));
    if (!restore.ok) {
      throw new Error(`RestoreBackup: ${restore.error}`);
    }
    // The user chose this past state: "keep" is live, "old" follows the file.
    const st = f.s.State();
    if (isDeleted(st, KindItem, keep.id)) {
      throw new Error("an entry the backup holds live must stay live after restore");
    }
    // But the tombstone for "old" (deleted before the backup was taken) must
    // survive the restore, so a later file rewrite cannot resurrect it.
    resurrectEntry(f.dir, old.id);
    f.s.Close();
    const reopened = New(f.dir, "1.0.0", nodePersistPort());
    if (!reopened.ok) {
      throw new Error(`reopen: ${reopened.error}`);
    }
    expect(
      isDeleted(reopened.store.State(), KindItem, old.id),
      "a pre-backup deletion must stay deleted — the restore cleared only the backup's own tombstones",
    ).toBe(true);
  });

  // The 30-day trash purge now writes tombstones: a purged-by-age entry can
  // never come back live through an old backup or a stale file rewrite.
  it("TestAutoPurgeWritesTombstones", () => {
    const f = newFixture();
    const a = mustItem(f.s, "Auto-purged", "v");
    const backup = ExportBackupString(f.s);
    const del = f.s.DeleteEntry(KindItem, a.id);
    if (!del.ok) {
      throw new Error(`DeleteEntry: ${del.error}`);
    }
    // Backdate the deletion 40 days in the file (the reopen below runs on the
    // real clock, so the fixture's advanced clock would never be seen).
    const old = new Date(Date.now() - 40 * 24 * timeHour).toISOString();
    backdateDeletedAt(f.dir, a.id, old);
    f.s.Close();
    const reopened = New(f.dir, "1.0.0", nodePersistPort());
    if (!reopened.ok) {
      throw new Error(`reopen: ${reopened.error}`);
    }
    const s2 = reopened.store;
    const st = s2.State();
    for (const it of st.data.items) {
      expect(it.id !== a.id, "the 40-day-old trash entry must have been purged on load").toBe(true);
    }
    // The old backup still carries it live — importing must not resurrect it.
    const imp = ImportBackup(s2, "merge", backup);
    if (!imp.ok) {
      throw new Error(`ImportBackup merge: ${imp.error}`);
    }
    expect(isDeleted(s2.State(), KindItem, a.id), "an auto-purged entry that an import brings back must land in the Trash").toBe(true);
  });

  /* ── v1.6.0: tolerant group paste (DECISIONS.md §45) ────────────────── */

  // The user-reported bug: pasting colon-style / markdown / spaced credential
  // lines into the new-group form silently produced an EMPTY group. The store
  // parser is now tolerant — all common formats become member items.
  it("TestCreateGroupFromEnvTolerantPaste", () => {
    const f = newFixture();
    const text =
      "# my project\n" +
      "GitHub token: ghp_abc123\n" +
      "- DATABASE_URL = postgres://localhost/app\n" +
      "3. OpenAI key: sk-xyz\n" +
      "not a credential\n";
    const r = f.s.CreateGroupFromEnv({ name: "Hibana" }, text);
    if (!r.ok) {
      throw new Error(`CreateGroupFromEnv: ${r.error}`);
    }
    const st = f.s.State();
    const group = st.data.groups.find((g) => g.id === r.group.id);
    if (group === undefined) {
      throw new Error("group missing from state");
    }
    if (group.itemIds.length !== 3) {
      throw new Error(`group members = ${group.itemIds.length}, want 3 (comment + prose skipped)`);
    }
    const want: Array<{ name: string; key: string }> = [
      { name: "GitHub token", key: "GITHUB_TOKEN" },
      { name: "DATABASE_URL", key: "DATABASE_URL" },
      { name: "OpenAI key", key: "OPENAI_KEY" },
    ];
    for (let i = 0; i < want.length; i++) {
      const w = want[i]!;
      const it = st.data.items.find((x) => x.id === group!.itemIds[i]);
      if (it === undefined) {
        throw new Error(`member ${i} missing`);
      }
      expect(it.name === w.name && it.key === w.key, `member ${i} = {${it.name} ${it.key}}, want {${w.name} ${w.key}}`).toBe(true);
      expect(it.isSecret, `member ${i} must default to secret (never under-mask)`).toBe(true);
    }
  });

  // A paste with zero parsable credentials must fail loudly instead of
  // creating an empty group that silently throws the text away.
  it("TestCreateGroupFromEnvRejectsEmptyParse", () => {
    const f = newFixture();
    expect(
      f.s.CreateGroupFromEnv({ name: "Empty" }, "just some prose\nwith no credentials").ok,
      "a paste with no credentials must be rejected, not turned into an empty group",
    ).toBe(false);
    expect(f.s.State().data.groups.length, "no group should have been created").toBe(0);
  });

  /* ── v1.6.0: shared credentials (DECISIONS.md §44) ──────────────────── */

  it("TestSharedFlagRoundTrip", () => {
    const f = newFixture();
    const r = f.s.CreateItem({ name: "GitHub token", value: "ghp_x", isSecret: true, shared: true });
    if (!r.ok) {
      throw new Error(`CreateItem: ${r.error}`);
    }
    const a = r.item;
    let st = f.s.State();
    let got: Item | undefined;
    for (const it of st.data.items) {
      if (it.id === a.id) {
        got = it;
      }
    }
    if (got === undefined || !got.shared) {
      throw new Error("created shared item must carry shared=true in state");
    }
    // The flag is persisted (omitempty: true writes, false stays absent).
    if (!readDataFile(f.dir).includes('"shared": true')) {
      throw new Error("shared flag must be persisted to disk");
    }
    // Patch it off, then on again.
    let up = f.s.UpdateItem(a.id, { shared: false });
    if (!up.ok) {
      throw new Error(`UpdateItem off: ${up.error}`);
    }
    st = f.s.State();
    for (const it of st.data.items) {
      if (it.id === a.id) {
        expect(!it.shared, "shared=false patch must stick").toBe(true);
      }
    }
    if (readDataFile(f.dir).includes('"shared"')) {
      throw new Error("shared=false must be omitted (omitempty) so legacy vaults stay byte-identical");
    }
    up = f.s.UpdateItem(a.id, { shared: true });
    if (!up.ok) {
      throw new Error(`UpdateItem on: ${up.error}`);
    }
    st = f.s.State();
    for (const it of st.data.items) {
      if (it.id === a.id) {
        expect(it.shared, "shared=true patch must stick").toBe(true);
      }
    }
    // A vault file written without the key normalizes to shared=false.
    f.s.Close();
    const reopened = New(f.dir, "1.0.0", nodePersistPort());
    if (!reopened.ok) {
      throw new Error(`reopen: ${reopened.error}`);
    }
    st = reopened.store.State();
    for (const it of st.data.items) {
      if (it.id === a.id) {
        expect(it.shared, "shared flag must survive reload").toBe(true);
      }
    }
  });

  // Shared items are ordinary members: add the same shared item to several
  // groups and every group copies it with the same key.
  it("TestSharedItemAcrossGroups", () => {
    const f = newFixture();
    const r = f.s.CreateItem({ name: "GitHub token", value: "ghp_x", key: "GITHUB_TOKEN", shared: true });
    if (!r.ok) {
      throw new Error(`CreateItem: ${r.error}`);
    }
    const a = r.item;
    const g1 = f.s.CreateGroup({ name: "Repo A", itemIds: [a.id] });
    if (!g1.ok) {
      throw new Error(`CreateGroup A: ${g1.error}`);
    }
    const g2 = f.s.CreateGroup({ name: "Repo B", itemIds: [a.id] });
    if (!g2.ok) {
      throw new Error(`CreateGroup B: ${g2.error}`);
    }
    const st = f.s.State();
    let using = 0;
    for (const g of st.data.groups) {
      for (const id of g.itemIds) {
        if (id === a.id) {
          using++;
        }
      }
    }
    if (using !== 2) {
      throw new Error(`shared item used in ${using} groups, want 2`);
    }
  });

  /* ── v1.7.0: start from scratch (§47) ───────────────────────────────── */

  it("TestResetAllDataStartsFromScratch", () => {
    const f = newFixture();
    // A used vault: a shared item, a group, a user category, a trash entry
    // with its tombstone, live undo history — and daily backups on disk
    // (every mutation path saves through saveLocked, so the first change of
    // the day leaves a backup of the pre-change file).
    const a = mustItem(f.s, "GitHub token", "ghp_x");
    let r = f.s.UpdateItem(a.id, { shared: true });
    if (!r.ok) {
      throw new Error(`UpdateItem: ${r.error}`);
    }
    r = f.s.CreateGroup({ name: "Hibana", itemIds: [a.id] });
    if (!r.ok) {
      throw new Error(`CreateGroup: ${r.error}`);
    }
    r = f.s.CreateCategory("Projects", null);
    if (!r.ok) {
      throw new Error(`CreateCategory: ${r.error}`);
    }
    const b = mustItem(f.s, "Doomed", "v");
    const del = f.s.DeleteEntry(KindItem, b.id);
    if (!del.ok) {
      throw new Error(`DeleteEntry: ${del.error}`);
    }
    const undoToken = del.token;
    if (f.s.State().backups.length === 0) {
      throw new Error("precondition: the used vault must have daily backups on disk");
    }

    const reset = f.s.ResetAllData(true);
    if (!reset.ok) {
      throw new Error(`ResetAllData: ${reset.error}`);
    }

    // The state is the first-run state.
    const st = f.s.State();
    if (st.data.items.length !== 0 || st.data.groups.length !== 0) {
      throw new Error(`after reset: items=${st.data.items.length} groups=${st.data.groups.length}, want 0/0`);
    }
    if (st.data.categories.length !== 0) {
      throw new Error(`after reset: categories=${st.data.categories.length}, want 0 (the §137 clean slate)`);
    }
    if (st.backups.length !== 0) {
      throw new Error(`after reset: ${st.backups.length} backups left, want 0`);
    }
    if (st.recoveredNotice !== null) {
      throw new Error("after reset: no stale banner may survive");
    }

    // The deletion memory is empty on disk (not just in memory).
    const tombs = readDeletionsFile(f.dir);
    if (Object.keys(tombs).length !== 0) {
      throw new Error(`after reset: deletions.json still has ${Object.keys(tombs).length} entries`);
    }

    // The undo history is gone: the old token must be refused.
    expect(f.s.UndoDelete(undoToken).ok, "an undo token from before the reset must no longer work").toBe(false);

    // And the disk file is the fresh vault (not just the in-memory one).
    const onDisk = JSON.parse(readDataFile(f.dir)) as Record<string, unknown>;
    const items = onDisk["items"];
    if (!Array.isArray(items) || items.length !== 0) {
      throw new Error("the persisted vault must have no items");
    }

    // Reopening keeps the clean slate (no recovery, no tombstone fights).
    f.s.Close();
    const reopened = New(f.dir, "1.7.0", nodePersistPort());
    if (!reopened.ok) {
      throw new Error(`reopen: ${reopened.error}`);
    }
    const s2 = reopened.store;
    const st2 = s2.State();
    if (st2.data.items.length !== 0 || st2.backups.length !== 0 || st2.recoveredNotice !== null) {
      throw new Error("the clean slate must survive a reopen");
    }
    s2.Close();
  });

  it("TestResetAllDataKillsEveryResurrectionPath", () => {
    const f = newFixture();
    const a = mustItem(f.s, "Old credential", "v");
    // The reported mechanism, verbatim: a stale copy rewrites the data file
    // with the deleted-era entry LIVE, and daily backups carrying the old
    // world sit in backups/.
    resurrectEntry(f.dir, a.id);
    if (f.s.State().backups.length === 0) {
      throw new Error("precondition: daily backups exist");
    }
    f.s.Close();
    const reopened = New(f.dir, "1.7.0", nodePersistPort());
    if (!reopened.ok) {
      throw new Error(`reopen: ${reopened.error}`);
    }
    const s2 = reopened.store;
    // The user hits "Erase all data".
    const reset = s2.ResetAllData(true);
    if (!reset.ok) {
      throw new Error(`ResetAllData: ${reset.error}`);
    }
    s2.Close();

    // Path 1: the damage-recovery used to restore the newest backup. There
    // are no backups anymore, so a damaged file must START FRESH — the old
    // world can never come back through recovery.
    writeDataFile(f.dir, "not json at all");
    const reopened3 = New(f.dir, "1.7.0", nodePersistPort());
    if (!reopened3.ok) {
      throw new Error(`reopen after damage: ${reopened3.error}`);
    }
    const s3 = reopened3.store;
    const st3 = s3.State();
    if (st3.data.items.length !== 0 || st3.data.groups.length !== 0) {
      throw new Error("recovery must not bring the old world back after a reset");
    }
    for (const it of st3.data.items) {
      expect(it.id !== a.id, "the pre-reset entry must not exist after recovery").toBe(true);
    }
    if (st3.recoveredNotice === null) {
      throw new Error("the fresh-start recovery must explain itself with a banner");
    }

    // Path 2: the restore-backup list is empty — nothing to click back.
    if (st3.backups.length !== 0) {
      throw new Error("the backups list must be empty after a reset");
    }

    // Path 3: an explicit import of a pre-reset export CAN still bring old
    // entries back (that is the user's own action) — but the deleted memory
    // no longer fights it, because the reset wiped that too. Nothing in the
    // data folder contradicts the clean slate.
    const tombs = readDeletionsFile(f.dir);
    if (Object.keys(tombs).length !== 0) {
      throw new Error(`deletions.json must be empty after a reset, has ${Object.keys(tombs).length}`);
    }
    s3.Close();
  });

  it("TestResetAllDataSettingsFlag", () => {
    const f = newFixture();
    mustItem(f.s, "A", "1"); // forces a daily backup + a real save
    const up = f.s.UpdateSettings({ shortcut: "Ctrl+Alt+K", solidMode: true, startWithWindows: false });
    if (!up.ok) {
      throw new Error(`UpdateSettings: ${up.error}`);
    }

    // keepSettings=true keeps the whole block (window bounds included).
    let reset = f.s.ResetAllData(true);
    if (!reset.ok) {
      throw new Error(`ResetAllData(true): ${reset.error}`);
    }
    let s = f.s.State().data.settings;
    if (s.shortcut !== "Ctrl+Alt+K" || !s.solidMode || s.startWithWindows) {
      throw new Error("keepSettings must keep the current settings block");
    }

    // keepSettings=false restores the first-run defaults…
    reset = f.s.ResetAllData(false);
    if (!reset.ok) {
      throw new Error(`ResetAllData(false): ${reset.error}`);
    }
    const def = DefaultSettings();
    s = f.s.State().data.settings;
    if (s.shortcut !== def.shortcut || s.solidMode !== def.solidMode || s.startWithWindows !== def.startWithWindows) {
      throw new Error("reset without keepSettings must restore the default settings");
    }
    // …and persists them (not just in memory).
    const onDisk = JSON.parse(readDataFile(f.dir)) as Record<string, unknown>;
    const settings = onDisk["settings"];
    if (typeof settings !== "object" || settings === null) {
      throw new Error("settings block missing on disk");
    }
    expect((settings as Record<string, unknown>)["shortcut"], "the default shortcut must be persisted").toBe(def.shortcut);
  });

  it("TestResetAllDataRefusesReadOnly", () => {
    const f = newFixture();
    mustItem(f.s, "A", "1");
    const before = readDataFile(f.dir);
    const v = JSON.parse(before) as Record<string, unknown>;
    v["schemaVersion"] = 99;
    const b = JSON.stringify(v);
    writeDataFile(f.dir, b);
    f.s.Close();
    const reopened = New(f.dir, "1.0.0", nodePersistPort());
    if (!reopened.ok) {
      throw new Error(`New: ${reopened.error}`);
    }
    const s2 = reopened.store;
    expect(s2.ResetAllData(true).ok, "reset must refuse in read-only mode").toBe(false);
    // The file is untouched — the reset never happened.
    expect(readDataFile(f.dir), "a refused reset must not touch the data file").toBe(b);
    // And the backups survived the refusal.
    expect(s2.State().backups.length, "a refused reset must not have erased the backups").toBeGreaterThan(0);
    s2.Close();
  });
});
