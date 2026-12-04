/**
 * The Library tree (v0.15.0, DECISIONS §118 — the lockstep pair with the
 * desktop's v1.18.0, its DECISIONS §61): the pure derivation of the visible
 * tree rows (folders → groups → items, an item under its folder AND under
 * every group referencing it, group members in `itemIds` order) and the pure
 * drop resolution for the drag-and-drop moves. No React Native imports
 * (D36) — tested headlessly beside this source; the view layer renders and
 * dispatches.
 *
 * The audit's finding (docs/audits/2026-12-04-library-tree-drag-drop.md):
 * the vault already encodes the tree and every mutation already has a
 * dispatch verb — this module reads only the LibraryModel (itself redacted:
 * values never cross, T3/D12) and resolves to EXISTING verbs. The toast
 * strings match the desktop's v1.18.0 byte-for-byte (cross-app parity).
 */

import type { LibraryModel, LibraryRow } from "./libraryModel";

/* The desktop's depth cap mirror (internal/store MaxCategoryDepth, §41 —
 * sanitizeCategoryTree broke deeper chains at load; setCategoryParent
 * refuses them on write). */
export const MAX_CATEGORY_DEPTH = 8;

/* ── the rows ────────────────────────────────────────────────────────────── */

/** What a dragged row carries (the entry/folder id, not its tree position). */
export interface DragDescriptor {
  readonly kind: "item" | "group" | "folder";
  readonly id: string;
}

/** What a drop lands on. */
export type DropTarget =
  | { readonly kind: "folder"; readonly id: string }
  | { readonly kind: "group"; readonly id: string }
  | { readonly kind: "root" };

/** One folder row: a disclosure row (tap toggles; never a detail). */
export interface TreeFolderRow {
  readonly rowKind: "folder";
  /** Unique row key (folders appear once). */
  readonly key: string;
  readonly id: string;
  readonly name: string;
  /** 0 = top level; children of a depth-d folder render at d+1. */
  readonly depth: number;
  /** Live entries in the whole subtree (the §41 count). */
  readonly count: number;
  readonly expandable: boolean;
  readonly expanded: boolean;
}

/** One entry row (items, groups, and a group's member items). */
export interface TreeEntryRow {
  readonly rowKind: "item" | "group";
  /** Unique row key — an item appears under its folder AND under every
   *  group referencing it, so the key carries its position context. */
  readonly key: string;
  /** The model's own row (kind matches rowKind; members are item rows). */
  readonly row: LibraryRow;
  readonly depth: number;
  readonly expandable: boolean;
  readonly expanded: boolean;
}

export type TreeRow = TreeFolderRow | TreeEntryRow;

/* ── the derivation ──────────────────────────────────────────────────────── */

/** The desktop's byRank (search.ts compareEntries: pinned → useCount →
 *  lastUsedAt → name) — the flat list's own order, read off LibraryRow. */
function byRank(a: LibraryRow, b: LibraryRow): number {
  if (b.pinned !== a.pinned) return b.pinned ? 1 : -1;
  if (b.useCount !== a.useCount) return b.useCount - a.useCount;
  const ea = a.lastUsedAt ? Date.parse(a.lastUsedAt) || 0 : 0;
  const eb = b.lastUsedAt ? Date.parse(b.lastUsedAt) || 0 : 0;
  if (eb !== ea) return eb - ea;
  return a.name.localeCompare(b.name);
}

/** The entry rows of one folder (groups, then loose items — ranked); root
 *  level: null. A dangling categoryId renders at the root (the envelope
 *  can carry one; the desktop's All view shows those too). The TREE shows
 *  only the folder's own direct entries — descendants render under their
 *  own folder rows (unlike the flat category view, §41's subtree rule). */
function entriesOf(
  model: LibraryModel,
  folderId: string | null,
): { groups: LibraryRow[]; items: LibraryRow[] } {
  const inFolder = (r: LibraryRow): boolean =>
    folderId === null
      ? r.categoryId === null || r.categoryName === ""
      : r.categoryId === folderId;
  const groups = model.rows.filter((r) => r.kind === "group" && inFolder(r));
  const items = model.rows.filter((r) => r.kind === "item" && inFolder(r));
  return { groups, items };
}

/**
 * buildTreeRows — the visible tree rows, in order: per folder — subfolders
 * (`sortOrder`, then name) → groups → loose items (the flat list's own
 * rank); group children in the group's own `itemIds` order
 * (reorderGroupItems manages exactly that); live entries only (the model
 * holds exactly the live ones). The root: top folders → root groups →
 * uncategorized loose items. Starts fully expanded; `collapsed` carries the
 * session's collapsed folder/group ids (nothing is written to the vault).
 */
export function buildTreeRows(model: LibraryModel, collapsed: ReadonlySet<string>): TreeRow[] {
  const out: TreeRow[] = [];

  const itemRow = (row: LibraryRow, depth: number, ctx: string): TreeEntryRow => ({
    rowKind: "item",
    key: `item:${row.id}@${ctx}`,
    row,
    depth,
    /* items never have tree children. */
    expandable: false,
    expanded: false,
  });

  const groupRow = (row: LibraryRow, depth: number, ctx: string): TreeEntryRow => ({
    rowKind: "group",
    key: `group:${row.id}@${ctx}`,
    row,
    depth,
    /* Document groups hold one file, not members (§40). */
    expandable: !row.isDocument && row.memberCount !== undefined && row.memberCount > 0,
    expanded: !collapsed.has(row.id),
  });

  /** A group's live members, in `itemIds` order (membersOf's own rule:
   *  tombstoned/missing ids are not members — libraryModel.ts). */
  const membersOf = (row: LibraryRow): LibraryRow[] => {
    const members: LibraryRow[] = [];
    for (const id of row.itemIds) {
      const member = model.rowById.get(id);
      if (member !== undefined && member.kind === "item") {
        members.push(member);
      }
    }
    return members;
  };

  const emitEntries = (folderId: string | null, depth: number, ctx: string) => {
    const { groups, items } = entriesOf(model, folderId);
    for (const g of [...groups].sort(byRank)) {
      out.push(groupRow(g, depth, ctx));
      if (!collapsed.has(g.id) && !g.isDocument) {
        for (const m of membersOf(g)) {
          out.push(itemRow(m, depth + 1, `g:${g.id}`));
        }
      }
    }
    for (const it of [...items].sort(byRank)) {
      out.push(itemRow(it, depth, ctx));
    }
  };

  const emitFolder = (id: string, depth: number) => {
    const node = model.categoryNodes.find((c) => c.id === id);
    if (node === undefined) return;
    const children = model.categoryNodes
      .filter((c) => c.parentId === id)
      .sort((a, b) => (a.sortOrder !== b.sortOrder ? a.sortOrder - b.sortOrder : a.name.localeCompare(b.name)));
    const { groups, items } = entriesOf(model, id);
    const hasContent = children.length > 0 || groups.length > 0 || items.length > 0;
    const expanded = !collapsed.has(id);
    out.push({
      rowKind: "folder",
      key: `folder:${id}`,
      id,
      name: node.name,
      depth,
      count: node.entryCount,
      expandable: hasContent,
      expanded,
    });
    if (expanded) {
      for (const child of children) {
        emitFolder(child.id, depth + 1);
      }
      emitEntries(id, depth + 1, `f:${id}`);
    }
  };

  /* The root: top folders (sortOrder, name) → root groups → root items. */
  const tops = model.categoryNodes
    .filter((c) => c.parentId === null)
    .sort((a, b) => (a.sortOrder !== b.sortOrder ? a.sortOrder - b.sortOrder : a.name.localeCompare(b.name)));
  for (const top of tops) {
    emitFolder(top.id, 0);
  }
  emitEntries(null, 0, "r");
  return out;
}

/* ── drop resolution ───────────────────────────────────────────────────── */

export type DropAction =
  | {
      readonly op: "move";
      readonly verb: "updateItem" | "updateGroup" | "addItemsToGroup" | "setCategoryParent";
      readonly payload: Record<string, unknown>;
      readonly toast: string;
    }
  | { readonly op: "noop"; readonly toast: string }
  | { readonly op: "refuse"; readonly toast: string };

const nodeOf = (model: LibraryModel, id: string) => model.categoryNodes.find((c) => c.id === id);

/** True when `id` is `ancestorId` itself or anywhere in its subtree. */
export function isDescendantOrSelf(model: LibraryModel, ancestorId: string, id: string): boolean {
  let cur = nodeOf(model, id);
  const seen = new Set<string>();
  while (cur !== undefined && !seen.has(cur.id)) {
    seen.add(cur.id);
    if (cur.id === ancestorId) return true;
    cur = cur.parentId !== null ? nodeOf(model, cur.parentId) : undefined;
  }
  return false;
}

/** Levels below a folder, inclusive (a leaf folder = 1). */
export function folderHeight(model: LibraryModel, id: string): number {
  const kids = model.categoryNodes.filter((c) => c.parentId === id);
  let best = 0;
  for (const k of kids) best = Math.max(best, folderHeight(model, k.id));
  return best + 1;
}

/** Levels above a folder (top level = 0). */
export function folderDepth(model: LibraryModel, id: string): number {
  let d = 0;
  let cur = nodeOf(model, id);
  const seen = new Set<string>();
  while (cur !== undefined && cur.parentId !== null && !seen.has(cur.id)) {
    seen.add(cur.id);
    d++;
    cur = nodeOf(model, cur.parentId);
  }
  return d;
}

/** Kind-level acceptance (the highlight predicate): item → folder/group/
 *  root; group → folder/root; folder → folder/root. Exact rules (member
 *  checks, cycles, depth) live in resolveDrop, which toasts the reasons. */
export function acceptsDrop(drag: DragDescriptor, target: DropTarget): boolean {
  if (drag.kind === "item") return true;
  return target.kind !== "group";
}

/**
 * resolveDrop — a completed drop resolved into an existing dispatch verb +
 * a toast, a no-op with an explanation, or a refusal. Pure; the view calls
 * it on release and never re-derives rules. The refusal strings mirror the
 * store's own (SetCategoryParent) and the desktop's v1.18.0 exactly.
 */
export function resolveDrop(
  model: LibraryModel,
  drag: DragDescriptor,
  target: DropTarget,
): DropAction {
  if (drag.kind === "item") {
    const item = model.rowById.get(drag.id);
    if (item === undefined || item.kind !== "item") {
      return { op: "refuse", toast: "That item is no longer available." };
    }
    if (target.kind === "folder") {
      const folder = nodeOf(model, target.id);
      if (folder === undefined) {
        return { op: "refuse", toast: "That folder is no longer available." };
      }
      if (item.categoryId === target.id) {
        return { op: "noop", toast: `“${item.name}” is already in “${folder.name}”.` };
      }
      return {
        op: "move",
        verb: "updateItem",
        payload: { id: item.id, patch: { categoryId: target.id } },
        toast: `Moved “${item.name}” to “${folder.name}”.`,
      };
    }
    if (target.kind === "group") {
      const group = model.rowById.get(target.id);
      if (group === undefined || group.kind !== "group") {
        return { op: "refuse", toast: "That group is no longer available." };
      }
      if (group.isDocument) {
        return { op: "refuse", toast: "Documents hold one file — items can't join them." };
      }
      if (group.itemIds.includes(item.id)) {
        return { op: "noop", toast: `“${item.name}” is already in “${group.name}”.` };
      }
      return {
        op: "move",
        verb: "addItemsToGroup",
        payload: { groupId: group.id, itemIds: [item.id] },
        toast: `Added “${item.name}” to “${group.name}”.`,
      };
    }
    /* target root */
    if (item.categoryId === null || item.categoryName === "") {
      return { op: "noop", toast: `“${item.name}” is already at the top level.` };
    }
    return {
      op: "move",
      verb: "updateItem",
      payload: { id: item.id, patch: { categoryId: "" } },
      toast: `Moved “${item.name}” to the top level.`,
    };
  }

  if (drag.kind === "group") {
    const group = model.rowById.get(drag.id);
    if (group === undefined || group.kind !== "group") {
      return { op: "refuse", toast: "That group is no longer available." };
    }
    if (target.kind === "folder") {
      const folder = nodeOf(model, target.id);
      if (folder === undefined) {
        return { op: "refuse", toast: "That folder is no longer available." };
      }
      if (group.categoryId === target.id) {
        return { op: "noop", toast: `“${group.name}” is already in “${folder.name}”.` };
      }
      return {
        op: "move",
        verb: "updateGroup",
        payload: { id: group.id, patch: { categoryId: target.id } },
        toast: `Moved “${group.name}” to “${folder.name}”.`,
      };
    }
    if (target.kind === "group") {
      return {
        op: "refuse",
        toast: "Groups can't nest inside groups — put both in the same folder.",
      };
    }
    if (group.categoryId === null || group.categoryName === "") {
      return { op: "noop", toast: `“${group.name}” is already at the top level.` };
    }
    return {
      op: "move",
      verb: "updateGroup",
      payload: { id: group.id, patch: { categoryId: "" } },
      toast: `Moved “${group.name}” to the top level.`,
    };
  }

  /* drag folder */
  const folder = nodeOf(model, drag.id);
  if (folder === undefined) {
    return { op: "refuse", toast: "That folder is no longer available." };
  }
  if (target.kind === "group") {
    return { op: "refuse", toast: "Folders hold groups — they don't join them." };
  }
  if (target.kind === "root") {
    if (folder.parentId === null) {
      return { op: "noop", toast: `“${folder.name}” is already at the top level.` };
    }
    return {
      op: "move",
      verb: "setCategoryParent",
      payload: { id: folder.id, parentId: null },
      toast: `Moved “${folder.name}” to the top level.`,
    };
  }
  /* folder → folder. Self-drops land here too — silent no-ops. */
  const dest = nodeOf(model, target.id);
  if (dest === undefined) {
    return { op: "refuse", toast: "That folder is no longer available." };
  }
  if (dest.id === folder.id) return { op: "noop", toast: "" };
  if (isDescendantOrSelf(model, folder.id, dest.id)) {
    return {
      op: "refuse",
      toast: "cannot move a category under one of its own subcategories",
    };
  }
  /* The store's exact rule: depth(parent) + height(moved) > 8 refuses. */
  if (folderDepth(model, dest.id) + folderHeight(model, folder.id) > MAX_CATEGORY_DEPTH) {
    return {
      op: "refuse",
      toast: `categories cannot nest more than ${MAX_CATEGORY_DEPTH} levels deep`,
    };
  }
  return {
    op: "move",
    verb: "setCategoryParent",
    payload: { id: folder.id, parentId: dest.id },
    toast: `Moved “${folder.name}” into “${dest.name}”.`,
  };
}

/* ── the drag hit-test (the gesture engine's pure half, §118 decision 4) ── */

/** One measured row rectangle (the finger's frame of reference — the
 *  registry fills these from the view's own measurements at drag start). */
export interface RowRect {
  readonly key: string;
  readonly y: number;
  readonly height: number;
}

/** The row whose rectangle contains `y` (the largest top ≤ y < top+height);
 *  a null return means the finger is in no row (the gaps between rows). */
export function hitTestRow(rects: ReadonlyArray<RowRect>, y: number): string | null {
  let best: RowRect | null = null;
  for (const r of rects) {
    if (y >= r.y && y < r.y + r.height) {
      if (best === null || r.y > best.y) best = r;
    }
  }
  return best !== null ? best.key : null;
}
