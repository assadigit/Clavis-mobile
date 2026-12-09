/**
 * CLAVIS — intelligent shared-credential detection tests (v1.8.0, DECISIONS.md
 * §48). One-to-one port of the desktop's internal/store/shared_test.go
 * (v1.16.0): every Go test function is a Vitest case with the Go name
 * verbatim. FAKE values only. Failure messages carry names and counts —
 * never values.
 *
 * Harness note: the Go fixture/helpers (newFixture, mustItem, mustGroup,
 * readDataFile, …) live in store_test.go — same Go package. TS test files are
 * modules, so this file carries its own copy, funnelling every store call
 * through the harness block below; Go's `if err != nil { t.Fatalf(...) }` is
 * a thrown Error here, which aborts the Vitest case exactly like t.Fatalf
 * aborts the Go test. The store's Go `(T, error)` returns are the result
 * unions of the house style (markdown.ts's (Imported, error) precedent);
 * reconciliation with ./store, if its surface differs, happens in the
 * harness block only — the parity bodies below read like their Go source.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { KindItem, type EntryKind, type Group, type Item, type State } from "./model";
import { DetectSharedDuplicates, MergeSharedDuplicates } from "./shared";
import { New, type ItemPatch, type NewGroup, type NewItem, type PersistPort, type Store } from "./store";

/* ============================================================================
 * Harness — store_test.go:20-97, 283-292, 1198-1223, 1943-1956, ported.
 * ==========================================================================*/

/** Go time.Minute — the fixture's clock step. */
const timeMinute = 60_000;

/** The live fixtures of this file (afterEach is t.TempDir's cleanup). */
const fixtures: Fixture[] = [];

class Fixture {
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

afterEach(() => {
  /* t.TempDir removes the directory when the test ends. */
  for (const f of fixtures.splice(0)) {
    fs.rmSync(f.dir, { recursive: true, force: true });
  }
});

/* A node:fs-backed PersistPort (02-ARCHITECTURE §4) — the real-file
 * semantics the Go tests exercise (reopen, tombstones file, backups, tmp
 * sweep) need a real directory, exactly like the desktop's os.* calls. */
function nodePersistPort(): PersistPort {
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

function newFixture(): Fixture {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "clavis-store-"));
  const opened = New(dir, "1.0.0", nodePersistPort());
  if (!opened.ok) {
    throw new Error(`New: ${opened.error}`);
  }
  const f = new Fixture(opened.store, dir);
  fixtures.push(f);
  opened.store.SetClock(() => f.clock());
  return f;
}

/* mustItem (store_test.go:65): NewItem{Name, Value, IsSecret: boolp(true)}. */
function mustItem(f: Fixture, name: string, value: string): Item {
  const r = f.s.CreateItem({ name, value, isSecret: true } satisfies NewItem);
  if (!r.ok) {
    throw new Error(`CreateItem: ${r.error}`);
  }
  return r.item;
}

/* mustGroup (store_test.go:74): NewGroup{Name, ItemIDs}. */
function mustGroup(f: Fixture, name: string, itemIDs: string[]): Group {
  const r = f.s.CreateGroup({ name, itemIds: itemIDs } satisfies NewGroup);
  if (!r.ok) {
    throw new Error(`CreateGroup: ${r.error}`);
  }
  return r.group;
}

function updateItem(f: Fixture, id: string, patch: ItemPatch): void {
  const r = f.s.UpdateItem(id, patch);
  if (!r.ok) {
    throw new Error(`UpdateItem: ${r.error}`);
  }
}

function deleteEntry(f: Fixture, kind: EntryKind, id: string): void {
  const r = f.s.DeleteEntry(kind, id);
  if (!r.ok) {
    throw new Error(`DeleteEntry: ${r.error}`);
  }
}

/* readDataFile (store_test.go:83). */
function readDataFile(dir: string): string {
  return fs.readFileSync(path.join(dir, "clavis-data.json"), "utf8");
}

/* writeDataFile (store_test.go:92). */
function writeDataFile(dir: string, content: string): void {
  fs.writeFileSync(path.join(dir, "clavis-data.json"), content);
}

/* isDeleted (store_test.go:283). */
function isDeleted(st: State, kind: EntryKind, id: string): boolean {
  if (kind === KindItem) {
    for (const it of st.data.items) {
      if (it.id === id) {
        return it.deletedAt !== null;
      }
    }
  }
  return false;
}

/* liveifyEntry (store_test.go:1199): the vault text with the entry's
 * deletedAt cleared. */
function liveifyEntry(text: string, id: string): string {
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

/* resurrectEntry (store_test.go:1220): simulates the reported bug's
 * mechanism — something (a stale second copy of the app, an old backup)
 * rewrites the data file with the entry LIVE again. */
function resurrectEntry(dir: string, id: string): void {
  writeDataFile(dir, liveifyEntry(readDataFile(dir), id));
}

/* readDeletionsFile (store_test.go:1943): missing → fatal (the reset wrote
 * an empty log, so it exists). */
function readDeletionsFile(dir: string): Record<string, string> {
  const text = fs.readFileSync(path.join(dir, "deletions.json"), "utf8");
  const parsed = JSON.parse(text) as { deleted?: Record<string, string> };
  if (parsed.deleted === undefined) {
    throw new Error("deletions.json is not valid");
  }
  return parsed.deleted;
}

/* ============================================================================
 * Detection (the pure scan).
 * ==========================================================================*/

describe("shared", () => {
  it("TestDetectSharedDuplicatesAcrossGroups", () => {
    const f = newFixture();
    const x = mustItem(f, "GitHub token", "ghp_secret_value"); // oldest → canonical
    f.advance(timeMinute);
    const y = mustItem(f, "GH_PAT", "ghp_secret_value");
    f.advance(timeMinute);
    const z = mustItem(f, "token for repo C", "ghp_secret_value");
    mustGroup(f, "Repo A", [x.id]);
    mustGroup(f, "Repo B", [y.id]);
    mustGroup(f, "Repo C", [z.id]);
    // The same value ALSO exists twice inside ONE group: same secret, so
    // those copies join the same cluster too (one value = one cluster; a
    // merge collapses their two group references into one).
    const d1 = mustItem(f, "solo copy 1", "ghp_secret_value");
    const d2 = mustItem(f, "solo copy 2", "ghp_secret_value");
    mustGroup(f, "One group only", [d1.id, d2.id]);
    // A decoy: different value → never clusters.
    mustItem(f, "other token", "a_different_value");
    // A decoy: a different value twice inside ONE group → never shareable.
    const s1 = mustItem(f, "solo other 1", "another_value");
    const s2 = mustItem(f, "solo other 2", "another_value");
    mustGroup(f, "Second one group", [s1.id, s2.id]);

    const clusters = DetectSharedDuplicates(f.s.State().data);
    expect(clusters.length, `detected ${clusters.length} clusters, want 1 (same-group and differing-value decoys never count)`).toBe(1);
    const c = clusters[0]!;
    expect(c.itemId, `canonical is ${c.itemId}, want the oldest copy ${x.id}`).toBe(x.id);
    expect(c.copies, `copies = ${c.copies}, want 5 (every copy of the value joins, incl. the same-group pair)`).toBe(5);
    expect(c.members.length === 5 && c.members[0]!.itemId === x.id, "members must list all 5 copies oldest-first").toBe(true);
    expect(c.groupNames.join(","), `groupNames = ${c.groupNames}, want the four sorted group names`).toBe("One group only,Repo A,Repo B,Repo C");
    expect(c.members[1]!.groupNames.length === 1 && c.members[1]!.groupNames[0] === "Repo B", `member 1 groups = ${c.members[1]!.groupNames}, want [Repo B]`).toBe(true);
    expect(c.valueLast4 ?? "", "the store scan must not fill valueLast4 — the service owns the §5.2 hint").toBe("");
  });

  it("TestDetectSharedDuplicatesIdenticalValueFiveGroups", () => {
    const f = newFixture();
    const v = "ghp_20char_abc123XYZ"; // exactly 20 characters, token-shaped
    expect(v.length, `the test value must be 20 characters, got ${v.length}`).toBe(20);
    const first = mustItem(f, "GitHub token", v); // oldest → canonical
    f.advance(timeMinute);
    const second = mustItem(f, "GH_PAT", v);
    f.advance(timeMinute);
    const third = mustItem(f, "ci token", v);
    f.advance(timeMinute);
    const fourth = mustItem(f, "deploy token", v);
    f.advance(timeMinute);
    const fifth = mustItem(f, "backup token", v);
    mustGroup(f, "Project A", [first.id]);
    mustGroup(f, "Project B", [second.id]);
    mustGroup(f, "Project C", [third.id]);
    mustGroup(f, "Project D", [fourth.id]);
    mustGroup(f, "Project E", [fifth.id]);

    // The near miss: same shape, first character's case flipped — NOT an
    // identical value. One case-insensitive comparison anywhere in the scan
    // would absorb it as a 6th copy; byte-exact matching must not.
    const flipped = "G" + v.slice(1);
    expect(flipped === v, "the near-miss value must differ from the real one").toBe(false);
    const nearMiss = mustItem(f, "near-miss token", flipped);
    mustGroup(f, "Project F", [nearMiss.id]);

    const clusters = DetectSharedDuplicates(f.s.State().data);
    expect(clusters.length, `detected ${clusters.length} clusters, want exactly 1 — the identical 20-character value; the case-flipped near miss is a different value`).toBe(1);
    const c = clusters[0]!;
    expect(c.copies === 5 && c.members.length === 5, `copies = ${c.copies}, members = ${c.members.length} — want 5/5 (the near miss must NOT join)`).toBe(true);
    expect(c.itemId, `canonical = ${c.itemId}, want the oldest copy ${first.id}`).toBe(first.id);
    expect(c.groupNames.join(","), `groupNames = ${c.groupNames}, want the five projects only`).toBe("Project A,Project B,Project C,Project D,Project E");
    expect(c.members.some((m) => m.itemId === nearMiss.id), "a value differing by one character's case is not identical — it must never join the cluster").toBe(false);
  });

  it("TestDetectSharedDuplicatesPrefersSharedCanonical", () => {
    const f = newFixture();
    const older = mustItem(f, "old private copy", "pw_same");
    f.advance(timeMinute);
    const r = f.s.CreateItem({ name: "shared one", value: "pw_same", shared: true } satisfies NewItem);
    if (!r.ok) {
      throw new Error(`CreateItem: ${r.error}`);
    }
    const younger = r.item;
    mustGroup(f, "Group A", [older.id]);
    mustGroup(f, "Group B", [younger.id]);

    const clusters = DetectSharedDuplicates(f.s.State().data);
    expect(clusters.length === 1 && clusters[0]!.itemId === younger.id, "the already-shared copy must be the proposed canonical").toBe(true);
  });

  it("TestDetectSharedDuplicatesNeedsTwoGroups", () => {
    const f = newFixture();
    const a = mustItem(f, "copy A", "v1");
    const b = mustItem(f, "copy B", "v1");
    mustGroup(f, "Only group", [a.id, b.id]);
    expect(DetectSharedDuplicates(f.s.State().data).length, `same-group duplicates must not be reported, got ${DetectSharedDuplicates(f.s.State().data).length}`).toBe(0);

    // A standalone twin (in NO group) of one group copy: still one group.
    mustItem(f, "standalone twin", "v1");
    expect(DetectSharedDuplicates(f.s.State().data).length, `a standalone twin spans one group — not shareable, got ${DetectSharedDuplicates(f.s.State().data).length}`).toBe(0);

    // Standalone + two groups on a fresh value: eligible — every copy joins
    // (the standalone one included; it merges like any other duplicate).
    mustItem(f, "standalone of v2", "v2");
    const d = mustItem(f, "group D copy", "v2");
    const e = mustItem(f, "group E copy", "v2");
    mustGroup(f, "Group D", [d.id]);
    mustGroup(f, "Group E", [e.id]);
    const clusters = DetectSharedDuplicates(f.s.State().data);
    expect(clusters.length, `standalone + two groups must be one cluster, got ${clusters.length}`).toBe(1);
    expect(clusters[0]!.copies, `the v2 cluster must hold all 3 copies, got ${clusters[0]!.copies}`).toBe(3);
  });

  it("TestDetectSharedDuplicatesIgnoresDocGroupsTrashAndEmpty", () => {
    const f = newFixture();
    const a = mustItem(f, "copy A", "v1");
    const r = f.s.CreateGroupFromDoc({ name: "Doc group" } satisfies NewGroup, "GITHUB_TOKEN=v1\n");
    if (!r.ok) {
      throw new Error(`CreateGroupFromDoc: ${r.error}`);
    }
    mustGroup(f, "Items group", [a.id]);
    expect(DetectSharedDuplicates(f.s.State().data).length, `one items group + a document group must not cluster, got ${DetectSharedDuplicates(f.s.State().data).length}`).toBe(0);

    // A trashed twin is invisible.
    const trashed = mustItem(f, "trashed twin", "v1");
    deleteEntry(f, KindItem, trashed.id);
    expect(DetectSharedDuplicates(f.s.State().data).length, `trashed copies must not join a cluster, got ${DetectSharedDuplicates(f.s.State().data).length}`).toBe(0);

    // Empty values never cluster.
    const e1 = mustItem(f, "empty 1", "");
    const e2 = mustItem(f, "empty 2", "");
    mustGroup(f, "Empties A", [e1.id]);
    mustGroup(f, "Empties B", [e2.id]);
    expect(DetectSharedDuplicates(f.s.State().data).length, `empty values must never cluster, got ${DetectSharedDuplicates(f.s.State().data).length}`).toBe(0);
  });

  it("TestDetectSharedDuplicatesToleratesSurroundingWhitespace", () => {
    const f = newFixture();
    // The user's shape: ONE GitHub token, one copy per group, ALL groups.
    const clean = mustItem(f, "GitHub token", "ghp_padded_2026"); // oldest → canonical
    f.advance(timeMinute);
    const padLeft = mustItem(f, "GH_PAT", " ghp_padded_2026");
    f.advance(timeMinute);
    const padRight = mustItem(f, "ci token", "ghp_padded_2026 ");
    f.advance(timeMinute);
    const padBoth = mustItem(f, "deploy token", "  ghp_padded_2026  ");
    f.advance(timeMinute);
    const padTabs = mustItem(f, "backup token", "\tghp_padded_2026\r\n");
    mustGroup(f, "Project A", [clean.id]);
    mustGroup(f, "Project B", [padLeft.id]);
    mustGroup(f, "Project C", [padRight.id]);
    mustGroup(f, "Project D", [padBoth.id]);
    mustGroup(f, "Project E", [padTabs.id]);
    // Boundary decoy that must NOT join: quoting is content, not padding —
    // a password may legitimately start and end with a quote.
    const quoted = mustItem(f, "quoted copy", `"ghp_padded_2026"`);
    mustGroup(f, "Project F", [quoted.id]);
    // Whitespace-only values are EMPTY for comparison — never cluster,
    // even spanning two groups (the only reason they can't: the empty-key skip).
    const spacer1 = mustItem(f, "blank 1", "   ");
    const spacer2 = mustItem(f, "blank 2", "\t ");
    mustGroup(f, "Project G", [spacer1.id]);
    mustGroup(f, "Project H", [spacer2.id]);

    const clusters = DetectSharedDuplicates(f.s.State().data);
    expect(clusters.length, `detected ${clusters.length} clusters, want 1 — the padded copies of ONE token must join one cluster (the user's report)`).toBe(1);
    const c = clusters[0]!;
    expect(c.copies === 5 && c.members.length === 5, `copies = ${c.copies}, members = ${c.members.length} — want 5/5: every padded copy joins its clean sibling`).toBe(true);
    expect(c.itemId, `canonical = ${c.itemId}, want the oldest copy ${clean.id}`).toBe(clean.id);
    expect(c.groupNames.join(","), `groupNames = ${c.groupNames}, want the five projects (the quoted copy and the blanks never join)`).toBe("Project A,Project B,Project C,Project D,Project E");
    expect(
      c.members.some((m) => m.itemId === quoted.id || m.itemId === spacer1.id || m.itemId === spacer2.id),
      "a quoted value is a different value (quotes are content, not padding) and a whitespace-only value is empty — neither may cluster",
    ).toBe(false);
  });

  it("TestDetectSharedDuplicatesOrdering", () => {
    const f = newFixture();
    // Cluster "Zed": 3 copies of one value.
    const z1 = mustItem(f, "Zed token", "vz");
    f.advance(timeMinute);
    const z2 = mustItem(f, "Zed twin", "vz");
    f.advance(timeMinute);
    const z3 = mustItem(f, "Zed third", "vz");
    mustGroup(f, "ZG1", [z1.id]);
    mustGroup(f, "ZG2", [z2.id]);
    mustGroup(f, "ZG3", [z3.id]);
    // Cluster "Alpha": 2 copies of another value (advance the clock so the
    // canonical pick never depends on the uuid tie-break).
    const a1 = mustItem(f, "Alpha token", "va");
    f.advance(timeMinute);
    const a2 = mustItem(f, "Alpha twin", "va");
    mustGroup(f, "AG1", [a1.id]);
    mustGroup(f, "AG2", [a2.id]);

    const clusters = DetectSharedDuplicates(f.s.State().data);
    expect(clusters.length, `want 2 clusters, got ${clusters.length}`).toBe(2);
    expect(clusters[0]!.name === "Zed token" && clusters[0]!.copies === 3, `the 3-copy cluster must rank first, got ${clusters[0]!.name} (${clusters[0]!.copies} copies)`).toBe(true);
    expect(clusters[1]!.name === "Alpha token" && clusters[1]!.copies === 2, `the 2-copy cluster must rank second, got ${clusters[1]!.name} (${clusters[1]!.copies} copies)`).toBe(true);
  });

  /* ------------------- merge (the consolidation) ------------------- */

  it("TestMergeSharedDuplicatesHappyPath", () => {
    const f = newFixture();
    const x = mustItem(f, "GitHub token", "ghp_shared_value"); // oldest → canonical
    f.advance(timeMinute);
    const y = mustItem(f, "GH_PAT", "ghp_shared_value");
    f.advance(timeMinute);
    const z = mustItem(f, "repo C token", "ghp_shared_value");
    // z carries history the merge must keep alive: pinned.
    updateItem(f, z.id, { pinned: true });
    mustGroup(f, "Repo A", [x.id]);
    mustGroup(f, "Repo B", [y.id]);
    mustGroup(f, "Repo C", [z.id]);

    const got = MergeSharedDuplicates(f.s, [x.id, y.id, z.id]);
    if (!got.ok) {
      throw new Error(`MergeSharedDuplicates: ${got.error}`);
    }
    expect(got.item.id === x.id && got.item.shared === true, "canonical must be the oldest copy, now shared").toBe(true);

    const st = f.s.State();
    for (const g of st.data.groups) {
      if (g.deletedAt !== null) {
        continue;
      }
      expect(g.itemIds.length === 1 && g.itemIds[0] === x.id, `group ${g.name} must reference only the canonical, got ${g.itemIds}`).toBe(true);
    }
    for (const id of [y.id, z.id]) {
      expect(isDeleted(st, KindItem, id), `absorbed copy ${id} must be in the Trash`).toBe(true);
    }
    const tombs = readDeletionsFile(f.dir);
    // Go: `tombs[id] != ""` — a tombstone is a NON-EMPTY timestamp.
    expect((tombs[y.id] ?? "") !== "" && (tombs[z.id] ?? "") !== "", "absorbed copies must carry tombstones (§46): a stale backup can never resurrect them as live duplicates").toBe(true);
    expect(tombs[x.id] ?? "", "the canonical survivor must NOT be tombstoned").toBe("");
    const canonical = f.s.findItem(x.id);
    expect(canonical !== undefined && canonical.pinned, "pinned survives the merge when any copy had it").toBe(true);

    // Persistence: reopen and verify the merged world survives.
    f.s.Close();
    const reopened = New(f.dir, "1.0.0", nodePersistPort());
    if (!reopened.ok) {
      throw new Error(`reopen: ${reopened.error}`);
    }
    const s2 = reopened.store;
    fixtures.push(new Fixture(s2, f.dir));
    const st2 = s2.State();
    expect(st2.data.groups.length, `reopen: ${st2.data.groups.length} groups, want 3`).toBe(3);
    let live = 0;
    for (const it of st2.data.items) {
      if (it.deletedAt === null && it.value === "ghp_shared_value") {
        live++;
      }
    }
    expect(live, `reopen: ${live} live copies of the value, want exactly 1 (the shared canonical)`).toBe(1);
    s2.Close();
  });

  it("TestMergeSharedDuplicatesGroupWithTwoCopies", () => {
    const f = newFixture();
    const a = mustItem(f, "copy A", "vv"); // older → canonical
    f.advance(timeMinute);
    const b = mustItem(f, "copy B", "vv");
    const other = mustItem(f, "unrelated", "other_value");
    // Group order: [b, other, a] — b's slot (the first cluster member's
    // slot) becomes the canonical reference.
    mustGroup(f, "Mixed", [b.id, other.id, a.id]);
    mustGroup(f, "Second", [b.id]);
    const got = MergeSharedDuplicates(f.s, [a.id, b.id]);
    if (!got.ok) {
      throw new Error(`merge: ${got.error}`);
    }
    const st = f.s.State();
    for (const g of st.data.groups) {
      if (g.name !== "Mixed") {
        continue;
      }
      expect(g.itemIds.length === 2 && g.itemIds[0] === a.id && g.itemIds[1] === other.id, `Mixed must become [canonical, unrelated] in place, got ${g.itemIds}`).toBe(true);
    }
  });

  it("TestMergeSharedDuplicatesPaddedValues", () => {
    const f = newFixture();
    const padded = mustItem(f, "GitHub token", " ghp_padded_merge "); // oldest → canonical, padding and all
    f.advance(timeMinute);
    const clean = mustItem(f, "GH_PAT", "ghp_padded_merge");
    f.advance(timeMinute);
    const other = mustItem(f, "ci token", "ghp_padded_merge\t");
    mustGroup(f, "Repo A", [padded.id]);
    mustGroup(f, "Repo B", [clean.id]);
    mustGroup(f, "Repo C", [other.id]);

    // A padding-only edit after the scan: still the same credential — the
    // merge must go through (the byte-exact version refused this).
    updateItem(f, other.id, { value: " ghp_padded_merge " });
    const got = MergeSharedDuplicates(f.s, [padded.id, clean.id, other.id]);
    if (!got.ok) {
      throw new Error(`MergeSharedDuplicates across padded copies: ${got.error}`);
    }
    expect(got.item.id === padded.id && got.item.shared === true, "the oldest padded copy must survive as the shared canonical").toBe(true);
    const after = f.s.findItem(padded.id);
    expect(after !== undefined && after.value === " ghp_padded_merge ", `the canonical's stored value must stay byte-exact (no silent trim), got ${after === undefined ? "nil" : JSON.stringify(after.value)}`).toBe(true);
    const st = f.s.State();
    for (const g of st.data.groups) {
      if (g.deletedAt === null && (g.itemIds.length !== 1 || g.itemIds[0] !== padded.id)) {
        throw new Error(`group ${g.name} must reference only the canonical, got ${g.itemIds}`);
      }
    }
    const tombs = readDeletionsFile(f.dir);
    // Go: a tombstone is a NON-EMPTY timestamp entry.
    expect((tombs[clean.id] ?? "") !== "" && (tombs[other.id] ?? "") !== "", "absorbed copies must carry tombstones (§46): a stale backup can never resurrect them as live duplicates").toBe(true);
    expect(tombs[padded.id] ?? "", "the canonical survivor must NOT be tombstoned").toBe("");
    // The merged world must not re-cluster: one shared copy, nothing to find.
    expect(DetectSharedDuplicates(f.s.State().data).length, `after the merge the scan must find nothing, got ${DetectSharedDuplicates(f.s.State().data).length} clusters`).toBe(0);
  });

  it("TestMergeSharedDuplicatesRefusesStaleConfirmations", () => {
    const f = newFixture();
    const a = mustItem(f, "copy A", "v1");
    f.advance(timeMinute);
    const b = mustItem(f, "copy B", "v1");
    mustGroup(f, "Group A", [a.id]);
    mustGroup(f, "Group B", [b.id]);

    // Fewer than two ids.
    expect(MergeSharedDuplicates(f.s, [a.id]).ok, "merging one item must fail").toBe(false);
    // Unknown id.
    expect(MergeSharedDuplicates(f.s, [a.id, "nope"]).ok, "unknown member must fail").toBe(false);
    // Values diverged after the scan (the user rotated one copy).
    updateItem(f, b.id, { value: "rotated_value" });
    expect(MergeSharedDuplicates(f.s, [a.id, b.id]).ok, "a merge whose values no longer match must fail loudly").toBe(false);
    // Nothing changed: both copies still live, groups untouched.
    const st = f.s.State();
    for (const it of st.data.items) {
      expect(it.deletedAt, "refused merges must not touch the vault").toBeNull();
    }
    // A trashed member is equally refused.
    deleteEntry(f, KindItem, b.id);
    expect(MergeSharedDuplicates(f.s, [a.id, b.id]).ok, "a merge over a trashed member must fail").toBe(false);
  });

  it("TestMergeSharedDuplicatesFinalAgainstStaleRewrite", () => {
    const f = newFixture();
    const a = mustItem(f, "copy A", "v1");
    f.advance(timeMinute);
    const b = mustItem(f, "copy B", "v1");
    mustGroup(f, "Group A", [a.id]);
    mustGroup(f, "Group B", [b.id]);
    const got = MergeSharedDuplicates(f.s, [a.id, b.id]);
    if (!got.ok) {
      throw new Error(`merge: ${got.error}`);
    }

    // The reported mechanism: the file gets rewritten with the absorbed
    // copy LIVE again (a stale copy of the app holding the old world).
    resurrectEntry(f.dir, b.id);
    f.s.Close();
    const reopened = New(f.dir, "1.0.0", nodePersistPort());
    if (!reopened.ok) {
      throw new Error(`reopen: ${reopened.error}`);
    }
    const s2 = reopened.store;
    fixtures.push(new Fixture(s2, f.dir));
    const st = s2.State();
    expect(isDeleted(st, KindItem, b.id), "an absorbed copy that reappeared in the file must be moved back to the Trash (merge tombstones)").toBe(true);
    expect(isDeleted(st, KindItem, a.id), "the canonical survivor must stay live").toBe(false);
    expect(st.recoveredNotice, "the re-applied deletions must be explained by a banner").not.toBeNull();
    s2.Close();
  });

  it("TestMergeSharedDuplicatesReadOnlyRefused", () => {
    const f = newFixture();
    const a = mustItem(f, "copy A", "v1");
    const b = mustItem(f, "copy B", "v1");
    mustGroup(f, "Group A", [a.id]);
    mustGroup(f, "Group B", [b.id]);
    const before = readDataFile(f.dir);
    const v = JSON.parse(before) as Record<string, unknown>;
    v.schemaVersion = 99;
    const b2 = JSON.stringify(v);
    writeDataFile(f.dir, b2);
    f.s.Close();
    const reopened = New(f.dir, "1.0.0", nodePersistPort());
    if (!reopened.ok) {
      throw new Error(`reopen read-only: ${reopened.error}`);
    }
    const s2 = reopened.store;
    fixtures.push(new Fixture(s2, f.dir));
    expect(MergeSharedDuplicates(s2, [a.id, b.id]).ok, "read-only stores must refuse merges").toBe(false);
    expect(readDataFile(f.dir), "a refused merge must not touch the data file").toBe(b2);
    s2.Close();
  });
});
