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
 *
 * The library-UX round adds the sort modes (the same five the desktop's
 * list header gained) and the folder rows' gap-insert anchors
 * (parentId/siblingIndex) — the ground the insert-between reorder will
 * stand on once the core's `moveCategory` verb lands (the desktop's
 * internal/store/reorder.go semantics; the recipe rides the PR).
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
  | { readonly kind: "root" }
  /** The gap between two rows — insert as a sibling at that position
   * (v1.21.0): folders order among folders (moveCategory), items and
   * groups among their own kind in parentId's segment (moveEntry). */
  | { readonly kind: "position"; readonly parentId: string | null; readonly beforeId: string | null }
  /** The gap between two MEMBER rows of one group — reorder the member
   * reference (reorderGroupItems, v1.21.0). */
  | { readonly kind: "member-position"; readonly groupId: string; readonly beforeId: string | null };

/** One folder row: a disclosure row (tap toggles; never a detail). */
export interface TreeFolderRow {
  readonly rowKind: "folder";
  /** Unique row key (folders appear once). */
  readonly key: string;
  readonly id: string;
  readonly name: string;
  /** 0 = top level; children of a depth-d folder render at d+1. */
  readonly depth: number;
  /** The folder's parent id (null = top level) — the gap-insert scope
   *  (the desktop's v1.20.0 anchor, ready for the core verb's landing). */
  readonly parentId: string | null;
  /** Position among its siblings in the CURRENT display order — the
   *  gap-insert index anchor ("insert before me"). */
  readonly siblingIndex: number;
  /** Live entries in the whole subtree (the §41 count). */
  readonly count: number;
  readonly expandable: boolean;
  readonly expanded: boolean;
  /** §194 ask 4: the folder's icon pair ("" = none — the fixed folder glyph). */
  readonly icon: string;
  readonly iconName: string;
  /** §194 ask 5: pinned folders ride the top of their level; the row draws
   *  the pin mark (the visible "why is this on top"). */
  readonly pinned: boolean;
}

/** One entry row (items, groups, and a group's member items). */
export interface TreeEntryRow {
  readonly rowKind: "item" | "group";
  /** Unique row key — an item appears under its folder AND under every
   * group referencing it, so the key carries its position context. */
  readonly key: string;
  /** The model's own row (kind matches rowKind; members are item rows). */
  readonly row: LibraryRow;
  /** The segment this row orders within (folder id, null = root) — the
   *  gap-insert scope for position drops (v1.21.0). */
  readonly parentId: string | null;
  /** The group id when this is a MEMBER row (gap drops reorder the
   *  member reference); null = a folder-level row. */
  readonly memberOf: string | null;
  readonly depth: number;
  readonly expandable: boolean;
  readonly expanded: boolean;
}

export type TreeRow = TreeFolderRow | TreeEntryRow;

/* ── the section-start rule (M2.3 — the desktop D2 §187's 12px
 *  section-start margin, mobile-voiced) ─────────────────────────────────── */

/** Whether a tree row BEGINS a new visual section — the only rows that
 *  carry the 12dp section-start margin in the tree's FlatList:
 *
 *  - every FOLDER row (a folder always starts its own section);
 *  - a top-level (depth 0) GROUP row (the root's group headers);
 *  - the first MEMBER row after a group header run — no: members stay
 *    flush under their group (their section began at the group's header,
 *    the D2 rule exactly: "member rows NEVER carry it").
 *
 *  Everything else — member rows, plain items inside a section, nested
 *  entries under a folder — stays flush (their section began at the row
 *  above). The FIRST row of the list never carries it either (there is
 *  nothing above to separate from). Pure on the TreeRow[]; pinned by
 *  elevenAsksM1-style unit coverage in the M2 suite. */
export function isSectionStartRow(prev: TreeRow | undefined, row: TreeRow): boolean {
  if (prev === undefined) {
    return false; // the first row of the list
  }
  if (row.rowKind === "folder") {
    return true; // folders always begin their own section
  }
  if (row.rowKind === "group" && row.depth === 0) {
    return true; // the root's group headers
  }
  // The first item after a MEMBER run (a group's members ended and the
  // folder's own items resume): a section boundary in the D2 sense (the
  // row above lived inside a group).
  if (row.rowKind === "item" && prev.rowKind === "item" && prev.memberOf !== null && row.memberOf === null) {
    return true;
  }
  return false;
}

/* ── the sort modes (the tree's picker — the desktop's five, mirrored) ──── */

/** The tree's sort modes: "manual" keeps the vault's own order (folders by
 * sortOrder, entries by rank — the drag-reorderable one); the rest are the
 * conventional finding orders for when the library grows. A per-device
 * display choice — never written to the vault. */
export type SortMode = "manual" | "name-asc" | "name-desc" | "recent-used" | "recent-added";

export const DEFAULT_SORT_MODE: SortMode = "manual";

/** The desktop's byRank (search.ts compareEntries: pinned → useCount →
 * lastUsedAt → name) — the flat list's own order, read off LibraryRow. */
function byRank(a: LibraryRow, b: LibraryRow): number {
  if (b.pinned !== a.pinned) return b.pinned ? 1 : -1;
  if (b.useCount !== a.useCount) return b.useCount - a.useCount;
  const ea = a.lastUsedAt ? Date.parse(a.lastUsedAt) || 0 : 0;
  const eb = b.lastUsedAt ? Date.parse(b.lastUsedAt) || 0 : 0;
  if (eb !== ea) return eb - ea;
  return a.name.localeCompare(b.name);
}

const epoch = (iso: string | null): number => (iso ? Date.parse(iso) || 0 : 0);

/** The manual sibling order over LibraryRows (the resolveDrop position
 * branch's mirror of manualEntryCmp). */
function manualRowCmp(a: LibraryRow, b: LibraryRow): number {
  const ea = a.sortOrder > 0;
  const eb = b.sortOrder > 0;
  if (ea !== eb) return ea ? -1 : 1;
  if (ea && a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
  return byRank(a, b);
}

/** A folder's recency for the recent-* modes: the newest stamp among its
 * whole subtree's live entries — a folder is as recent as what you last
 * copied from it. Categories carry no timestamps of their own. */
function subtreeStamps(
  categories: ReadonlyArray<{ id: string; parentId: string | null }>,
  entries: ReadonlyArray<{ categoryId: string | null; lastUsedAt: string | null; createdAt: string }>,
): Map<string, { used: number; created: number }> {
  const out = new Map<string, { used: number; created: number }>();
  const kidsOf = new Map<string | null, string[]>();
  for (const c of categories) {
    const key = c.parentId ?? null;
    const list = kidsOf.get(key) ?? [];
    list.push(c.id);
    kidsOf.set(key, list);
  }
  const walk = (id: string): { used: number; created: number } => {
    const hit = out.get(id);
    if (hit) return hit;
    let used = 0;
    let created = 0;
    for (const e of entries) {
      if (e.categoryId === id) {
        const u = epoch(e.lastUsedAt);
        const c = epoch(e.createdAt);
        if (u > used) used = u;
        if (c > created) created = c;
      }
    }
    for (const kid of kidsOf.get(id) ?? []) {
      const sub = walk(kid);
      if (sub.used > used) used = sub.used;
      if (sub.created > created) created = sub.created;
    }
    const best = { used, created };
    out.set(id, best);
    return best;
  };
  for (const c of categories) walk(c.id);
  return out;
}

/** Folders in the mode's order. Manual = the vault's own (sortOrder, name). */
function folderComparator(
  mode: SortMode,
  stamps: Map<string, { used: number; created: number }> | null,
): (a: { id: string; name: string; sortOrder: number }, b: { id: string; name: string; sortOrder: number }) => number {
  if (mode === "name-asc" || mode === "name-desc") {
    const dir = mode === "name-asc" ? 1 : -1;
    return (a, b) => a.name.localeCompare(b.name) * dir;
  }
  if (mode === "recent-used" || mode === "recent-added") {
    const key = mode === "recent-used" ? "used" : "created";
    return (a, b) => {
      const ea = stamps?.get(a.id)?.[key] ?? 0;
      const eb = stamps?.get(b.id)?.[key] ?? 0;
      if (eb !== ea) return eb - ea;
      return a.name.localeCompare(b.name);
    };
  }
  return (a, b) =>
    a.sortOrder !== b.sortOrder ? a.sortOrder - b.sortOrder : a.name.localeCompare(b.name);
}

/** The manual sibling order (v1.21.0 — MoveEntry's entrySiblingsLocked
 * mirror): explicitly ordered entries (sortOrder > 0, ascending) first,
 * then never-ordered entries in the finding rank. */
function manualEntryCmp(a: LibraryRow, b: LibraryRow): number {
  const ea = a.sortOrder > 0;
  const eb = b.sortOrder > 0;
  if (ea !== eb) return ea ? -1 : 1;
  if (ea && a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
  return byRank(a, b);
}

/** Entries (groups and items alike) in the mode's order. */
function entryComparator(mode: SortMode): (a: LibraryRow, b: LibraryRow) => number {
  if (mode === "name-asc" || mode === "name-desc") {
    const dir = mode === "name-asc" ? 1 : -1;
    return (a, b) => a.name.localeCompare(b.name) * dir;
  }
  if (mode === "recent-used") {
    return (a, b) => {
      const ea = epoch(a.lastUsedAt);
      const eb = epoch(b.lastUsedAt);
      if (eb !== ea) return eb - ea;
      return a.name.localeCompare(b.name);
    };
  }
  if (mode === "recent-added") {
    return (a, b) => {
      const ea = epoch(a.createdAt);
      const eb = epoch(b.createdAt);
      if (eb !== ea) return eb - ea;
      return a.name.localeCompare(b.name);
    };
  }
  /* manual = the v1.21.0 drag order (explicit sortOrder → rank). */
  return manualEntryCmp;
}

/* ── pin = always-on-top (UX Round 17 §194 ask 5) ────────────────────────── */

/**
 * PIN_CAP — at most this many pinned entries ride the top of ONE view level
 * (a kind's sibling set under one parent: items, groups, or folders). The
 * cap guards NEW pins only (the toggle seats refuse the sixth with a
 * sentence); nothing is ever un-pinned by the app — a vault that already
 * holds more (favorites from before this round) keeps every pin in the
 * Favorites view, and only the top PIN_CAP BY RANK get the sticky placement.
 */
export const PIN_CAP = 5;

/**
 * stickyPinnedIds — the pinned rows of one level that get the sticky
 * placement: every pinned row while they fit the cap, else the top PIN_CAP
 * by the caller's rank (byRank for entries, the folder order for folders).
 * The rest stay pinned (Favorites keeps them; the row draws the mark) and
 * sort among the unpinned rows by the manual order. Pure.
 */
export function stickyPinnedIds<T extends { readonly id: string; readonly pinned: boolean }>(
  rows: ReadonlyArray<T>,
  rank: (a: T, b: T) => number,
): ReadonlySet<string> {
  const pinned = rows.filter((r) => r.pinned).sort((x, y) => rank(x, y));
  if (pinned.length <= PIN_CAP) {
    return new Set(pinned.map((r) => r.id));
  }
  return new Set(pinned.slice(0, PIN_CAP).map((r) => r.id));
}

/**
 * stickyFirst — the display comparator for the manual tree: the sticky rows
 * first (ordered among themselves by rank — pinned beats sortOrder, the
 * drag never displaces a sticky row), then everything else by the base
 * manual comparator. The drop math (resolveDrop's manualRowCmp) keeps
 * reading the STORE's order, so a landed index still renumbers against the
 * ranks the store itself uses — the display re-floats the sticky rows on
 * top of whatever the ranks say.
 */
export function stickyFirst<T extends { readonly id: string }>(
  sticky: ReadonlySet<string>,
  rank: (a: T, b: T) => number,
  base: (a: T, b: T) => number,
): (a: T, b: T) => number {
  return (a, b) => {
    const sa = sticky.has(a.id);
    const sb = sticky.has(b.id);
    if (sa !== sb) return sa ? -1 : 1;
    if (sa && sb) return rank(a, b);
    return base(a, b);
  };
}

/** The level key of an entry / folder: its kind's sibling set under one parent. */
function levelKey(kind: "item" | "group" | "category", parentId: string | null): string {
  return `${kind}@${parentId ?? "r"}`;
}

/** The root-level reading of an entry's category (a dangling id is the
 * root, exactly like entriesOf's rule). */
function entryLevelParent(row: { readonly categoryId: string | null; readonly categoryName: string }): string | null {
  return row.categoryId !== null && row.categoryName !== "" ? row.categoryId : null;
}

/**
 * pinnedCountAt — how many pinned siblings ONE level holds (UX Round 17
 * ask 5): the cap's single count for every toggle seat, and the editor's
 * own probe (a not-yet-existing entry has no id for pinRefused to test —
 * the editor asks about the LEVEL its draft would land in). Pure.
 */
export function pinnedCountAt(
  model: Pick<LibraryModel, "rows" | "categoryNodes">,
  kind: "item" | "group" | "category",
  parentId: string | null,
): number {
  if (kind === "category") {
    const level = levelKey("category", parentId);
    return model.categoryNodes.filter((c) => c.pinned && levelKey("category", c.parentId) === level).length;
  }
  const level = levelKey(kind, parentId);
  return model.rows.filter((r) => r.kind === kind && r.pinned && levelKey(kind, entryLevelParent(r)) === level).length;
}

/**
 * pinRefused — the cap's pure half: TRUE when pinning this entry would
 * ride a sixth sticky row at its level (the entry is NOT pinned today and
 * its level already holds PIN_CAP pinned siblings). An already-pinned row
 * never refuses (unpinning is always allowed); an unknown row never
 * refuses (the verb's own not-found error is the refusal's voice).
 */
export function pinRefused(model: LibraryModel, target: { readonly kind: "item" | "group" | "category"; readonly id: string }): boolean {
  if (target.kind === "category") {
    const node = model.categoryNodes.find((c) => c.id === target.id);
    if (node === undefined || node.pinned) {
      return false;
    }
    return pinnedCountAt(model, "category", node.parentId) >= PIN_CAP;
  }
  const row = model.rowById.get(target.id);
  if (row === undefined || row.kind !== target.kind || row.pinned) {
    return false;
  }
  return pinnedCountAt(model, target.kind, entryLevelParent(row)) >= PIN_CAP;
}

/* ── the derivation ──────────────────────────────────────────────────────── */

/** The entry rows of one folder (groups, then loose items — ranked); root
 * level: null. A dangling categoryId renders at the root (the envelope
 * can carry one; the desktop's All view shows those too). The TREE shows
 * only the folder's own direct entries — descendants render under their
 * own folder rows (unlike the flat category view, §41's subtree rule). */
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
 * (`sortOrder`, then name, unless the sort mode reorders them) → groups →
 * loose items (the flat list's own rank, or the mode's order), group
 * children in the group's own `itemIds` order (reorderGroupItems manages
 * exactly that), live entries only (the model holds exactly the live
 * ones). The root: top folders → root groups → uncategorized loose items.
 * Starts fully expanded; `collapsed` carries the session's collapsed
 * folder/group ids (nothing is written to the vault).
 */
export function buildTreeRows(
  model: LibraryModel,
  collapsed: ReadonlySet<string>,
  sortMode: SortMode = DEFAULT_SORT_MODE,
): TreeRow[] {
  const out: TreeRow[] = [];
  const stamps =
    sortMode === "recent-used" || sortMode === "recent-added"
      ? subtreeStamps(model.categoryNodes, model.rows)
      : null;
  const folderCmp = folderComparator(sortMode, stamps);
  const entryCmp = entryComparator(sortMode);
  /* §194 ask 5: the sticky placement — pinned rows ride the top of their
   * level, the top PIN_CAP by rank (stickyPinnedIds), and the drag math
   * below still reads the store's order (manualRowCmp). THE OWNER'S RULE
   * (2027-01-02, the desktop half's close): "no matter the order, the
   * pinned items must stay on the top (they are at most five) — in both
   * mobile and PC; the sort is for the items which are NOT pinned" — so the
   * placement rides EVERY sort mode, exactly like the desktop's twin (its
   * DECISIONS §238); the finding sorts order the un-pinned rows beneath. */
  const sticky = true;
  const folderRank = (a: { id: string; name: string; sortOrder: number; pinned: boolean }, b: typeof a): number =>
    a.sortOrder !== b.sortOrder ? a.sortOrder - b.sortOrder : a.name.localeCompare(b.name);
  const stickyFolderCmp = (children: LibraryModel["categoryNodes"]): ((a: LibraryModel["categoryNodes"][number], b: LibraryModel["categoryNodes"][number]) => number) => {
    if (!sticky) return folderCmp;
    return stickyFirst(stickyPinnedIds(children, folderRank), folderRank, folderCmp);
  };
  const stickyEntryCmp = (segment: LibraryRow[]): ((a: LibraryRow, b: LibraryRow) => number) => {
    if (!sticky) return entryCmp;
    return stickyFirst(stickyPinnedIds(segment, byRank), byRank, entryCmp);
  };

  const itemRow = (row: LibraryRow, depth: number, ctx: string, parentId: string | null, memberOf: string | null): TreeEntryRow => ({
    rowKind: "item",
    key: `item:${row.id}@${ctx}`,
    row,
    parentId,
    memberOf,
    depth,
    /* items never have tree children. */
    expandable: false,
    expanded: false,
  });

  const groupRow = (row: LibraryRow, depth: number, ctx: string, parentId: string | null): TreeEntryRow => ({
    rowKind: "group",
    key: `group:${row.id}@${ctx}`,
    row,
    parentId,
    memberOf: null,
    depth,
    /* Document groups hold one file, not members (§40). */
    expandable: !row.isDocument && row.memberCount !== undefined && row.memberCount > 0,
    expanded: !collapsed.has(row.id),
  });

  /** A group's live members, in `itemIds` order (membersOf's own rule:
   * tombstoned/missing ids are not members — libraryModel.ts). */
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
    for (const g of [...groups].sort(stickyEntryCmp(groups))) {
      out.push(groupRow(g, depth, ctx, folderId));
      if (!collapsed.has(g.id) && !g.isDocument) {
        for (const m of membersOf(g)) {
          out.push(itemRow(m, depth + 1, `g:${g.id}`, folderId, g.id));
        }
      }
    }
    for (const it of [...items].sort(stickyEntryCmp(items))) {
      out.push(itemRow(it, depth, ctx, folderId, null));
    }
  };

  const childrenOf = (parentId: string | null) => model.categoryNodes.filter((c) => c.parentId === parentId);

  const emitFolder = (id: string, depth: number, siblingIndex: number) => {
    const node = model.categoryNodes.find((c) => c.id === id);
    if (node === undefined) return;
    const children = model.categoryNodes.filter((c) => c.parentId === id).sort(stickyFolderCmp(childrenOf(id)));
    const { groups, items } = entriesOf(model, id);
    const hasContent = children.length > 0 || groups.length > 0 || items.length > 0;
    const expanded = !collapsed.has(id);
    out.push({
      rowKind: "folder",
      key: `folder:${id}`,
      id,
      name: node.name,
      depth,
      parentId: node.parentId,
      siblingIndex,
      count: node.entryCount,
      expandable: hasContent,
      expanded,
      // §194 asks 4 + 5: the icon pair + the pin flag ride the row.
      icon: node.icon,
      iconName: node.iconName,
      pinned: node.pinned,
    });
    if (expanded) {
      children.forEach((child, i) => emitFolder(child.id, depth + 1, i));
      emitEntries(id, depth + 1, `f:${id}`);
    }
  };

  /* The root: top folders (the mode's order) → root groups → root items. */
  const tops = childrenOf(null).sort(stickyFolderCmp(childrenOf(null)));
  for (const top of tops) {
    emitFolder(top.id, 0, 0);
  }
  emitEntries(null, 0, "r");
  return out;
}

/* ── drop resolution ───────────────────────────────────────────────────── */

export type DropAction =
  | {
      readonly op: "move";
      /** The moveCategory verb joins when the core's insert-between reorder
       * lands (the desktop's internal/store/reorder.go semantics — the PR
       * carries the recipe); nothing produces it yet. */
      readonly verb:
        | "updateItem"
        | "updateGroup"
        | "addItemsToGroup"
        | "setCategoryParent"
        | "moveCategory"
        | "moveEntry"
        | "reorderGroupItems";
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
 * root; group → folder/root; folder → folder/root. Exact rules (member
 * checks, cycles, depth) live in resolveDrop, which toasts the reasons. */
export function acceptsDrop(drag: DragDescriptor, target: DropTarget): boolean {
  if (target.kind === "position") return true;
  if (target.kind === "member-position") return drag.kind === "item";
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
    /* v1.21.0: the gap between MEMBER rows — reorder the member
     * reference (reorderGroupItems rewrites itemIds). */
    if (target.kind === "member-position") {
      const group = model.rowById.get(target.groupId);
      if (group === undefined || group.kind !== "group") {
        return { op: "refuse", toast: "That group is no longer available." };
      }
      if (!group.itemIds.includes(item.id)) {
        return {
          op: "refuse",
          toast: `“${item.name}” is not a member of “${group.name}” — drop it on the group to add it.`,
        };
      }
      const rest = group.itemIds.filter((id) => id !== item.id);
      let at = rest.length;
      if (target.beforeId !== null) {
        /* "Insert before myself" = my own slot: the members that precede
         * me in the full list, in rest coordinates. */
        const idx =
          target.beforeId === item.id
            ? group.itemIds.indexOf(item.id)
            : rest.indexOf(target.beforeId);
        if (idx >= 0) at = idx;
      }
      const next = [...rest.slice(0, at), item.id, ...rest.slice(at)];
      if (next.length === group.itemIds.length && next.every((id, i) => id === group.itemIds[i])) {
        return { op: "noop", toast: "" }; // dropped on its own slot
      }
      return {
        op: "move",
        verb: "reorderGroupItems",
        payload: { groupId: group.id, itemIds: next },
        toast: `Reordered “${item.name}” inside “${group.name}”.`,
      };
    }
    if (target.kind === "position") {
      /* Items order among ITEMS only. */
      const anchor =
        target.beforeId !== null ? model.rowById.get(target.beforeId) : undefined;
      if (target.beforeId !== null && (anchor === undefined || anchor.kind !== "item")) {
        return { op: "refuse", toast: "Items sort among items — drop between item rows." };
      }
      /* v0.20.0: "before myself" (arrives via a sibling's after-gap) is
       * my own slot — a silent no-op, never a refuse. */
      if (target.beforeId === item.id) return { op: "noop", toast: "" };
      const folder = target.parentId !== null ? nodeOf(model, target.parentId) : undefined;
      if (target.parentId !== null && folder === undefined) {
        return { op: "refuse", toast: "That folder is no longer available." };
      }
      const inFolder = (r: LibraryRow): boolean =>
        target.parentId === null
          ? r.categoryId === null || r.categoryName === ""
          : r.categoryId === target.parentId;
      const siblings = model.rows
        .filter((r) => r.kind === "item" && inFolder(r) && r.id !== item.id)
        .sort(manualRowCmp);
      let index = siblings.length;
      if (anchor !== undefined) {
        const at = siblings.findIndex((r) => r.id === anchor.id);
        if (at >= 0) index = at;
      }
      if ((item.categoryId ?? null) === (target.parentId ?? null)) {
        const current = model.rows
          .filter((r) => r.kind === "item" && inFolder(r))
          .sort(manualRowCmp);
        const next = [...siblings.slice(0, index).map((r) => r.id), item.id, ...siblings.slice(index).map((r) => r.id)];
        const curIds = current.map((r) => r.id);
        if (next.length === curIds.length && next.every((id, i) => id === curIds[i])) {
          return { op: "noop", toast: "" };
        }
      }
      return {
        op: "move",
        verb: "moveEntry",
        payload: { kind: "item", id: item.id, parentId: target.parentId, index },
        toast:
          folder !== undefined && folder.id !== item.categoryId
            ? `Moved “${item.name}” to “${folder.name}”.`
            : `Reordered “${item.name}”.`,
      };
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
    if (target.kind === "member-position") {
      return { op: "refuse", toast: "Items order inside a group — groups don't." };
    }
    /* v1.21.0: the gap between group rows — groups order among groups. */
    if (target.kind === "position") {
      const anchor =
        target.beforeId !== null ? model.rowById.get(target.beforeId) : undefined;
      if (target.beforeId !== null && (anchor === undefined || anchor.kind !== "group")) {
        return { op: "refuse", toast: "Groups sort among groups — drop between group rows." };
      }
      /* v0.20.0: "before myself" — my own slot, a silent no-op. */
      if (target.beforeId === group.id) return { op: "noop", toast: "" };
      const folder = target.parentId !== null ? nodeOf(model, target.parentId) : undefined;
      if (target.parentId !== null && folder === undefined) {
        return { op: "refuse", toast: "That folder is no longer available." };
      }
      const inFolder = (r: LibraryRow): boolean =>
        target.parentId === null
          ? r.categoryId === null || r.categoryName === ""
          : r.categoryId === target.parentId;
      const siblings = model.rows
        .filter((r) => r.kind === "group" && inFolder(r) && r.id !== group.id)
        .sort(manualRowCmp);
      let index = siblings.length;
      if (anchor !== undefined) {
        const at = siblings.findIndex((r) => r.id === anchor.id);
        if (at >= 0) index = at;
      }
      if ((group.categoryId ?? null) === (target.parentId ?? null)) {
        const current = model.rows
          .filter((r) => r.kind === "group" && inFolder(r))
          .sort(manualRowCmp);
        const next = [...siblings.slice(0, index).map((r) => r.id), group.id, ...siblings.slice(index).map((r) => r.id)];
        const curIds = current.map((r) => r.id);
        if (next.length === curIds.length && next.every((id, i) => id === curIds[i])) {
          return { op: "noop", toast: "" };
        }
      }
      return {
        op: "move",
        verb: "moveEntry",
        payload: { kind: "group", id: group.id, parentId: target.parentId, index },
        toast:
          folder !== undefined && folder.id !== group.categoryId
            ? `Moved “${group.name}” to “${folder.name}”.`
            : `Reordered “${group.name}”.`,
      };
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
  if (target.kind === "group" || target.kind === "member-position") {
    return { op: "refuse", toast: "Folders hold groups — they don't join them." };
  }
  /* v1.21.0: the gap insertion line — moveCategory re-parents AND
   * renumbers (the desktop v1.20.0 semantics, now in the core). */
  if (target.kind === "position") {
    const parent = target.parentId !== null ? nodeOf(model, target.parentId) : undefined;
    if (target.parentId !== null && parent === undefined) {
      return { op: "refuse", toast: "That folder is no longer available." };
    }
    if (parent !== undefined) {
      if (parent.id === folder.id) return { op: "noop", toast: "" };
      if (isDescendantOrSelf(model, folder.id, parent.id)) {
        return {
          op: "refuse",
          toast: "cannot move a category under one of its own subcategories",
        };
      }
      if (folderDepth(model, parent.id) + folderHeight(model, folder.id) > MAX_CATEGORY_DEPTH) {
        return {
          op: "refuse",
          toast: `categories cannot nest more than ${MAX_CATEGORY_DEPTH} levels deep`,
        };
      }
    }
    const siblings = model.categoryNodes
      .filter((c) => (c.parentId ?? null) === target.parentId && c.id !== folder.id)
      .sort((a, b) =>
        a.sortOrder !== b.sortOrder ? a.sortOrder - b.sortOrder : a.name.localeCompare(b.name),
      );
    let index = siblings.length;
    if (target.beforeId !== null) {
      /* v0.20.0: "before myself" — my own slot, a silent no-op (the
       * after-gap of my previous sibling lands here). */
      if (target.beforeId === folder.id) return { op: "noop", toast: "" };
      const at = siblings.findIndex((c) => c.id === target.beforeId);
      if (at >= 0) index = at;
    }
    if ((folder.parentId ?? null) === (target.parentId ?? null)) {
      const children = model.categoryNodes
        .filter((c) => (c.parentId ?? null) === target.parentId)
        .sort((a, b) =>
          a.sortOrder !== b.sortOrder ? a.sortOrder - b.sortOrder : a.name.localeCompare(b.name),
        );
      const at = children.findIndex((c) => c.id === folder.id);
      if (at >= 0 && index === at) return { op: "noop", toast: "" };
    }
    return {
      op: "move",
      verb: "moveCategory",
      payload: { id: folder.id, parentId: target.parentId, index },
      /* v0.20.1: a same-parent drop (both null or the same folder) is a
       * REORDER — the old "Moved … to the top level" toast lied about
       * every top-level reorder (the v0.20.0 device report read it as
       * the move failing). */
      toast:
        parent !== undefined && parent.id !== folder.parentId
          ? `Moved “${folder.name}” into “${parent.name}”.`
          : `Reordered “${folder.name}”.`,
    };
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

/* ── the display-order freeze (§122: Custom = the drag order) ──────────── */

/**
 * The ranks of everything the tree DISPLAYS, as one writable snapshot
 * (§122): folders dense 0..n-1 per parent segment (the store's own
 * MoveCategory convention), loose entries (groups and items, each kind
 * its own segment) dense 1..n (0/absent = "never ordered", so the 1-base
 * makes every frozen row explicitly ordered). A group's MEMBER rows are
 * absent — members render in the group's `itemIds` order under every
 * mode, so reorderGroupItems owns them alone.
 */
export interface DisplayOrderSnapshot {
  readonly categories: ReadonlyArray<{ id: string; sortOrder: number }>;
  readonly entries: ReadonlyArray<{ id: string; sortOrder: number }>;
}

/** The displayed rows frozen into writable ranks — the "what you see is
 *  now the vault's order" half of a drag under a finding sort. Pure. */
export function displayOrderSnapshot(rows: ReadonlyArray<TreeRow>): DisplayOrderSnapshot {
  const categories: { id: string; sortOrder: number }[] = [];
  const entries: { id: string; sortOrder: number }[] = [];
  /* Per-segment counters, keyed by segment identity. */
  const catAt = new Map<string | null, number>();
  const entryAt = new Map<string, number>();
  for (const row of rows) {
    if (row.rowKind === "folder") {
      const key = row.parentId ?? null;
      const at = catAt.get(key) ?? 0;
      catAt.set(key, at + 1);
      categories.push({ id: row.id, sortOrder: at });
      continue;
    }
    if (row.memberOf !== null) continue; // members: the group's itemIds own them
    const key = `${row.rowKind}:${row.parentId ?? "r"}`;
    const at = entryAt.get(key) ?? 1;
    entryAt.set(key, at + 1);
    entries.push({ id: row.row.id, sortOrder: at });
  }
  return { categories, entries };
}

/** One planned drop (§122): the move resolveDrop already computed — with
 *  its index RE-ANCHORED to the rows the owner actually sees when a
 *  finding sort is active — plus, under a finding sort, the freeze that
 *  first writes the displayed order into the ranks. Dispatching freeze
 *  then move makes the post-drop tree exactly "what was on screen, with
 *  the dragged row where the finger left it" — the divergence trap (the
 *  drop landing at the anchor's OLD manual position, everything else
 *  jumping on the flip) closes. `action.op === "noop"` with a freeze is
 *  the visual same-slot drop (freeze only, no move verb). */
export interface DropCommitPlan {
  readonly freeze: DisplayOrderSnapshot | null;
  readonly action: DropAction;
}

/** The loose rows of one entry segment in DISPLAY order, the dragged row
 *  excluded — the re-anchored index's frame of reference. */
function displayedEntrySegment(
  rows: ReadonlyArray<TreeRow>,
  kind: "item" | "group",
  parentId: string | null,
  exceptId: string,
): string[] {
  const ids: string[] = [];
  for (const row of rows) {
    if (row.rowKind === kind && row.memberOf === null && (row.parentId ?? null) === parentId && row.row.id !== exceptId) {
      ids.push(row.row.id);
    }
  }
  return ids;
}

/** The folder rows of one parent segment in DISPLAY order, the dragged
 *  folder excluded. */
function displayedFolderSegment(
  rows: ReadonlyArray<TreeRow>,
  parentId: string | null,
  exceptId: string,
): string[] {
  const ids: string[] = [];
  for (const row of rows) {
    if (row.rowKind === "folder" && (row.parentId ?? null) === parentId && row.id !== exceptId) {
      ids.push(row.id);
    }
  }
  return ids;
}

/**
 * planDrop — a completed drop planned against the rows ON SCREEN (§122).
 * In manual mode it is resolveDrop verbatim (no freeze: the display IS
 * the ranks). Under a finding sort, a committed position/member-position
 * drop additionally freezes the displayed order into the ranks — and a
 * POSITION drop's index re-anchors to the displayed segment, so the move
 * lands where the finger pointed instead of at the anchor's stale manual
 * slot. Pure; TreeList dispatches the plan's steps in order.
 */
export function planDrop(
  model: LibraryModel,
  rows: ReadonlyArray<TreeRow>,
  sortMode: SortMode,
  drag: DragDescriptor,
  target: DropTarget,
): DropCommitPlan {
  const action = resolveDrop(model, drag, target);
  if (sortMode === "manual") {
    return { freeze: null, action };
  }
  /* A refusal changes nothing (a stale row, a cycle, the depth cap) — it
   * stands as-is, no freeze. */
  if (action.op === "refuse") {
    return { freeze: null, action };
  }
  /* Member gaps: the members' order is the group's own itemIds under
   * every mode — the display never diverges there, the resolved index
   * already points at the row the finger left it on. A committed member
   * move freezes the REST of the tree (the flip's view continuity); a
   * member noop/refusal stands as resolved. */
  if (target.kind === "member-position") {
    if (action.op !== "move") {
      return { freeze: null, action };
    }
    return { freeze: displayOrderSnapshot(rows), action };
  }
  if (target.kind !== "position") {
    /* A body drop (nest/join) is not an order statement — no flip, no
     * freeze; the finding sort keeps rendering it. */
    return { freeze: null, action };
  }
  /* A position drop IS an order statement: freeze the displayed order,
   * re-anchor the index to the displayed segment, and re-derive the move
   * AND the same-slot noop from the DISPLAY (resolveDrop's verdicts read
   * the manual ranks — under a finding sort they are the trap: a real
   * visual move silenced as a noop, or a phantom move off the stale
   * ranks). Only a REFUSAL survives resolveDrop here — it validated the
   * drop (the anchor's kind, the folder, the cycle, the depth); every
   * other verdict is re-computed against the rows on screen. */
  const freeze = displayOrderSnapshot(rows);
  const anchorId = target.beforeId;
  /* "Before myself" is my own slot (a sibling's after-gap landing on my
   * top gap) — the view cannot change: freeze only. */
  if (anchorId === drag.id) {
    return { freeze, action: { op: "noop", toast: "" } };
  }
  /* The magic "exclude nobody" id — the full displayed segment (the
   * dragged row included) is the visual same-slot comparison's baseline. */
  const EXCLUDE_NONE = "\0none";
  const parent = target.parentId !== null ? nodeOf(model, target.parentId) : undefined;
  if (drag.kind === "folder") {
    const folder = nodeOf(model, drag.id);
    if (folder === undefined) {
      return { freeze: null, action: { op: "refuse", toast: "That folder is no longer available." } };
    }
    const segment = displayedFolderSegment(rows, target.parentId, drag.id);
    const at = anchorId !== null ? segment.indexOf(anchorId) : segment.length;
    const index = at >= 0 ? at : segment.length;
    const next = [...segment.slice(0, index), drag.id, ...segment.slice(index)];
    /* The visual same-slot check: the next order equals the displayed
     * segment WITH the dragged row still in it (a cross-parent move can
     * never be a same-slot drop — the row is absent from the segment). */
    const displayed = displayedFolderSegment(rows, target.parentId, EXCLUDE_NONE);
    if (arraysEqual(next, displayed)) {
      return { freeze, action: { op: "noop", toast: "" } };
    }
    return {
      freeze,
      action: {
        op: "move",
        verb: "moveCategory",
        payload: { id: drag.id, parentId: target.parentId, index },
        toast:
          parent !== undefined && parent.id !== folder.parentId
            ? `Moved “${folder.name}” into “${parent.name}”.`
            : `Reordered “${folder.name}”.`,
      },
    };
  }
  const entry = model.rowById.get(drag.id);
  if (entry === undefined) {
    return { freeze: null, action: { op: "refuse", toast: "That entry is no longer available." } };
  }
  const segment = displayedEntrySegment(rows, drag.kind, target.parentId, drag.id);
  const at = anchorId !== null ? segment.indexOf(anchorId) : segment.length;
  const index = at >= 0 ? at : segment.length;
  const next = [...segment.slice(0, index), drag.id, ...segment.slice(index)];
  const displayed = displayedEntrySegment(rows, drag.kind, target.parentId, EXCLUDE_NONE);
  if (arraysEqual(next, displayed)) {
    return { freeze, action: { op: "noop", toast: "" } };
  }
  return {
    freeze,
    action: {
      op: "move",
      verb: "moveEntry",
      payload: { kind: drag.kind, id: drag.id, parentId: target.parentId, index },
      toast:
        parent !== undefined && parent.id !== entry.categoryId
          ? `Moved “${entry.name}” into “${parent.name}”.`
          : `Reordered “${entry.name}”.`,
    },
  };
}

function arraysEqual(a: ReadonlyArray<string>, b: ReadonlyArray<string>): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

/* ── the drag hit-test (the gesture engine's pure half, §118 decision 4) ── */

/**
 * One measured row rectangle. §126 W3 (the rework): the y is now
 * CONTENT-RELATIVE — `offsetInList` = (window rect y − scrollY at measure
 * time), measured ONCE per row-set change and stable for the whole drag
 * (the content moves, the offsets don't); the height is the row's own.
 * The async `measureInWindow` drift and the stale-rects-under-autoscroll
 * class die together: hit-testing runs `pageY − liveScrollY` against
 * these, so mid-scroll re-measure is unnecessary (content-offset math
 * recomputes the window position exactly).
 */
export interface RowRect {
  readonly key: string;
  /** Content-relative top (rect y − scrollY when measured). */
  readonly y: number;
  readonly height: number;
}

/** The content-relative rect derived from a window measurement (the pure
 * core of the §126 W3 engine): `offsetInList` is invariant under
 * scrolling, so a rect measured once stays valid while the list scrolls
 * under the finger. Pure — the rect-derivation tests pin it. */
export function contentRect(key: string, windowY: number, height: number, scrollY: number): RowRect {
  return { key, y: windowY - scrollY, height };
}

/** The window-Y under the finger for a content-relative rect table: the
 * finger's page-Y minus the live scroll offset. This is the whole
 * drift-killer — no re-measure mid-scroll. */
export function windowYOf(pageY: number, scrollY: number): number {
  return pageY - scrollY;
}

/** How deep into a row's top edge the finger must sit to mean "insert
 * before this row" rather than "onto this row" (v1.21.0's gap drops —
 * the desktop's insertion line, voiced for touch). dp, the same scale
 * the rects arrive in. */
export const EDGE_ZONE = 14;

export interface HitTestResult {
  /** The row key the finger is over (null = no row). */
  readonly key: string | null;
  /** Where in the row the finger sits (v0.20.0): the top third means
   * the GAP ABOVE the row ("insert before"), the bottom third the GAP
   * BELOW it ("insert after"), the middle the row itself. */
  readonly zone: "top" | "body" | "bottom";
}

/**
 * hitTestRow — the row whose content-relative rectangle contains the
 * CONTENT-Y (`pageY − liveScrollY`; §126 W3: callers pass the finger's
 * page-Y and the live offset — the rects are content-relative, measured
 * once and stable while the list scrolls). The largest top ≤ y <
 * top+height wins. v0.20.0's TRI-ZONE reading: the top third of a row
 * means the GAP ABOVE it, the bottom third the GAP BELOW it, the middle
 * third the row itself — the touch analog of the desktop's GapStrip,
 * with zones sized so REORDER is as reachable as NEST (the v0.19.0
 * report: the 14 dp EDGE_ZONE sliver made the folder reorder practically
 * undiscoverable — the finger almost always read "body"). A null key
 * means the finger is in no row. Pure — the gesture engine feeds the
 * measured rects and the content-Y.
 */
/** §174 (the report's ask 7: "you can't drag a folder to sort them as
 *  first folder"): is the finger ABOVE every measured row — the natural
 *  "drop it at the top" gesture that the old engine answered with NO
 *  target (the hit-test found no row, the drop died silently)? Pure —
 *  the move handler synthesizes the first droppable row's TOP zone with
 *  it, which the existing gap machinery resolves to "insert before the
 *  first" (moveCategory index 0). */
export function aboveAllRows(rects: ReadonlyArray<RowRect>, pageY: number, scrollY: number): boolean {
  const y = pageY - scrollY;
  for (const r of rects) {
    if (y >= r.y) {
      return false; /* at or below some row's top — not above the list */
    }
  }
  return rects.length > 0;
}

export function hitTestRow(
  rects: ReadonlyArray<RowRect>,
  pageY: number,
  scrollY: number,
): HitTestResult {
  const y = pageY - scrollY;
  let best: RowRect | null = null;
  for (const r of rects) {
    if (y >= r.y && y < r.y + r.height) {
      if (best === null || r.y > best.y) best = r;
    }
  }
  if (best === null) {
    return { key: null, zone: "body" };
  }
  const rel = (y - best.y) / best.height;
  if (rel < 1 / 3) return { key: best.key, zone: "top" };
  if (rel > 2 / 3) return { key: best.key, zone: "bottom" };
  return { key: best.key, zone: "body" };
}

/**
 * relativeRowPosition — the finger's row-relative position under the
 * hovered row: 0 at its top edge, 1 at its bottom; null when no row is
 * under the finger. UX Round 17 (§194 ask 3): the HALVES rule's input —
 * hoveredTargetKey reads it to split the gap line at mid-row. Pure.
 */
export function relativeRowPosition(
  rects: ReadonlyArray<RowRect>,
  pageY: number,
  scrollY: number,
): number | null {
  const hit = hitTestRow(rects, pageY, scrollY);
  const rect = rects.find((r) => r.key === hit.key);
  if (rect === undefined || rect.height <= 0) {
    return null;
  }
  return (pageY - scrollY - rect.y) / rect.height;
}

/**
 * The hovered drop-target key for a drag (v1.21.0; the v0.20.0 tri-zone
 * expansion): maps a hit-test result to the row key the highlight +
 * resolution read — the row itself (body zone), its `gap:`/`mgap:` gap
 * key (top zone, "insert before"), or its `after:` key (bottom zone,
 * "insert after" — the folder reorder's missing half). Gaps exist only
 * where they resolve: folder drags gap around FOLDER rows (the folder
 * reorder), entry drags gap around their OWN kind's loose rows (the
 * segment reorder), item drags also gap around MEMBER rows (the member
 * reorder). Anywhere else a zone falls back to the row itself (an item
 * over a folder's top zone still means "into the folder" — the most
 * common move must not grow dead space). The dragged row's own zones
 * never become gaps (never drop onto your own slot). An `after:` key
 * belongs to the NEXT droppable sibling (visually the gap below the
 * hovered row = the line above the next); when the hovered row is the
 * LAST of its kind the key carries the row itself
 * ("after:last:<rowKey>") and resolves to the append-at-end.
 *
 * UX Round 17 (§194 ask 3) — the HALVES rule: with the finger's
 * row-relative position handed in (`rel`), a GAP row that is not a drop
 * target maps the finger's HALF to before / after — above mid-row is the
 * top gap, below it the bottom gap — so the same-kind rows lose their dead
 * middle third and the line never sits more than half a row from the
 * finger. The drop-target rows (a folder, a non-document group) keep the
 * tri-zone whole: their middle third still reads "into". Without `rel` the
 * tri-zone answers exactly as before the round (the headless pins).
 */
export function hoveredTargetKey(
  hit: HitTestResult,
  rows: ReadonlyArray<TreeRow>,
  drag: DragDescriptor,
  draggedRowKey: string | null,
  rel?: number | null,
): string | null {
  if (hit.key === null) return null;
  const row = rows.find((r) => r.key === hit.key);
  if (row === undefined) return null;
  /* The gap families per drag kind: folder drags gap around FOLDER
   * rows; entry drags around their own kind's LOOSE rows; item drags
   * also around MEMBER rows. */
  const isGapRow =
    (drag.kind === "folder" && row.rowKind === "folder") ||
    (drag.kind !== "folder" && row.rowKind === drag.kind && row.memberOf === null) ||
    (drag.kind === "item" && row.rowKind === "item" && row.memberOf !== null);
  const dropsInto = row.rowKind === "folder" || (row.rowKind === "group" && !row.row.isDocument);
  const zone =
    rel !== undefined && rel !== null && isGapRow && !dropsInto
      ? rel < 1 / 2
        ? "top"
        : "bottom"
      : hit.zone;
  if (isGapRow && row.key !== draggedRowKey && (zone === "top" || zone === "bottom")) {
      if (zone === "top") {
        return row.rowKind === "item" && row.memberOf !== null
          ? `mgap:${row.key}`
          : `gap:${row.key}`;
      }
      /* The bottom zone: the NEXT droppable sibling's gap — the line
       * below the hovered row is the line above the next. Siblings are
       * parentId-scoped (an expanded folder's CHILDREN are not its
       * siblings — they must not steal the "after" reading); the
       * dragged row skips itself. When no sibling follows, the
       * append-at-end key. */
      const idx = rows.findIndex((r) => r.key === row.key);
      const member = row.rowKind === "item" && row.memberOf !== null;
      for (let i = idx + 1; i < rows.length; i++) {
        const next = rows[i]!;
        if (next.key === draggedRowKey) continue;
        if (member) {
          if (next.rowKind === "item" && next.memberOf === row.memberOf) {
            return `mgap:${next.key}`;
          }
        } else if (drag.kind === "folder") {
          if (next.rowKind === "folder" && next.parentId === row.parentId) {
            return `gap:${next.key}`;
          }
        } else {
          if (
            next.rowKind === drag.kind &&
            next.memberOf === null &&
            next.parentId === row.parentId
          ) {
            return `gap:${next.key}`;
          }
        }
      }
      return member ? `mAfter:${row.key}` : `after:${row.key}`;
  }
  return row.key;
}

/* ── the landing hint (v0.19.0 — the "where will it land" answer) ──────── */

/** The landing descriptor the chip's dock + label read: where the drop
 * resolves and how to say it. `slotY` is the landing slot's measured
 * top (window coords) the chip docks to; `slotH` its height — null for
 * "no landing" (the finger is over nothing droppable). */
export interface LandingHint {
  readonly kind: "before" | "after" | "into" | "root";
  /** The named anchor the label reads ("Before X" / "Into X"). */
  readonly anchorName: string;
  /** The landing slot's CONTENT-relative rectangle (§126 W3: measured
   * once, stable under scroll — the docked chip re-derives its window
   * position from the live offset). */
  readonly slotY: number;
  readonly slotH: number;
  /** The x the docked chip centers on (the slot's left edge — the
   * tree's indent already carries the depth). */
  readonly slotX: number;
}

/**
 * The landing hint for a hovered key (v0.19.0; the v0.20.0 after-half;
 * §126 W3: rects are content-relative): the pure half of the visual
 * confirmation — hovered key + rows + the measured rects map to a
 * LandingHint the chip docks to ("the user has an idea and visual
 * confirmation about the final landing place"). Gap keys dock to the
 * gap's row top with "Before <row>"; after keys dock to the hovered
 * row's BOTTOM with "After <row>" (the append-at-end key included — it
 * names the row it lands after); folder/group rows dock INTO the row
 * with "Into <row>"; the root strip docks at the list's foot with its
 * own label; everything else (an item row under a non-item drag, no
 * row) is no landing at all. Pure — tested headlessly like the rest of
 * the hit-test half.
 */
export function landingHint(
  hoveredKey: string | null,
  rows: ReadonlyArray<TreeRow>,
  drag: DragDescriptor,
  rects: ReadonlyArray<RowRect>,
): LandingHint | null {
  if (hoveredKey === null) return null;
  const rectOf = (key: string): RowRect | null => {
    for (const r of rects) {
      if (r.key === key) return r;
    }
    return null;
  };
  if (hoveredKey === "root-drop") {
    const r = rectOf("root-drop");
    if (r === null) return null;
    return { kind: "root", anchorName: "", slotY: r.y, slotH: r.height, slotX: 0 };
  }
  if (hoveredKey.startsWith("gap:") || hoveredKey.startsWith("mgap:")) {
    const rowKey = hoveredKey.slice(hoveredKey.startsWith("mgap:") ? 5 : 4);
    const row = rows.find((r) => r.key === rowKey);
    const r = rectOf(rowKey);
    if (row === undefined || r === null) return null;
    return {
      kind: "before",
      anchorName: row.rowKind === "folder" ? row.name : row.row.name,
      slotY: r.y,
      slotH: r.height,
      slotX: 0,
    };
  }
  if (hoveredKey.startsWith("after:") || hoveredKey.startsWith("mAfter:")) {
    const rowKey = hoveredKey.slice(hoveredKey.startsWith("mAfter:") ? "mAfter:".length : "after:".length);
    const row = rows.find((r) => r.key === rowKey);
    const r = rectOf(rowKey);
    if (row === undefined || r === null) return null;
    return {
      kind: "after",
      anchorName: row.rowKind === "folder" ? row.name : row.row.name,
      slotY: r.y,
      slotH: r.height,
      slotX: 0,
    };
  }
  const row = rows.find((r) => r.key === hoveredKey);
  if (row === undefined) return null;
  const r = rectOf(hoveredKey);
  if (r === null) return null;
  /* The dragged folder's own body is never a landing (the self-drop the
   * resolve refuses — the chip must not promise "Into <itself>"). */
  if (drag.kind === "folder" && row.rowKind === "folder" && row.id === drag.id) {
    return null;
  }
  /* Only droppable-onto rows are landings — exactly the rows the pure
   * targetOfKey/resolveDrop pair would accept: a folder row takes any
   * drag (a folder drag over a folder body nests — "Into"), a group
   * row takes item drags, everything else (an entry/item row body,
   * which only gaps at its edge) is no landing at all. */
  if (row.rowKind === "folder") {
    return { kind: "into", anchorName: row.name, slotY: r.y, slotH: r.height, slotX: 0 };
  }
  if (row.rowKind === "group" && drag.kind === "item") {
    return { kind: "into", anchorName: row.row.name, slotY: r.y, slotH: r.height, slotX: 0 };
  }
  return null;
}
