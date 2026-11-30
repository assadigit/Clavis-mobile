/**
 * CLAVIS — the shared store-parity harness (SPEC §10 / F-017).
 *
 * One-to-one port of the Go test helpers that store_test.go and
 * fragment_test.go share as one `package store` (newFixture, mustItem,
 * mustGroup, readDataFile, liveifyEntry, …). TS test files are modules, so
 * the shared surface lives here: store.test.ts and fragment.test.ts import
 * it, while shared.test.ts keeps its own self-contained copy by design (its
 * harness note). Go line numbers cite the helper's home.
 *
 * Conventions (shared.test.ts's harness precedent):
 *  - Go's `(T, error)` returns are the result unions of the house style;
 *    Go's `if err != nil { t.Fatalf(...) }` is a thrown Error here, which
 *    aborts the Vitest case exactly like t.Fatalf aborts the Go test.
 *  - Go's t.TempDir is a fresh mkdtemp per fixture, removed by
 *    cleanupFixtures() in each suite's afterEach.
 *  - Go's strp/boolp pointer helpers map to plain values: the TS inputs use
 *    optional properties (absent ⇔ Go's nil pointer / zero value).
 *  - Go's NewWithClock installs the clock BEFORE the load (store.go:262) —
 *    the load-time trash purge must see the fixture clock — so newWithClock
 *    below rebuilds it from the same public steps New() runs (store.ts's
 *    Store constructor + sweep + init are the Go newStore body).
 *
 * FAKE values only. Failure messages carry labels, counts and ids — never
 * values.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { KindItem, type EntryKind, type Group, type Item, type State } from "./model";
import { New, Store, type NewGroup, type NewItem, type OpenResult, type PersistPort } from "./store";
import { ExportEntryFragment } from "./fragment";
import type { Fragment } from "./fragment";

/** Go time.Hour — the fixture clock step of the backup/fragment suites. */
export const timeHour = 3_600_000;

/** The fixture (store_test.go:20): a store, its dir and a frozen clock. */
export class Fixture {
  readonly s: Store;
  readonly dir: string;
  now: Date;

  constructor(s: Store, dir: string) {
    this.s = s;
    this.dir = dir;
    this.now = new Date();
  }

  clock(): Date {
    return this.now;
  }

  advance(ms: number): void {
    this.now = new Date(this.now.getTime() + ms);
  }
}

/* t.TempDir: every temp dir is removed when the test ends. */
const dirs: string[] = [];

/** A fresh t.TempDir, registered for afterEach cleanup. */
export function tempDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "clavis-store-"));
  dirs.push(dir);
  return dir;
}

/** The afterEach hook body: t.TempDir's cleanup. */
export function cleanupFixtures(): void {
  for (const dir of dirs.splice(0)) {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

/**
 * A node:fs-backed PersistPort (02-ARCHITECTURE §4) — the real-file
 * semantics the Go tests exercise (reopen, tombstones file, backups, tmp
 * sweep) need a real directory, exactly like the desktop's os.* calls. The
 * reference fake is shared.test.ts's nodePersistPort.
 */
export function nodePersistPort(): PersistPort {
  let seq = 0;
  return {
    write(p: string, bytes: Uint8Array): void {
      fs.mkdirSync(path.dirname(p), { recursive: true });
      fs.writeFileSync(p, bytes);
    },
    read(p: string): Uint8Array {
      return fs.readFileSync(p);
    },
    rename(from: string, to: string): void {
      fs.renameSync(from, to);
    },
    remove(p: string): void {
      fs.rmSync(p, { force: true });
    },
    listBackups(dir: string): string[] {
      try {
        return fs.readdirSync(dir).sort();
      } catch {
        return [];
      }
    },
    tmpPath(base: string): string {
      seq++;
      return `${base}.tmp-${process.pid}-${seq}`;
    },
  };
}

/** newFixture (store_test.go:27): a store on a fresh dir with a frozen clock. */
export function newFixture(): Fixture {
  const dir = tempDir();
  const opened = New(dir, "1.0.0", nodePersistPort());
  if (!opened.ok) {
    throw new Error(`New: ${opened.error}`);
  }
  const f = new Fixture(opened.store, dir);
  opened.store.SetClock(() => f.clock());
  return f;
}

/**
 * NewWithClock (store.go:262): New with the clock installed BEFORE the load
 * — the load-time 30-day trash purge and the recovery stamps must run on
 * the injected clock, exactly like the Go variant (store.ts folds plain New
 * into New + SetClock; this helper re-adds the with-clock ordering using
 * the same public steps New() runs).
 */
export function newWithClock(dir: string, appVersion: string, clock: () => Date): OpenResult {
  const s = new Store(dir, appVersion, nodePersistPort());
  s.SetClock(clock);
  s.sweepTmpFilesLocked();
  const err = s.initLocked();
  if (err !== null) {
    return { ok: false, error: err };
  }
  return { ok: true, store: s };
}

/** mustItem (store_test.go:65): NewItem{Name, Value, IsSecret: boolp(true)}. */
export function mustItem(s: Store, name: string, value: string): Item {
  const r = s.CreateItem({ name, value, isSecret: true } satisfies NewItem);
  if (!r.ok) {
    throw new Error(`CreateItem: ${r.error}`);
  }
  return r.item;
}

/** mustGroup (store_test.go:74): NewGroup{Name, ItemIDs}. */
export function mustGroup(s: Store, name: string, itemIDs: string[]): Group {
  const r = s.CreateGroup({ name, itemIds: itemIDs } satisfies NewGroup);
  if (!r.ok) {
    throw new Error(`CreateGroup: ${r.error}`);
  }
  return r.group;
}

/** mustCategory (fragment_test.go:66): CreateCategory(name, nil) → its id. */
export function mustCategory(s: Store, name: string): string {
  const r = s.CreateCategory(name, null);
  if (!r.ok) {
    throw new Error(`CreateCategory: ${r.error}`);
  }
  return r.category.id;
}

/** catID (store_test.go:54): the id of a state category by name. */
export function catID(s: Store, name: string): string {
  for (const c of s.State().data.categories) {
    if (c.name === name) {
      return c.id;
    }
  }
  throw new Error(`category ${name} not found`);
}

/** readDataFile (store_test.go:83). */
export function readDataFile(dir: string): string {
  return fs.readFileSync(path.join(dir, "clavis-data.json"), "utf8");
}

/** writeDataFile (store_test.go:92). */
export function writeDataFile(dir: string, content: string): void {
  fs.writeFileSync(path.join(dir, "clavis-data.json"), content);
}

/** findGroupByID (store_test.go:192). */
export function findGroupByID(st: State, id: string): Group | undefined {
  for (const g of st.data.groups) {
    if (g.id === id) {
      return g;
    }
  }
  return undefined;
}

/** isDeleted (store_test.go:283). */
export function isDeleted(st: State, kind: EntryKind, id: string): boolean {
  if (kind === KindItem) {
    for (const it of st.data.items) {
      if (it.id === id) {
        return it.deletedAt !== null;
      }
    }
  }
  return false;
}

/** parentOf (store_test.go:852): the category's parentId (undefined = top
 *  level, Go's nil *string). Fatals when the category vanished. */
export function parentOf(s: Store, id: string): string | undefined {
  for (const c of s.State().data.categories) {
    if (c.id === id) {
      return c.parentId ?? undefined;
    }
  }
  throw new Error(`category ${id} vanished`);
}

/** categoryDepthLockedForTest (store_test.go:1037): chain depth, top = 1.
 *  Rebuilt test-side over the public State() snapshot — the store method is
 *  private, and the walk it performs is exactly this one. */
export function categoryDepth(s: Store, id: string): number {
  const cats = s.State().data.categories;
  let cur = cats.find((c) => c.id === id);
  let d = 1;
  while (cur !== undefined && cur.parentId != null) {
    const parent = cur.parentId;
    cur = cats.find((c) => c.id === parent);
    d++;
  }
  return d;
}

/** liveifyEntry (store_test.go:1199): the vault text with the entry's
 *  deletedAt cleared. */
export function liveifyEntry(text: string, id: string): string {
  const v = JSON.parse(text) as Record<string, unknown>;
  for (const key of ["items", "groups"] as const) {
    const arr = v[key];
    if (!Array.isArray(arr)) {
      continue;
    }
    for (const e of arr) {
      if (typeof e === "object" && e !== null && (e as Record<string, unknown>).id === id) {
        (e as Record<string, unknown>).deletedAt = null;
      }
    }
  }
  return JSON.stringify(v);
}

/** resurrectEntry (store_test.go:1220): simulates the reported bug's
 *  mechanism — something (a stale second copy of the app, an old backup)
 *  rewrites the data file with the entry LIVE again. */
export function resurrectEntry(dir: string, id: string): void {
  writeDataFile(dir, liveifyEntry(readDataFile(dir), id));
}

/** backdateDeletedAt (store_test.go:1550): rewrites an entry's deletedAt in
 *  the data file (the load-time purge then sees it as older than the 30-day
 *  window). */
export function backdateDeletedAt(dir: string, id: string, iso: string): void {
  const v = JSON.parse(readDataFile(dir)) as Record<string, unknown>;
  const list = v["items"];
  if (!Array.isArray(list)) {
    throw new Error("items missing");
  }
  for (const e of list) {
    if (typeof e === "object" && e !== null && (e as Record<string, unknown>).id === id) {
      (e as Record<string, unknown>).deletedAt = iso;
    }
  }
  writeDataFile(dir, JSON.stringify(v));
}

/** writeTempBackup (store_test.go:1726): stores a vault JSON as a named
 *  backup in the backups dir and returns its file name (for RestoreBackup). */
export function writeTempBackup(dir: string, vault: string): string {
  fs.mkdirSync(path.join(dir, "backups"), { recursive: true });
  const name = "clavis-data-20260101-120000.json";
  fs.writeFileSync(path.join(dir, "backups", name), vault);
  return name;
}

/** readDeletionsFile (store_test.go:1943): parses deletions.json (missing →
 *  fatal: the reset wrote an empty log, so it exists). */
export function readDeletionsFile(dir: string): Record<string, string> {
  const text = fs.readFileSync(path.join(dir, "deletions.json"), "utf8");
  const parsed = JSON.parse(text) as { deleted?: Record<string, string> };
  if (parsed.deleted === undefined) {
    throw new Error("deletions.json is not valid");
  }
  return parsed.deleted;
}

/** stripAppVersion (store_test.go:670): full-backup round-trips compare
 *  byte-identical modulo the appVersion stamp. */
export function stripAppVersion(s: string): string {
  return s.replaceAll('"appVersion": "1.0.0"', '"appVersion": "X"');
}

/** exportFragment (fragment_test.go:75): the parsed fragment behind an
 *  ExportEntryFragment target body. */
export function exportFragment(s: Store, kind: EntryKind, id: string): Fragment {
  const target = ExportEntryFragment(s, kind, id);
  if (!target.ok) {
    throw new Error(`ExportEntryFragment: ${target.error}`);
  }
  return JSON.parse(target.target.body) as Fragment;
}
