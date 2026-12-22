/**
 * §85 regression suite — the Library view model v2 (node-pure, D36).
 *
 * The v0.7.0 device report: after importing a desktop backup the owner saw
 * "Credentials 1 · Prompts 4 · Notes 0 · Projects 0" and concluded 90% of
 * the data had not imported. The §85 probe reproduced the exact arithmetic
 * against the REAL core: nothing is lost at import — the v0.2.0 screen just
 * counted only categorized live items, hiding uncategorized items and every
 * group. These tests pin v2's contract: every live entry is visible, chips
 * count items AND groups (subtree-wide), and the core's own import path
 * feeds the model.
 */

import { describe, expect, it } from "vitest";
import {
  ImportBackup,
  New,
  Service,
  type PersistPort,
  type StateEnvelope,
} from "@clavis/core";
import { buildLibraryModel, filterAndRank, type LibraryRow } from "./libraryModel";

/* ── fixtures: a real store over a real (in-memory) port ────────────────── */

function memPort(): PersistPort {
  const files = new Map<string, Uint8Array>();
  let seq = 0;
  return {
    write(path: string, bytes: Uint8Array): void {
      files.set(path, bytes.slice());
    },
    read(path: string): Uint8Array {
      const b = files.get(path);
      if (b === undefined) throw new Error(`no such file: ${path}`);
      return b;
    },
    rename(from: string, to: string): void {
      const b = files.get(from);
      if (b === undefined) throw new Error(`no such file: ${from}`);
      files.delete(from);
      files.set(to, b);
    },
    remove(path: string): void {
      files.delete(path);
    },
    listBackups(dir: string): string[] {
      const prefix = `${dir}/`;
      const names: string[] = [];
      for (const key of files.keys()) {
        if (key.startsWith(prefix)) names.push(key.slice(prefix.length));
      }
      return names.sort();
    },
    tmpPath(base: string): string {
      seq++;
      return `${base}.tmp-${seq}`;
    },
  };
}

/** The §85 probe vault, in the desktop's own JSON shape. */
function desktopVaultJson(): string {
  const item = (id: string, name: string, categoryId: string | null, extra: Record<string, unknown> = {}) => ({
    id,
    name,
    key: "",
    value: `value-${id}`,
    note: "",
    categoryId,
    tags: [],
    isSecret: false,
    pinned: false,
    useCount: 0,
    lastUsedAt: null,
    createdAt: "2026-11-01T10:00:00Z",
    updatedAt: "2026-11-01T10:00:00Z",
    deletedAt: null,
    ...extra,
  });
  return JSON.stringify(
    {
      schemaVersion: 1,
      appVersion: "1.16.0",
      encryption: { enabled: false },
      settings: { shortcut: "", startWithWindows: false, solidMode: false, glassIntensity: 0, showLast4: true, managerBounds: null },
      categories: [
        { id: "cat-cred", name: "Credentials", sortOrder: 0 },
        { id: "cat-prompt", name: "Prompts", sortOrder: 1 },
        { id: "cat-note", name: "Notes", sortOrder: 2 },
        { id: "cat-proj", name: "Projects", sortOrder: 3 },
      ],
      items: [
        /* §139 A4: the secret fixture spells "masked" — under the flip an
         * absent key reads FULL, so redaction fixtures must spell it. */
        item("i1", "Bank login", "cat-cred", { key: "password", value: "s3cret-value-here", isSecret: true, visibility: "masked", useCount: 3 }),
        ...[1, 2, 3, 4].map((n) => item(`p${n}`, `Prompt ${n}`, "cat-prompt")),
        // 25 uncategorized — the v0.2.0 screen's invisible majority.
        ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25].map((n) => item(`u${n}`, `Uncategorized item ${n}`, null)),
        // 2 trashed — trash is invisible on the Library BY DESIGN. (§112:
        // far-future dates — the store's 30-day purge runs at load, and
        // 2026-11-20 fixtures would have been eaten after 2026-12-20,
        // silently breaking this suite; a far-future deletedAt never ages
        // out of the window.)
        ...[1, 2].map((n) => item(`t${n}`, `Trashed ${n}`, null, { deletedAt: "2999-01-01T10:00:00Z" })),
      ],
      groups: [
        // 10 classic groups (3 in Projects, 7 uncategorized).
        ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => ({
          id: `g${n}`,
          name: `Group ${n}`,
          categoryId: n <= 3 ? "cat-proj" : null,
          tags: [],
          itemIds: ["i1", "p1"],
          pinned: false,
          useCount: 0,
          lastUsedAt: null,
          createdAt: "2026-11-01T10:00:00Z",
          updatedAt: "2026-11-01T10:00:00Z",
          deletedAt: null,
        })),
        // 8 document groups (2 in Notes, 6 uncategorized).
        ...[1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({
          id: `d${n}`,
          name: `Document ${n}`,
          categoryId: n <= 2 ? "cat-note" : null,
          tags: [],
          itemIds: [],
          mode: "document",
          document: `Whole document ${n} — `.repeat(200),
          pinned: false,
          useCount: 0,
          lastUsedAt: null,
          createdAt: "2026-11-01T10:00:00Z",
          updatedAt: "2026-11-01T10:00:00Z",
          deletedAt: null,
        })),
      ],
    },
    null,
    2,
  );
}

/** The imported world, opened exactly like the app opens it. */
function importedState(): StateEnvelope {
  const opened = New("/mem", "0.8.0", memPort());
  if (!opened.ok) throw new Error("store open failed");
  const applied = ImportBackup(opened.store, "replace", desktopVaultJson());
  if (!applied.ok) throw new Error(applied.error);
  return new Service(opened.store).GetState();
}

describe("§85 buildLibraryModel — nothing is invisible", () => {
  const model = buildLibraryModel(importedState());

  it("shows every live entry: 30 items + 18 groups = 48 (the report saw 5)", () => {
    expect(model.totalLive).toBe(48);
    expect(model.rows).toHaveLength(48);
    expect(model.rows.filter((r) => r.kind === "item")).toHaveLength(30);
    expect(model.rows.filter((r) => r.kind === "group")).toHaveLength(18);
  });

  it("counts uncategorized entries: 25 items + 13 groups = 38", () => {
    expect(model.uncategorizedCount).toBe(38);
  });

  it("chip counts include GROUPS, not just items (Projects: 3 groups, Notes: 2 documents)", () => {
    const byName = new Map(model.categories.map((c) => [c.name, c.entryCount]));
    expect(byName.get("Credentials")).toBe(1);
    expect(byName.get("Prompts")).toBe(4);
    expect(byName.get("Notes")).toBe(2);
    expect(byName.get("Projects")).toBe(3);
  });

  it("never puts a value in a row unless the item's visibility reads open (T3 + §59/§139 A4: redaction survives the view model)", () => {
    // §59 + §139 A4: a visibility-FULL item — and, under the flip, an
    // ABSENT one (the default read) — carries its value in state (and
    // therefore in the row); the spelled "masked" level and "partial"
    // never carry one, and groups never do.
    for (const row of model.rows) {
      if (row.visibility === "full" || row.visibility === "") {
        continue; // the open reads — covered by the §59 rows test
      }
      expect((row as LibraryRow & { value?: string }).value).toBe("");
    }
  });

  it("counts trash separately (2 trashed items)", () => {
    expect(model.trashCount).toBe(2);
    expect(model.firstRun).toBe(false);
  });

  it("marks document groups with size hints, classic groups with live member counts", () => {
    const doc = model.rowById.get("d1")!;
    expect(doc.isDocument).toBe(true);
    expect(doc.docChars).toBeGreaterThan(0);
    expect(doc.memberCount).toBeUndefined();
    const classic = model.rowById.get("g1")!;
    expect(classic.isDocument).toBe(false);
    expect(classic.memberCount).toBe(2); // i1 + p1, both live
  });
});

describe("§85 filterAndRank — the desktop's list pipeline", () => {
  const model = buildLibraryModel(importedState());

  it("all view, empty query: everything, ranked (pinned first)", () => {
    const rows = filterAndRank(model, { view: "all" }, "");
    expect(rows).toHaveLength(48);
  });

  it("category view: the subtree's items AND groups (Projects → 3 groups)", () => {
    const rows = filterAndRank(model, { view: "category", categoryId: "cat-proj" }, "");
    expect(rows).toHaveLength(3);
    expect(rows.every((r) => r.kind === "group")).toBe(true);
  });

  it("uncategorized view: the 38 the old screen never showed", () => {
    const rows = filterAndRank(model, { view: "uncategorized" }, "");
    expect(rows).toHaveLength(38);
  });

  it("instant search matches the core's engine (query 'Prompt' → that row)", () => {
    /* S9 (2026-12-18, the S2 §134 mirror): the old query 'Prompt 3' rode
     * the 1-rune word "3" as a subsequence over "Prompt 3" — exactly the
     * flood the short-word guard closes. The re-aimed query is a single
     * guard-clearing word: "Prompt" (6 runes, the name prefix; §134's
     * test-query seam — the arithmetic documented in the pin). */
    const rows = filterAndRank(model, { view: "all" }, "Prompt");
    expect(rows.map((r) => r.name)).toContain("Prompt 3");
  });

  it("search composes with the view filter (Projects + query 'Group' → Group 2)", () => {
    /* S9 re-aim: "2" (1 rune) is closed to subsequence matching — the old
     * pin's fuzzy path. "Group" (5 runes) is a name prefix of "Group 2"
     * (7 runes, 7 ≤ 20 coverage) — a guard-clearing word; all three of the
     * Projects view's groups match, the arithmetic documented per §134's
     * test-query seam. */
    const rows = filterAndRank(model, { view: "category", categoryId: "cat-proj" }, "Group");
    expect(rows).toHaveLength(3);
    expect(rows.map((r) => r.name)).toContain("Group 2");
  });
});

describe("§85 the desktop's own shapes — parented categories count subtree-wide", () => {
  it("a child category's entries count under the parent chip (§41)", () => {
    const json = JSON.stringify({
      schemaVersion: 1,
      appVersion: "1.16.0",
      encryption: { enabled: false },
      settings: { shortcut: "", startWithWindows: false, solidMode: false, glassIntensity: 0, showLast4: false, managerBounds: null },
      categories: [
        { id: "root", name: "Projects", sortOrder: 0 },
        { id: "child", name: "Hibana", sortOrder: 1, parentId: "root" },
      ],
      items: [
        { id: "a", name: "Root item", key: "", value: "v", note: "", categoryId: "root", tags: [], isSecret: false, pinned: false, useCount: 0, lastUsedAt: null, createdAt: "2026-11-01T10:00:00Z", updatedAt: "2026-11-01T10:00:00Z", deletedAt: null },
        { id: "b", name: "Child item", key: "", value: "v", note: "", categoryId: "child", tags: [], isSecret: false, pinned: false, useCount: 0, lastUsedAt: null, createdAt: "2026-11-01T10:00:00Z", updatedAt: "2026-11-01T10:00:00Z", deletedAt: null },
      ],
      groups: [],
    });
    const opened = New("/mem", "0.8.0", memPort());
    if (!opened.ok) throw new Error("store open failed");
    const applied = ImportBackup(opened.store, "replace", json);
    if (!applied.ok) throw new Error(applied.error);
    const model = buildLibraryModel(new Service(opened.store).GetState());

    const projects = model.categories.find((c) => c.name === "Projects")!;
    expect(projects.entryCount).toBe(2); // own + the subtree's
    const parentRows = filterAndRank(model, { view: "category", categoryId: "root" }, "");
    expect(parentRows).toHaveLength(2);
  });
});

/* ── §59 (Phase 2.5): the rows carry the visibility/fields columns ─────── */

describe("§59 buildLibraryModel — visibility + custom fields in the rows", () => {
  const opened = New("/mem59", "0.14.0", memPort());
  if (!opened.ok) throw new Error("store open failed");
  const s = opened.store;
  s.CreateItem({
    name: "Postal code",
    value: "4656757",
    isSecret: false,
    fields: [
      { name: "City", value: "Tehran" },
      { name: "PIN", value: "1234" },
    ],
    visibility: "partial",
  });
  s.CreateItem({
    name: "Grafana token",
    value: "glow-fried-decaf-waltz-snoop",
    isSecret: true,
    visibility: "full",
  });
  /* §139 A4: "Plain masked" spells the level — under the flip an absent
   * key reads FULL, so the redaction fixture must spell it; the absent
   * read gets its own fixture + pin. */
  s.CreateItem({ name: "Plain masked", value: "plain-value-1234567890", isSecret: true, visibility: "masked" });
  s.CreateItem({ name: "Absent default", value: "absent-reads-full-value", isSecret: true });
  const model = buildLibraryModel(new Service(s).GetState());

  it("carries the names-only fields view + the count (values never cross)", () => {
    const postal = model.rowById.get(model.rows.find((r) => r.name === "Postal code")!.id)!;
    expect(postal.fieldNames).toEqual(["City", "PIN"]);
    expect(postal.fieldsCount).toBe(2);
    // The values themselves are NOT on the row — only through getValue.
    expect(postal.value).toBe("");
  });

  it("carries the partial level (the row preview rules read it)", () => {
    const postal = model.rowById.get(model.rows.find((r) => r.name === "Postal code")!.id)!;
    expect(postal.visibility).toBe("partial");
    // The §5.2 hint crosses per its own rule — the postal value is only 7
    // UTF-16 units (< 12), so no hint: the partial preview shows plain dots.
    expect(postal.valueLast4).toBe("");
  });

  it("carries the VALUE for open reads and only them (§59 full + §139 A4's absent default)", () => {
    const grafana = model.rowById.get(model.rows.find((r) => r.name === "Grafana token")!.id)!;
    expect(grafana.visibility).toBe("full");
    expect(grafana.value).toBe("glow-fried-decaf-waltz-snoop");
    // A full item needs no last4 hint (the value itself is there).
    expect(grafana.valueLast4).toBe("");
    const plain = model.rowById.get(model.rows.find((r) => r.name === "Plain masked")!.id)!;
    expect(plain.visibility).toBe("masked");
    expect(plain.value).toBe("");
    expect(plain.valueLast4).toBe("7890");
    // §139 A4 THE FLIP: the absent key reads FULL — the value crosses.
    const absent = model.rowById.get(model.rows.find((r) => r.name === "Absent default")!.id)!;
    expect(absent.visibility).toBe("");
    expect(absent.value).toBe("absent-reads-full-value");
    expect(absent.valueLast4).toBe("");
  });
});
