/**
 * The Quick sheet's row derivation (Roadmap Phase 1, Build Session 16 —
 * DECISIONS §103): the desktop popup's row semantics (SPEC §3.3b +
 * frontend popup/rows.tsx / derive.ts, at v1.16.0) over the mobile model,
 * mobile SPEC §3.3's touch map applied by the UI (ui/QuickSheet.tsx).
 *
 * What lives here (pure, node-pure — the D36 discipline, tested beside its
 * source like libraryModel):
 * - QuickRow: one sheet row — redacted by construction (it derives from
 *   SearchEntry + LibraryRow, which never carry values — T3/§0.5).
 * - buildQuickRows: the ROOT view — the core's shipped `buildTopEntries`
 *   verbatim (M-03's wiring: the empty query is Recent 10 + pinned/frequent
 *   fill, items AND groups, pinned folders riding; a query searches EVERY
 *   entry, unpinned folders included).
 * - quickSectionHeaders: "Recent" / "Favorites & frequent" section markers,
 *   mirroring the desktop popup's topHeaders (presentation-only indices
 *   over the flat list).
 * - buildQuickDrillRows: one drill level — inside a FOLDER the subfolders
 *   list first, then the groups/items filed directly in it (desktop
 *   §3.3b v1.11.0); inside a GROUP the member list with the dotenv key as
 *   meta (AutoKey + DedupeKeys — desktop derive.groupMemberKeys' rule).
 * - quickPathLabel: the drill stack's path header ("A › B › C" + the
 *   row count), the mobile voice of the desktop's pathLabel.
 * - maskFromLast4: the desktop derive.ts:208 rule, SPEC §3.3's citation
 *   for sheet previews (the redaction itself is the store's — one source
 *   of truth; this only formats the hint).
 *
 * Deviations from the desktop twins: none in semantics — only the plumbing
 * (rows come from the app-side model, not the webview's state maps).
 */

import {
  AutoKey,
  DedupeKeys,
  RECENT_LIMIT,
  Search,
  buildTopEntries,
  compareRecent,
  homeEntries,
  type SearchEntry,
} from "@clavis/core";
import { membersOf, type LibraryModel, type LibraryRow } from "./libraryModel";

/** One sheet row — kind, identity, and the redacted display fields. */
export interface QuickRow {
  readonly kind: "item" | "group" | "category";
  readonly id: string;
  readonly name: string;
  /** §88: the owner-picked emoji icon ("" = the type glyph shows). */
  readonly icon: string;
  /** §135: the desktop-picked lucide name ("" = none — falls through the
   *  tile's chain). */
  readonly iconName: string;
  /** The single-line muted meta (category · tags / the member's dotenv key). */
  readonly meta: string;
  /** The right-aligned preview: a secret's masked hint, counts, or stats. */
  readonly preview: string;
  readonly isSecret: boolean;
  /** §111: a document group shows the document glyph (the rowById lookup —
   *  the Go-shaped search index does not carry the group mode). */
  readonly isDocument: boolean;
  readonly shared: boolean;
  readonly pinned: boolean;
  /** UX Round 14 A11 (§154): the row's drills chevron renders only when
   *  there is something to drill INTO — a classic group with members, a
   *  category with entries (documents always drill into their file). The
   *  pure derivation below computes it; the sheet's render gates on it. */
  readonly drillsHasContent: boolean;
}

/** One drill-down level (desktop rows.tsx NavLoc, v1.11.0 §51). */
export interface QuickLoc {
  readonly kind: "category" | "group";
  readonly id: string;
}

/* ── previews & meta (desktop derive.ts, verbatim rules) ────────────────── */

/** The masked preview (derive.ts:208): 8 dots + the hint, secrets only. */
export function maskFromLast4(last4: string | undefined): string {
  return last4 ? `••••••••${last4}` : "••••••••";
}

/** Row preview (derive.ts rowPreview; §59 adds the per-item visibility
 * levels; §139 A4 flips the default): a `full` item shows the value itself
 * — and under the A4 flip an ABSENT visibility item does too ("by default
 * nothing is secret" — the envelope carries the value; the state rows
 * arrive with visibility ""); a `partial` item shows the masked preview
 * with the gated last-4 hint regardless of the secret flag (the owner
 * asked to see part of it); the spelled `masked` level keeps the §59
 * preview rules (the one way back to dots). */
function rowPreview(row: LibraryRow): string {
  if (row.visibility === "masked") {
    return row.isSecret ? maskFromLast4(row.valueLast4) : "";
  }
  if (row.visibility === "partial") return maskFromLast4(row.valueLast4);
  return row.value; // "full" — and "" (absent, the A4 flip's default read)
}

/** "category · tag1, tag2" (derive.ts metaLine). */
function metaLine(category: string, tags: ReadonlyArray<string>): string {
  const parts: string[] = [];
  if (category !== "") {
    parts.push(category);
  }
  if (tags.length > 0) {
    parts.push(tags.join(", "));
  }
  return parts.join(" · ");
}

/** The classic group's member count preview ("N items" — rows.tsx:111). */
function memberPreview(model: LibraryModel, row: LibraryRow): string {
  if (row.isDocument) {
    return `document · ${(row.docChars ?? 0).toLocaleString()} chars`;
  }
  const count = membersOf(model, row).length;
  return `${count} ${count === 1 ? "item" : "items"}`;
}

/* ── the mapping ─────────────────────────────────────────────────────────── */

/**
 * Map one search entry to its sheet row (rows.tsx entryToRow's twin —
 * shared by the root view and the folder views; the group member list
 * keeps its own key-bearing mapping below). The model's rowById carries
 * the display fields the Go-shaped index does not (icon, shared, hint).
 */
function quickRowFromEntry(model: LibraryModel, entry: SearchEntry): QuickRow {
  if (entry.kind === "category") {
    // A folder row: nothing to copy — tap/chevron drills. The preview
    // counts every entry in its subtree (the sidebar's §41 count).
    const cat = model.categories.find((c) => c.id === entry.id);
    return {
      kind: "category",
      id: entry.id,
      name: entry.name,
      icon: "",
      iconName: "",
      meta: "folder",
      preview: `${cat?.entryCount ?? 0} ${cat?.entryCount === 1 ? "entry" : "entries"}`,
      isSecret: false,
      isDocument: false,
      shared: false,
      pinned: entry.pinned,
      /* A11: a folder with zero entries has nothing to drill into. */
      drillsHasContent: (cat?.entryCount ?? 0) > 0,
    };
  }
  const row = model.rowById.get(entry.id);
  const name = row?.name ?? entry.name;
  const meta = row !== undefined ? metaLine(row.categoryName, row.tags) : metaLine(entry.categoryName, entry.tags);
  if (entry.kind === "group") {
    const g: LibraryRow | undefined = row;
    return {
      kind: "group",
      id: entry.id,
      name,
      icon: g?.icon ?? "",
      iconName: g?.iconName ?? "",
      meta,
      isSecret: g?.isSecret ?? false,
      isDocument: g?.isDocument ?? false,
      preview: g !== undefined ? memberPreview(model, g) : "",
      shared: false,
      pinned: entry.pinned,
      /* A11: a document group always drills (its file); a classic group
       * drills only when it carries members. */
      drillsHasContent: (g?.isDocument ?? false) || (g?.memberCount ?? 0) > 0,
    };
  }
  return {
    kind: "item",
    id: entry.id,
    name,
    icon: row?.icon ?? "",
    iconName: row?.iconName ?? "",
    meta,
    isSecret: row?.isSecret ?? false,
    isDocument: false,
    preview: row !== undefined ? rowPreview(row) : "",
    shared: row?.shared ?? false,
    pinned: entry.pinned,
    /* A11: an item row never drills (its tap opens the detail). */
    drillsHasContent: false,
  };
}

/* ── the root view (§3.3: Recent 10 + pinned fill; M-03's wiring) ────────── */

/**
 * The root view's rows: `buildTopEntries` verbatim over the model's full
 * index — the empty query is the Recent-first default the audit demanded
 * (M-03: "the most-recently-used credential is NOT first" until now);
 * a query searches every entry, unpinned folders included.
 *
 * §126 W2: the content-bearing pair (the toggle OFF — the default) is the
 * pool when present, so the sheet's search finds VALUES, custom-field
 * values and group documents at tier 1 too; rows still render from the
 * redacted model (a hit reveals the row, never the matched text).
 */
export function buildQuickRows(model: LibraryModel, query: string): QuickRow[] {
  // A mutable copy of the index (the core's Go-mirror signatures take
  // SearchEntry[]; the model exposes the honest readonly view).
  const pool = [...(model.contentSearchIndex ?? model.searchIndex)];
  return buildTopEntries(query, pool).map((entry) => quickRowFromEntry(model, entry));
}

/**
 * The root view's section markers (desktop popup.tsx topHeaders): "Recent"
 * over index 0 when any used entry exists, "Favorites & frequent" over the
 * fill block — presentation-only; indices address the flat row list.
 * A query view has no sections.
 */
export function quickSectionHeaders(model: LibraryModel, query: string): Map<number, string> {
  const map = new Map<number, string>();
  if (query.trim() !== "") {
    return map;
  }
  // Mirrors buildTopEntries' split over the same pool: recent = used
  // entries, most-recent-first, capped; fill = the rest, pinned/most-used.
  const pool = homeEntries([...(model.contentSearchIndex ?? model.searchIndex)]);
  const used = pool.filter((e) => e.lastUsedAt > 0).sort(compareRecent);
  const recentCount = Math.min(used.length, RECENT_LIMIT);
  if (recentCount > 0) {
    map.set(0, "Recent");
  }
  const fillCount = Math.min(pool.length - used.length, Math.max(0, RECENT_LIMIT - recentCount));
  if (fillCount > 0) {
    map.set(recentCount, "Favorites & frequent");
  }
  return map;
}

/* ── the drill views (§3.3b v1.11.0: folders first; group members) ───────── */

/**
 * The dotenv keys a classic group's members will use (desktop
 * derive.groupMemberKeys: autoKey + dedupe, §4.2) — in group order,
 * live members only (membersOf). A [id → key] map so a re-ranked result
 * list still finds each member's own key (the desktop's keyById).
 */
export function memberKeyById(model: LibraryModel, group: LibraryRow): ReadonlyMap<string, string> {
  const members = membersOf(model, group);
  const raw = members.map((m) => (m.key.trim() !== "" ? m.key : AutoKey(m.name)));
  const keys = DedupeKeys(raw);
  return new Map(members.map((m, idx) => [m.id, keys[idx]!]));
}

/**
 * One drill level's rows (rows.tsx buildLocationRows' twin). A group view
 * is the classic member list — the member's dotenv key as meta, masked
 * previews, in group order; a folder view lists its SUBFOLDERS first
 * (the file-manager convention: you descend before you pick), then the
 * groups and standalone items filed directly in it. A query searches
 * within the level (the desktop clears the query on drill — §3.3b).
 */
export function buildQuickDrillRows(model: LibraryModel, loc: QuickLoc, query: string): QuickRow[] {
  if (loc.kind === "group") {
    const group = model.rowById.get(loc.id);
    if (group === undefined || group.kind !== "group" || group.isDocument) {
      return []; // pruned or a document (documents have no member list)
    }
    // The classic member list (§3.3b): the group's live members, searched
    // within the level; the member's dotenv key is the meta (keyById —
    // a re-ranked result still finds each member's own key).
    // §126 W2: the content-bearing pair when the scope allows it.
    const memberIds = new Set(membersOf(model, group).map((m) => m.id));
    const memberPool = model.contentSearchIndex ?? model.searchIndex;
    const memberEntries = memberPool.filter((e) => e.kind === "item" && memberIds.has(e.id));
    const results = Search(query, memberEntries);
    const keyById = memberKeyById(model, group);
    return results.map((entry) => {
      const row = model.rowById.get(entry.id);
      if (row === undefined || row.kind !== "item") {
        return quickRowFromEntry(model, entry);
      }
      return {
        kind: "item" as const,
        id: entry.id,
        name: row.name,
        icon: row.icon,
        iconName: row.iconName,
        meta: keyById.get(entry.id) ?? row.key,
        preview: rowPreview(row),
        isSecret: row.isSecret,
        isDocument: false,
        shared: row.shared,
        pinned: row.pinned,
        /* A11: a member row never drills (its tap opens the detail). */
        drillsHasContent: false,
      };
    });
  }
  // Folder view: what lives directly inside this folder.
  // §126 W2: the content-bearing pair when the scope allows it.
  const insidePool = model.contentSearchIndex ?? model.searchIndex;
  const inside = insidePool.filter((entry) => {
    if (entry.kind === "category") {
      return entry.parentId === loc.id;
    }
    const row = model.rowById.get(entry.id);
    return row !== undefined && row.categoryId === loc.id;
  });
  const results = Search(query, inside);
  // Subfolders always first, search order preserved within each class.
  const folders = results.filter((e) => e.kind === "category");
  const rest = results.filter((e) => e.kind !== "category");
  return [...folders, ...rest].map((entry) => quickRowFromEntry(model, entry));
}

/**
 * The drill stack's path label ("A › B" — the whole path, not just the
 * leaf, deep stacks stay orientable) and its row count, the mobile voice
 * of the desktop's pathLabel/countLabel.
 */
export function quickPath(model: LibraryModel, stack: ReadonlyArray<QuickLoc>): { path: string; count: number } | null {
  if (stack.length === 0) {
    return null;
  }
  const names = stack.map((loc) => {
    if (loc.kind === "category") {
      return model.categories.find((c) => c.id === loc.id)?.name ?? "";
    }
    return model.rowById.get(loc.id)?.name ?? "";
  });
  const top = stack[stack.length - 1]!;
  const count = buildQuickDrillRows(model, top, "").length;
  return { path: names.join(" › "), count };
}
