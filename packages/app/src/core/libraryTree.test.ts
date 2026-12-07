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
  folderDepth,
  folderHeight,
  hitTestRow,
  hoveredTargetKey,
  isDescendantOrSelf,
  landingHint,
  resolveDrop,
  type DragDescriptor,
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
    /* hitTestRow: the containing rect wins; no row = null. v1.21.0: the
     * top EDGE_ZONE band reads atTopEdge (the gap drop); the row body
     * stays the row. */
    const rects = [
      { key: "a", y: 0, height: 50 },
      { key: "b", y: 60, height: 50 },
    ];
    /* y=10 sits in a's top edge band (a starts at 0); y=70 in b's. */
    expect(hitTestRow(rects, 10)).toEqual({ key: "a", atTopEdge: true });
    expect(hitTestRow(rects, 70)).toEqual({ key: "b", atTopEdge: true });
    expect(hitTestRow(rects, 55).key).toBeNull();
    expect(hitTestRow(rects, 999).key).toBeNull();
    expect(hitTestRow(rects, 30).atTopEdge).toBe(false);
    expect(hitTestRow(rects, 100).atTopEdge).toBe(false);
    /* A short row's whole top half is the edge (min(14, h/2)). */
    const short = [{ key: "s", y: 0, height: 20 }];
    expect(hitTestRow(short, 9).atTopEdge).toBe(true);
    expect(hitTestRow(short, 11).atTopEdge).toBe(false);
  });

  it("v1.21.0 hoveredTargetKey — the edge gap exists only where it resolves", () => {
    const rows = buildTreeRows(model, new Set(), "manual");
    const folderRow = rows.find((r) => r.rowKind === "folder")!;
    const itemRow = rows.find((r) => r.rowKind === "item" && r.memberOf === null)!;
    const itemDrag: DragDescriptor = { kind: "item", id: "i1" };
    const folderDrag: DragDescriptor = { kind: "folder", id: folderRow.id };
    const groupDrag: DragDescriptor = { kind: "group", id: "g1" };
    /* Body hover: the row itself, whatever the drag kind. */
    expect(hoveredTargetKey({ key: folderRow.key, atTopEdge: false }, rows, itemDrag, null)).toBe(folderRow.key);
    /* Item drag over an item row's top edge → the position gap. */
    expect(hoveredTargetKey({ key: itemRow.key, atTopEdge: true }, rows, itemDrag, null)).toBe(`gap:${itemRow.key}`);
    /* Item drag over a FOLDER's top edge → still the folder (the most
     * common move must not grow dead space). */
    expect(hoveredTargetKey({ key: folderRow.key, atTopEdge: true }, rows, itemDrag, null)).toBe(folderRow.key);
    /* Folder drag over a folder row's top edge → the folder gap. */
    expect(hoveredTargetKey({ key: folderRow.key, atTopEdge: true }, rows, folderDrag, null)).toBe(`gap:${folderRow.key}`);
    /* Folder drag over an item row's edge → the row itself (the edge
     * belongs to the row; resolveDrop refuses with the toast). */
    expect(hoveredTargetKey({ key: itemRow.key, atTopEdge: true }, rows, folderDrag, null)).toBe(itemRow.key);
    /* Group drag over an item row's edge → the row (groups don't gap
     * among items). */
    expect(hoveredTargetKey({ key: itemRow.key, atTopEdge: true }, rows, groupDrag, null)).toBe(itemRow.key);
    /* The dragged row's own edge: never a gap (own slot). */
    expect(hoveredTargetKey({ key: itemRow.key, atTopEdge: true }, rows, itemDrag, itemRow.key)).toBe(itemRow.key);
    /* Member rows: item drags gap above them (member-position); group
     * drags do not. */
    const memberRow = rows.find((r) => r.rowKind === "item" && r.memberOf !== null);
    expect(memberRow).toBeDefined();
    if (memberRow !== undefined) {
      expect(hoveredTargetKey({ key: memberRow.key, atTopEdge: true }, rows, itemDrag, null)).toBe(`mgap:${memberRow.key}`);
      expect(hoveredTargetKey({ key: memberRow.key, atTopEdge: true }, rows, groupDrag, null)).toBe(memberRow.key);
    }
  });

  it("v0.19.0 landingHint — the gap dock names the row it lands before", () => {
    const rows = buildTreeRows(model, new Set(), "manual");
    const itemRow = rows.find((r) => r.rowKind === "item" && r.memberOf === null)!;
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
    const groupRow = rows.find((r) => r.rowKind === "group" && !r.row.isDocument)!;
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
