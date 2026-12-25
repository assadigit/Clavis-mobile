/**
 * CLAVIS — intelligent shared-credential detection (v1.8.0, DECISIONS.md §48).
 *
 * One-to-one port of the desktop's `internal/store/shared.go` (v1.16.0, the
 * parity baseline).
 *
 * The user's report: every group was pasted in bulk, so the same secret — a
 * GitHub token, one password — exists as SEPARATE private copies in several
 * groups. Rotating it meant hunting down every copy by hand. The v1.6.0
 * shared flag solved this for credentials created shared from the start;
 * this file adds the missing half: DETECT the copies that already exist and
 * consolidate them into one shared credential, referenced by every group.
 *
 * SECURITY: item values never cross to the webview (§5.2) — so the scan runs
 * here, on the raw vault, and its result carries ids, names and group names
 * only. The service layer attaches the masked valueLast4 hint with the same
 * rule the state envelope uses. The merge validates everything AGAIN at
 * apply time (items live, values still identical) — a stale confirmation
 * from before an edit must never silently pick a value.
 *
 * Document groups (§40) are opaque verbatim text and reference no items, so
 * they never take part in detection or merging; their content is re-pasted
 * by the user, by design.
 *
 * COMPARISON (v1.11.1, DECISIONS.md §52): two copies are the same credential
 * when their values are equal after trimming surrounding whitespace —
 * sharedValueKey, ONE rule used by the scan AND the merge re-validation so
 * they can never disagree. The user's report: the same GitHub token was
 * pasted into every group, but the copies were byte-DIFFERENT — clipboard
 * padding survives the item editor (CreateItem/UpdateItem store Value
 * verbatim; only the tolerant paste parser trims), so the byte-exact scan
 * filed every copy under its own bucket and reported all-clear. Quotes and
 * letter case stay strict: a quote can be part of a password, and tokens
 * are case-sensitive.
 */

import { IsDocumentGroup, NowISO, type Item, type VaultData } from "./model";

/** One copy of a duplicated value: the item plus the live items-mode groups
 *  that reference it (names only — never values). (shared.go:42) */
export interface SharedDuplicateMember {
  itemId: string;
  name: string;
  key: string;
  groupNames: string[];
}

/** One detected duplicate set: K live items holding the exact same non-empty
 *  value, together referenced by ≥2 distinct live groups. itemId is the copy
 *  that would survive a merge (see sharedRankLess). valueLast4 is
 *  deliberately NOT set here — the service fills it under the §5.2 rule so
 *  the masked hint has exactly one implementation. (shared.go:54) */
export interface SharedDuplicateCluster {
  itemId: string;
  name: string;
  key: string;
  valueLast4?: string; // json:"valueLast4,omitempty" — the scan never sets it
  copies: number;
  groupNames: string[];
  members: SharedDuplicateMember[];
}

/**
 * The comparison key for "the same credential": the value with surrounding
 * whitespace trimmed — exactly what the tolerant paste parser extracts
 * before storing (exchange.ParseCredentialLine trims the value; the item
 * editor stores verbatim, and pre-v1.6.0 pastes predate the trim). Clipboard
 * padding must never split one credential into per-copy buckets. Quotes and
 * letter case stay strict — a quote can be part of a password, tokens are
 * case-sensitive. Scan AND merge share this one rule, so a stale
 * confirmation can never disagree with the scan that proposed it.
 * (shared.go:72)
 *
 * Exported (Go keeps it package-private) because the service layer computes
 * the §5.2 valueLast4 hint on the SAME trimmed value the scan bucketed by —
 * one rule, not two that can drift.
 *
 * The trim itself is Go's `strings.TrimSpace` exactly: unicode.IsSpace at
 * both ends — \t \n \v \f \r space U+0085 U+00A0 U+1680 U+2000–U+200A
 * U+2028 U+2029 U+202F U+205F U+3000. JS `String.trim()` differs at both
 * edges (it would NOT trim U+0085 and WOULD trim U+FEFF), so the Go set is
 * spelled out (§52 matrix: these code points are padding; quotes and case
 * are content).
 */
export function sharedValueKey(v: string): string {
  let start = 0;
  let end = v.length;
  while (start < end && isGoSpace(v.charCodeAt(start))) start++;
  while (end > start && isGoSpace(v.charCodeAt(end - 1))) end--;
  return v.slice(start, end);
}

/** unicode.IsSpace (Go's White_Space set); no surrogate is whitespace, so
 *  scanning UTF-16 code units is rune-exact here. */
function isGoSpace(cp: number): boolean {
  return (
    cp === 0x09 ||
    cp === 0x0a ||
    cp === 0x0b ||
    cp === 0x0c ||
    cp === 0x0d ||
    cp === 0x20 ||
    cp === 0x85 ||
    cp === 0xa0 ||
    cp === 0x1680 ||
    (cp >= 0x2000 && cp <= 0x200a) ||
    cp === 0x2028 ||
    cp === 0x2029 ||
    cp === 0x202f ||
    cp === 0x205f ||
    cp === 0x3000
  );
}

/**
 * Go compares strings by UTF-8 bytes, which is code-point order; JS compares
 * UTF-16 code units, which reorders astral characters (an emoji group name
 * sorts differently). Everywhere shared.go compares strings (`<`), this
 * ordering is used instead. Fast path: without surrogate pairs the two
 * orders coincide.
 */
function cmpGo(a: string, b: string): number {
  if (!/[\ud800-\udfff]/.test(a) && !/[\ud800-\udfff]/.test(b)) {
    return a < b ? -1 : a > b ? 1 : 0;
  }
  const ai = Array.from(a);
  const bi = Array.from(b);
  const n = Math.min(ai.length, bi.length);
  for (let i = 0; i < n; i++) {
    const x = ai[i]!.codePointAt(0)!;
    const y = bi[i]!.codePointAt(0)!;
    if (x !== y) return x < y ? -1 : 1;
  }
  return ai.length === bi.length ? 0 : ai.length < bi.length ? -1 : 1;
}

/** containsStr (store.go:1270): linear membership, no allocation. */
function containsStr(a: string[], x: string): boolean {
  for (const v of a) {
    if (v === x) return true;
  }
  return false;
}

/** sortStrings (store.go:575): the desktop's insertion sort, ported as-is
 *  (stable, in place) — with Go's byte-wise string order via cmpGo. */
function sortStrings(a: string[]): void {
  for (let i = 1; i < a.length; i++) {
    for (let j = i; j > 0 && cmpGo(a[j]!, a[j - 1]!) < 0; j--) {
      const t = a[j]!;
      a[j] = a[j - 1]!;
      a[j - 1] = t;
    }
  }
}

/**
 * Reports whether item a beats item b as the canonical survivor of a merge:
 * an already-shared item wins first (it keeps its Shared-view identity and
 * quick-add chips), then the oldest creation, then the smallest id — fully
 * deterministic, so scan and merge always agree. (shared.go:80)
 */
function sharedRankLess(a: Item, b: Item): boolean {
  const as = a.shared ?? false; // omitempty field, absent ⇔ false (model.ts)
  const bs = b.shared ?? false;
  if (as !== bs) {
    return as;
  }
  if (a.createdAt !== b.createdAt) {
    return cmpGo(a.createdAt, b.createdAt) < 0; // NowISO strings sort chronologically
  }
  return cmpGo(a.id, b.id) < 0;
}

/**
 * Scans the vault for values that exist as two or more live items referenced
 * by two or more distinct live items-mode groups (the "same token pasted
 * into every project" shape). Pure function: no locking, no IO, no values in
 * the output. Clusters return biggest first, then by name — the most
 * impactful suggestion on top. (shared.go:95)
 */
export function DetectSharedDuplicates(v: VaultData): SharedDuplicateCluster[] {
  /* itemId → names of the live items-mode groups referencing it. */
  const groupsOf = new Map<string, string[]>();
  for (const g of v.groups) {
    if (g.deletedAt !== null || IsDocumentGroup(g)) {
      continue;
    }
    for (const id of g.itemIds) {
      const names = groupsOf.get(id);
      if (names === undefined) {
        groupsOf.set(id, [g.name]);
      } else if (!containsStr(names, g.name)) {
        names.push(g.name);
      }
    }
  }
  for (const names of groupsOf.values()) {
    sortStrings(names);
  }

  /* comparison key (§52: trimmed) → live items holding that credential.
     Whitespace-only values are empty for comparison: never cluster. */
  const byValue = new Map<string, Item[]>();
  for (const it of v.items) {
    if (it.deletedAt === null) {
      const key = sharedValueKey(it.value);
      if (key !== "") {
        const bucket = byValue.get(key);
        if (bucket === undefined) {
          byValue.set(key, [it]);
        } else {
          bucket.push(it);
        }
      }
    }
  }

  const clusters: SharedDuplicateCluster[] = [];
  for (const members of byValue.values()) {
    if (members.length < 2) {
      continue;
    }
    /* Eligibility: the copies must span ≥2 distinct live groups — the
       user's shape is "the same thing in several groups". Duplicates
       inside ONE group are not shareable and stay unreported. */
    const span = new Set<string>();
    for (const m of members) {
      for (const name of groupsOf.get(m.id) ?? []) {
        span.add(name);
      }
    }
    if (span.size < 2) {
      continue;
    }
    clusters.push(buildSharedCluster(members, groupsOf));
  }

  /* Deterministic order: most copies first, then canonical name. (Go's
     insertion sort, ported literally — stable on ties.) */
  for (let i = 1; i < clusters.length; i++) {
    for (let j = i; j > 0; j--) {
      const a = clusters[j]!;
      const b = clusters[j - 1]!;
      if (a.copies > b.copies || (a.copies === b.copies && cmpGo(a.name, b.name) < 0)) {
        clusters[j] = b;
        clusters[j - 1] = a;
      } else {
        break;
      }
    }
  }
  return clusters;
}

/**
 * Shapes one detected duplicate set for the UI. Members are listed
 * oldest-first (stable: id tie-break) so the card reads like the history of
 * the copies; the canonical survivor is chosen with the same sharedRankLess
 * the merge uses. (shared.go:161)
 */
function buildSharedCluster(
  members: Item[],
  groupsOf: Map<string, string[]>,
): SharedDuplicateCluster {
  const sorted = members.slice();
  for (let i = 1; i < sorted.length; i++) {
    for (let j = i; j > 0; j--) {
      const a = sorted[j]!;
      const b = sorted[j - 1]!;
      if (cmpGo(a.createdAt, b.createdAt) < 0 || (a.createdAt === b.createdAt && cmpGo(a.id, b.id) < 0)) {
        sorted[j] = b;
        sorted[j - 1] = a;
      } else {
        break;
      }
    }
  }
  let canonical = sorted[0]!;
  for (const it of sorted.slice(1)) {
    if (sharedRankLess(it, canonical)) {
      canonical = it;
    }
  }

  const span = new Set<string>();
  for (const it of sorted) {
    for (const name of groupsOf.get(it.id) ?? []) {
      span.add(name);
    }
  }
  const groupNames: string[] = [];
  for (const name of span) {
    groupNames.push(name);
  }
  sortStrings(groupNames);

  const cluster: SharedDuplicateCluster = {
    itemId: canonical.id,
    name: canonical.name,
    key: canonical.key,
    copies: sorted.length,
    groupNames,
    members: [],
  };
  for (const it of sorted) {
    const names = (groupsOf.get(it.id) ?? []).slice(); // copy — never shared, never nil (shared.go:201)
    cluster.members.push({
      itemId: it.id,
      name: it.name,
      key: it.key,
      groupNames: names,
    });
  }
  return cluster;
}

/**
 * The store plumbing (*Store) MergeSharedDuplicates runs on (shared.go:233).
 * In Go these are package-private members of Store; the TS Store
 * (./store) satisfies this contract structurally, so the merge lives beside
 * its detection twin in this file exactly as shared.go does:
 *
 *  - data            the LIVE vault — the merge re-points groups in place;
 *  - now             the injectable clock (tests control it via SetClock);
 *  - assertWritable  the read-only refusal (newer-version data file) —
 *                    the message (Go `error` ⇒ its Error() text: the
 *                    service only ever consumes messages, "newer version"
 *                    substring ⇒ 409), null when writable;
 *  - findItem        a LIVE reference into data.items (mutations through it
 *                    are the store's own state, as with Go's *Item);
 *  - saveLocked      persistence for kind "daily" (backup + atomic write),
 *                    message on failure, null on success;
 *  - addTombsLocked  the §46 tombstones for the absorbed copies.
 */
export interface SharedMergeStore {
  data: VaultData;
  now(): Date;
  assertWritable(): string | null;
  findItem(id: string): Item | undefined;
  saveLocked(kind: "daily"): string | null;
  addTombsLocked(ids: string[], iso: string): void;
}

/**
 * Go (Item, error), discriminated like the exchange ports' (Imported,
 * error): exactly one arm carries the payload; `error` is the message (the
 * parity-pinned string the service surfaces).
 */
export type MergeSharedResult =
  | { readonly ok: true; readonly item: Item }
  | { readonly ok: false; readonly error: string };

/**
 * Consolidates K identical items into ONE shared credential, atomically (a
 * single save): the canonical copy survives with shared=true; every live
 * items-mode group that referenced any copy now references the canonical, at
 * the first copy's position; the other copies are soft-deleted to the Trash
 * WITH tombstones (§46 semantics — a stale backup can never resurrect them
 * as live duplicates), recoverable from the Trash for 30 days like every
 * delete. Usage stats merge honestly: useCount sums, lastUsedAt keeps the
 * latest, pinned survives if any copy had it.
 *
 * Apply-time re-validation: every item must still exist and be live, and
 * every value must still be the same credential (sharedValueKey — §52): a
 * confirmation made before an edit is REFUSED, never silently resolved. A
 * padding-only edit is NOT a change — the merge goes through.
 *
 * The canonical keeps its stored value BYTE-EXACT: the merge never rewrites
 * a value (§5.2 — values are the most protected field in the system). If
 * the survivor's stored copy carries surrounding whitespace, it stays as
 * stored; the user can edit it afterwards like any shared credential.
 * (shared.go:233 — Go's s.mu lock is a no-op in JS's single thread.)
 */
export function MergeSharedDuplicates(s: SharedMergeStore, itemIDs: string[]): MergeSharedResult {
  const werr = s.assertWritable();
  if (werr !== null) {
    return { ok: false, error: werr };
  }
  const ids: string[] = [];
  for (const id of itemIDs) {
    if (!containsStr(ids, id)) {
      ids.push(id);
    }
  }
  if (ids.length < 2) {
    return { ok: false, error: "select at least two identical items to merge" };
  }
  const members: Item[] = [];
  for (const id of ids) {
    const it = s.findItem(id);
    if (it === undefined || it.deletedAt !== null) {
      return { ok: false, error: "one of these items no longer exists — scan again" };
    }
    members.push(it);
  }
  const key = sharedValueKey(members[0]!.value);
  if (key === "") {
    return { ok: false, error: "these items no longer hold the same value — scan again" };
  }
  for (const m of members.slice(1)) {
    if (sharedValueKey(m.value) !== key) {
      return { ok: false, error: "these items no longer hold the same value — scan again" };
    }
  }

  /* The canonical survivor — same rank the scan proposed. */
  let canonical = members[0]!;
  for (const m of members.slice(1)) {
    if (sharedRankLess(m, canonical)) {
      canonical = m;
    }
  }

  const now = NowISO(s.now());
  const memberSet = new Set(ids);

  /* Re-point every live items-mode group at the canonical, in place: the
     first copy's slot becomes the shared reference, later duplicates of the
     cluster collapse into that one reference. */
  for (const g of s.data.groups) {
    if (g.deletedAt !== null || IsDocumentGroup(g)) {
      continue;
    }
    let changed = false;
    const kept: string[] = [];
    for (const id of g.itemIds) {
      if (!memberSet.has(id)) {
        kept.push(id);
        continue;
      }
      changed = true;
      if (!containsStr(kept, canonical.id)) {
        kept.push(canonical.id);
      }
    }
    if (changed) {
      g.itemIds = kept;
      g.updatedAt = now;
    }
  }

  /* Absorb the duplicates: soft-delete to the Trash + tombstone, exactly
     like a user delete (§42/§46) — but no undo token; the Trash IS the
     recovery path for a merge. */
  let useCount = 0;
  let lastUsed: string | null = null;
  let pinned = false;
  const absorbed: string[] = [];
  for (const m of members) {
    useCount += m.useCount;
    if (m.pinned) {
      pinned = true;
    }
    if (m.lastUsedAt !== null && (lastUsed === null || cmpGo(m.lastUsedAt, lastUsed) > 0)) {
      lastUsed = m.lastUsedAt;
    }
    if (m.id === canonical.id) {
      continue;
    }
    m.deletedAt = now;
    m.updatedAt = now;
    absorbed.push(m.id);
  }

  canonical.shared = true;
  canonical.useCount = useCount;
  canonical.lastUsedAt = lastUsed;
  canonical.pinned = pinned;
  canonical.updatedAt = now;

  const serr = s.saveLocked("daily");
  if (serr !== null) {
    return { ok: false, error: serr };
  }
  s.addTombsLocked(absorbed, now);
  return { ok: true, item: canonical };
}
