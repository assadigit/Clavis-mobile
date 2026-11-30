/**
 * CLAVIS — deletion tombstones (v1.4.1, DECISIONS.md §42; hardened v1.6.0,
 * DECISIONS.md §46). One-to-one port of the desktop's
 * `internal/store/tombstones.go` (v1.16.0, commit 194648b — the parity
 * baseline). Go line numbers cite every non-obvious parity choice.
 *
 * The user report: deleted entries kept coming back — a stale copy of the
 * app or a backup-recovery had re-written them into the data file as live.
 * The tombstone log is the guarantee that cannot happen silently anymore:
 * every delete is remembered in deletions.json, and whenever the vault is
 * loaded (start, recovery, reopen) — or changed by an IMPORT (v1.6.0) — any
 * entry the file shows as LIVE but that carries a tombstone is moved
 * straight back to the Trash, with a banner explaining what happened.
 * Intentional un-deletes (Restore from Trash, Undo, Restore backup) clear
 * the tombstone, so nothing the user does on purpose is ever fought.
 *
 * v1.6.0 retention: tombstones no longer age out. The ten newest DAILY
 * backups are kept FOREVER, so a tombstone that expired while such a backup
 * still held the entry live could be defeated by a damage-recovery — the
 * 90-day prune of v1.4.1 was shorter-sighted than the backup policy it
 * guarded against. The log is bounded by count instead (newest 10000
 * tombstones): even a maximal log is a few hundred KB, and 10000 deletions
 * is years of use. Hard purges (delete forever, empty trash, the 30-day
 * trash purge) now WRITE tombstones too, so "gone" stays gone.
 *
 * Go's *Store methods become standalone functions taking the store (the
 * SharedMergeStore pattern shared.ts established — TS modules cannot add
 * methods to a class from another file). Go's sync.Mutex is a no-op in JS's
 * single thread (see store.ts's module header); the `*Locked` names are
 * kept. The Go package shares parseISO/marshal helpers across its files;
 * the private twins below follow the dotenv.ts/markdown.ts cross-module
 * shim precedent (exporting them would widen the public API beyond the Go
 * package's own exported surface).
 */

import { marshalJSON } from "./json";
import type { Store } from "./store";

/**
 * tombstoneMax bounds the log size (newest kept). Exported for the parity
 * tests (Go keeps it package-private).
 */
export const tombstoneMax = 10000;

/** tombsPath (tombstones.go:42): filepath.Join(s.dir, "deletions.json") —
 *  the store.ts joinPath twin (the port's logical "/" separator). */
function tombsPath(s: Store): string {
  return s.dir.replace(/\/+$/, "") + "/deletions.json";
}

/**
 * loadTombsLocked reads deletions.json; a missing or damaged file means "no
 * tombstones" (defense-in-depth must never brick the vault).
 * (tombstones.go:48.)
 */
export function loadTombsLocked(s: Store): Record<string, string> {
  let raw: Uint8Array;
  try {
    raw = s.port.read(tombsPath(s));
  } catch {
    return {};
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(decodeBytes(raw));
  } catch {
    return {};
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    return {};
  }
  const deleted = (parsed as Record<string, unknown>)["deleted"];
  if (typeof deleted !== "object" || deleted === null || Array.isArray(deleted)) {
    return {}; // Go: parsed.Deleted == nil → no tombstones
  }
  // Go unmarshals into map[string]string: any non-string value fails the
  // whole file → no tombstones.
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(deleted)) {
    if (typeof v !== "string") {
      return {};
    }
    out[k] = v;
  }
  return out;
}

/**
 * saveTombsLocked stores the log in memory and writes it atomically, keeping
 * only the newest tombstoneMax entries. Best-effort by design: the primary
 * delete already persisted; the log is the safety net, and its failure must
 * never fail the user's action. (tombstones.go:64.)
 */
export function saveTombsLocked(s: Store, m: Record<string, string>): void {
  if (Object.keys(m).length > tombstoneMax) {
    const all: { k: string; t: Date }[] = [];
    for (const [id, iso] of Object.entries(m)) {
      all.push({ k: id, t: parseISO(iso) });
    }
    // Go's insertion sort, ascending by delete time (stable).
    for (let i = 1; i < all.length; i++) {
      for (let j = i; j > 0 && all[j]!.t.getTime() < all[j - 1]!.t.getTime(); j--) {
        const t = all[j]!;
        all[j] = all[j - 1]!;
        all[j - 1] = t;
      }
    }
    const keep: Record<string, string> = {};
    for (const e of all.slice(all.length - tombstoneMax)) {
      keep[e.k] = m[e.k]!;
    }
    m = keep;
  }
  s.tombs = m;
  // Go: json.MarshalIndent(tombstoneFile{Version: 1, Deleted: m}) — 2-space
  // indent, HTML escaping (irrelevant for ids/timestamps, kept for byte
  // parity), no trailing newline, and map keys in SORTED order (Go sorts map
  // keys when marshaling) — sortRecordKeys below rebuilds the record in that
  // order because JSON.stringify keeps insertion order.
  const jsonBytes = encodeBytes(marshalIndentHTML({ version: 1, deleted: sortRecordKeys(m) }));
  const tmp = s.port.tmpPath(tombsPath(s));
  try {
    s.port.write(tmp, jsonBytes);
  } catch {
    return; // best-effort by design
  }
  try {
    s.port.rename(tmp, tombsPath(s));
  } catch {
    /* best-effort by design (Go: `_ = os.Rename(...)`) */
  }
}

/** addTombLocked remembers a deletion (tombstones.go:98). */
export function addTombLocked(s: Store, id: string, iso: string): void {
  const m: Record<string, string> = { ...s.tombs };
  m[id] = iso;
  saveTombsLocked(s, m);
}

/**
 * addTombsLocked remembers several deletions at once (hard purges: delete
 * forever, empty trash, the 30-day trash purge — v1.6.0: a purged entry can
 * never be resurrected live by an import, a fragment merge or a backup).
 * (tombstones.go:110.)
 */
export function addTombs(s: Store, ids: string[], iso: string): void {
  if (ids.length === 0) {
    return;
  }
  const m: Record<string, string> = { ...s.tombs };
  for (const id of ids) {
    m[id] = iso;
  }
  saveTombsLocked(s, m);
}

/** removeTombLocked forgets deletions (intentional un-delete paths)
 *  (tombstones.go:124). */
export function removeTombLocked(s: Store, ...ids: string[]): void {
  let present = false;
  for (const id of ids) {
    if (Object.hasOwn(s.tombs, id)) {
      present = true;
    }
  }
  if (!present) {
    return;
  }
  const m: Record<string, string> = {};
  for (const [k, v] of Object.entries(s.tombs)) {
    if (!ids.includes(k)) {
      m[k] = v;
    }
  }
  saveTombsLocked(s, m);
}

/**
 * applyTombsLocked moves every LIVE entry that carries a tombstone back to
 * the Trash (deletedAt = the original delete time). Returns how many were
 * re-deleted. The caller persists and notifies when > 0.
 * (tombstones.go:157.)
 *
 * v1.6.0 (DECISIONS.md §46): also used by the IMPORT paths — an imported
 * backup/fragment that carries a tombstoned entry back as live is corrected
 * in the SAME action, not at the next app start.
 */
export function applyTombsLocked(s: Store): number {
  if (Object.keys(s.tombs).length === 0 || s.readOnly) {
    return 0;
  }
  let n = 0;
  for (const it of s.data.items) {
    if (it.deletedAt === null) {
      const iso = s.tombs[it.id];
      if (iso !== undefined) {
        it.deletedAt = iso;
        n++;
      }
    }
  }
  for (const g of s.data.groups) {
    if (g.deletedAt === null) {
      const iso = s.tombs[g.id];
      if (iso !== undefined) {
        g.deletedAt = iso;
        n++;
      }
    }
  }
  return n;
}

/**
 * enforceTombsLocked applies the tombstone log to the CURRENT in-memory
 * vault and sets the banner when anything was corrected. It is the
 * import-time twin of the load path's apply step (v1.6.0, DECISIONS §46):
 * an imported backup or fragment that carries a tombstoned entry back as
 * LIVE is moved to the Trash in the SAME action — never shown live, never
 * left for the next app start. The caller persists afterwards.
 * (tombstones.go:191.)
 */
export function enforceTombsLocked(s: Store): void {
  const n = applyTombsLocked(s);
  if (n > 0) {
    let notice = tombstoneNotice(n);
    if (s.recoveredNotice !== null) {
      notice = s.recoveredNotice + " " + notice;
    }
    s.recoveredNotice = notice;
  }
}

/**
 * tombstoneNotice is the banner shown after tombstones were re-applied
 * (tombstones.go:202). Exported for the parity tests (Go keeps it
 * package-private; the banner is pinned by the deletions-stick suite).
 */
export function tombstoneNotice(n: number): string {
  const word = n === 1 ? "entry" : "entries";
  return (
    "Clavis noticed " +
    String(n) +
    " deleted " +
    word +
    " that had reappeared — an old backup or a second copy of the app may have brought them back. " +
    "They were moved back to the Trash. If you actually want them, restore them from the Trash."
  );
}

/* ─────────────────── Go stdlib shims (private twins) ─────────────────── */

// parseISO (store.go:691 — shared across the Go package): time.Parse(
// RFC3339Nano) with Go's year-1 zero time on failure. The store.ts twin
// carries the full rationale; tombstones needs it only to ORDER entries
// while trimming to tombstoneMax.
const GO_ZERO_TIME = new Date("0001-01-01T00:00:00Z");
function parseISO(input: string): Date {
  const m = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})(?:\.(\d+))?(Z|[+-]\d{2}:\d{2})$/.exec(input);
  if (m === null) {
    return GO_ZERO_TIME;
  }
  let frac = "";
  if (m[2] !== undefined) {
    frac = "." + m[2].slice(0, 3).padEnd(3, "0");
  }
  const t = new Date(m[1]! + frac + m[3]!);
  return isNaN(t.getTime()) ? GO_ZERO_TIME : t;
}

// Go json.MarshalIndent: 2-space indent, no trailing newline, HTML escaping
// of <, >, & (the tombstone log carries ids + timestamps only, so the escape
// never fires in practice — kept for byte parity). The vault's
// SetEscapeHTML(false) marshal is json.ts's marshalJSON.
function marshalIndentHTML(value: unknown): string {
  return marshalJSON(value)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026");
}

// Go marshals a map with its keys SORTED; JSON.stringify keeps insertion
// order, so the record is rebuilt in sorted key order (Go byte order via
// cmpGo — code points, not UTF-16 units).
function sortRecordKeys(record: Record<string, string>): Record<string, string> {
  const keys = Object.keys(record);
  for (let i = 1; i < keys.length; i++) {
    for (let j = i; j > 0 && cmpGo(keys[j]!, keys[j - 1]!) < 0; j--) {
      const t = keys[j]!;
      keys[j] = keys[j - 1]!;
      keys[j - 1] = t;
    }
  }
  const out: Record<string, string> = {};
  for (const k of keys) {
    out[k] = record[k]!;
  }
  return out;
}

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

const textEncoder = new TextEncoder();
// Non-fatal (replacement) decoding, matching Go's json.Unmarshal (invalid
// UTF-8 inside string literals becomes U+FFFD instead of failing) — the
// store.ts twin carries the full rationale.
const textDecoder = new TextDecoder("utf-8");

function encodeBytes(text: string): Uint8Array {
  return textEncoder.encode(text);
}

function decodeBytes(bytes: Uint8Array): string {
  return textDecoder.decode(bytes);
}
