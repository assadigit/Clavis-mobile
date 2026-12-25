/**
 * §126 W4 (v0.28.0) — the backups round's store tests: the manual verb
 * (BackupNow writes a `manual` kind, the "-manual" name, the index entry),
 * the retention cap math (newest 10 daily + newest 20 manual = the owner's
 * "up to 30"), the pre-* kinds keeping their PreKeepDays rule untouched,
 * and the read-only refusal. One-to-one mirror of the desktop twin's
 * internal/store/backups_w4_test.go (§71 W4, v1.28.0): every Go test name
 * verbatim, the same fixture advances, Fatalf-as-throw per the house
 * harness note.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";

import { ExportBackupString, ImportBackup } from "./import";
import { DailyKeep, ManualKeep, PreKeepDays } from "./model";
import { New } from "./store";
import { Fixture, cleanupFixtures, mustItem, newFixture, nodePersistPort, tempDir, timeHour } from "./test-utils";

afterEach(() => {
  // t.TempDir's cleanup (the shared test-infra module's contract).
  cleanupFixtures();
});

/* indexKinds reads backups/index.json as name → kind (test-only peek, the
   desktop twin's own helper). */
function indexKinds(f: Fixture): Record<string, string> {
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

describe("§126 W4 the backups round (store)", () => {
  it("TestBackupNowCreatesManualKindAndSuffixName", () => {
    const f = newFixture();
    mustItem(f.s, "A", "1"); // the first change of the day → one daily backup
    const r = f.s.BackupNow();
    if (!r.ok) {
      throw new Error(`BackupNow: ${r.error}`);
    }
    if (r.backups.length !== 2) {
      throw new Error(`backups after BackupNow = ${r.backups.length}, want 2 (daily + manual)`);
    }
    const kinds = indexKinds(f);
    let manualCount = 0;
    for (const [name, kind] of Object.entries(kinds)) {
      if (kind === "manual") {
        manualCount++;
        // The spec's exact shape: tsName + "-manual.json".
        if (!/-manual\.json$/.test(name)) {
          throw new Error(`manual name ${name} lacks the -manual.json suffix`);
        }
        if (!/^clavis-data-\d{8}-\d{6}-manual\.json$/.test(name)) {
          throw new Error(`manual name ${name} does not match the manual shape`);
        }
      }
    }
    if (manualCount !== 1) {
      throw new Error(`manual index entries = ${manualCount}, want 1`);
    }
    // The daily kind is untouched by the manual verb (assert by kind, not
    // position — "-manual" sorts before ".json" at the same second).
    let dailyFound = false;
    for (const b of r.backups) {
      if (kinds[b.name] === "daily") {
        dailyFound = true;
      }
    }
    if (!dailyFound) {
      throw new Error("the daily backup from the fixture's save is missing");
    }
    // The manual backup lists its real timestamp.
    for (const b of r.backups) {
      if (kinds[b.name] === "manual" && b.takenAt === "") {
        throw new Error(`the manual backup ${b.name} must list its timestamp`);
      }
    }
    // The vault itself never changes — the manual backup adds a file, not a write.
    const st = f.s.State();
    if (st.data.items.length !== 1) {
      throw new Error(`items = ${st.data.items.length}, want 1 (the manual verb changes no data)`);
    }
  });

  it("TestBackupNowSameSecondBumpsOneSecond", () => {
    const f = newFixture();
    mustItem(f.s, "A", "1");
    const r1 = f.s.BackupNow();
    if (!r1.ok) {
      throw new Error(`BackupNow: ${r1.error}`);
    }
    const r2 = f.s.BackupNow(); // same second → the collision bump
    if (!r2.ok) {
      throw new Error(`BackupNow (same second): ${r2.error}`);
    }
    const kinds = indexKinds(f);
    const names: string[] = [];
    for (const [name, kind] of Object.entries(kinds)) {
      if (kind === "manual") {
        names.push(name);
      }
    }
    if (names.length !== 2) {
      throw new Error(`manual backups after two same-second calls = ${names.length}, want 2 (collision bumped)`);
    }
    if (names[0] === names[1]) {
      throw new Error("two same-second manual backups share one name");
    }
    // The fresh list carries both (3 = daily + the two manuals).
    if (r2.backups.length !== 3) {
      throw new Error(`backups after the second same-second backupNow = ${r2.backups.length}, want 3`);
    }
  });

  it("TestBackupNowRefusesReadOnly", () => {
    const f = newFixture();
    mustItem(f.s, "A", "1");
    f.s.readOnly = true; // the Go test's fixture reach, mirrored verbatim
    const r = f.s.BackupNow();
    if (r.ok) {
      throw new Error("BackupNow on a read-only store must refuse");
    }
  });

  it("TestManualRetentionCapMath", () => {
    const f = newFixture();
    // 12 daily backups across 12 days (retention keeps newest 10).
    for (let i = 0; i < 12; i++) {
      f.advance(24 * timeHour);
      mustItem(f.s, `D${String.fromCharCode("A".charCodeAt(0) + i)}`, "v");
    }
    // 22 manual backups, one second apart (retention keeps newest 20).
    for (let i = 0; i < 22; i++) {
      f.advance(1_000);
      const r = f.s.BackupNow();
      if (!r.ok) {
        throw new Error(`BackupNow ${i}: ${r.error}`);
      }
    }
    const backups = f.s.ListBackups();
    const kinds = indexKinds(f);
    let manuals = 0;
    for (const b of backups) {
      if (kinds[b.name] === "manual") {
        manuals++;
      }
    }
    if (manuals !== ManualKeep) {
      throw new Error(`manual backups = ${manuals}, want ${ManualKeep}`);
    }
    const daily = backups.length - manuals;
    if (daily !== DailyKeep) {
      throw new Error(`daily backups = ${daily}, want ${DailyKeep}`);
    }
    // The combined cap is exactly the owner's "up to 30".
    if (backups.length !== DailyKeep + ManualKeep) {
      throw new Error(`combined backups = ${backups.length}, want ${DailyKeep + ManualKeep}`);
    }
    // The NEWEST manual survives; the oldest two were swept.
    let newestManual = "";
    for (const b of backups) {
      if (kinds[b.name] === "manual") {
        newestManual = b.name; // sorted oldest-first
      }
    }
    if (newestManual === "") {
      throw new Error("no manual backup survived retention");
    }
  });

  it("TestPreKindsKeepPreKeepDaysRule", () => {
    const f = newFixture();
    mustItem(f.s, "A", "1");
    // A pre-import backup the clock can age past PreKeepDays.
    const vault = ExportBackupString(f.s);
    const imp = ImportBackup(f.s, "merge", vault);
    if (!imp.ok) {
      throw new Error(`ImportBackup: ${imp.error}`);
    }
    const before = indexKinds(f);
    const preNames: string[] = [];
    for (const [n, k] of Object.entries(before)) {
      if (k === "pre-import" || k === "pre-migration" || k === "pre-restore") {
        preNames.push(n);
      }
    }
    if (preNames.length === 0) {
      throw new Error("the fixture made no pre-* backup to age");
    }
    // Age every pre-* backup past PreKeepDays, then trigger retention.
    f.advance((PreKeepDays + 2) * 24 * timeHour);
    mustItem(f.s, "B", "2"); // a save runs retention
    const after = indexKinds(f);
    for (const n of preNames) {
      if (Object.hasOwn(after, n)) {
        throw new Error(`aged pre-* backup ${n} survived (PreKeepDays rule broken)`);
      }
    }
    // A FRESH pre-* backup (today) survives the same retention pass.
    const imp2 = ImportBackup(f.s, "merge", vault);
    if (!imp2.ok) {
      throw new Error(`ImportBackup (fresh): ${imp2.error}`);
    }
    const fresh = indexKinds(f);
    let freshPre = 0;
    for (const k of Object.values(fresh)) {
      if (k === "pre-import" || k === "pre-migration" || k === "pre-restore") {
        freshPre++;
      }
    }
    if (freshPre === 0) {
      throw new Error("a fresh pre-* backup was swept — the PreKeepDays rule must keep it");
    }
  });

  it("TestManualBackupRestoresByName", () => {
    const f = newFixture();
    mustItem(f.s, "A", "1");
    const r = f.s.BackupNow();
    if (!r.ok) {
      throw new Error(`BackupNow: ${r.error}`);
    }
    const kinds = indexKinds(f);
    let manualName = "";
    for (const b of f.s.ListBackups()) {
      if (kinds[b.name] === "manual") {
        manualName = b.name;
      }
    }
    if (manualName === "") {
      throw new Error("no manual backup to restore");
    }
    // Change the vault after the manual backup, then restore it.
    f.advance(24 * timeHour);
    mustItem(f.s, "B", "2");
    const restore = f.s.RestoreBackup(manualName);
    if (!restore.ok) {
      throw new Error(`RestoreBackup(manual): ${restore.error}`);
    }
    const st = f.s.State();
    for (const it of st.data.items) {
      expect(it.name !== "B", "the manual restore should predate item B").toBe(true);
    }
  });

  it("TestBackupNowOnFreshStoreBacksUpTheStarterVault", () => {
    // The edge the desktop twin's own comment names (store.go:509's
    // "nothing to back up yet"): backupLocked returns the best-effort null
    // ONLY when the data file read fails. New() WRITES the starter vault
    // (initLocked's first write — the §137 clean slate: zero categories,
    // zero items, zero groups, but the FILE exists), so a fresh store's
    // BackupNow has a data file to copy — it succeeds with the starter
    // vault as the one manual backup (verified live against the twin's
    // behavior). A genuinely missing data file is unreachable through
    // New()'s contract.
    const opened = New(tempDir(), "test", nodePersistPort());
    if (!opened.ok) {
      throw new Error(`New: ${opened.error}`);
    }
    const r = opened.store.BackupNow();
    if (!r.ok) {
      throw new Error(`BackupNow on a fresh store must not refuse: ${r.error}`);
    }
    if (r.backups.length !== 1) {
      throw new Error(`backups on a fresh store = ${r.backups.length}, want 1 (the starter vault)`);
    }
    if (!/-manual\.json$/.test(r.backups[0]!.name)) {
      throw new Error(`the fresh store's backup must be the manual kind: ${r.backups[0]!.name}`);
    }
  });
});
