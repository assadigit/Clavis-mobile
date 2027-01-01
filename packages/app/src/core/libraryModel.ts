/**
 * The Library view model v2 (Build Session 9, DECISIONS §85 — the v0.7.0
 * device report: "it only imported 10% of my data" + "no option is
 * clickable").
 *
 * The report's arithmetic, reproduced exactly by the §85 probe: the v0.2.0
 * slice's toLibraryView() counted ONLY live items whose categoryId points at
 * a category — uncategorized items and EVERY group (including all §40
 * document groups) were invisible, so a vault of 48 live entries rendered
 * "Credentials 1 · Prompts 4 · Notes 0 · Projects 0" (10%). Nothing was
 * lost: the core imports the whole desktop world (replace-mode keeps every
 * item, group and category); the screen just never showed them.
 *
 * v2 mirrors the desktop manager's list pipeline (entry-list.tsx): every
 * live entry — item OR group, categorized OR NOT — becomes a row; category
 * views include descendant categories' entries (desktop §41: "Projects"
 * shows the subtree's entries too); the default list is search-ranked
 * (pinned first, then most-used — the core's Search with an empty query),
 * exactly like the desktop's All view.
 *
 * Pure module — no React Native imports (the D36 boundary): tested
 * node-pure beside its source, consumed by session.ts's libraryView().
 */

import {
  BuildEntries,
  buildSearchEntries,
  Search,
  type SearchEntry,
  type StateEnvelope,
  type UIGroup,
  type UIItem,
  type VaultData,
} from "@clavis/core";
import { rowMatchInfo, type RowMatchInfo } from "./searchMatch";

/* ── the row: one live entry, redacted (values never cross — T3) ────────── */

/** What one Library row needs — items and groups in one shape. */
export interface LibraryRow {
  readonly kind: "item" | "group";
  readonly id: string;
  readonly name: string;
  /** §88: the owner-picked emoji icon ("" = none — the type glyph shows). */
  readonly icon: string;
  /** §135: the desktop-picked lucide name ("" = none — unknown names fall
   *  through EntryTile's chain; the vault stores them verbatim). */
  readonly iconName: string;
  /** The item's key label ("" for groups). */
  readonly key: string;
  readonly categoryId: string | null;
  /** "" when the entry has no category (or a dangling reference). */
  readonly categoryName: string;
  readonly tags: ReadonlyArray<string>;
  readonly pinned: boolean;
  /** The v1.21.0 manual order (0/absent = never ordered — the finding
   *  rank applies; > 0 = the drag-reorder position among same-kind
   *  siblings of one folder). */
  readonly sortOrder: number;
  /** Item-only (groups cannot be shared, DECISIONS desktop §44). */
  readonly shared: boolean;
  readonly isSecret: boolean;
  /** §5.2 masked hint ("" when showLast4 is off or the value is short). */
  readonly valueLast4: string;
  /**
   * §59 (Phase 2.5): the item's VALUE as it crossed the state envelope —
   * "" for masked/partial items (values never cross, D12) and THE VALUE
   * ITSELF for visibility-full items (the one owner-chosen envelope
   * exception — rows render it directly). Always "" for groups.
   */
  readonly value: string;
  /**
   * UX Round 16 A5 (§171): the value is rich text (sentinel + HTML) — the
   * `value` above is its PLAIN text (the envelope's own derivation); the
   * flag lets the detail render blocks and the editor open in rich mode.
   * Always false for groups.
   */
  readonly valueRich: boolean;
  /**
   * Redesign "Comfortable" (SPEC §4.2, the owner-nod 2 derivation): the
   * item's LINE count — a pure derivation from `value` above (0 when the
   * value is "" — masked/partial rows — or for groups; never a vault
   * field). The Home row's details line pairs it with the value preview.
   */
  readonly valueLines: number;
  /**
   * §59: the per-item visibility level as it crossed the state envelope —
   * "" = masked (the vault's absent key) | "partial" | "full".
   */
  readonly visibility: string;
  /**
   * §59: the custom fields' NAMES (the state's name-only view — values are
   * secret-class and never cross; the detail/editor surfaces show the
   * names, the values only through the on-demand getValue read). Absent
   * on groups.
   */
  readonly fieldNames: ReadonlyArray<string>;
  /** §174 (ask 9): the per-field EMOJI icons, 1:1 with fieldNames ("" =
   *  none — the pre-§174 rows read as empty everywhere). */
  readonly fieldIcons: ReadonlyArray<string>;
  /** §59: the custom-field count (absent on groups → 0). */
  readonly fieldsCount: number;
  /** The item's note ("" for groups — groups have none). */
  readonly note: string;
  /** Copy/use counter (ranking + the detail's stats line). */
  readonly useCount: number;
  /** §118 (v0.15.0): last use (ISO-8601, null = never) — the tree's entry
   *  segments rank pinned → useCount → lastUsedAt → name (desktop parity).
   *  Items and groups both carry it in the envelope. */
  readonly lastUsedAt: string | null;
  /** The library-UX round: creation time (ISO-8601, envelope-parity with
   *  the desktop's Item/Group views) — the tree's "Recently added" sort
   *  mode and the Recent view's day grouping read it. */
  readonly createdAt: string;
  /* Group-only fields (undefined/absent on items). */
  /** §40 document group (whole file, not members). */
  readonly isDocument: boolean;
  /** Live member count — classic groups only. */
  readonly memberCount: number | undefined;
  readonly docChars: number | undefined;
  readonly docLines: number | undefined;
  /** v1.15.0 §57: sentinel-prefixed rich text. */
  readonly docRich: boolean;
  /** Group-only: the member item ids, in group order (document groups: []). */
  readonly itemIds: ReadonlyArray<string>;
}

/** A category chip: desktop-parity subtree counts (§41), items AND groups.
 * UX Round 17 §194 ask 4: the chip carries the folder's icon pair too — the
 * editor's editCategory mode and the long-press card's header read them
 * off the SAME record ("" = none — the fixed folder glyph shows). */
export interface LibraryCategory {
  readonly id: string;
  readonly name: string;
  /** Live entries in this category's whole subtree (items + groups). */
  readonly entryCount: number;
  /** §194 ask 4: the owner-picked emoji ("" = none). */
  readonly icon: string;
  /** §194 ask 4: the curated lucide / brand: / iran: name ("" = none). */
  readonly iconName: string;
}

/**
 * One category node for the Library tree (v0.15.0, §118 — the owner's
 * Q1=A): the folder's placement fields alongside the §41 subtree count.
 * Flat (the tree derives nesting through parentId); the desktop's
 * `categoryTree` mirror over the same raw categories.
 */
export interface LibraryCategoryNode {
  readonly id: string;
  readonly name: string;
  /** null = top level (the envelope's omitempty parentId). */
  readonly parentId: string | null;
  readonly sortOrder: number;
  /** Live entries in this folder's whole subtree (items + groups). */
  readonly entryCount: number;
  /** §194 ask 4: the folder's icon pair ("" = none — the fixed folder glyph
   * is the default identity; EntryTile's chain resolves the rest). */
  readonly icon: string;
  readonly iconName: string;
  /** §194 ask 5: the pin flag — pinned folders ride the top of their level
   * on the main view (the same `pinned` field both apps already store). */
  readonly pinned: boolean;
}

/**
 * One soft-deleted entry (§112, Roadmap Phase 2 — the Trash view's row,
 * §5.7's soft-delete home). No value ever crosses (T3): a name, a kind,
 * a date — nothing to leak.
 */
export interface TrashRow {
  readonly kind: "item" | "group";
  readonly id: string;
  readonly name: string;
  /** §88: the owner-picked emoji icon ("" = none — the type glyph shows). */
  readonly icon: string;
  /** §135: the desktop-picked lucide name ("" = none — falls through the
   *  tile's chain). */
  readonly iconName: string;
  readonly isSecret: boolean;
  /** §111: a document group shows the document glyph, not the group's. */
  readonly isDocument: boolean;
  /** When the entry was soft-deleted (ISO-8601 — never null by construction). */
  readonly deletedAt: string;
  /** "" when the entry had no category (context on the row). */
  readonly categoryName: string;
}

/**
 * One sealed snapshot in the vault's backups/ folder (§113, Roadmap Phase 2
 * — the Settings backups list). Metadata only (T3): a name, a date, a size
 * — nothing to leak.
 */
export interface BackupRow {
  readonly name: string;
  readonly takenAt: string;
  readonly sizeBytes: number;
}

/** The full model the Library home renders (session.libraryView()'s v2). */
export interface LibraryModel {
  readonly rows: ReadonlyArray<LibraryRow>;
  readonly rowById: ReadonlyMap<string, LibraryRow>;
  /** The core's search index over the same live world (1:1 with rows). */
  readonly entries: ReadonlyArray<SearchEntry>;
  /** §16 (Roadmap Phase 1): the FULL index — buildSearchEntries, folders
   *  included with parentId/pinned — the Quick sheet's pool (the popup's
   *  heir needs folder rows; the Library list keeps `entries`, Go's
   *  folder-less index, unchanged). */
  readonly searchIndex: ReadonlyArray<SearchEntry>;
  /** §126 W2: the CONTENT-bearing index pair — built from the store's FULL
   *  VaultData (in-process — values readable, no envelope crossed) when
   *  the scope toggle is OFF (the default: nothing redacted = the full
   *  content search); NULL when the toggle is ON (today's §59 metadata-only
   *  index — the pair above IS the index then). Memory-only fields: the
   *  content they carry is never rendered, never persisted (G3). */
  readonly contentEntries: ReadonlyArray<SearchEntry> | null;
  readonly contentSearchIndex: ReadonlyArray<SearchEntry> | null;
  /**
   * §126 W2: the LIVE scope state this model was built under — true when
   * "Redact content from search" is ON. The search-hint and the engine
   * read it; a flip re-reads the model (an instant re-index, no restart).
   */
  readonly searchRedact: boolean;
  readonly categories: ReadonlyArray<LibraryCategory>;
  /** §118 (v0.15.0): the folders as flat nodes (parentId/sortOrder + the
   *  subtree counts) — `buildTreeRows`'s nesting input. */
  readonly categoryNodes: ReadonlyArray<LibraryCategoryNode>;
  /** categoryId → its subtree's ids (itself + descendants) — the §41 test. */
  readonly subtreeByCategory: ReadonlyMap<string, ReadonlySet<string>>;
  /** Live entries with no category (or a dangling one) — items AND groups. */
  readonly uncategorizedCount: number;
  /** All live entries (items + groups) — the desktop sidebar's "All" count. */
  readonly totalLive: number;
  readonly trashCount: number;
  /** §112: the soft-deleted entries, most-recently-deleted first (the
   *  Trash view's list; restore/purge/empty act on these by kind+id). */
  readonly trashRows: ReadonlyArray<TrashRow>;
  /** §113: the vault's backup files, oldest first (the Settings list;
   *  restoreBackup acts on these by name). */
  readonly backups: ReadonlyArray<BackupRow>;
  /** §5.11 first-run voice: no items and no groups yet. */
  readonly firstRun: boolean;
  readonly readOnly: boolean;
  readonly readOnlyReason: string | null;
  readonly recoveredNotice: string | null;
  /** §86: the vault's showLast4 (the desktop's setting — Settings toggles it
   *  through updateSettings; the rows' masked hints follow on refresh). */
  readonly showLast4: boolean;
}

/* ── the filter (the desktop's view selector, mobile-shaped) ────────────── */

export type LibraryFilter =
  | { readonly view: "all" }
  | { readonly view: "category"; readonly categoryId: string }
  /** §85 mobile-only (D-entry): the honest home for uncategorized entries —
   *  the desktop has no such view (its All view is the only uncategorized
   *  surface); mobile's smaller screen benefits from the explicit chip. */
  | { readonly view: "uncategorized" };

/* ── building the model ─────────────────────────────────────────────────── */

/** Desktop liveItems/liveGroups: deletedAt === null ⇔ live. */
function live<T extends { deletedAt: string | null }>(entries: readonly T[]): T[] {
  return entries.filter((e) => e.deletedAt === null);
}

/** isDocumentGroup without the store import: mode === "document". */
function isDoc(g: UIGroup): boolean {
  return g.mode === "document";
}

/** categoryNameOf: "" for null/dangling ids (names built from state). */
function categoryNameOf(categoryId: string | null, names: ReadonlyMap<string, string>): string {
  return categoryId !== null ? names.get(categoryId) ?? "" : "";
}

/**
 * The soft-deleted entries (items + groups), most-recently-deleted first
 * (§112 — the Trash view's list; ids break ties so the order is stable
 * for the tests). ISO-8601 strings compare chronologically.
 */
function buildTrashRows(
  data: StateEnvelope["data"],
  names: ReadonlyMap<string, string>,
): TrashRow[] {
  const rows: TrashRow[] = [];
  for (const it of data.items) {
    if (it.deletedAt !== null) {
      rows.push({
        kind: "item",
        id: it.id,
        name: it.name,
        icon: it.icon ?? "",
        iconName: it.iconName ?? "",
        isSecret: it.isSecret,
        isDocument: false,
        deletedAt: it.deletedAt,
        categoryName: categoryNameOf(it.categoryId ?? null, names),
      });
    }
  }
  for (const g of data.groups) {
    if (g.deletedAt !== null) {
      rows.push({
        kind: "group",
        id: g.id,
        name: g.name,
        icon: g.icon ?? "",
        iconName: g.iconName ?? "",
        isSecret: g.isSecret === true,
        isDocument: isDoc(g),
        deletedAt: g.deletedAt,
        categoryName: categoryNameOf(g.categoryId ?? null, names),
      });
    }
  }
  rows.sort((a, b) =>
    a.deletedAt < b.deletedAt ? 1 : a.deletedAt > b.deletedAt ? -1 : a.id < b.id ? -1 : 1,
  );
  return rows;
}

/** §174: one category's subtree total over a categoryId→count map (the
 *  counting pass's fold of the §41 subtree rule — the old shape summed
 *  `live.filter(...)` per category; this is the byte-identical O(subtree)
 *  form the counting pass feeds). */
function subtreeIdsOf(
  c: { id: string },
  subtreeByCategory: ReadonlyMap<string, ReadonlySet<string>>,
  counts: ReadonlyMap<string, number>,
): number {
  const ids = subtreeByCategory.get(c.id);
  if (ids === undefined) {
    return 0;
  }
  let n = 0;
  for (const id of ids) {
    n += counts.get(id) ?? 0;
  }
  return n;
}

/**
 * buildLibraryModel: the whole redacted snapshot → rows + chips + counts.
 * Every live entry becomes a row — nothing is invisible by construction.
 *
 * §126 W2: the scope parameters. `fullData` is the STORE's full VaultData
 * (the in-process read — values present, no envelope crossed) and
 * `searchRedact` the LIVE toggle state; when the toggle is OFF (the
 * default), the content-bearing index pair is built from fullData and
 * search surfaces prefer it (values, custom-field values and group
 * documents match at tier 1); when ON, both fields are null and every
 * surface uses the metadata-only pair — today's §59 behavior, byte
 * identical. A null fullData (the node-pure test path) also yields null
 * content fields — the §59 default holds.
 */
export function buildLibraryModel(state: StateEnvelope, fullData?: VaultData, searchRedact = true): LibraryModel {
  const data = state.data;
  const names = new Map<string, string>();
  for (const c of data.categories) {
    names.set(c.id, c.name);
  }

  const liveItems = live(data.items);
  const liveGroups = live(data.groups);
  const liveItemById = new Map<string, UIItem>(liveItems.map((it) => [it.id, it]));

  const rows: LibraryRow[] = [
    ...liveItems.map(
      (it): LibraryRow => ({
        kind: "item",
        id: it.id,
        name: it.name,
        icon: it.icon ?? "",
        iconName: it.iconName ?? "",
        key: it.key,
        categoryId: it.categoryId ?? null,
        categoryName: categoryNameOf(it.categoryId ?? null, names),
        tags: it.tags,
        pinned: it.pinned,
      sortOrder: it.sortOrder ?? 0,
        shared: it.shared === true,
        isSecret: it.isSecret,
        valueLast4: it.valueLast4 ?? "",
        // §59: the envelope's value column — "" for masked/partial, the
        // value itself for visibility-full (the one owner-chosen exception).
        value: it.value,
        // Redesign "Comfortable" (SPEC §4.2, the owner-nod 2 derivation):
        // the Home row's line count — a PURE derivation from the value
        // above (0 for masked/partial rows, whose value is ""), never a
        // vault field. Groups stay undefined (their counts are member
        // counts / docLines).
        valueLines: it.value.trim() === "" ? 0 : it.value.trim().split("\n").length,
        // UX Round 16 A5: the rich flag (the envelope's own docRich
        // precedent) — the value above is already the PLAIN text.
        valueRich: it.valueRich === true,
        visibility: it.visibility ?? "",
        // §59: the names-only view + the count (values never cross).
        fieldNames: (it.fields ?? []).map((f) => f.name),
        fieldIcons: (it.fields ?? []).map((f) => f.icon ?? ""),
        fieldsCount: it.fieldsCount ?? (it.fields ?? []).length,
        note: it.note,
        useCount: it.useCount,
        lastUsedAt: it.lastUsedAt ?? null,
        createdAt: it.createdAt,
        isDocument: false,
        memberCount: undefined,
        docChars: undefined,
        docLines: undefined,
        docRich: false,
        itemIds: [],
      }),
    ),
    ...liveGroups.map(
      (g): LibraryRow => ({
        kind: "group",
        id: g.id,
        name: g.name,
        icon: g.icon ?? "",
        iconName: g.iconName ?? "",
        key: "",
        categoryId: g.categoryId ?? null,
        categoryName: categoryNameOf(g.categoryId ?? null, names),
        tags: g.tags,
        pinned: g.pinned,
      sortOrder: g.sortOrder ?? 0,
        shared: false,
        isSecret: g.isSecret === true,
        valueLast4: "",
        value: "",
        valueLines: 0,
        valueRich: false,
        visibility: "",
        fieldNames: [],
        fieldIcons: [],
        fieldsCount: 0,
        note: "",
        useCount: g.useCount,
        lastUsedAt: g.lastUsedAt ?? null,
        createdAt: g.createdAt,
        isDocument: isDoc(g),
        // Desktop parity (entry-list.tsx:126): classic groups count LIVE
        // members only; document groups have none. The map holds exactly the
        // live items, so a missing/trashed id is not a member.
        memberCount: isDoc(g) ? undefined : g.itemIds.filter((id) => liveItemById.has(id)).length,
        docChars: g.docChars,
        docLines: g.docLines,
        docRich: g.docRich === true,
        itemIds: g.itemIds,
      }),
    ),
  ];

  /* Parent → children (top levels have no parent key), then every
   * category's subtree (§41): itself + all descendants. */
  const children = new Map<string, string[]>();
  for (const c of data.categories) {
    const pid = c.parentId ?? "";
    if (pid === "") {
      continue;
    }
    const list = children.get(pid);
    if (list === undefined) {
      children.set(pid, [c.id]);
    } else {
      list.push(c.id);
    }
  }
  const subtreeByCategory = new Map<string, ReadonlySet<string>>();
  for (const c of data.categories) {
    const ids = new Set<string>();
    const walk = (cid: string) => {
      if (ids.has(cid)) {
        return; // sanitizeCategoryTree broke cycles at load; belt and braces
      }
      ids.add(cid);
      for (const child of children.get(cid) ?? []) {
        walk(child);
      }
    };
    walk(c.id);
    subtreeByCategory.set(c.id, ids);
  }

  const categories: LibraryCategory[] = (() => {
    /* §174 (the v0.46.0 device report's performance round): one counting
     * pass per live kind over a category→count map, not a `filter` walk per
     * category over all live items (O(items × categories) per model
     * re-read — every mutation re-reads, so the cost rode every tap). The
     * output is byte-identical: same ids, same order, same counts. */
    const itemCount = new Map<string, number>();
    for (const it of liveItems) {
      if (it.categoryId != null) {
        itemCount.set(it.categoryId, (itemCount.get(it.categoryId) ?? 0) + 1);
      }
    }
    const groupCount = new Map<string, number>();
    for (const g of liveGroups) {
      if (g.categoryId != null) {
        groupCount.set(g.categoryId, (groupCount.get(g.categoryId) ?? 0) + 1);
      }
    }
    return data.categories.map((c) => ({
      id: c.id,
      name: c.name,
      icon: c.icon ?? "",
      iconName: c.iconName ?? "",
      /* The subtree rule (§41) folds descendants into the parent: an entry
       * counts toward EVERY ancestor in its chain, so each category's map
       * entry accumulates its whole subtree's entries below. */
      entryCount: subtreeIdsOf(c, subtreeByCategory, itemCount) + subtreeIdsOf(c, subtreeByCategory, groupCount),
    }));
  })();

  /* §118 (v0.15.0): the flat category nodes — the tree's nesting input
   * (the envelope's categories carry parentId/sortOrder verbatim; the
   * counts are the §41 subtree ones above). §174: the count lookup is the
   * map above, not a `find` per category (O(categories²) per re-read). */
  const entryCountById = new Map(categories.map((c) => [c.id, c.entryCount] as const));
  const categoryNodes: LibraryCategoryNode[] = data.categories.map((c) => ({
    id: c.id,
    name: c.name,
    parentId: c.parentId ?? null,
    sortOrder: c.sortOrder ?? 0,
    entryCount: entryCountById.get(c.id) ?? 0,
    // §194 asks 4 + 5: the icon pair + the pin flag ride the node verbatim.
    icon: c.icon ?? "",
    iconName: c.iconName ?? "",
    pinned: c.pinned === true,
  }));

  /* Uncategorized: null OR dangling categoryId (a hand-edited file can
   * carry dangling references; the desktop shows those only under All —
   * mobile's chip counts them so every entry has a visible home). */
  const uncategorized = (categoryId: string | null): boolean =>
    categoryId === null || !names.has(categoryId);
  const uncategorizedCount =
    liveItems.filter((it) => uncategorized(it.categoryId ?? null)).length +
    liveGroups.filter((g) => uncategorized(g.categoryId ?? null)).length;

  return {
    rows,
    rowById: new Map(rows.map((r) => [r.id, r])),
    // The core's index (BuildEntries skips deleted entries and never reads
    // values) — the search engine and the rows share one world.
    entries: BuildEntries(data),
    // §16: the desktop frontend's index (folders appended) — the Quick
    // sheet's pool (buildTopEntries/homeEntries operate over it verbatim).
    searchIndex: buildSearchEntries(data),
    // §126 W2: the content-bearing pair — built ONLY when the toggle is
    // OFF (the default, nothing redacted) AND the store's full VaultData
    // was handed in. Memory-only content fields (G3); a null pair is the
    // ON state — every surface falls back to the metadata index above.
    contentEntries: !searchRedact && fullData !== undefined ? BuildEntries(fullData, { content: true }) : null,
    contentSearchIndex:
      !searchRedact && fullData !== undefined ? buildSearchEntries(fullData, { content: true }) : null,
    // §126 W2: the LIVE scope state the model was built under.
    searchRedact,
    categories,
    categoryNodes,
    subtreeByCategory,
    uncategorizedCount,
    totalLive: rows.length,
    trashCount:
      data.items.filter((e) => e.deletedAt !== null).length +
      data.groups.filter((e) => e.deletedAt !== null).length,
    trashRows: buildTrashRows(data, names),
    // §113: the backups list — the store's own ListBackups order (oldest
    // first, the desktop's list order); the service re-reads it per write.
    backups: state.backups.map((b) => ({ name: b.name, takenAt: b.takenAt, sizeBytes: b.sizeBytes })),
    firstRun: liveItems.length === 0 && liveGroups.length === 0,
    readOnly: state.readOnly,
    readOnlyReason: state.readOnlyReason,
    recoveredNotice: state.recoveredNotice,
    showLast4: data.settings.showLast4,
  };
}

/** The LIVE member rows of a classic group, in group order (desktop
 *  parity: trashed/missing ids are not members — entry-list.tsx:126;
 *  document groups have no members by construction). */
export function membersOf(model: LibraryModel, row: LibraryRow): LibraryRow[] {
  if (row.kind !== "group" || row.isDocument) {
    return [];
  }
  const members: LibraryRow[] = [];
  for (const id of row.itemIds) {
    const member = model.rowById.get(id);
    if (member !== undefined && member.kind === "item") {
      members.push(member);
    }
  }
  return members;
}

/**
 * Every group an item belongs to, in model order (W5, v0.29.0 — A3's
 * shared sheets need the used-in list): the desktop twin is the item
 * editor's usedIn roll (item-editor.tsx — the member/shared rows that
 * ask "Update everywhere / Only for this group"). A group contains an
 * item when its member list names it (itemIds, group order); document
 * groups have no members by construction and never match. Redacted by
 * construction: names and ids only, never values (T3).
 */
export function groupsContaining(model: LibraryModel, itemId: string): { id: string; name: string }[] {
  const out: { id: string; name: string }[] = [];
  for (const row of model.rows) {
    if (row.kind !== "group" || row.isDocument) {
      continue;
    }
    if (row.itemIds.includes(itemId)) {
      out.push({ id: row.id, name: row.name });
    }
  }
  return out;
}

/* ── filtering + ranking (the desktop's list pipeline, verbatim) ────────── */

/**
 * filterAndRank: view filter → the core's search engine → rows. The empty
 * query is the desktop's default ranking (pinned first, then most-used —
 * Search's own contract); a query is instant-search ranked exactly like
 * the desktop's list (no debounce, §3.4).
 *
 * §126 W2: when the model carries the content-bearing pair (the toggle
 * OFF — the default), the query runs over IT (values, custom-field values
 * and group documents match at tier 1); rows are still looked up in the
 * redacted row map, so a hit reveals the ROW (name), never the matched
 * text. The toggle ON (a null pair) keeps this function on today's
 * metadata-only index — byte-identical behavior.
 */
export function filterAndRank(
  model: LibraryModel,
  filter: LibraryFilter,
  query: string,
): LibraryRow[] {
  const subtree =
    filter.view === "category" ? model.subtreeByCategory.get(filter.categoryId) : undefined;

  const keep = (row: LibraryRow): boolean => {
    switch (filter.view) {
      case "all":
        return true;
      case "uncategorized":
        return row.categoryId === null || row.categoryName === "";
      case "category":
        return row.categoryId !== null && subtree !== undefined && subtree.has(row.categoryId);
    }
  };

  const filteredRows = model.rows.filter(keep);

  // The prebuilt core index, filtered to the same world (entries and rows
  // are 1:1 by id — BuildEntries skipped exactly the deleted entries).
  // §126 W2: the content-bearing index when the scope allows it (the
  // toggle OFF — the default; the entry set is the same live world).
  // §174 (the v0.46.0 device report's input lag): the join is a SET
  // membership test — the first draft walked the whole row list PER
  // ENTRY (O(pool × rows) — 250k comparisons at 500 entries, 4M at 2000,
  // on EVERY keystroke of the instant-search field). One Set build,
  // byte-identical output.
  const pool = model.contentEntries ?? model.entries;
  const keepIds = new Set(filteredRows.map((r) => r.id));
  const entries = pool.filter((e) => keepIds.has(e.id));
  const rowOf = new Map(filteredRows.map((r) => [r.id, r]));

  const ranked = Search(query, entries);
  return ranked
    .map((e) => rowOf.get(e.id))
    .filter((r): r is LibraryRow => r !== undefined);
}

/**
 * The eleven asks A6 — the per-row search-match map for one query's ranked
 * rows: id → RowMatchInfo (the name accent ranges + the bounded snippet
 * line, or the NEUTRAL secret-hit flag the row renders as the label).
 *
 * Derives from the SAME pool filterAndRank searched (the content-bearing
 * pair when the scope allows it — the snippet needs the entry's content
 * field) and the redacted row map (visibility/isSecret — the W2 amendment's
 * displayable rule reads the ROW, never the raw store). Rows the map does
 * not carry render exactly as today (no accent, no second line).
 */
export function matchInfoForRows(
  model: LibraryModel,
  query: string,
  rows: ReadonlyArray<LibraryRow>,
): ReadonlyMap<string, RowMatchInfo> {
  const map = new Map<string, RowMatchInfo>();
  if (query.trim() === "") {
    return map;
  }
  const pool = model.contentEntries ?? model.entries;
  const entryOf = new Map(pool.map((e) => [e.id, e]));
  for (const row of rows) {
    const entry = entryOf.get(row.id);
    if (entry === undefined) {
      continue;
    }
    map.set(
      row.id,
      rowMatchInfo(query, { entry, visibility: row.visibility, isSecret: row.isSecret }),
    );
  }
  return map;
}
