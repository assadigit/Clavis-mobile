/**
 * The vault registry — the mobile half of the multi-vault round
 * (docs/specs/multi-vault.md, DECISIONS §121; the desktop's v1.23.0
 * internal/vaults.go is the lockstep reference and its tests the mirror
 * shape).
 *
 * One installed app, many vaults. Each vault is a folder `vaults/<id>/`
 * under the app documents dir holding exactly today's layout
 * (clavis-mobile-envelope + deletions.json + backups/) — the sealed
 * persistPort's family, unchanged (the store's logical paths never know
 * the difference; createSealedPersistPort takes the physical root).
 *
 * The registry (vaults.json, BESIDE the vaults/ folder — the desktop's
 * data-root rule) is a plain JSON array, device-local, never exported,
 * never backed up, never synced, NOT SecureStore (it must survive a key
 * loss; it holds no secrets — names are user-chosen labels, like category
 * names):
 *
 *   [ { "id": "…", "name": "Main", "createdAt": "…", "lastOpenedAt": "…" } ]
 *
 * The ACTIVE vault pointer: the SecureStore item `clavis.mobile.vault`
 * (per-device, the §120 theme/locale rule — the vault choice never rides
 * a vault); the registry's lastOpenedAt is the fallback (the Obsidian
 * reopen-last rule, desktop parity). `path` is reserved for the
 * any-folder-on-disk v2 (spec Q3=A) — parsed, preserved, ignored.
 *
 * The boot seam (ensureVaultLayout): the one-time byte-preserving
 * migration of the legacy single `vault/` family into `vaults/<id>/`
 * ("Main", renamable — the pre-migration backup FIRST, the registry
 * written LAST, rollback on any failure), a scan-rebuild heal for a
 * damaged registry or a crashed migration (folders are NEVER deleted
 * because the registry is broken), and the active resolution. The
 * mobile, unlike the desktop's createFirst, NEVER auto-creates a first
 * vault — the §79/§82 Welcome landing owns first-run (nothing is
 * auto-created).
 */

import { NewUUID } from "@clavis/core";
import { Directory, File, Paths } from "expo-file-system/next";
import * as SecureStore from "expo-secure-store";

/* ── the shapes ───────────────────────────────────────────────────── */

/** One registry entry — the spec's shape, verbatim. Registry-only names
 *  (Q2=A): a rename is an instant registry edit, never a file move; the
 *  vault FILE format is untouched (schemaVersion unchanged — the parity
 *  suites' strongest gate). */
export interface VaultEntry {
  readonly id: string;
  readonly name: string;
  readonly createdAt: string;
  readonly lastOpenedAt: string;
  /** Reserved for the any-folder-on-disk v2 (Q3=A) — parsed, preserved on
   *  round-trip, ignored by every v1 resolver. */
  readonly path?: string;
}

/** The folder that holds one folder per vault. */
export const VAULTS_DIR = "vaults";

/** The registry's file name — beside (never inside) the vaults folder. */
const REGISTRY_FILE = "vaults.json";

/** The name a migrated or freshly created first vault gets (renamable). */
export const DEFAULT_VAULT_NAME = "Main";

/** The sealed data file whose presence makes a folder a vault. */
const ENVELOPE_NAME = "clavis-mobile-envelope";

/** The legacy single-vault folder (persistPort's LOGICAL_ROOT — the
 *  pre-v0.23.0 physical root; the migration's source). */
const LEGACY_ROOT = "vault";

/** The active-vault pointer's SecureStore item — per-device (the §120
 *  theme/locale rule: the vault choice stays device-level, never in a
 *  vault, never synced). */
const ACTIVE_ITEM = "clavis.mobile.vault";

/** The legacy family the migration moves (known names — the layout the
 *  sealed port has always written; clavis-mobile-envelope,
 *  deletions.json, backups/). */
const LEGACY_FAMILY_FILES: ReadonlyArray<string> = [ENVELOPE_NAME, "deletions.json"];
const LEGACY_BACKUPS_DIR = "backups";

/* ── the physical paths ───────────────────────────────────────────── */

function vaultsRoot(): Directory {
  return new Directory(Paths.document, VAULTS_DIR);
}

/** One vault's folder: documents/vaults/<id>. */
export function vaultDirOf(id: string): Directory {
  return new Directory(Paths.document, VAULTS_DIR, id);
}

function registryFile(): File {
  return new File(Paths.document, REGISTRY_FILE);
}

function legacyVaultDir(): Directory {
  return new Directory(Paths.document, LEGACY_ROOT);
}

/** True when the sealed envelope exists in a vault folder — the
 *  session's per-vault probe (the persistPort pre-flight's position). */
export function envelopeExistsFor(id: string): boolean {
  return new File(vaultDirOf(id), ENVELOPE_NAME).exists;
}

/** True when the legacy single-vault family exists (the migration's
 *  trigger — envelope present). */
function legacyVaultExists(): boolean {
  return new File(legacyVaultDir(), ENVELOPE_NAME).exists;
}

/* ── the registry file ──────────────────────────────────────────── */

export type RegistryOutcome =
  | { readonly ok: true; readonly entries: VaultEntry[] }
  | { readonly ok: false; readonly error: "corrupt" | "io" };

/** Reads and defensively parses vaults.json. A missing file is an empty
 *  registry (fresh install or the legacy layout); a damaged file is the
 *  corrupt signal (the caller rebuilds by scan — never deletes folders). */
export function readRegistry(): RegistryOutcome {
  const file = registryFile();
  if (!file.exists) {
    return { ok: true, entries: [] };
  }
  let bytes: Uint8Array;
  try {
    bytes = file.bytesSync();
  } catch {
    return { ok: false, error: "io" };
  }
  return parseRegistry(new TextDecoder().decode(bytes));
}

/** The defensive parse (pure — the tests' seam): wrong shape, non-array,
 *  empty ids or names, duplicate ids, invalid timestamps — every damaged
 *  form is the corrupt signal rather than a half-loaded list. Entries with
 *  an empty lastOpenedAt keep it (they can never win the newest-opened
 *  resolution; the write paths always stamp it). */
export function parseRegistry(text: string): RegistryOutcome {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, error: "corrupt" };
  }
  if (!Array.isArray(raw)) {
    return { ok: false, error: "corrupt" };
  }
  const entries: VaultEntry[] = [];
  const seen = new Set<string>();
  for (const element of raw) {
    if (typeof element !== "object" || element === null) {
      return { ok: false, error: "corrupt" };
    }
    const record = element as Record<string, unknown>;
    const id = typeof record["id"] === "string" ? record["id"] : "";
    const name = typeof record["name"] === "string" ? record["name"] : "";
    const createdAt = typeof record["createdAt"] === "string" ? record["createdAt"] : "";
    const lastOpenedAt = typeof record["lastOpenedAt"] === "string" ? record["lastOpenedAt"] : "";
    const path = typeof record["path"] === "string" ? record["path"] : "";
    if (id.trim() === "" || name.trim() === "") {
      return { ok: false, error: "corrupt" };
    }
    if (seen.has(id)) {
      return { ok: false, error: "corrupt" };
    }
    seen.add(id);
    if (createdAt !== "" && !validISO(createdAt)) {
      return { ok: false, error: "corrupt" };
    }
    if (lastOpenedAt !== "" && !validISO(lastOpenedAt)) {
      return { ok: false, error: "corrupt" };
    }
    const entry: VaultEntry = {
      id,
      name,
      createdAt,
      lastOpenedAt,
      // Go's omitempty: an empty path round-trips as absent.
      ...(path !== "" ? { path } : {}),
    };
    entries.push(entry);
  }
  return { ok: true, entries };
}

/** The ISO shape the core stamps (NowISO: RFC3339, UTC, milliseconds) — a
 *  regex, not Date.parse, so the check is engine-independent (Hermes
 *  included) and rejects nothing the desktop's time.Parse would accept. */
const ISO_SHAPE =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;

function validISO(value: string): boolean {
  return ISO_SHAPE.test(value) && !Number.isNaN(Date.parse(value));
}

/** Persists the registry (2-space indented JSON + a trailing newline, the
 *  house shape). A direct write: the registry is a couple of KB, and the
 *  scan-rebuild heals any damage (the desktop's tmp+rename buys atomicity
 *  the mobile's File API cannot — the heal is the mobile's half of that
 *  guarantee). */
export function writeRegistry(entries: ReadonlyArray<VaultEntry>): void {
  const text = `${JSON.stringify(entries, null, 2)}\n`;
  registryFile().writeSync(new TextEncoder().encode(text));
}

/* ── active resolution ──────────────────────────────────────────── */

/** The newest lastOpenedAt wins (the Obsidian reopen-last rule); ties and
 *  never-opened vaults fall back to the newest createdAt, then the first
 *  entry; an empty registry returns null (pure — the tests' seam). */
export function activeVaultId(entries: ReadonlyArray<VaultEntry>): string | null {
  if (entries.length === 0) {
    return null;
  }
  let best = 0;
  for (let i = 1; i < entries.length; i++) {
    const bestOpened = parseISO(entries[best]!.lastOpenedAt);
    const opened = parseISO(entries[i]!.lastOpenedAt);
    if (opened > bestOpened) {
      best = i;
      continue;
    }
    if (opened === bestOpened) {
      // Same lastOpenedAt (or both zero): the newer creation wins, so a
      // just-created vault becomes active.
      if (parseISO(entries[i]!.createdAt) > parseISO(entries[best]!.createdAt)) {
        best = i;
      }
    }
  }
  return entries[best]!.id;
}

function parseISO(value: string): number {
  const t = Date.parse(value);
  return Number.isNaN(t) ? 0 : t;
}

/** Resolves the active id against the registry: the SecureStore pointer
 *  when it names a live entry, else the registry's newest-opened (pure —
 *  the tests' seam; the pointer read is the caller's async half). */
export function resolveActiveVaultId(
  entries: ReadonlyArray<VaultEntry>,
  pointer: string | null,
): string | null {
  if (entries.length === 0) {
    return null;
  }
  if (pointer !== null && entries.some((e) => e.id === pointer)) {
    return pointer;
  }
  return activeVaultId(entries);
}

/* ── the scan rebuild ───────────────────────────────────────────── */

/** Rebuilds a registry by walking vaults/: any subfolder that holds a
 *  clavis-mobile-envelope is a vault; the name falls back to the id
 *  (renamable). Used when vaults.json is damaged or absent while vaults/
 *  holds folders (a crashed migration, a hand-removed registry) — folders
 *  are NEVER deleted because the registry is broken (the spec's rule). */
export function scanRebuild(): VaultEntry[] {
  const stamp = new Date().toISOString();
  const root = vaultsRoot();
  if (!root.exists) {
    return [];
  }
  const entries: VaultEntry[] = [];
  for (const entry of root.list()) {
    if (!new File(vaultDirOf(entry.name), ENVELOPE_NAME).exists) {
      continue; // not a vault (no data file) — leave the folder alone
    }
    entries.push({
      id: entry.name,
      name: entry.name, // fallback name, renamable
      createdAt: stamp,
      lastOpenedAt: stamp,
    });
  }
  entries.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  return entries;
}

/* ── the boot seam ───────────────────────────────────────────────── */

export type VaultLayout =
  | {
      readonly ok: true;
      readonly entries: VaultEntry[];
      /** The active vault's id, folder-guaranteed (see resolveLayout). */
      readonly activeId: string | null;
      /** The one-time legacy migration ran this boot (the notice's flag). */
      readonly migrated: boolean;
      /** The registry was rebuilt by scanning vaults/ (the heal's flag). */
      readonly rebuilt: boolean;
    }
  /** The legacy migration failed and rolled back — the caller's honest
 *  route is the load-failure panel (retry re-runs the whole boot); the
 *  legacy layout stays byte-identical on disk. */
  | { readonly ok: false; readonly kind: "migration-failed" };

/**
 * Resolves the boot layout, migrating or healing as needed — the one seam
 * the session boots through (the spec's Migration section, mobile half):
 *
 *  1. registry present → resolve by the pointer/newest-opened; entries
 *     whose folder vanished are skipped (the newest live entry wins; if
 *     EVERY folder is gone the first entry's folder is recreated — remove-
 *     from-list keeps files, so an empty folder only appears by hand);
 *  2. registry damaged → rebuild by scan (folders never deleted); an empty
 *     scan falls through to the migration/fresh cases below;
 *  3. registry absent/empty + vaults/ holding a vault folder → the same
 *     scan rebuild (a crashed migration's heal — the desktop's window,
 *     closed: its createFirst would orphan the moved data);
 *  4. registry absent/empty + the legacy single `vault/` family → the
 *     one-time byte-preserving migration (pre-migration backup FIRST,
 *     registry written LAST, rollback on any failure);
 *  5. nothing on disk → the fresh install: no auto-create (the §79/§82
 *     Welcome landing owns first-run).
 */
export async function ensureVaultLayout(): Promise<VaultLayout> {
  const read = readRegistry();
  if (!read.ok && read.error === "corrupt") {
    const rebuilt = scanRebuild();
    if (rebuilt.length > 0) {
      writeRegistry(rebuilt);
      return resolveLayout(rebuilt, await loadActiveVaultId(), false, true);
    }
    // An empty scan with a corrupt registry: heal to an empty registry and
    // let the cases below decide (fresh install or legacy migration).
  }

  const entries = read.ok ? read.entries : [];
  if (entries.length > 0) {
    return resolveLayout(entries, await loadActiveVaultId(), false, false);
  }

  // No registry entries: a vault folder under vaults/ wins (the crashed-
  // migration heal) before the legacy family (both can coexist mid-crash —
  // the envelope's position decides which copy is the vault).
  const scanned = scanRebuild();
  if (scanned.length > 0) {
    writeRegistry(scanned);
    return resolveLayout(scanned, await loadActiveVaultId(), false, true);
  }
  if (legacyVaultExists()) {
    return migrateLegacy();
  }
  return { ok: true, entries: [], activeId: null, migrated: false, rebuilt: false };
}

/** Picks the active vault and guarantees its folder exists on disk (the
 *  store's New writes the StarterVault into it — the folder-vanished
 *  recreate case). Entries whose folder is gone are skipped, best-first
 *  (the pointer's entry, then the rest by newest-opened). */
function resolveLayout(
  entries: ReadonlyArray<VaultEntry>,
  pointer: string | null,
  migrated: boolean,
  rebuilt: boolean,
): VaultLayout {
  if (entries.length === 0) {
    return { ok: true, entries: [], activeId: null, migrated, rebuilt };
  }
  const active = resolveActiveVaultId(entries, pointer);
  const ordered = orderForResolution(entries, active);
  for (const entry of ordered) {
    if (new File(vaultDirOf(entry.id), ENVELOPE_NAME).exists) {
      return { ok: true, entries: [...entries], activeId: entry.id, migrated, rebuilt };
    }
  }
  // Nothing on disk: recreate the active entry's (or the first entry's)
  // folder — New's StarterVault lands there. (entries is non-empty here by
  // construction: every caller checked.)
  const id = ordered[0]?.id ?? entries[0]!.id;
  vaultDirOf(id).create({ intermediates: true, idempotent: true });
  return { ok: true, entries: [...entries], activeId: id, migrated, rebuilt };
}

/** Walks the registry best-first: the active entry, then the rest by
 *  newest lastOpenedAt (stable). */
function orderForResolution(entries: ReadonlyArray<VaultEntry>, active: string | null): VaultEntry[] {
  const out = [...entries];
  out.sort((a, b) => {
    if (a.id === active) {
      return -1;
    }
    if (b.id === active) {
      return 1;
    }
    return parseISO(b.lastOpenedAt) - parseISO(a.lastOpenedAt);
  });
  return out;
}

/* ── the one-time legacy migration ────────────────────────────────── */

/**
 * Moves the legacy single `vault/` family (the sealed envelope,
 * deletions.json, the whole backups/ folder) into vaults/<newid>/ and
 * registers it as "Main" (renamable) — byte-preserving (pure renames;
 * the tests pin the bytes):
 *
 *  1. The pre-migration backup FIRST — a verbatim byte-copy of the
 *     envelope into the LEGACY backups/ folder under the store's own
 *     backup name shape, BEFORE any move (the store's convention: pre-*
 *     backups live with the data they protect, and the move carries it
 *     along). NOTE (the mobile's honest half, DECISIONS §124): the
 *     desktop also writes a "pre-migration" index entry; the mobile's
 *     backups index is SEALED with the vault key (persistPort — backups/
 *     is sealed), and this module is deliberately key-free (the registry
 *     is metadata, never a secret) — so the copy rides the folder WITHOUT
 *     the index: it exists, it is readable by the same key, and it never
 *     rides the retention sweep (the sweep only reads the sealed index).
 *  2. Move the family (envelope, deletions.json, every backups/ file —
 *     the folder is flat) — each an atomic same-directory-tree rename;
 *     tracked for rollback.
 *  3. Sweep the legacy tmp leftovers (dead writers' temps — the store's
 *     own sweep rule, applied before the move).
 *  4. Write the registry LAST — its existence is the migration's success
 *     marker (a retry next boot if we never get here; a mid-crash retry
 *     heals through the scan above).
 *
 * Rollback: any failure restores the moved files to the legacy root (reverse
 * move order), removes the (only-when-empty) destination, and returns the
 * migration-failed signal — the legacy layout stays byte-identical.
 */
function migrateLegacy(): VaultLayout {
  const id = NewUUID();
  const dest = vaultDirOf(id);
  const legacy = legacyVaultDir();

  if (dest.exists) {
    // Defensive: a fresh UUID colliding with an existing folder — the
    // caller's scanRebuild found no vaults, so this cannot be reachable
    // without a hand-made folder; refuse rather than overwrite anything.
    return { ok: false, kind: "migration-failed" };
  }

  // Step 3 (pre-move): sweep the legacy tmp leftovers first — they belong
  // to dead writers and must never ride the move.
  try {
    sweepLegacyTemps();
  } catch {
    /* best-effort — a stuck temp does not block the migration */
  }

  // Step 1: the pre-migration backup (BEFORE any move).
  try {
    preMigrationBackup(legacy);
  } catch {
    return { ok: false, kind: "migration-failed" };
  }

  // Step 2: the moves, tracked for rollback (§84's lesson: a File handle
  // is only valid until its file moves — the rollback re-resolves every
  // handle from the tracked NAMES, never reusing a moved object).
  const moved: Array<{ name: string; fromDir: Directory; toDir: Directory }> = [];
  const rollback = (): void => {
    for (let i = moved.length - 1; i >= 0; i--) {
      const m = moved[i]!;
      try {
        m.fromDir.create({ intermediates: true, idempotent: true });
        new File(m.toDir, m.name).moveSync(new File(m.fromDir, m.name), {
          overwrite: false,
        });
      } catch {
        /* best-effort: the caller surfaces the original failure; the
           pre-migration backup is the documented last-resort restore. */
      }
    }
    try {
      dest.delete();
    } catch {
      /* only removes it when empty — never data */
    }
  };
  try {
    dest.create({ intermediates: true, idempotent: true });
    for (const name of LEGACY_FAMILY_FILES) {
      const from = new File(legacy, name);
      if (!from.exists) {
        continue;
      }
      from.moveSync(new File(dest, name), { overwrite: false });
      moved.push({ name, fromDir: legacy, toDir: dest });
    }
    // The backups folder: flat by construction (the port's sweep and the
    // recovery only ever write files one level under backups/) — move the
    // files, then drop the emptied folder.
    const legacyBackups = new Directory(legacy, LEGACY_BACKUPS_DIR);
    if (legacyBackups.exists) {
      const destBackups = new Directory(dest, LEGACY_BACKUPS_DIR);
      destBackups.create({ intermediates: true, idempotent: true });
      for (const entry of legacyBackups.list()) {
        const from = new File(legacyBackups, entry.name);
        from.moveSync(new File(destBackups, entry.name), { overwrite: false });
        moved.push({ name: entry.name, fromDir: legacyBackups, toDir: destBackups });
      }
      try {
        legacyBackups.delete();
      } catch {
        /* best-effort cleanup — an undeletable folder never fails the
           migration (the moves above already carried the data). */
      }
    }
  } catch {
    rollback();
    return { ok: false, kind: "migration-failed" };
  }

  // Step 4: the registry, written LAST (the success marker).
  const stamp = new Date().toISOString();
  const entry: VaultEntry = { id, name: DEFAULT_VAULT_NAME, createdAt: stamp, lastOpenedAt: stamp };
  try {
    writeRegistry([entry]);
  } catch {
    rollback();
    return { ok: false, kind: "migration-failed" };
  }
  return { ok: true, entries: [entry], activeId: id, migrated: true, rebuilt: false };
}

/** The pre-migration backup: a verbatim byte-copy of the envelope into the
 *  legacy backups/ folder under the store's backup name shape
 *  (clavis-data-YYYYMMDD-HHMMSS.json, the core's family). The envelope's
 *  bytes ARE a sealed backup of the same payload (openEnvelope with the
 *  same key reads it) — the copy is restore-ready the day it lands. */
function preMigrationBackup(legacy: Directory): void {
  const envelope = new File(legacy, ENVELOPE_NAME);
  if (!envelope.exists) {
    return; // nothing to back up (Ensure would not call us)
  }
  const bytes = envelope.bytesSync();
  const backups = new Directory(legacy, LEGACY_BACKUPS_DIR);
  backups.create({ intermediates: true, idempotent: true });
  let name = backupStampName(new Date());
  let bump = 0;
  while (new File(backups, name).exists) {
    // The store's same-second collision rule: bump a second.
    bump += 1;
    name = backupStampName(new Date(Date.now() + bump * 1000));
  }
  new File(backups, name).writeSync(bytes);
}

/** The store's backup name shape (clavis-data-YYYYMMDD-HHMMSS.json, local
 *  time — the core's own stamp convention). */
function backupStampName(now: Date): string {
  const p = (n: number, w: number): string => String(n).padStart(w, "0");
  return `clavis-data-${now.getFullYear()}${p(now.getMonth() + 1, 2)}${p(now.getDate(), 2)}-${p(now.getHours(), 2)}${p(now.getMinutes(), 2)}${p(now.getSeconds(), 2)}.json`;
}

/** Deletes the legacy root's tmp leftovers (the dead-writer temps the
 *  store's own sweep would take: the envelope family and deletions). */
function sweepLegacyTemps(): void {
  const legacy = legacyVaultDir();
  if (!legacy.exists) {
    return;
  }
  for (const entry of legacy.list()) {
    if (entry.name.startsWith(`${ENVELOPE_NAME}.tmp`) || entry.name.startsWith("deletions.json.tmp")) {
      const file = new File(legacy, entry.name);
      if (file.exists) {
        file.delete();
      }
    }
  }
}

/* ── the registry verbs (the UI's list/create/rename/remove) ─────────── */

export type VaultWriteOutcome =
  | { readonly ok: true }
  | { readonly ok: false; readonly error: "empty-name" | "not-found" | "active" | "last" | "corrupt" };

/** Reads the registry for the UI, healing a damaged file by scan (the
 *  ensure rule — folders never deleted). */
export function listVaults(): VaultEntry[] {
  const read = readRegistry();
  if (read.ok) {
    return read.entries;
  }
  const rebuilt = scanRebuild();
  writeRegistry(rebuilt);
  return rebuilt;
}

/** Creates a vault folder + registry entry (the name trimmed, non-empty —
 *  spec §10: creating a vault is naming it; the folder is empty until
 *  the session's New writes the StarterVault into it). */
export function createVaultEntry(name: string): VaultEntry | { readonly error: "empty-name" } {
  const trimmed = name.trim();
  if (trimmed === "") {
    return { error: "empty-name" };
  }
  const id = NewUUID();
  const stamp = new Date().toISOString();
  const entry: VaultEntry = { id, name: trimmed, createdAt: stamp, lastOpenedAt: stamp };
  const entries = listVaults();
  vaultDirOf(id).create({ intermediates: true, idempotent: true });
  writeRegistry([...entries, entry]);
  return entry;
}

/** Renames a vault (instant — a registry edit; Q2=A: no file moves, the
 *  vault file format is untouched). */
export function renameVaultEntry(id: string, name: string): VaultWriteOutcome {
  const trimmed = name.trim();
  if (trimmed === "") {
    return { ok: false, error: "empty-name" };
  }
  const entries = listVaults();
  let found = false;
  const next = entries.map((e) => {
    if (e.id !== id) {
      return e;
    }
    found = true;
    return { ...e, name: trimmed };
  });
  if (!found) {
    return { ok: false, error: "not-found" };
  }
  writeRegistry(next);
  return { ok: true };
}

/** Removes the registry entry ONLY — the folder and files stay on disk
 *  (the Obsidian wording; the confirm body says exactly that). Two
 *  refusals: the ACTIVE vault (switch away first) and the LAST vault (no
 *  vault-less state exists on mobile — the Welcome landing owns fresh). */
export function removeVaultEntry(id: string, activeId: string | null): VaultWriteOutcome {
  const entries = listVaults();
  if (id === activeId) {
    return { ok: false, error: "active" };
  }
  if (entries.length <= 1) {
    return { ok: false, error: "last" };
  }
  const next = entries.filter((e) => e.id !== id);
  if (next.length === entries.length) {
    return { ok: false, error: "not-found" };
  }
  writeRegistry(next);
  return { ok: true };
}

/**
 * §139 A7 — the REAL Delete vault (the owner's "no way to delete a vault,
 * only remove from list"): the registry entry AND the vault's whole folder
 * go — `vaultDirOf(id)` (documents/vaults/<id>: the sealed envelope,
 * deletions.json, the whole backups/ family), UNRECOVERABLE. The same two
 * refusals as the list-only remove, for the same reasons in the same
 * order: the ACTIVE vault (one cannot delete the vault one is standing
 * in — switch away first) and the LAST vault (no vault-less state exists
 * on mobile).
 *
 * The order (the migration's own convention): the folder first, the
 * registry write LAST — the registry's state is the durable success
 * marker. A folder already gone on disk is fine (idempotent); like every
 * registry verb, an IO failure throws to the caller (the verb set's
 * standing shape — the refusals are the honest answers, never IO). */
export function deleteVaultEntry(id: string, activeId: string | null): VaultWriteOutcome {
  const entries = listVaults();
  if (id === activeId) {
    return { ok: false, error: "active" };
  }
  if (entries.length <= 1) {
    return { ok: false, error: "last" };
  }
  const next = entries.filter((e) => e.id !== id);
  if (next.length === entries.length) {
    return { ok: false, error: "not-found" };
  }
  const dir = vaultDirOf(id);
  if (dir.exists) {
    dir.delete(); // recursive by the native contract — the whole family goes
  }
  writeRegistry(next);
  return { ok: true };
}

/** Stamps lastOpenedAt = now on the entry (the Obsidian reopen rule — the
 *  registry's fallback pointer) + persists the per-device pointer (the
 *  mobile's own active record). Best-effort on the registry write: a
 *  failed stamp never loses the open vault (the next boot resolves by the
 *  stale stamp instead — the pointer still names it). */
export async function stampOpenedVault(id: string): Promise<void> {
  const entries = listVaults();
  const stamp = new Date().toISOString();
  let found = false;
  const next = entries.map((e) => {
    if (e.id !== id) {
      return e;
    }
    found = true;
    return { ...e, lastOpenedAt: stamp };
  });
  if (found) {
    try {
      writeRegistry(next);
    } catch {
      /* best-effort — see the header */
    }
  }
  await saveActiveVaultId(id);
}

/* ── the active pointer (SecureStore — per-device, §120's rule) ───── */

/** Reads the persisted active-vault pointer (null when absent/corrupt —
 *  the registry's newest-opened takes over). */
export async function loadActiveVaultId(): Promise<string | null> {
  try {
    const stored = await SecureStore.getItemAsync(ACTIVE_ITEM);
    return typeof stored === "string" && stored.trim() !== "" ? stored : null;
  } catch {
    // A keystore read failure must never block boot — the registry's
    // newest-opened resolution answers instead.
    return null;
  }
}

/** Persists the active-vault pointer (a write failure keeps the registry
 *  stamp as the fallback — the same never-crash policy as theme.ts). */
export async function saveActiveVaultId(id: string): Promise<void> {
  try {
    await SecureStore.setItemAsync(ACTIVE_ITEM, id);
  } catch {
    /* the registry stamp still answers on the next boot */
  }
}
