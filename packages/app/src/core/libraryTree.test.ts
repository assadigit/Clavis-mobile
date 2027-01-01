/**
 * §118 regression suite — the Library tree (v0.15.0, node-pure, D36).
 *
 * Pins `buildTreeRows` (the visible-row derivation: nesting, segment order,
 * group members in `itemIds` order, reference semantics — an item under its
 * folder AND under every group referencing it — the collapsed-set behavior)
 * and `resolveDrop` (the five drag verbs through the existing dispatch
 * surface; the store's exact refusal messages; the no-op explanations), plus
 * the hit-test helper. The fixtures ride the REAL core (the §85 suite's own
 * pattern: New → ImportBackup → Service.GetState) so the tree is pinned
 * against the world the app actually renders.
 */

import { describe, expect, it } from "vitest";
import { ImportBackup, New, Service, type PersistPort } from "@clavis/core";
import { buildLibraryModel } from "./libraryModel";
import {
  acceptsDrop,
  buildTreeRows,
  contentRect,
  displayOrderSnapshot,
  folderDepth,
  folderHeight,
  hitTestRow,
  hoveredTargetKey,
  isDescendantOrSelf,
  landingHint,
  PIN_CAP,
  pinRefused,
  planDrop,
  resolveDrop,
  stickyFirst,
  stickyPinnedIds,
  windowYOf,
  type DragDescriptor,
  type TreeRow,
} from "./libraryTree";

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

/** One tree-shaped vault: nested folders, a folder-held group with members,
 *  a root-level group (the owner's sketch), a document group, a trashed
 *  member id, a dangling-category item, and an 8-deep chain for the depth
 *  refusal. */
function treeVaultJson(): string {
  const T = "2026-12-04T10:00:00Z";
  const item = (id: string, name: string, categoryId: string | null, extra: Record<string, unknown> = {}) => ({
    id,
    name,
    key: "",
    value: `value-${id}`,
    note: "",
    categoryId,
    tags: [],
    isSecret: true,
    pinned: false,
    useCount: 0,
    lastUsedAt: null,
    createdAt: T,
    updatedAt: T,
    deletedAt: null,
    ...extra,
  });
  const group = (id: string, name: string, categoryId: string | null, itemIds: string[], extra: Record<string, unknown> = {}) => ({
    id,
    name,
    categoryId,
    tags: [],
    itemIds,
    pinned: false,
    useCount: 0,
    lastUsedAt: null,
    createdAt: T,
    updatedAt: T,
    deletedAt: null,
    ...extra,
  });
  /* An 8-deep chain a1→…→a8 (a8 at depth 7): dropping a 2-high folder onto
   * a8 = 7+2 > 8 — the depth refusal; a leaf onto a8 = 8 — allowed. */
  const chain = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({
    id: `a${n}`,
    name: `Level ${n}`,
    sortOrder: 10 + n,
    ...(n > 1 ? { parentId: `a${n - 1}` } : {}),
  }));
  return JSON.stringify(
    {
      schemaVersion: 1,
      appVersion: "1.18.0",
      encryption: { enabled: false },
      settings: { shortcut: "", startWithWindows: false, solidMode: false, glassIntensity: 0, showLast4: true, managerBounds: null },
      categories: [
        { id: "c1", name: "Credentials", sortOrder: 0 },
        { id: "w", name: "Work", sortOrder: 1 },
        { id: "srv", name: "Servers", sortOrder: 0, parentId: "w" },
        ...chain,
      ],
      items: [
        item("i1", "GitHub token", "c1", { useCount: 3, lastUsedAt: T }),
        item("i2", "Backup codes", "c1"),
        item("i3", "Grafana token", "c1", { visibility: "full" }),
        item("i4", "Postal code", "c1"),
        item("i5", "Prod SSH key", "srv", { useCount: 2, lastUsedAt: T }),
        item("u1", "Quick note", null, { isSecret: false }),
        item("x1", "Dangling entry", "cat-gone"),
        /* A trashed member id — never a member row (libraryModel's rule). */
        item("t1", "Trashed member", null, { deletedAt: "2999-01-01T10:00:00Z" }),
      ],
      groups: [
        group("g1", "Deploy set", "c1", ["i1", "i3", "t1"]),
        group("g2", "Side project", null, ["i2"]),
        group("d1", "Credentials file", "c1", [], { mode: "document", document: "doc body" }),
      ],
    },
    null,
    2,
  );
}

function importedModel(): ReturnType<typeof buildLibraryModel> {
  const opened = New("/mem", "0.15.0", memPort());
  if (!opened.ok) throw new Error("store open failed");
  const applied = ImportBackup(opened.store, "replace", treeVaultJson());
  if (!applied.ok) throw new Error(applied.error);
  return buildLibraryModel(new Service(opened.store).GetState());
}

/* ── buildTreeRows ──────────────────────────────────────────────────────── */

describe("§118 buildTreeRows — the derivation", () => {
  const model = importedModel();
  const collapsed = new Set<string>();
  const rows = buildTreeRows(model, collapsed);
  const names = () => rows.map((r) => (r.rowKind === "folder" ? `F:${r.name}` : `${r.rowKind}:${r.row.name}`));
  const keys = () => rows.map((r) => r.key);

  it("renders the folder rows with depth, subtree counts, and sortOrder order", () => {
    const c1 = rows[0]!;
    expect(c1.rowKind).toBe("folder");
    if (c1.rowKind === "folder") {
      expect(c1.name).toBe("Credentials");
      expect(c1.depth).toBe(0);
      expect(c1.count).toBe(6); // i1..i4 + g1 + d1 (the §41 subtree count)
      expect(c1.expanded).toBe(true);
      expect(c1.expandable).toBe(true);
    }
    /* Work (sortOrder 1) after Credentials (0); its child Servers nested. */
    const workIdx = names().indexOf("F:Work");
    const srvIdx = names().indexOf("F:Servers");
    expect(workIdx).toBeGreaterThan(0);
    expect(srvIdx).toBe(workIdx + 1);
    const srv = rows[srvIdx]!;
    if (srv.rowKind === "folder") {
      expect(srv.depth).toBe(1);
      expect(srv.count).toBe(1); // i5 only
    }
  });

  it("segment order per folder: subfolders → groups → loose items", () => {
    const c1Idx = 0;
    /* c1 has no subfolders, so: the groups first (rank-ordered — the
     * document group "Credentials file" ties on use/lastUse and wins on
     * name, before "Deploy set"), then the loose items (rank). */
    const order = rows.slice(c1Idx + 1, c1Idx + 7).map((r) => r.key);
    expect(order).toEqual([
      "group:d1@f:c1",
      "group:g1@f:c1",
      /* g1's two live members (itemIds order — t1 tombstoned, skipped). */
      "item:i1@g:g1",
      "item:i3@g:g1",
      /* the loose items (rank: pinned → useCount → name). */
      "item:i1@f:c1",
      "item:i2@f:c1",
    ]);
  });

  it("reference semantics: an item appears under its folder AND under every group", () => {
    const i1Keys = keys().filter((k) => k.startsWith("item:i1@"));
    expect(i1Keys).toEqual(["item:i1@g:g1", "item:i1@f:c1"]);
    /* i2 sits in c1 AND in the ROOT-level group g2 (which renders at the
     * tree's foot, after every folder) — both keys present, folder first. */
    const i2Keys = keys().filter((k) => k.startsWith("item:i2@"));
    expect(i2Keys).toEqual(["item:i2@f:c1", "item:i2@g:g2"]);
  });

  it("group members render at depth+1 in itemIds order; the root: folders → root groups → root items", () => {
    const g1Idx = keys().indexOf("group:g1@f:c1");
    const m1 = rows[g1Idx + 1]!;
    const m2 = rows[g1Idx + 2]!;
    expect(m1.key).toBe("item:i1@g:g1");
    /* g1 sits at depth 1 (inside c1) — its members at depth 2. */
    expect(m1.depth).toBe(2);
    expect(m2.key).toBe("item:i3@g:g1");
    /* The chain a1..a8 follows Work; then the root level: g2 with its
     * member, then the root items by rank (name tie-break: "Dangling
     * entry" before "Quick note"). */
    const g2 = rows.find((r) => r.key === "group:g2@r");
    expect(g2).toBeDefined();
    const tail = rows.slice(-3).map((r) => r.key);
    expect(tail).toEqual(["item:i2@g:g2", "item:x1@r", "item:u1@r"]);
  });

  it("ranks entry segments: pinned → useCount → lastUsedAt → name", () => {
    /* c1's loose items: i1 (useCount 3, lastUsedAt) leads, then the rest
     * by name — the same rank the flat list's empty query shows. */
    const c1Items = rows.filter((r) => r.key.startsWith("item:") && r.key.endsWith("@f:c1"));
    expect(c1Items.map((r) => r.key)).toEqual([
      "item:i1@f:c1",
      "item:i2@f:c1",
      "item:i3@f:c1",
      "item:i4@f:c1",
    ]);
  });

  it("collapsing a folder hides its whole subtree; collapsing a group hides only members", () => {
    const withC1Collapsed = buildTreeRows(model, new Set(["c1"]));
    /* hides: d1, g1, its 2 members, and the 4 loose items = 8 rows. */
    expect(withC1Collapsed.length).toBe(rows.length - 8);
    const withG1Collapsed = buildTreeRows(model, new Set(["g1"]));
    expect(withG1Collapsed.length).toBe(rows.length - 2); // the two members only
    /* The group row itself stays, now collapsed. */
    const g1 = withG1Collapsed.find((r) => r.key === "group:g1@f:c1")!;
    expect(g1.expanded).toBe(false);
  });

  it("document groups are never expandable; a tombstoned member id never renders", () => {
    const d1 = rows.find((r) => r.key === "group:d1@f:c1")!;
    expect(d1.expandable).toBe(false);
    expect(keys().some((k) => k.includes("t1"))).toBe(false);
  });
});

/* ── resolveDrop ────────────────────────────────────────────────────────── */

describe("§118 resolveDrop — the five verbs, refusals, no-ops", () => {
  const model = importedModel();

  it("item → folder moves through updateItem; already-in is a no-op with the name", () => {
    const r = resolveDrop(model, { kind: "item", id: "i4" }, { kind: "folder", id: "srv" });
    expect(r).toEqual({
      op: "move",
      verb: "updateItem",
      payload: { id: "i4", patch: { categoryId: "srv" } },
      toast: `Moved “Postal code” to “Servers”.`,
    });
    const noop = resolveDrop(model, { kind: "item", id: "i4" }, { kind: "folder", id: "c1" });
    expect(noop).toEqual({ op: "noop", toast: `“Postal code” is already in “Credentials”.` });
  });

  it("item → group adds through addItemsToGroup; document groups refuse; members no-op", () => {
    const r = resolveDrop(model, { kind: "item", id: "i5" }, { kind: "group", id: "g1" });
    expect(r).toEqual({
      op: "move",
      verb: "addItemsToGroup",
      payload: { groupId: "g1", itemIds: ["i5"] },
      toast: `Added “Prod SSH key” to “Deploy set”.`,
    });
    const doc = resolveDrop(model, { kind: "item", id: "i5" }, { kind: "group", id: "d1" });
    expect(doc).toEqual({
      op: "refuse",
      toast: "Documents hold one file — items can't join them.",
    });
    const member = resolveDrop(model, { kind: "item", id: "i1" }, { kind: "group", id: "g1" });
    expect(member).toEqual({ op: "noop", toast: `“GitHub token” is already in “Deploy set”.` });
  });

  it("item → root lifts through updateItem's empty categoryId; root items no-op", () => {
    const r = resolveDrop(model, { kind: "item", id: "i4" }, { kind: "root" });
    expect(r).toEqual({
      op: "move",
      verb: "updateItem",
      payload: { id: "i4", patch: { categoryId: "" } },
      toast: `Moved “Postal code” to the top level.`,
    });
    const noop = resolveDrop(model, { kind: "item", id: "u1" }, { kind: "root" });
    expect(noop).toEqual({ op: "noop", toast: `“Quick note” is already at the top level.` });
  });

  it("group → folder moves through updateGroup; group → group refuses; root behaves", () => {
    const r = resolveDrop(model, { kind: "group", id: "g2" }, { kind: "folder", id: "w" });
    expect(r).toEqual({
      op: "move",
      verb: "updateGroup",
      payload: { id: "g2", patch: { categoryId: "w" } },
      toast: `Moved “Side project” to “Work”.`,
    });
    const nested = resolveDrop(model, { kind: "group", id: "g2" }, { kind: "group", id: "g1" });
    expect(nested).toEqual({
      op: "refuse",
      toast: "Groups can't nest inside groups — put both in the same folder.",
    });
    const root = resolveDrop(model, { kind: "group", id: "g1" }, { kind: "root" });
    expect(root).toEqual({
      op: "move",
      verb: "updateGroup",
      payload: { id: "g1", patch: { categoryId: "" } },
      toast: `Moved “Deploy set” to the top level.`,
    });
  });

  it("folder → folder moves through setCategoryParent; self-drops are silent no-ops", () => {
    const r = resolveDrop(model, { kind: "folder", id: "srv" }, { kind: "folder", id: "c1" });
    expect(r).toEqual({
      op: "move",
      verb: "setCategoryParent",
      payload: { id: "srv", parentId: "c1" },
      toast: `Moved “Servers” into “Credentials”.`,
    });
    const self = resolveDrop(model, { kind: "folder", id: "c1" }, { kind: "folder", id: "c1" });
    expect(self).toEqual({ op: "noop", toast: "" });
  });

  it("the store's exact refusal messages: cycles and the 8-level depth cap", () => {
    /* srv's parent w — dragging w under srv (its own child) is the cycle. */
    const cycle = resolveDrop(model, { kind: "folder", id: "w" }, { kind: "folder", id: "srv" });
    expect(cycle).toEqual({
      op: "refuse",
      toast: "cannot move a category under one of its own subcategories",
    });
    /* a8 sits at depth 7; w has the child srv (height 2) → 7 + 2 > 8. */
    const deep = resolveDrop(model, { kind: "folder", id: "w" }, { kind: "folder", id: "a8" });
    expect(deep).toEqual({
      op: "refuse",
      toast: "categories cannot nest more than 8 levels deep",
    });
    /* A leaf folder onto a8 = 7 + 1 = 8 — allowed, the cap's edge. */
    const edge = resolveDrop(model, { kind: "folder", id: "c2gone" }, { kind: "folder", id: "a8" });
    /* (c2gone does not exist — the unknown-folder refusal instead.) */
    expect(edge).toEqual({ op: "refuse", toast: "That folder is no longer available." });
    const leafOk = resolveDrop(model, { kind: "folder", id: "c1" }, { kind: "folder", id: "a8" });
    expect(leafOk.op).toBe("move");
  });

  it("folder → root lifts through setCategoryParent's null parentId", () => {
    const r = resolveDrop(model, { kind: "folder", id: "srv" }, { kind: "root" });
    expect(r).toEqual({
      op: "move",
      verb: "setCategoryParent",
      payload: { id: "srv", parentId: null },
      toast: `Moved “Servers” to the top level.`,
    });
    const noop = resolveDrop(model, { kind: "folder", id: "w" }, { kind: "root" });
    expect(noop).toEqual({ op: "noop", toast: `“Work” is already at the top level.` });
  });

  it("acceptsDrop: items accept everything; groups and folders never accept groups", () => {
    const item: DragDescriptor = { kind: "item", id: "i1" };
    const group: DragDescriptor = { kind: "group", id: "g1" };
    const folder: DragDescriptor = { kind: "folder", id: "c1" };
    expect(acceptsDrop(item, { kind: "folder", id: "x" })).toBe(true);
    expect(acceptsDrop(item, { kind: "group", id: "x" })).toBe(true);
    expect(acceptsDrop(item, { kind: "root" })).toBe(true);
    expect(acceptsDrop(group, { kind: "folder", id: "x" })).toBe(true);
    expect(acceptsDrop(group, { kind: "group", id: "x" })).toBe(false);
    expect(acceptsDrop(folder, { kind: "folder", id: "x" })).toBe(true);
    expect(acceptsDrop(folder, { kind: "group", id: "x" })).toBe(false);
  });

  it("the tree helpers: depths, heights, descendant checks, hit-testing", () => {
    expect(folderDepth(model, "a8")).toBe(7);
    expect(folderDepth(model, "w")).toBe(0);
    expect(folderHeight(model, "a1")).toBe(8);
    expect(folderHeight(model, "srv")).toBe(1);
    expect(isDescendantOrSelf(model, "w", "srv")).toBe(true);
    expect(isDescendantOrSelf(model, "w", "c1")).toBe(false);
    /* hitTestRow: the containing rect wins; no row = null. v0.20.0: the
     * TRI-ZONE reading — a 50 dp row's top third (0–16.7) reads "top"
     * (insert before), the bottom third (33.3–50) "bottom" (insert
     * after), the middle the body. §126 W3: the rects are
     * CONTENT-RELATIVE and hit-testing takes pageY + the LIVE scroll —
     * the same touch reads the same row at any scroll offset. */
    const rects = [
      { key: "a", y: 0, height: 55 },
      { key: "b", y: 65, height: 55 },
    ];
    /* a: top 0–18.3, body 18.3–36.7, bottom 36.7–55. */
    expect(hitTestRow(rects, 10, 0)).toEqual({ key: "a", zone: "top" });
    expect(hitTestRow(rects, 25, 0)).toEqual({ key: "a", zone: "body" });
    expect(hitTestRow(rects, 45, 0)).toEqual({ key: "a", zone: "bottom" });
    /* b: same thirds within its own rect. */
    expect(hitTestRow(rects, 70, 0)).toEqual({ key: "b", zone: "top" });
    expect(hitTestRow(rects, 110, 0)).toEqual({ key: "b", zone: "bottom" });
    /* y=58 falls between a (ends 55) and b (starts 65) — no row. */
    expect(hitTestRow(rects, 58, 0).key).toBeNull();
    expect(hitTestRow(rects, 999, 0).key).toBeNull();
    /* The zone boundary is exact: rel 1/3 exactly is body (< 1/3 is
     * top), rel 2/3 exactly is body (> 2/3 is bottom). a's thirds sit
     * at 55/3 ≈ 18.33 and 110/3 ≈ 36.67 — probe inside each band. */
    expect(hitTestRow(rects, 18, 0).zone).toBe("top");
    expect(hitTestRow(rects, 19, 0).zone).toBe("body");
    /* §126 W3 — content-relative rects + the live scroll: the SAME
     * page-Y reads the SAME row after the list scrolled 240 dp under
     * the finger; and a finger holding still while the content moves
     * (autoscroll) slides across rows exactly as the math says. */
    expect(hitTestRow(rects, 10 + 240, 240)).toEqual({ key: "a", zone: "top" });
    expect(hitTestRow(rects, 25 + 240, 240)).toEqual({ key: "a", zone: "body" });
    expect(hitTestRow(rects, 70 + 240, 240)).toEqual({ key: "b", zone: "top" });
    expect(hitTestRow(rects, 45 + 240, 240)).toEqual({ key: "a", zone: "bottom" });
    /* contentRect/windowYOf: the pure rect derivation — a window
     * measurement minus the scroll at measure time, and back again. */
    expect(contentRect("r", 300, 55, 240)).toEqual({ key: "r", y: 60, height: 55 });
    expect(windowYOf(310, 240)).toBe(70);
    expect(contentRect("r", windowYOf(310, 240) + 240, 55, 240)).toEqual(
      contentRect("r", 310, 55, 240),
    );
  });

  it("v1.21.0 hoveredTargetKey — the zone gaps exist only where they resolve (v0.20.0 tri-zone)", () => {
    const rows = buildTreeRows(model, new Set(), "manual");
    const folderRow = rows.find((r) => r.rowKind === "folder")!;
    const itemRow = rows.find((r) => r.rowKind === "item" && r.memberOf === null)!;
    const itemDrag: DragDescriptor = { kind: "item", id: "i1" };
    const folderDrag: DragDescriptor = { kind: "folder", id: folderRow.id };
    const groupDrag: DragDescriptor = { kind: "group", id: "g1" };
    /* Body hover: the row itself, whatever the drag kind. */
    expect(hoveredTargetKey({ key: folderRow.key, zone: "body" }, rows, itemDrag, null)).toBe(folderRow.key);
    /* Item drag over an item row's top zone → the position gap. */
    expect(hoveredTargetKey({ key: itemRow.key, zone: "top" }, rows, itemDrag, null)).toBe(`gap:${itemRow.key}`);
    /* Item drag over a FOLDER's top zone → still the folder (the most
     * common move must not grow dead space). */
    expect(hoveredTargetKey({ key: folderRow.key, zone: "top" }, rows, itemDrag, null)).toBe(folderRow.key);
    /* Folder drag over a folder row's top zone → the folder gap. */
    expect(hoveredTargetKey({ key: folderRow.key, zone: "top" }, rows, folderDrag, null)).toBe(`gap:${folderRow.key}`);
    /* Folder drag over an item row's zone → the row itself (the zone
     * belongs to the row; resolveDrop refuses with the toast). */
    expect(hoveredTargetKey({ key: itemRow.key, zone: "top" }, rows, folderDrag, null)).toBe(itemRow.key);
    expect(hoveredTargetKey({ key: itemRow.key, zone: "bottom" }, rows, folderDrag, null)).toBe(itemRow.key);
    /* Group drag over an item row's zone → the row (groups don't gap
     * among items). */
    expect(hoveredTargetKey({ key: itemRow.key, zone: "top" }, rows, groupDrag, null)).toBe(itemRow.key);
    /* The dragged row's own zone: never a gap (own slot). */
    expect(hoveredTargetKey({ key: itemRow.key, zone: "top" }, rows, itemDrag, itemRow.key)).toBe(itemRow.key);
    expect(hoveredTargetKey({ key: itemRow.key, zone: "bottom" }, rows, itemDrag, itemRow.key)).toBe(itemRow.key);
    /* Member rows: item drags gap above them (member-position); group
     * drags do not. */
    const memberRow = rows.find((r) => r.rowKind === "item" && r.memberOf !== null);
    expect(memberRow).toBeDefined();
    if (memberRow !== undefined) {
      expect(hoveredTargetKey({ key: memberRow.key, zone: "top" }, rows, itemDrag, null)).toBe(`mgap:${memberRow.key}`);
      expect(hoveredTargetKey({ key: memberRow.key, zone: "top" }, rows, groupDrag, null)).toBe(memberRow.key);
    }
  });

  it("v0.20.0 hoveredTargetKey bottom zone — the next sibling's gap, or the append-at-end", () => {
    const rows = buildTreeRows(model, new Set(), "manual");
    const folders = rows.filter((r) => r.rowKind === "folder");
    expect(folders.length).toBeGreaterThanOrEqual(2);
    const folderDrag: DragDescriptor = { kind: "folder", id: folders[0]!.id };
    /* The bottom of the FIRST folder → the second folder's gap (the
     * line below the first is the line above the second). */
    expect(hoveredTargetKey({ key: folders[0]!.key, zone: "bottom" }, rows, folderDrag, null)).toBe(`gap:${folders[1]!.key}`);
    /* The bottom of the LAST folder → the append-at-end key (the
     * previously unreachable "move to the very end"). */
    const last = folders[folders.length - 1]!;
    expect(hoveredTargetKey({ key: last.key, zone: "bottom" }, rows, folderDrag, null)).toBe(`after:${last.key}`);
    /* The dragged folder's OWN bottom never gaps (own slot) — even as
     * the last one. */
    const lastDrag: DragDescriptor = { kind: "folder", id: last.id };
    expect(hoveredTargetKey({ key: last.key, zone: "bottom" }, rows, lastDrag, last.key)).toBe(last.key);
    /* An expanded folder's CHILDREN are not its siblings: the bottom
     * of a folder whose next row is its own child still finds the next
     * SIBLING (or the append), never the child's gap. The fixture's
     * first folder (c1, with the subfolder w) pins this: its child
     * renders right below it when expanded. */
    const withChild = folders.find(
      (f) => rows[rows.findIndex((r) => r.key === f.key) + 1]?.rowKind === "folder" &&
        rows[rows.findIndex((r) => r.key === f.key) + 1]!.parentId === f.id,
    );
    if (withChild !== undefined) {
      const idx = rows.findIndex((r) => r.key === withChild.key);
      const nextSibling = rows
        .slice(idx + 1)
        .find((r) => r.rowKind === "folder" && r.parentId === withChild.parentId && r.key !== withChild.key);
      expect(
        hoveredTargetKey({ key: withChild.key, zone: "bottom" }, rows, folderDrag, null),
      ).toBe(nextSibling !== undefined ? `gap:${nextSibling.key}` : `after:${withChild.key}`);
    }
    /* Items: the bottom of a loose item → the NEXT loose item's gap in
     * the same folder, or its own after key at the segment end. */
    const loose = rows.filter((r) => r.rowKind === "item" && r.memberOf === null);
    if (loose.length >= 2) {
      const firstLoose = loose[0] as { key: string; row: { id: string } };
      const itemDrag: DragDescriptor = { kind: "item", id: firstLoose.row.id };
      expect(hoveredTargetKey({ key: firstLoose.key, zone: "bottom" }, rows, itemDrag, null)).toBe(`gap:${loose[1]!.key}`);
    }
  });

  it("v0.19.0 landingHint — the gap dock names the row it lands before", () => {
    const rows = buildTreeRows(model, new Set(), "manual");
    const itemRow = rows.find((r) => r.rowKind === "item" && r.memberOf === null)! as {
      key: string;
      row: { id: string; name: string };
    };
    const rects = [
      { key: itemRow.key, y: 40, height: 56 },
      { key: "root-drop", y: 96, height: 600 },
    ];
    /* A hovered gap key docks at the row's top with its name. */
    const hint = landingHint(`gap:${itemRow.key}`, rows, { kind: "item", id: "i2" }, rects);
    expect(hint).not.toBeNull();
    expect(hint!.kind).toBe("before");
    expect(hint!.anchorName).toBe(itemRow.row.name);
    expect(hint!.slotY).toBe(40);
    /* The hovered row's body — no landing (items are not containers). */
    expect(landingHint(itemRow.key, rows, { kind: "item", id: "i2" }, rects)).toBeNull();
  });

  it("v0.19.0 landingHint — folders and groups dock 'Into', never itself", () => {
    const rows = buildTreeRows(model, new Set(), "manual");
    const folderRow = rows.find((r) => r.rowKind === "folder")!;
    const groupRow = rows.find((r) => r.rowKind === "group" && !r.row.isDocument)! as {
      key: string;
      row: { id: string; name: string; isDocument: boolean };
    };
    const rects = [{ key: folderRow.key, y: 0, height: 56 }, { key: groupRow.key, y: 56, height: 56 }];
    /* An item drag over a folder body → "Into <folder>", docked at the
     * row's middle. */
    const intoFolder = landingHint(folderRow.key, rows, { kind: "item", id: "i1" }, rects);
    expect(intoFolder!.kind).toBe("into");
    expect(intoFolder!.anchorName).toBe(folderRow.name);
    /* A folder drag over ITS OWN body → no hint (the self-nest the
     * resolve would refuse). */
    expect(landingHint(folderRow.key, rows, { kind: "folder", id: folderRow.id }, rects)).toBeNull();
    /* An item drag over a group body → "Into <group>" (member add). */
    const intoGroup = landingHint(groupRow.key, rows, { kind: "item", id: "i1" }, rects);
    expect(intoGroup!.kind).toBe("into");
    expect(intoGroup!.anchorName).toBe(groupRow.row.name);
    /* A folder drag over a group body → no landing (the refusal). */
    expect(landingHint(groupRow.key, rows, { kind: "folder", id: folderRow.id }, rects)).toBeNull();
  });

  it("v0.19.0 landingHint — the root strip docks at the list's foot", () => {
    const rows = buildTreeRows(model, new Set(), "manual");
    const rects = [{ key: "root-drop", y: 120, height: 600 }];
    const hint = landingHint("root-drop", rows, { kind: "item", id: "i1" }, rects);
    expect(hint!.kind).toBe("root");
    /* No rect for the strip (never measured) → no hint, no crash. */
    expect(landingHint("root-drop", rows, { kind: "item", id: "i1" }, [])).toBeNull();
    /* Null hovered → no hint. */
    expect(landingHint(null, rows, { kind: "item", id: "i1" }, rects)).toBeNull();
  });

  it("v0.20.0 landingHint + resolveDrop — the after key names the row it lands after, and appends at the end", () => {
    const rows = buildTreeRows(model, new Set(), "manual");
    const folders = rows.filter((r) => r.rowKind === "folder");
    const last = folders[folders.length - 1]!;
    const rects = [{ key: last.key, y: 40, height: 56 }];
    /* The append-at-end hint docks at the hovered row with "after". */
    const hint = landingHint(`after:${last.key}`, rows, { kind: "folder", id: folders[0]!.id }, rects);
    expect(hint).not.toBeNull();
    expect(hint!.kind).toBe("after");
    expect(hint!.anchorName).toBe(last.name);
    expect(hint!.slotY).toBe(40);
    /* resolveDrop: the same drag dropped as position/beforeId null in
     * the last row's parent → moveCategory to the segment END. */
    const drag: DragDescriptor = { kind: "folder", id: folders[0]!.id };
    const action = resolveDrop(model, drag, {
      kind: "position",
      parentId: last.parentId,
      beforeId: null,
    });
    expect(action.op).toBe("move");
    if (action.op === "move") {
      expect(action.verb).toBe("moveCategory");
      expect(action.payload.id).toBe(folders[0]!.id);
    }
    /* The self-slot guard: "before myself" (the after-gap of my own
     * previous sibling when I am the last) is a silent no-op. */
    const selfDrop = resolveDrop(model, drag, {
      kind: "position",
      parentId: folders[0]!.parentId,
      beforeId: folders[0]!.id,
    });
    expect(selfDrop.op).toBe("noop");
  });

  it("v1.21.0 resolveDrop — position drops move among the same kind (moveEntry)", () => {
    const rows = buildTreeRows(model, new Set(), "manual");
    /* i1 is a loose item of c1 (Credentials): reorder it to the segment
     * end (beforeId null). */
    const i1row = rows.find((r) => r.rowKind === "item" && r.memberOf === null && r.row.id === "i1")!;
    expect(i1row.parentId).toBe("c1");
    const action = resolveDrop(model, { kind: "item", id: "i1" }, {
      kind: "position",
      parentId: "c1",
      beforeId: null,
    });
    expect(action.op).toBe("move");
    if (action.op === "move") {
      expect(action.verb).toBe("moveEntry");
      expect(action.payload["kind"]).toBe("item");
      expect(action.payload["parentId"]).toBe("c1");
      /* c1's items: i1..i4; without i1 = [i2, i3, i4]; end index = 3. */
      expect(action.payload["index"]).toBe(3);
    }
    /* Cross-folder gap: i1 into the root segment's end. */
    const cross = resolveDrop(model, { kind: "item", id: "i1" }, {
      kind: "position",
      parentId: null,
      beforeId: null,
    });
    expect(cross.op).toBe("move");
    if (cross.op === "move") {
      expect(cross.payload["parentId"]).toBeNull();
    }
    /* An item anchored before a GROUP row refuses: items sort among
     * items. */
    const refused = resolveDrop(model, { kind: "item", id: "i1" }, {
      kind: "position",
      parentId: "c1",
      beforeId: "g1",
    });
    expect(refused.op).toBe("refuse");
    /* Group gap: g1 (c1's only group) dropped before itself's segment
     * end = its current slot → the silent noop; a REAL group move uses a
     * different folder (the root's g2 segment). */
    const gSelf = resolveDrop(model, { kind: "group", id: "g1" }, {
      kind: "position",
      parentId: "c1",
      beforeId: null,
    });
    expect(gSelf).toEqual({ op: "noop", toast: "" });
    const gMove = resolveDrop(model, { kind: "group", id: "g1" }, {
      kind: "position",
      parentId: null,
      beforeId: "g2",
    });
    expect(gMove.op).toBe("move");
    if (gMove.op === "move") {
      expect(gMove.verb).toBe("moveEntry");
      expect(gMove.payload["kind"]).toBe("group");
      /* Root groups without g1 = [g2]; before g2 → index 0. */
      expect(gMove.payload["index"]).toBe(0);
    }
  });

  it("v1.21.0 resolveDrop — member-position reorders the group's itemIds", () => {
    /* g1 "Deploy set" holds [i1, i3, t1] raw (t1 is trashed — the live
     * member ROWS are [i1, i3]; the raw list keeps the tombstoned id). */
    const g = model.rowById.get("g1");
    expect(g?.kind).toBe("group");
    if (g === undefined || g.kind !== "group") return;
    expect(g.itemIds).toEqual(["i1", "i3", "t1"]);
    /* Move i3 before i1 (i3 currently follows i1 — a real reorder). */
    const action = resolveDrop(model, { kind: "item", id: "i3" }, {
      kind: "member-position",
      groupId: "g1",
      beforeId: "i1",
    });
    expect(action.op).toBe("move");
    if (action.op === "move") {
      expect(action.verb).toBe("reorderGroupItems");
      /* The full next order: [i3, i1, t1] (t1 keeps its tail slot). */
      expect(action.payload["itemIds"]).toEqual(["i3", "i1", "t1"]);
    }
    /* Moving i1 before i3 = its current slot → the silent noop. */
    const same = resolveDrop(model, { kind: "item", id: "i1" }, {
      kind: "member-position",
      groupId: "g1",
      beforeId: "i3",
    });
    expect(same).toEqual({ op: "noop", toast: "" });
    /* Dropping before itself = no order change = silent noop. */
    const self = resolveDrop(model, { kind: "item", id: "i1" }, {
      kind: "member-position",
      groupId: "g1",
      beforeId: "i1",
    });
    expect(self).toEqual({ op: "noop", toast: "" });
  });
});

/* ── the FULL-CHAIN integration (v0.20.1): resolveDrop → Dispatch → the
 * rebuilt tree — the test v0.20.0 shipped without. The release path in
 * TreeList does exactly this: resolveDrop picks the verb + payload, the
 * session dispatch runs service.Dispatch(action, JSON.stringify(payload)),
 * the model rebuilds from GetState, and buildTreeRows must SHOW the new
 * order. Every case here mirrors a gesture the owner performs. ──────── */

describe("v0.20.1 the full-chain drag: resolve → dispatch → rebuilt rows", () => {
  /** The exact device pipeline: open → import → (resolve → dispatch →
   * re-read) → rows. Returns the service so each `it` drives its own
   * moves against a fresh vault. */
  function fresh() {
    const opened = New("/mem", "0.15.0", memPort());
    if (!opened.ok) throw new Error("store open failed");
    const applied = ImportBackup(opened.store, "replace", treeVaultJson());
    if (!applied.ok) throw new Error(applied.error);
    const service = new Service(opened.store);
    const dispatch = (action: string, payload: Record<string, unknown>) =>
      service.Dispatch(action, JSON.stringify(payload)) as Record<string, unknown>;
    const rows = () =>
      buildTreeRows(buildLibraryModel(service.GetState()), new Set<string>(), "manual");
    const folderNames = () =>
      rows()
        .filter((r) => r.rowKind === "folder" && r.depth === 0)
        .map((r) => (r.rowKind === "folder" ? r.name : ""));
    return { dispatch, rows, folderNames, service };
  }

  it("applies a folder reorder: the AFTER drop (the v0.20.0 gap, now bottom-third)", () => {
    const { dispatch, folderNames, service } = fresh();
    expect(folderNames()).toEqual(["Credentials", "Work", "Level 1"]);
    /* The gesture: drag "Credentials" below "Work" — the bottom-third of
     * Work. hoveredTargetKey says after:<work>; targetOfKey maps it to
     * position { parentId: null, beforeId: null } (the append-at-end);
     * resolveDrop turns it into moveCategory index=1 (append). */
    const action = resolveDrop(
      buildLibraryModel(service.GetState()),
      { kind: "folder", id: "c1" },
      { kind: "position", parentId: null, beforeId: null },
    );
    expect(action.op).toBe("move");
    const r = dispatch(action.op === "move" ? action.verb : "", action.op === "move" ? action.payload : {});
    expect(r["ok"]).toBe(true);
    expect(folderNames()).toEqual(["Work", "Level 1", "Credentials"]);
  });

  it("applies a folder reorder: the BEFORE drop (the gap above)", () => {
    const { dispatch, folderNames, service } = fresh();
    expect(folderNames()).toEqual(["Credentials", "Work", "Level 1"]);
    /* Drag "Work" above "Credentials": gap:<credentials> → position
     * { parentId: null, beforeId: "c1" } → moveCategory index 0. */
    const action = resolveDrop(
      buildLibraryModel(service.GetState()),
      { kind: "folder", id: "w" },
      { kind: "position", parentId: null, beforeId: "c1" },
    );
    expect(action.op).toBe("move");
    const r = dispatch(action.op === "move" ? action.verb : "", action.op === "move" ? action.payload : {});
    expect(r["ok"]).toBe(true);
    expect(folderNames()).toEqual(["Work", "Credentials", "Level 1"]);
  });

  it("applies an item reorder within a folder", () => {
    const { dispatch, rows, service } = fresh();
    const itemNames = () =>
      rows()
        .filter((r) => r.rowKind === "item" && r.memberOf === null)
        .map((r) => (r.rowKind === "item" ? r.row.name : ""));
    /* i1..i4 loose in c1, rank order: GitHub, Backup, Grafana, Postal.
     * Drag "Postal" (i4) above "Backup codes" (i2). */
    expect(itemNames().slice(0, 4)).toEqual(["GitHub token", "Backup codes", "Grafana token", "Postal code"]);
    const action = resolveDrop(
      buildLibraryModel(service.GetState()),
      { kind: "item", id: "i4" },
      { kind: "position", parentId: "c1", beforeId: "i2" },
    );
    expect(action.op).toBe("move");
    const r = dispatch(action.op === "move" ? action.verb : "", action.op === "move" ? action.payload : {});
    expect(r["ok"]).toBe(true);
    expect(itemNames().slice(0, 4)).toEqual(["GitHub token", "Postal code", "Backup codes", "Grafana token"]);
  });

  it("applies a member reorder inside a group", () => {
    const { dispatch, rows, service } = fresh();
    const members = () =>
      rows()
        .filter((r) => r.rowKind === "item" && r.memberOf === "g1")
        .map((r) => (r.rowKind === "item" ? r.row.name : ""));
    expect(members()).toEqual(["GitHub token", "Grafana token"]);
    /* Drag "Grafana token" (i3) above "GitHub token" (i1) inside g1. */
    const action = resolveDrop(
      buildLibraryModel(service.GetState()),
      { kind: "item", id: "i3" },
      { kind: "member-position", groupId: "g1", beforeId: "i1" },
    );
    expect(action.op).toBe("move");
    const r = dispatch(action.op === "move" ? action.verb : "", action.op === "move" ? action.payload : {});
    expect(r["ok"]).toBe(true);
    expect(members()).toEqual(["Grafana token", "GitHub token"]);
  });
});

/* ── v0.20.1: the reorder-visibility regression (the device report) ───── */

describe("v0.20.1 the sort-mode trap: a reorder under a finding sort, and the manual switch", () => {
  function fresh() {
    const opened = New("/mem", "0.15.0", memPort());
    if (!opened.ok) throw new Error("store open failed");
    const applied = ImportBackup(opened.store, "replace", treeVaultJson());
    if (!applied.ok) throw new Error(applied.error);
    const service = new Service(opened.store);
    const dispatch = (action: string, payload: Record<string, unknown>) =>
      service.Dispatch(action, JSON.stringify(payload)) as Record<string, unknown>;
    return { dispatch, service };
  }

  it("THE TRAP: moveCategory writes sortOrder but name-asc rows re-sort by name (the drop reads as a no-op)", () => {
    const { dispatch, service } = fresh();
    const model0 = buildLibraryModel(service.GetState());
    /* Manual: c1, w, a1. Name-asc: "Credentials" < "Level 1" < "Work". */
    expect(
      buildTreeRows(model0, new Set(), "manual")
        .filter((r) => r.rowKind === "folder" && r.depth === 0)
        .map((r) => (r.rowKind === "folder" ? r.name : "")),
    ).toEqual(["Credentials", "Work", "Level 1"]);
    expect(
      buildTreeRows(model0, new Set(), "name-asc")
        .filter((r) => r.rowKind === "folder" && r.depth === 0)
        .map((r) => (r.rowKind === "folder" ? r.name : "")),
    ).toEqual(["Credentials", "Level 1", "Work"]);
    /* The drop: "after Work" at the top level (the append-at-end) — in
     * MANUAL rows this moves c1 below w. The verb lands: */
    const r = dispatch("moveCategory", { id: "c1", parentId: null, index: 1 });
    expect(r["ok"]).toBe(true);
    const model1 = buildLibraryModel(service.GetState());
    /* The manual order changed (the move really happened)... */
    expect(
      buildTreeRows(model1, new Set(), "manual")
        .filter((r) => r.rowKind === "folder" && r.depth === 0)
        .map((r) => (r.rowKind === "folder" ? r.name : "")),
    ).toEqual(["Work", "Credentials", "Level 1"]);
    /* ...but under name-asc the rows are IDENTICAL to before the drop —
     * exactly the owner's "it doesn't work" (the position was written,
     * the sort hid it). This is why a committed position drop must
     * switch the tree to manual (TreeList's onManualSortNeeded). */
    expect(
      buildTreeRows(model1, new Set(), "name-asc")
        .filter((r) => r.rowKind === "folder" && r.depth === 0)
        .map((r) => (r.rowKind === "folder" ? r.name : "")),
    ).toEqual(["Credentials", "Level 1", "Work"]);
  });

  it("the same-parent folder reorder toasts 'Reordered' (not 'Moved to the top level')", () => {
    const { service } = fresh();
    const model = buildLibraryModel(service.GetState());
    /* c1 → after w, both top-level: a same-parent reorder. */
    const action = resolveDrop(model, { kind: "folder", id: "c1" }, {
      kind: "position",
      parentId: null,
      beforeId: null,
    });
    expect(action.op).toBe("move");
    if (action.op === "move") {
      expect(action.toast).toBe("Reordered “Credentials”.");
    }
    /* A re-parenting drop still names the destination folder. */
    const nested = resolveDrop(model, { kind: "folder", id: "c1" }, {
      kind: "position",
      parentId: "w",
      beforeId: null,
    });
    expect(nested.op).toBe("move");
    if (nested.op === "move") {
      expect(nested.toast).toBe("Moved “Credentials” into “Work”.");
    }
  });
});

/* ── §122: the Custom-order round — the freeze + the re-anchored drop ──── */

describe("§122 the Custom-order round: displayOrderSnapshot + planDrop", () => {
  function fresh() {
    const opened = New("/mem", "0.15.0", memPort());
    if (!opened.ok) throw new Error("store open failed");
    const applied = ImportBackup(opened.store, "replace", treeVaultJson());
    if (!applied.ok) throw new Error(applied.error);
    const service = new Service(opened.store);
    const dispatch = (action: string, payload: Record<string, unknown>) =>
      service.Dispatch(action, JSON.stringify(payload)) as Record<string, unknown>;
    return { dispatch, service };
  }

  /** The top-level folder names a rows set shows, in row order. */
  const topFolders = (rows: ReturnType<typeof buildTreeRows>): string[] =>
    rows.filter((r) => r.rowKind === "folder" && r.depth === 0).map((r) => (r.rowKind === "folder" ? r.name : ""));

  /** The loose item names under Credentials, in row order. */
  const credItems = (rows: ReturnType<typeof buildTreeRows>): string[] =>
    rows
      .filter((r) => r.rowKind === "item" && r.memberOf === null && r.parentId === "c1")
      .map((r) => (r.rowKind === "item" ? r.row.name : ""));

  it("the freeze round-trip: applyTreeOrder(name-asc rows) → manual renders the name-asc order", () => {
    const { dispatch, service } = fresh();
    const model = buildLibraryModel(service.GetState());
    const shown = buildTreeRows(model, new Set(), "name-asc");
    /* The fixture's two orders genuinely differ (the trap's ground):
     * manual c1,w,a1 vs name-asc Credentials,Level 1,Work. */
    expect(topFolders(buildTreeRows(model, new Set(), "manual"))).toEqual(["Credentials", "Work", "Level 1"]);
    expect(topFolders(shown)).toEqual(["Credentials", "Level 1", "Work"]);
    const snap = displayOrderSnapshot(shown);
    const r = dispatch("applyTreeOrder", { categories: snap.categories, entries: snap.entries });
    expect(r["ok"]).toBe(true);
    const after = buildLibraryModel(service.GetState());
    expect(topFolders(buildTreeRows(after, new Set(), "manual"))).toEqual(["Credentials", "Level 1", "Work"]);
    /* The loose items under c1 ride the same freeze (the finding rank
     * order becomes the explicit ranks). */
    expect(credItems(buildTreeRows(after, new Set(), "manual"))).toEqual(
      credItems(buildTreeRows(model, new Set(), "name-asc")),
    );
  });

  it("the freeze snapshots entries at 1..n (0 stays 'never ordered') and folders at 0..n-1", () => {
    const { service } = fresh();
    const model = buildLibraryModel(service.GetState());
    const snap = displayOrderSnapshot(buildTreeRows(model, new Set(), "name-asc"));
    const cat = snap.categories.find((c) => c.id === "w");
    const entry = snap.entries.find((e) => e.id === "i1");
    expect(cat?.sortOrder).toBe(2); /* Credentials 0, Level 1 1, Work 2 */
    expect(entry?.sortOrder).toBeGreaterThan(0);
    expect(snap.entries.every((e) => e.sortOrder >= 1)).toBe(true);
    /* Member rows never ride the snapshot (itemIds owns them). */
    expect(snap.entries.filter((e) => ["i1", "i3"].includes(e.id)).length).toBe(2); /* their loose rows */
  });

  it("planDrop in manual mode is resolveDrop verbatim (no freeze: the display IS the ranks)", () => {
    const { service } = fresh();
    const model = buildLibraryModel(service.GetState());
    const rows = buildTreeRows(model, new Set(), "manual");
    const plan = planDrop(model, rows, "manual", { kind: "folder", id: "w" }, {
      kind: "position",
      parentId: null,
      beforeId: null,
    });
    expect(plan.freeze).toBeNull();
    expect(plan.action.op).toBe("move");
  });

  it("THE TRAP CLOSED: a folder drop under name-asc re-anchors to the DISPLAYED segment (the old silent noop is gone)", () => {
    const { dispatch, service } = fresh();
    const model = buildLibraryModel(service.GetState());
    const rows = buildTreeRows(model, new Set(), "name-asc");
    /* Displayed: Credentials, Level 1, Work. The owner drags Work onto
     * the gap above Level 1 — a real visual move. resolveDrop ALONE reads
     * the manual ranks (w already sits before a1 there) and answers a
     * silent noop; planDrop freezes + re-anchors instead. */
    const raw = resolveDrop(model, { kind: "folder", id: "w" }, { kind: "position", parentId: null, beforeId: "a1" });
    expect(raw.op).toBe("noop"); /* the trap, documented */
    const plan = planDrop(model, rows, "name-asc", { kind: "folder", id: "w" }, {
      kind: "position",
      parentId: null,
      beforeId: "a1",
    });
    expect(plan.freeze).not.toBeNull();
    expect(plan.action.op).toBe("move");
    if (plan.action.op === "move" && plan.freeze !== null) {
      expect(plan.action.payload["index"]).toBe(1); /* before Level 1 among [Credentials, Level 1] */
      const r0 = dispatch("applyTreeOrder", { categories: plan.freeze.categories, entries: plan.freeze.entries });
      expect(r0["ok"]).toBe(true);
      const r1 = dispatch(plan.action.verb, plan.action.payload);
      expect(r1["ok"]).toBe(true);
      const after = buildTreeRows(buildLibraryModel(service.GetState()), new Set(), "manual");
      /* The screen the owner saw, with Work where the finger left it. */
      expect(topFolders(after)).toEqual(["Credentials", "Work", "Level 1"]);
    }
  });

  it("the visual same-slot drop under a finding sort: freeze only, no move verb", () => {
    const { service } = fresh();
    const model = buildLibraryModel(service.GetState());
    const rows = buildTreeRows(model, new Set(), "name-asc");
    /* Displayed: Credentials, Level 1, Work. Dragging Level 1 above Work
     * changes nothing ON SCREEN (it is already above Work) — the plan
     * freezes (the ranks become the displayed order) but moves nothing.
     * The OLD path dispatched a phantom move off the manual ranks. */
    const plan = planDrop(model, rows, "name-asc", { kind: "folder", id: "a1" }, {
      kind: "position",
      parentId: null,
      beforeId: "w",
    });
    expect(plan.freeze).not.toBeNull();
    expect(plan.action.op).toBe("noop");
  });

  it("an item drop under name-asc lands at its DISPLAYED slot (freeze + re-anchored index)", () => {
    const { dispatch, service } = fresh();
    const model = buildLibraryModel(service.GetState());
    const rows = buildTreeRows(model, new Set(), "name-asc");
    const shown = credItems(rows); /* Backup codes, GitHub token, Grafana token, Postal code */
    expect(shown).toEqual(["Backup codes", "GitHub token", "Grafana token", "Postal code"]);
    /* Drag Postal code (displayed 4th) above Backup codes (displayed 1st). */
    const plan = planDrop(model, rows, "name-asc", { kind: "item", id: "i4" }, {
      kind: "position",
      parentId: "c1",
      beforeId: "i2",
    });
    expect(plan.freeze).not.toBeNull();
    expect(plan.action.op).toBe("move");
    if (plan.action.op === "move" && plan.freeze !== null) {
      expect(plan.action.payload["index"]).toBe(0);
      expect(dispatch("applyTreeOrder", { categories: plan.freeze.categories, entries: plan.freeze.entries })["ok"]).toBe(true);
      expect(dispatch(plan.action.verb, plan.action.payload)["ok"]).toBe(true);
      expect(credItems(buildTreeRows(buildLibraryModel(service.GetState()), new Set(), "manual"))).toEqual([
        "Postal code",
        "Backup codes",
        "GitHub token",
        "Grafana token",
      ]);
    }
  });

  it("a member-position drop under name-asc: freeze only — the members' itemIds never diverge from the display", () => {
    const { service } = fresh();
    const model = buildLibraryModel(service.GetState());
    const rows = buildTreeRows(model, new Set(), "name-asc");
    const plan = planDrop(model, rows, "name-asc", { kind: "item", id: "i3" }, {
      kind: "member-position",
      groupId: "g1",
      beforeId: "i1",
    });
    expect(plan.freeze).not.toBeNull();
    expect(plan.action.op).toBe("move");
    if (plan.action.op === "move") {
      expect(plan.action.verb).toBe("reorderGroupItems");
    }
  });

  it("applyTreeOrder refuses unknown ids (the store's own notFound voice)", () => {
    const { dispatch } = fresh();
    const r0 = dispatch("applyTreeOrder", { categories: [{ id: "nope", sortOrder: 0 }], entries: [] });
    expect(r0["ok"]).toBe(false);
    const r1 = dispatch("applyTreeOrder", { categories: [], entries: [{ id: "nope", sortOrder: 1 }] });
    expect(r1["ok"]).toBe(false);
  });
});

/* ── §126 W3 — the drag engine rework's pure-half tests ─────────────────── */

describe("§126 W3 the drag rework: content-relative hit-testing", () => {
  const rects = [
    { key: "a", y: 0, height: 55 },
    { key: "b", y: 65, height: 55 },
    { key: "c", y: 130, height: 55 },
  ];

  it("THE STALE-SCROLL REGRESSION: rects measured once stay valid at any scroll offset (no mid-scroll re-measure)", () => {
    /* The drag started at scrollY=0 (rects measured then). The list
     * then autoscrolls +280; the finger rides the SAME visual rows.
     * Window-coord rects would read rows 280+ off — the §118 bug
     * class. Content-relative rects + pageY − scrollY stay exact. */
    const scrollY = 280;
    expect(hitTestRow(rects, 10 + scrollY, scrollY)).toEqual({ key: "a", zone: "top" });
    expect(hitTestRow(rects, 100 + scrollY, scrollY)).toEqual({ key: "b", zone: "body" });
    expect(hitTestRow(rects, 150 + scrollY, scrollY)).toEqual({ key: "c", zone: "body" });
    /* A finger holding pageY=150 while the content scrolls under it
     * slides across rows, exactly as the math says: scroll 0 → c's
     * body (content-y 150, c spans 130–185); scroll 20 → c's top band
     * (content-y 130, rel 0 = the insert-before edge); scroll 100 →
     * a's bottom (content-y 50, rel 0.909). The OLD engine measured
     * window rects once at drag start — the same finger read ONE
     * frozen row the whole drag. */
    expect(hitTestRow(rects, 150, 0)).toEqual({ key: "c", zone: "body" });
    expect(hitTestRow(rects, 150, 20)).toEqual({ key: "c", zone: "top" });
    expect(hitTestRow(rects, 150, 100)).toEqual({ key: "a", zone: "bottom" });
  });

  it("contentRect is the measured window rect minus the scroll at measure time (the rect-derivation purity)", () => {
    /* Measured at scrollY=240, the row's window top is 300 — its
     * content offset is 60, at ANY later scroll. */
    const r = contentRect("x", 300, 55, 240);
    expect(r).toEqual({ key: "x", y: 60, height: 55 });
    /* Round trip: window position derives back from offset + scroll. */
    expect(r.y + 240).toBe(300);
    expect(r.y + 500).toBe(560); /* scrolled on: same row, new window y */
    expect(windowYOf(310, 240)).toBe(70);
  });

  it("landingHint's slot rects are content-relative too (the dock re-derives the window position per discrete render)", () => {
    /* A gap landing measured at scrollY=0: slotY is the CONTENT
     * offset. The dock adds the live scroll at render — the chip
     * lands on the row wherever the list has scrolled to. */
    const rows = buildTreeRows(model2(), new Set(), "manual");
    const itemRow = rows.find((r) => r.rowKind === "item" && r.memberOf === null)!;
    const contentRects = [contentRect(itemRow.key, 100, 55, 40)];
    const hint = landingHint(`gap:${itemRow.key}`, rows, { kind: "item", id: "zz" }, contentRects);
    expect(hint).not.toBeNull();
    expect(hint!.slotY).toBe(60); /* 100 − 40: scroll-invariant */
    expect(hint!.slotY + 40).toBe(100); /* + the scroll at measure = window */
  });
});

/** A minimal one-item model for the W3 landing tests (the shared fixture
 *  above carries its own tree; this one stays tiny — the memPort idiom). */
function model2() {
  const opened = New("/mem2", "0.15.0", memPort());
  if (!opened.ok) throw new Error("store open failed");
  const service = new Service(opened.store);
  service.Dispatch("createItem", JSON.stringify({ name: "Alpha", key: "a", value: "v" }));
  return buildLibraryModel(service.GetState() as never);
}

/* ── UX Round 17 §194 ask 5: pin = always-on-top (cap 5 per level) ──────── */

/** A pin-shaped vault: one folder holding manual-sorted items + groups, a
 *  second folder for the "another level" pins, and two top folders — one
 *  pinned (the §51 mini-palette flag an old vault can carry). */
function pinVaultJson(opts: { pinnedItems?: number; useCounts?: number[] } = {}): string {
  const T = "2027-01-01T10:00:00Z";
  const pinnedItems = opts.pinnedItems ?? 1;
  const uses = opts.useCounts ?? [];
  const item = (id: string, name: string, categoryId: string | null, sortOrder: number, pinned: boolean, useCount: number) => ({
    id, name, key: "", value: `value-${id}`, note: "", categoryId, tags: [], isSecret: true,
    pinned, useCount, lastUsedAt: null, createdAt: T, updatedAt: T, deletedAt: null,
    ...(sortOrder > 0 ? { sortOrder } : {}),
  });
  const group = (id: string, name: string, categoryId: string | null, sortOrder: number, pinned: boolean) => ({
    id, name, categoryId, tags: [], itemIds: [], pinned, useCount: 0, lastUsedAt: null,
    createdAt: T, updatedAt: T, deletedAt: null,
    ...(sortOrder > 0 ? { sortOrder } : {}),
  });
  const items = [
    item("m1", "Manual one", "f1", 1, false, 1),
    item("m2", "Manual two", "f1", 2, false, 2),
    item("m3", "Manual three", "f1", 3, false, 3),
    ...Array.from({ length: Math.max(0, pinnedItems - 1) }, (_, k) =>
      item(`p${k + 2}`, `Pinned ${k + 2}`, "f1", 0, true, uses[k + 1] ?? (k + 1))),
    item("p1", "Pinned one", "f1", 0, true, uses[0] ?? 9),
    item("o1", "Other level", "f2", 1, false, 1),
    item("r1", "Root loose", null, 0, false, 1),
  ];
  return JSON.stringify({
    schemaVersion: 1,
    appVersion: "0.51.0",
    encryption: { enabled: false },
    settings: { shortcut: "", startWithWindows: false, solidMode: false, glassIntensity: 0, showLast4: true, managerBounds: null },
    categories: [
      { id: "f1", name: "Wallet", sortOrder: 0 },
      { id: "f2", name: "Archive", sortOrder: 1 },
      { id: "top", name: "Pinned top", sortOrder: 2, pinned: true },
      { id: "z", name: "Zeta", sortOrder: 0 },
    ],
    items,
    groups: [
      group("gm1", "Group manual", "f1", 1, false),
      group("gp1", "Group pinned", "f1", 0, true),
    ],
  });
}

function pinModel(opts?: { pinnedItems?: number; useCounts?: number[] }): ReturnType<typeof buildLibraryModel> {
  const opened = New(`/mem-pin-${Math.random()}`, "0.15.0", memPort());
  if (!opened.ok) throw new Error("store open failed");
  const applied = ImportBackup(opened.store, "replace", pinVaultJson(opts));
  if (!applied.ok) throw new Error(applied.error);
  return buildLibraryModel(new Service(opened.store).GetState());
}

/** The LOOSE entry names (members excluded) of one kind at one level, in
 *  display order — the typed walk the pins read (the row union narrows here). */
function levelNames(
  rows: ReadonlyArray<TreeRow>,
  kind: "item" | "group",
  parentId: string | null,
): string[] {
  return rows.flatMap((r) => (r.rowKind === kind && r.parentId === parentId && r.memberOf === null ? [r.row.name] : []));
}

describe("UX Round 17 §194 ask 5 — pin = always-on-top (the manual tree)", () => {
  it("with 3 manual-sorted entries and 1 pinned entry at the same level, the pinned one renders first", () => {
    const rows = buildTreeRows(pinModel(), new Set(), "manual");
    const items = levelNames(rows, "item", "f1");
    expect(items[0]).toBe("Pinned one"); /* sticky beats sortOrder 1..3 */
    expect(items.slice(1)).toEqual(["Manual one", "Manual two", "Manual three"]);
    /* the same rule for groups at the level */
    const groups = levelNames(rows, "group", "f1");
    expect(groups).toEqual(["Group pinned", "Group manual"]);
    /* the root level too (a loose root item is its own segment) */
    const root = levelNames(rows, "item", null);
    expect(root).toEqual(["Root loose"]);
  });

  it("…and in EVERY sort mode (the owner's rule, 2027-01-02): the sort orders the un-pinned rows beneath the sticky ones", () => {
    for (const mode of ["manual", "name-asc", "name-desc", "recent-used", "recent-added"] as const) {
      const rows = buildTreeRows(pinModel(), new Set(), mode);
      const items = levelNames(rows, "item", "f1");
      expect(items[0], mode).toBe("Pinned one");
      expect(items.slice(1).sort(), mode).toEqual(["Manual one", "Manual three", "Manual two"]);
      expect(levelNames(rows, "group", "f1")[0], mode).toBe("Group pinned");
      const tops = rows.filter((r) => r.rowKind === "folder" && r.depth === 0).map((r) => (r.rowKind === "folder" ? r.name : "?"));
      expect(tops[0], mode).toBe("Pinned top");
    }
  });

  it("pinned folders ride the top of their level; their children keep their own order inside", () => {
    const rows = buildTreeRows(pinModel(), new Set(), "manual");
    const tops = rows.filter((r) => r.rowKind === "folder" && r.depth === 0).map((r) => (r.rowKind === "folder" ? r.name : "?"));
    /* sortOrder says Wallet(0) Zeta(0) Archive(1) Pinned top(2) — the pin
     * lifts "Pinned top" above them all; the unpinned keep (sortOrder, name) */
    expect(tops).toEqual(["Pinned top", "Wallet", "Zeta", "Archive"]);
    const pinnedRow = rows.find((r) => r.rowKind === "folder" && r.id === "top");
    expect(pinnedRow?.rowKind === "folder" && pinnedRow.pinned).toBe(true);
    /* inside Wallet the manual order is untouched by the parent pin */
    const walletItems = levelNames(rows, "item", "f1");
    expect(walletItems).toEqual(["Pinned one", "Manual one", "Manual two", "Manual three"]);
  });

  it("a vault with 7 favorites at one level loads with the top 5 by byRank sticky — all 7 stay pinned", () => {
    /* useCount ranks them: p1 9, p2 8 … p7 3 — the top five by rank are sticky,
     * p6/p7 stay pinned (Favorites lists them) and fall back into the manual order */
    const model = pinModel({ pinnedItems: 7, useCounts: [9, 8, 7, 6, 5, 4, 3] });
    const rows = buildTreeRows(model, new Set(), "manual");
    const walletItems = levelNames(rows, "item", "f1");
    expect(walletItems.slice(0, 5)).toEqual(["Pinned one", "Pinned 2", "Pinned 3", "Pinned 4", "Pinned 5"]);
    /* the two beyond the cap ride the manual block (never-ordered → byRank) */
    expect(walletItems.slice(5)).toEqual(["Manual one", "Manual two", "Manual three", "Pinned 6", "Pinned 7"]);
    /* the Favorites view's own rule — every pinned row, all seven */
    expect(model.rows.filter((r) => r.kind === "item" && r.pinned && r.categoryId === "f1").length).toBe(7);
  });

  it("the cap refuses the SIXTH pin at a level — never across levels, never an unpin, never an unknown row", () => {
    expect(PIN_CAP).toBe(5);
    /* five pinned at Wallet's item level: a sixth manual entry refuses … */
    const full = pinModel({ pinnedItems: 5 });
    expect(pinRefused(full, { kind: "item", id: "m1" })).toBe(true);
    /* … while four pinned leave room (the fifth is allowed) */
    expect(pinRefused(pinModel({ pinnedItems: 4 }), { kind: "item", id: "m1" })).toBe(false);
    /* an already-pinned row never refuses (unpinning is always allowed) */
    expect(pinRefused(full, { kind: "item", id: "p1" })).toBe(false);
    /* another level (Archive) has its own budget */
    expect(pinRefused(full, { kind: "item", id: "o1" })).toBe(false);
    /* the kind is its own level: groups at Wallet are not items */
    expect(pinRefused(full, { kind: "group", id: "gm1" })).toBe(false);
    /* folders: the top level's budget */
    expect(pinRefused(full, { kind: "category", id: "f1" })).toBe(false);
    /* unknown rows never refuse (the verb's own not-found is the refusal) */
    expect(pinRefused(full, { kind: "item", id: "gone" })).toBe(false);
    expect(pinRefused(full, { kind: "category", id: "gone" })).toBe(false);
  });

  it("stickyFirst / stickyPinnedIds — the pure half of the placement", () => {
    const rank = (a: { id: string; pinned: boolean }, b: { id: string; pinned: boolean }) => a.id.localeCompare(b.id);
    const base = (a: { id: string; pinned: boolean }, b: { id: string; pinned: boolean }) => a.id.localeCompare(b.id);
    const rows = ["a", "b", "c", "d", "e", "f", "g"].map((id, i) => ({ id, pinned: i < 6 }));
    expect([...stickyPinnedIds(rows, rank)].sort()).toEqual(["a", "b", "c", "d", "e"]);
    expect([...stickyPinnedIds(rows.slice(0, 3), rank)].sort()).toEqual(["a", "b", "c"]);
    const sorted = [...rows].sort(stickyFirst(new Set(["c", "z"]), rank, base));
    expect(sorted.map((r) => r.id)).toEqual(["c", "a", "b", "d", "e", "f", "g"]);
    /* THE OWNER'S RULE (2027-01-02 — both apps): the finding sorts float
       the pins too; the un-pinned rows follow in the sort's own order */
    const model = pinModel();
    const byName = buildTreeRows(model, new Set(), "name-asc");
    expect(levelNames(byName, "item", "f1")).toEqual(["Pinned one", "Manual one", "Manual three", "Manual two"]);
  });

  it("the drag math still reads the STORE order (manualRowCmp is the drop index's frame of reference)", () => {
    /* dropping Manual three BEFORE Manual one resolves an index in the store's
     * sibling order (sortOrder asc) — the display re-floats the sticky pin */
    const model = pinModel();
    const action = resolveDrop(model, { kind: "item", id: "m3" }, { kind: "position", parentId: "f1", beforeId: "m1" });
    expect(action.op).toBe("move");
    if (action.op === "move") {
      expect(action.verb).toBe("moveEntry");
      expect(action.payload).toEqual({ kind: "item", id: "m3", parentId: "f1", index: 0 });
    }
  });
});
