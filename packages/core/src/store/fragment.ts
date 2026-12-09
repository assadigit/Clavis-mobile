/**
 * CLAVIS — fragment export & import (UI-audit round 1, Phase 4; F-017).
 * One-to-one port of the desktop's `internal/store/fragment.go` (v1.16.0,
 * commit 194648b — the parity baseline). Go line numbers cite every
 * non-obvious parity choice.
 *
 * A "clavis-fragment" is a lossless partial export scoped to one item or one
 * group: the same row shapes the full backup uses, minus the vault wrapper
 * (no schemaVersion/settings). The owner's flow — export one group here,
 * import it on another machine — round-trips notes, tags, per-item secret
 * flags, pins and the exact member order, because Item and Group ride along
 * verbatim.
 *
 * Compatibility contract:
 *   - old Clavis versions never see a fragment (files only appear when a
 *     user exports one), and this version still imports old full backups
 *     byte-identically in behavior — fragments are detected FIRST and are
 *     never mistaken for a vault (a vault has schemaVersion, not kind);
 *   - values ride the same plaintext-as-backup path the full backup already
 *     uses — no storage or protection logic is involved (off-limits areas
 *     untouched).
 *
 * SECURITY: values pass through this file and are never logged.
 *
 * Go's *Store methods become standalone functions taking the store (the
 * SharedMergeStore pattern — see store.ts's module header); ExportEntryFragment
 * keeps its Go-exported PascalCase name, the unexported helpers become
 * camelCase functions. The Go package shares its json/ marshal behavior
 * across files; the private marshalIndentHTML twin below follows the
 * dotenv.ts/markdown.ts cross-module shim precedent.
 *
 * Byte parity of the fragment body (D23: "the bytes produced and consumed
 * are identical to the desktop's"): Go marshals fragments with
 * json.MarshalIndent — which, unlike the vault encoder, HTML-ESCAPES <, >
 * and & (\u003c \u003e \u0026). marshalIndentHTML replicates that exactly,
 * so a value like "p@ss<word>" exports byte-identically on both platforms.
 *
 * Row-shape canonicalization: Go's json.Unmarshal into the Fragment STRUCT
 * rebuilds every Item/Group/Category with fields in struct-declaration
 * order (so a later vault marshal emits canonical order no matter what key
 * order the fragment file used). JSON.parse preserves the file's key order,
 * so parseFragment rebuilds each row through the canon* builders below —
 * strict Go type semantics (a non-string id fails the whole parse, JSON
 * null is a no-op zero) and Go-struct key order with the omitempty
 * discipline of model.ts. One divergence: a fragment row WITHOUT "tags" /
 * "itemIds" gives Go a nil slice, which its vault marshal would emit as
 * "tags": null; the TS model types them string[] and every store-side
 * constructor produces [], so the absent array becomes [] (also what
 * normalize produces on the next load — the difference never survives a
 * reload, and no exporter ever omits the key).
 */

import {
  type Category,
  type EntryKind,
  type Group,
  type Item,
  KindGroup,
  KindItem,
  NowISO,
} from "./model";
import { SafeFilename } from "../exchange/safe";
import type { ExportTarget } from "./import";
import { marshalJSON } from "./json";
import { enforceTombsLocked } from "./tombstones";
import { notFound, type ImportSummary, type Store } from "./store";

/** The fragment discriminator (fragment.go:32). Exported for the parity
 *  tests (Go keeps it package-private). */
export const fragmentKind = "clavis-fragment";

/**
 * CurrentFragmentVersion bumps whenever the fragment shape changes in a way
 * older readers cannot merge safely (fragment.go:36).
 */
export const CurrentFragmentVersion = 1;

/** FragmentScope names what the fragment contains (fragment.go:39). */
export interface FragmentScope {
  type: string; // "item" | "group"
  id: string;
  name: string;
}

/**
 * Fragment is a lossless partial export. Row shapes are byte-compatible
 * with VaultData's so the JSON tags never drift from the backup format
 * (fragment.go:47; property order = Go struct-declaration order).
 */
export interface Fragment {
  kind: string;
  fragmentVersion: number;
  exportedAt: string;
  sourceAppVersion: string;
  scope: FragmentScope;
  categories: Category[];
  groups: Group[];
  items: Item[];
}

export type ExportEntryFragmentResult =
  | { readonly ok: true; readonly target: ExportTarget }
  | { readonly ok: false; readonly error: string };
export type ImportFragmentResult =
  | { readonly ok: true; readonly summary: ImportSummary }
  | { readonly ok: false; readonly error: string };
export type ParseFragmentResult = { readonly ok: true; readonly fragment: Fragment } | { readonly ok: false };

/**
 * ExportEntryFragment writes a group (with its member items) or a single
 * item as a clavis-fragment JSON (§5.8, owner feature request; the Go
 * *Store method, fragment.go:60).
 */
export function ExportEntryFragment(s: Store, kind: EntryKind, id: string): ExportEntryFragmentResult {
  if (kind === KindGroup) {
    const group = s.findGroup(id);
    if (group === undefined || group.deletedAt !== null) {
      return { ok: false, error: notFound("Group", id) };
    }
    const members = s.groupMembersLocked(id);
    if (!members.ok) {
      return members;
    }
    // groupMembersLocked already drops soft-deleted members, so the
    // export is lossless for live vaults by construction.
    const items = members.members.map((m) => m.item);
    const frag: Fragment = {
      kind: fragmentKind,
      fragmentVersion: CurrentFragmentVersion,
      exportedAt: NowISO(s.now()),
      sourceAppVersion: s.appVersion,
      scope: { type: "group", id: group.id, name: group.name },
      categories: fragmentCategories(s.data.categories, group.categoryId, items),
      groups: [group],
      items,
    };
    return { ok: true, target: marshalFragment(frag, "group", group.name, s.now()) };
  }
  if (kind === KindItem) {
    const item = s.findItem(id);
    if (item === undefined || item.deletedAt !== null) {
      return { ok: false, error: notFound("Item", id) };
    }
    const frag: Fragment = {
      kind: fragmentKind,
      fragmentVersion: CurrentFragmentVersion,
      exportedAt: NowISO(s.now()),
      sourceAppVersion: s.appVersion,
      scope: { type: "item", id: item.id, name: item.name },
      categories: fragmentCategories(s.data.categories, item.categoryId, []),
      groups: [],
      items: [item],
    };
    return { ok: true, target: marshalFragment(frag, "item", item.name, s.now()) };
  }
  return { ok: false, error: notFound("Entry", id) };
}

/**
 * fragmentCategories collects the distinct categories the exported rows
 * reference (the group's own plus every member's), null-safe
 * (fragment.go:112). A dangling reference is simply not exported; merge
 * re-links nothing.
 */
function fragmentCategories(all: Category[], primary: string | null, items: Item[]): Category[] {
  const seen = new Set<string>();
  const out: Category[] = [];
  const add = (cid: string | null): void => {
    if (cid === null || seen.has(cid)) {
      return;
    }
    seen.add(cid);
    for (const c of all) {
      if (c.id === cid) {
        out.push(c);
        return;
      }
    }
  };
  add(primary);
  for (const it of items) {
    add(it.categoryId);
  }
  return out;
}

/** marshalFragment (fragment.go:135): the body + the suggested file name
 *  (`clavis-<what>-<safe name>-<YYYYMMDD-HHMM>.json`, the LOCAL wall clock
 *  like tsName). Go's marshal error arm is statically unreachable in TS. */
function marshalFragment(f: Fragment, what: string, name: string, now: Date): ExportTarget {
  return {
    body: marshalIndentHTML(f),
    filename: "clavis-" + what + "-" + SafeFilename(name) + "-" + tsStamp(now) + ".json",
  };
}

/** now.Format("20060102-1504") (fragment.go:140) — local time, like tsName. */
function tsStamp(t: Date): string {
  const p2 = (n: number): string => (n < 10 ? "0" + n : String(n));
  return (
    `${String(t.getFullYear()).padStart(4, "0")}${p2(t.getMonth() + 1)}${p2(t.getDate())}` +
    `-${p2(t.getHours())}${p2(t.getMinutes())}`
  );
}

/**
 * parseFragment returns the fragment only when the text explicitly declares
 * itself one (fragment.go:147). Full backups (schemaVersion, no kind) and
 * garbage both return ok=false, so the existing vault paths are never
 * bypassed by mistake. The probe matches Go's `struct{ Kind string }`
 * unmarshal: non-string kind ⇒ not a fragment.
 */
export function parseFragment(jsonText: string): ParseFragmentResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    return { ok: false };
  }
  if (!isRecord(parsed) || parsed["kind"] !== fragmentKind) {
    return { ok: false };
  }
  let f: Fragment;
  try {
    f = canonFragment(parsed);
  } catch {
    return { ok: false }; // any type mismatch fails the whole unmarshal
  }
  return { ok: true, fragment: f };
}

/** fragmentNewerVersion mirrors the vault newer-schema guard message
 *  (fragment.go:162). */
function fragmentNewerVersion(): string {
  return "This partial export was created by a newer version of Clavis. Please update the app.";
}

/**
 * importFragmentLocked merges a fragment with the exact semantics of
 * ImportBackup's merge branch (fragment.go:171): categories by ID (add
 * missing), then items, then groups — newer updatedAt wins, ids never
 * re-generated. Membership order survives because itemIds rides along
 * inside the Group row. The caller has already taken the pre-import backup
 * and holds the lock (a no-op in JS — store.ts's module header).
 */
export function importFragmentLocked(s: Store, f: Fragment): ImportFragmentResult {
  if (f.fragmentVersion > CurrentFragmentVersion) {
    return { ok: false, error: fragmentNewerVersion() };
  }
  const summary: ImportSummary = { added: 0, updated: 0, skipped: 0 };
  for (const inc of f.categories) {
    if (inc.id === "" || s.findCategoryLocked(inc.id) !== undefined) {
      continue;
    }
    s.data.categories.push(inc);
  }
  for (const inc of f.items) {
    if (inc.deletedAt !== null || inc.id === "") {
      continue; // defense in depth
    }
    const idx = s.data.items.findIndex((it) => it.id === inc.id);
    if (idx < 0) {
      s.data.items.push(inc);
      summary.added++;
    } else if (inc.updatedAt > s.data.items[idx]!.updatedAt) {
      s.data.items[idx] = inc; // Go: *existing = inc
      summary.updated++;
    } else {
      summary.skipped++;
    }
  }
  for (const inc of f.groups) {
    if (inc.deletedAt !== null || inc.id === "") {
      continue; // defense in depth
    }
    const idx = s.data.groups.findIndex((g) => g.id === inc.id);
    if (idx < 0) {
      s.data.groups.push(inc);
      summary.added++;
    } else if (inc.updatedAt > s.data.groups[idx]!.updatedAt) {
      s.data.groups[idx] = inc; // Go: *existing = inc
      summary.updated++;
    } else {
      summary.skipped++;
    }
  }
  // v1.6.0 (DECISIONS.md §46): a fragment is not an intentional un-delete
  // either — a tombstoned entry it merges back as live goes straight to
  // the Trash, same as the full-backup import.
  enforceTombsLocked(s);
  const werr = s.writeAtomicLocked();
  return werr === null ? { ok: true, summary } : { ok: false, error: werr };
}

/* ─────────────── the canonicalizing unmarshal (fragment.go:147–159) ─────── */

// Go json.Unmarshal into the Fragment struct: unknown keys are ignored, a
// JSON null is a no-op (zero value), and any type mismatch — a non-string
// id, a non-integer useCount, a non-boolean isSecret — fails the WHOLE
// unmarshal (parseFragment then reports not-a-fragment). The canon* readers
// below enforce exactly those semantics and rebuild each row in Go struct
// key order with model.ts's omitempty discipline.

/** Any type mismatch while unmarshaling fragment rows. */
class FragmentUnmarshalError extends Error {}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function reqStr(v: unknown): string {
  if (v == null) {
    return ""; // JSON null is a no-op on a Go string
  }
  if (typeof v !== "string") {
    throw new FragmentUnmarshalError("not a string");
  }
  return v;
}

const MIN_INT64 = -9223372036854775808;
const MAX_INT64 = 9223372036854775807;

function reqInt(v: unknown): number {
  if (v == null) {
    return 0;
  }
  if (typeof v !== "number" || !Number.isInteger(v) || v < MIN_INT64 || v > MAX_INT64) {
    // Go: a fractional or int64-overflowing number fails the unmarshal.
    throw new FragmentUnmarshalError("not an int");
  }
  return v;
}

function reqBool(v: unknown): boolean {
  if (v == null) {
    return false;
  }
  if (typeof v !== "boolean") {
    throw new FragmentUnmarshalError("not a bool");
  }
  return v;
}

/** Go *string (no omitempty): null/absent ⇔ nil, marshaled as null. */
function optStr(v: unknown): string | undefined {
  return typeof v === "string" ? v : undefined;
}

function reqStrArr(v: unknown): string[] {
  if (v == null) {
    return []; // Go nil slice — see the module header's divergence note
  }
  if (!Array.isArray(v)) {
    throw new FragmentUnmarshalError("not an array");
  }
  return v.map(reqStr);
}

function canonItem(v: unknown): Item {
  const src = v == null ? {} : v;
  if (!isRecord(src)) {
    throw new FragmentUnmarshalError("not an object");
  }
  return {
    id: reqStr(src["id"]),
    name: reqStr(src["name"]),
    key: reqStr(src["key"]),
    value: reqStr(src["value"]),
    note: reqStr(src["note"]),
    categoryId: optStr(src["categoryId"]) ?? null,
    tags: reqStrArr(src["tags"]),
    isSecret: reqBool(src["isSecret"]),
    shared: reqBool(src["shared"]) || undefined, // omitempty
    pinned: reqBool(src["pinned"]),
    useCount: reqInt(src["useCount"]),
    lastUsedAt: optStr(src["lastUsedAt"]) ?? null,
    createdAt: reqStr(src["createdAt"]),
    updatedAt: reqStr(src["updatedAt"]),
    deletedAt: optStr(src["deletedAt"]) ?? null,
  };
}

function canonGroup(v: unknown): Group {
  const src = v == null ? {} : v;
  if (!isRecord(src)) {
    throw new FragmentUnmarshalError("not an object");
  }
  return {
    id: reqStr(src["id"]),
    name: reqStr(src["name"]),
    categoryId: optStr(src["categoryId"]) ?? null,
    tags: reqStrArr(src["tags"]),
    itemIds: reqStrArr(src["itemIds"]),
    mode: reqStr(src["mode"]) || undefined, // omitempty
    document: reqStr(src["document"]) || undefined, // omitempty
    isSecret: reqBool(src["isSecret"]) || undefined, // omitempty
    pinned: reqBool(src["pinned"]),
    useCount: reqInt(src["useCount"]),
    lastUsedAt: optStr(src["lastUsedAt"]) ?? null,
    createdAt: reqStr(src["createdAt"]),
    updatedAt: reqStr(src["updatedAt"]),
    deletedAt: optStr(src["deletedAt"]) ?? null,
  };
}

function canonCategory(v: unknown): Category {
  const src = v == null ? {} : v;
  if (!isRecord(src)) {
    throw new FragmentUnmarshalError("not an object");
  }
  return {
    id: reqStr(src["id"]),
    name: reqStr(src["name"]),
    sortOrder: reqInt(src["sortOrder"]),
    parentId: optStr(src["parentId"]), // omitempty *string: null ⇔ absent
    pinned: reqBool(src["pinned"]) || undefined, // omitempty
  };
}

function canonScope(v: unknown): FragmentScope {
  const src = v == null ? {} : v;
  if (!isRecord(src)) {
    throw new FragmentUnmarshalError("not an object");
  }
  return {
    type: reqStr(src["type"]),
    id: reqStr(src["id"]),
    name: reqStr(src["name"]),
  };
}

function canonArr<T>(v: unknown, canon: (el: unknown) => T): T[] {
  if (v == null) {
    return [];
  }
  if (!Array.isArray(v)) {
    throw new FragmentUnmarshalError("not an array");
  }
  return v.map(canon);
}

function canonFragment(src: Record<string, unknown>): Fragment {
  return {
    kind: reqStr(src["kind"]),
    fragmentVersion: reqInt(src["fragmentVersion"]),
    exportedAt: reqStr(src["exportedAt"]),
    sourceAppVersion: reqStr(src["sourceAppVersion"]),
    scope: canonScope(src["scope"]),
    categories: canonArr(src["categories"], canonCategory),
    groups: canonArr(src["groups"], canonGroup),
    items: canonArr(src["items"], canonItem),
  };
}

/* ─────────────────── Go stdlib shims (private twins) ─────────────────── */

// Go json.MarshalIndent: 2-space indent, no trailing newline, HTML escaping
// of <, >, & — the default json.Marshal behavior the vault's
// SetEscapeHTML(false) encoder deliberately turns OFF. This IS observable
// in fragment bodies (values may contain those characters), hence the twin
// instead of json.ts's marshalJSON.
function marshalIndentHTML(value: unknown): string {
  return marshalJSON(value)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026");
}
