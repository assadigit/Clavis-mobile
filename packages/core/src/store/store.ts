/**
 * CLAVIS — the store engine (SPEC §4). One-to-one port of the desktop's
 * `internal/store/store.go` (v1.16.0, commit 194648b — the parity baseline of
 * 01-ANALYSIS.md). Go line numbers cite every non-obvious parity choice.
 *
 * One writer: every mutation runs through this store; the UI never touches
 * the file. Saves are atomic (tmp + rename) and follow the spec'd backup
 * policy:
 *   (a) once per day on the first change of that day;
 *   (b) always before any migration, import or backup-restore.
 * Retention: newest 10 daily backups + newest 20 manual backups (§126 W4,
 * v0.28.0 — the owner's "up to 30" cap) + every pre-* backup from the last
 * 30 days. Names: clavis-data-YYYYMMDD-HHMMSS.json, the manual kind carrying
 * the "-manual" suffix (kind tracked in backups/index.json).
 *
 * SECURITY: item values are never logged, never put in error messages.
 *
 * ── The PersistPort seam (02-ARCHITECTURE §4, D36) ─────────────────────────
 *
 * The Go store does its filesystem work directly (os.ReadFile / WriteFile /
 * Rename / Remove / MkdirAll / ReadDir / Stat over filepath.Join paths).
 * Here ALL of it goes through the PersistPort below — the one seam the store
 * owns. The production implementation runs on expo-file-system inside
 * packages/app; the parity tests implement it over node:fs temp dirs
 * (shared.test.ts's nodePersistPort is the reference fake).
 *
 * SYNC, not async (candidate DECISIONS §67): 02-ARCHITECTURE §4 lists the
 * port's methods without Promise signatures, and the already-landed parity
 * harness (store/shared.test.ts — the completed mirror of shared_test.go)
 * both declares and consumes the port synchronously, calling every store
 * method synchronously (`New(...).store.CreateItem(...)` → `{ok, item}` with
 * no await). KeyPort (envelope/ports.ts) shows the contrast: where a port is
 * meant to be async, its interface says Promise. The store is therefore
 * synchronous end-to-end; the app implements PersistPort over
 * expo-file-system's synchronous File/Directory API (expo-file-system/next).
 * Consequences, all deliberate:
 *   - Go's sync.Mutex is a no-op: JS is single-threaded and every store
 *     method runs to completion (shared.ts's shared.go:373 precedent). The
 *     `*Locked` suffix is kept on every method that Go calls under the lock.
 *   - Atomic writes are tmp → rename, with the PORT naming the tmp file
 *     (`tmpPath`, the `tmp-<pid>-<seq>` shape of 01-ANALYSIS §2) — Go's
 *     per-store tmpSeq moves into the port, which owns uniqueness.
 *   - The async-mutex / Promise-chain design sketched in the session brief
 *     was superseded by the landed harness contract above.
 *
 * Lock file: NOT ported (mobile deviation 4-D5 / D35) — the OS app model is
 * single-instance, so Go's clavis.lock / acquireDirLock / errDataFolderInUse
 * (store.go:253, lock_unix.go, lock_windows.go) have no counterpart; `New`
 * never creates a lock file, and `Close` is a semantic no-op kept for API
 * parity (tests call it between re-opens, exactly like the Go fixture).
 *
 * ── Error surface (01-ANALYSIS §3) ─────────────────────────────────────────
 *
 * Go's `(T, error)` returns become the result unions of the house style
 * (markdown.ts's `(Imported, error)` precedent): `{ok: true, …}` or
 * `{ok: false, error: <message>}`. The service layer matches messages by
 * substring ("newer version" ⇒ 409), so the message strings are the contract
 * — byte-exact, never reworded. Internal plumbing shared with the sibling
 * modules (tombstones.ts / import.ts / fragment.ts / shared.ts — the Go
 * package's other files) uses message-or-null exactly where Go returns a
 * bare error (see shared.ts's SharedMergeStore: assertWritable, saveLocked).
 *
 * ── Cross-module surface ───────────────────────────────────────────────────
 *
 * Go's store package spans files; TS modules cannot add methods to a class
 * from another file. The split mirrors the Go files:
 *   - store.ts     (this file) the Store class + New + everything store.go;
 *   - tombstones.ts / import.ts / fragment.ts hold the Go files' *Store
 *     methods as standalone functions taking the store (the SharedMergeStore
 *     pattern shared.ts already established); import.ts's Go-exported
 *     methods (ExportBackupString, ImportBackup, …) keep their PascalCase
 *     names; Go-unexported ones (loadTombsLocked, parseFragment, …) become
 *     camelCase functions.
 * The Store members those functions need (data, tombs, port, findItem,
 * saveLocked, …) are public — Go's package-private surface, exposed here
 * with the same one-line rationale shared.ts gave for sharedValueKey.
 */

import {
  CurrentSchemaVersion,
  DailyKeep,
  GroupModeDocument,
  IsDocumentGroup,
  NormalizeVisibility,
  type BackupInfo,
  type Category,
  type CustomField,
  type EntryKind,
  type Group,
  type Item,
  type ManagerBounds,
  type State,
  type VaultData,
  KindItem,
  KindGroup,
  ManualKeep,
  NewerVersionMessage,
  NowISO,
  PreKeepDays,
  StarterVault,
  TrashDays,
  MaxCategoryDepth,
} from "./model";
import { NormalizeVault, NewUUID } from "./normalize";
import { marshalJSON } from "./json";
import { DocumentPlainText, IsRichDocument } from "./richdoc";
import { AutoKey, DedupeKeys, FieldKey, FormatGroupBlock, ParseCredentialBlock } from "../exchange/dotenv";
import type { Member as ExchangeMember } from "../exchange/dotenv";
import type { FragmentScope } from "./fragment";
import {
  addTombLocked as addTomb,
  addTombs as addTombsImpl,
  applyTombsLocked,
  loadTombsLocked,
  removeTombLocked,
  saveTombsLocked,
  tombstoneNotice,
} from "./tombstones";

/* ────────────────────────────── PersistPort ────────────────────────────── */

/**
 * The filesystem seam (02-ARCHITECTURE §4, D36). Synchronous by contract —
 * see the module header. Path arguments are logical paths built by the store
 * as `<dir>/<name>` ("/" is the port's separator; the store never uses a
 * platform-specific one), so the same store code runs over a node:fs temp
 * dir in tests and the app sandbox's `vault/` folder (D35) in production.
 * The file NAMES are the desktop's exactly: clavis-data.json,
 * deletions.json, backups/ + index.json (the app layers envelope sealing
 * ABOVE this store — D35 — which is why the port speaks raw bytes).
 */
export interface PersistPort {
  /**
   * Writes bytes to a path, creating parent directories as needed (the
   * harness contract — it is what makes Go's os.MkdirAll(backupsDir) at
   * open unnecessary). Throws on failure.
   */
  write(path: string, bytes: Uint8Array): void;
  /**
   * Reads a file's bytes. Throws when the file is missing or unreadable;
   * callers decide what a throw means (the store distinguishes "no data
   * file yet" from "cannot read data file" via listBackups, see initLocked).
   */
  read(path: string): Uint8Array;
  /**
   * Atomically moves `from` onto `to` (the atomic-write commit). Throws on
   * failure.
   */
  rename(from: string, to: string): void;
  /**
   * Deletes a file. A MISSING file is not an error (force semantics — the
   * store.go call sites tolerate os.ErrNotExist); throws only on genuine
   * failure.
   */
  remove(path: string): void;
  /**
   * Lists a directory's entry names, sorted ascending, [] when the directory
   * is missing or empty; throws only on genuine IO failure. (The
   * ARCH §4 name — a general listing: used for backups/ AND the data-dir
   * tmp sweep. Go's os.ReadDir also sorts by name.)
   */
  listBackups(dir: string): string[];
  /**
   * A fresh, unique temp path for an atomic write of `base` — the
   * `<base>.tmp-<pid>-<seq>` shape (01-ANALYSIS §2). Uniqueness is the
   * port's job (Go's per-store tmpSeq, store.go:231/421, moves here).
   */
  tmpPath(base: string): string;
}

/* ─────────────────────── inputs & payloads (store.go:56–179) ───────────── */

/**
 * The create-item input (§5.3 one short form). Go's bare struct fields with
 * zero values map to optional properties: absent ⇔ Go's "" / false / nil.
 * `isSecret` absent ⇒ derived from the category (§4.2). `shared` marks a
 * shared credential (v1.6.0 §44). Go's `CategoryID *string`: null, undefined
 * and "" all behave as "no category" (store.go:806).
 */
export interface NewItem {
  name?: string;
  /** Icon (§88): one emoji; "" = none. */
  icon?: string;
  /** IconName (§135): a curated lucide name, stored verbatim; "" = none. */
  iconName?: string;
  value?: string;
  key?: string;
  note?: string;
  categoryId?: string | null;
  tags?: string[];
  isSecret?: boolean;
  shared?: boolean;
  pinned?: boolean;
  /** Custom fields (desktop v1.17.0 §59): cleanFields trims names and
   *  drops fully-empty rows. */
  fields?: CustomField[];
  /** Per-item visibility (§59 + §139 A4): the STORE keeps its bytes today's
   *  shape — "" / undefined = absent (no format change, no migration) |
   *  "masked" (the spelled level the phone's save writes under the A4
   *  flip) | "partial" | "full" (NormalizeVisibility coerces junk). The
   *  READ default is the SERVICE's call (§139 A4: absent reads FULL on
   *  mobile); the store never rewrites bytes. */
  visibility?: string;
}

/**
 * A partial item update; absent properties keep the current value (Go's nil
 * pointers). `categoryId` follows Go's `*string` JSON semantics exactly:
 * absent or null = keep (JSON null unmarshals to a nil pointer), "" = clear.
 * `shared: false` is meaningful and REMOVES the omitempty key from the file
 * (Go: Shared=false marshals absent) — assign `false`, never `undefined`,
 * to clear it.
 */
export interface ItemPatch {
  name?: string;
  /** Icon (§88): "" clears (the omitempty key drops from the file). */
  icon?: string;
  /** IconName (§135): "" clears — the icon twin. */
  iconName?: string;
  key?: string;
  value?: string;
  note?: string;
  categoryId?: string | null;
  tags?: string[];
  isSecret?: boolean;
  shared?: boolean;
  pinned?: boolean;
  /** Custom fields (desktop v1.17.0 §59): present = replace the whole
   *  list ([] = clear — cleanFields([]) yields the absent key), absent /
   *  undefined = keep — the JSON present/absent convention, mirroring
   *  Go's `Fields *[]CustomField`. */
  fields?: CustomField[];
  /** Visibility (§59): present = set ("" clears back to masked), absent /
   *  undefined = keep — the icon ""-clears precedent. */
  visibility?: string;
}

/**
 * The create-group input. `isSecret` applies to document groups only
 * (v1.5.0 §40): absent ⇒ true (a pasted credentials document is a secret
 * until the user says otherwise — never under-mask).
 */
export interface NewGroup {
  name?: string;
  /** Icon (§88): one emoji; "" = none. */
  icon?: string;
  /** IconName (§135): a curated lucide name, stored verbatim; "" = none. */
  iconName?: string;
  categoryId?: string | null;
  tags?: string[];
  pinned?: boolean;
  itemIds?: string[];
  isSecret?: boolean;
}

/** A partial group update (Go's nil pointers = keep). `isSecret` applies to
 *  document groups only. */
export interface GroupPatch {
  name?: string;
  /** Icon (§88): "" clears (the omitempty key drops from the file). */
  icon?: string;
  /** IconName (§135): "" clears — the icon twin. */
  iconName?: string;
  categoryId?: string | null;
  tags?: string[];
  pinned?: boolean;
  isSecret?: boolean;
}

/**
 * The partial settings update (§5.9). `managerBoundsSet` mirrors Go's bare
 * bool: the service layer sets it when the payload carries a bounds object
 * (service.go:890); set + a null/undefined `managerBounds` clears the stored
 * bounds. `managerBoundsNil` is dead in the Go store at v1.16.0 (declared,
 * never read) and is kept for struct parity.
 */
export interface SettingsPatch {
  shortcut?: string;
  startWithWindows?: boolean;
  solidMode?: boolean;
  glassIntensity?: number;
  showLast4?: boolean;
  managerBounds?: ManagerBounds | null;
  managerBoundsSet?: boolean;
  managerBoundsNil?: boolean;
}

/** The payload of the copy action (§5.2). */
export interface CopyResult {
  text: string;
  lineCount: number;
  containsSecret: boolean;
}

/** The "Added 12, updated 3, skipped 2" report (§5.8A). */
export interface ImportSummary {
  added: number;
  updated: number;
  skipped: number;
}

/** A named duplicate (names only — never values). */
export interface ImportConflict {
  fileIndex: number;
  fileName: string;
  kind: EntryKind;
  name: string;
  existingName: string;
  /** "name" | "key" */
  reason: string;
}

/** The conflict report before applying a file import. */
export interface FilesPreview {
  conflicts: ImportConflict[];
  parsedCount: number;
}

/**
 * Counts an incoming full backup (no values). `fragment` is set (UI-audit
 * round 1 Phase 4) when the file is a clavis-fragment — a partial export
 * that merges; a full backup leaves it absent (Go's nil pointer ⇔ omitted).
 */
export interface BackupPreview {
  valid: boolean;
  error?: string;
  items: number;
  groups: number;
  cats: number;
  fragment?: FragmentScope;
}

/** One file picked for import. */
export interface ImportedFile {
  name: string;
  content: string;
}

/** A per-file override of the default conflict choice. */
export interface PerFileResolution {
  fileIndex: number;
  /** "reuse" | "keepBoth" */
  choice: string;
}

/** The dialog result (§5.8 duplicate handling). */
export interface ImportResolution {
  /** "reuse" | "keepBoth" */
  choice: string;
  applyAll: boolean;
  perFile: PerFileResolution[];
}

/** A group member with its resolved dotenv key (store.go:1822). */
export interface Member {
  item: Item;
  key: string;
}

/* ───────────────────────────── result unions ───────────────────────────── */

export type OpenResult = { readonly ok: true; readonly store: Store } | { readonly ok: false; readonly error: string };
export type ItemResult = { readonly ok: true; readonly item: Item } | { readonly ok: false; readonly error: string };
export type GroupResult = { readonly ok: true; readonly group: Group } | { readonly ok: false; readonly error: string };
export type CategoryResult = { readonly ok: true; readonly category: Category } | { readonly ok: false; readonly error: string };
export type TokenResult = { readonly ok: true; readonly token: string } | { readonly ok: false; readonly error: string };
export type ValueResult = { readonly ok: true; readonly value: string } | { readonly ok: false; readonly error: string };
/** ItemValueFields (desktop v1.17.0 §59): the editor's single on-demand
 *  read — the item's value AND its custom fields (their values are
 *  secret-class in the state snapshot, so the once-per-mount fetch carries
 *  both payloads in one round trip; the caller gets its own array). */
export type ValueFieldsResult =
  | { readonly ok: true; readonly value: string; readonly fields: CustomField[] }
  | { readonly ok: false; readonly error: string };
export type DocumentResult = { readonly ok: true; readonly document: string } | { readonly ok: false; readonly error: string };
export type MembersResult = { readonly ok: true; readonly members: Member[] } | { readonly ok: false; readonly error: string };
export type CopyResultUnion = { readonly ok: true; readonly copy: CopyResult } | { readonly ok: false; readonly error: string };
export type GroupCopyTextResult =
  | { readonly ok: true; readonly text: string; readonly containsSecret: boolean }
  | { readonly ok: false; readonly error: string };
/** Go's `(VaultData, bool)` from parseVault: the zero value is discarded. */
export type ParseVaultResult = { readonly ok: true; readonly data: VaultData } | { readonly ok: false };
export type OkResult = { readonly ok: true } | { readonly ok: false; readonly error: string };

/* ─────────────────────────── errors (store.go:33–54) ───────────────────── */

/**
 * notFound builds the generic missing-entry message (no values in it). IDs
 * are internal UUIDs; safe to surface, but keep messages value-free.
 * Exported because import.go/fragment.go's export paths share it (Go keeps
 * it package-private; the sharedValueKey precedent in shared.ts).
 */
export function notFound(what: string, id: string): string {
  return `${what} ${shortID(id)} not found`;
}

/** shortID (store.go:46): first 8 characters + "…". Go slices bytes; ids are
 *  UUIDs (ASCII) in practice, so the code-unit slice is identical — an
 *  astral id would cut at a different boundary, which cannot occur for
 *  store-generated ids. */
function shortID(id: string): string {
  if (id.length > 8) {
    return id.slice(0, 8) + "…";
  }
  return id;
}

/* ─────────────────────────── backup kinds (store.go:193) ───────────────── */

/** backupKind (store.go:193). Exported for the parity tests (Go keeps the
 *  constants package-private; fragment_test.go asserts kindPreImport).
 *  §126 W4 (v0.28.0): kindManual joins the set — the owner's "manual backup
 *  option" (the desktop twin's §71 W4, kindManual at store.go:220), written
 *  ONLY by BackupNow (the user's explicit verb); retention keeps the newest
 *  ManualKeep of these beside the newest DailyKeep of dailies (DailyKeep +
 *  ManualKeep = the 30 cap). */
export type BackupKind = "daily" | "pre-migration" | "pre-import" | "pre-restore" | "manual";
export const kindDaily: BackupKind = "daily";
export const kindPreMigration: BackupKind = "pre-migration";
export const kindPreImport: BackupKind = "pre-import";
export const kindPreRestore: BackupKind = "pre-restore";
export const kindManual: BackupKind = "manual";

/**
 * maxUndoRecords caps the undo ring: every soft delete keeps a full item
 * snapshot (value included) in RAM, so the ring must not grow forever.
 * The UI only ever offers undo for the most recent delete. Exported for the
 * parity tests (Go keeps it package-private).
 */
export const maxUndoRecords = 50;

/** One recorded group membership of a soft-deleted item (store.go:181). */
interface Membership {
  groupId: string;
  index: number;
}

/** One undo ring record (store.go:186): a full snapshot of the deleted
 *  entry (value included — RAM only, never serialized to the UI beyond the
 *  opaque token) plus, for items, where it sat in each live group.
 *  UX Round 15 (§157, the desktop's j.png delete rule mirror): the
 *  CATEGORY branch — the deleted folder's own snapshot plus the collateral
 *  the delete moved (the re-parented children, the unfiled entries), so the
 *  folder delete restores exactly on UndoDelete (the desktop's Go round
 *  extended its ring the same way). */
interface UndoRecord {
  kind: EntryKind;
  item?: Item;
  group?: Group;
  memberships: Membership[];
  /** The category branch: the deleted folder's own snapshot. */
  category?: Category;
  /** The subfolders that were re-parented up (undo re-files them under the
   *  restored folder). */
  catChildIDs?: string[];
  /** The items/groups that were unfiled (undo re-files them). */
  catEntries?: CatEntryMove[];
}

/** One unfiled entry of a deleted category (its kind + id, so undo can
 *  re-file it). UX Round 15. */
interface CatEntryMove {
  kind: EntryKind;
  id: string;
}

/* ─────────────────────────────── the Store ─────────────────────────────── */

/**
 * Store is the single-writer data store (store.go:207). Go's sync.Mutex is a
 * no-op in JS's single thread (see the module header); the `*Locked` names
 * are kept for the Go call sites they mirror.
 */
export class Store {
  /** The folder that holds clavis-data.json (State.dataDir). */
  readonly dir: string;
  readonly appVersion: string;
  /** The filesystem seam. Public: tombstones.go's save/load write
   *  deletions.json through it. */
  readonly port: PersistPort;
  /** The injectable clock (tests control it via SetClock; store.go:320). */
  now: () => Date;
  /** The id generator (store.go:266: NewUUID). Public: import.go's
   *  create-during-import closures call s.newID (internal-by-convention —
   *  the Go package's package-private surface). */
  readonly newID: () => string;
  /** The live vault. Public: the Go package's sibling files (tombstones,
   *  import, fragment, shared) read and mutate it under the same lock. */
  data: VaultData;
  readOnly = false;
  readOnlyReason: string | null = null;
  recoveredNotice: string | null = null;
  /** Deletion tombstones (tombstones.go) — entry id → ISO timestamp. */
  tombs: Record<string, string> = {};
  /** The undo ring (RAM only, capped at maxUndoRecords). Public: the parity
   *  tests inspect its size, exactly like store_test.go:789. */
  readonly undoRing = new Map<string, UndoRecord>();
  /** FIFO of live undo tokens, oldest first (store.go:219). */
  undoOrder: string[] = [];
  /**
   * The snapshot generation counter (store.go:235): bumps on every path that
   * can change what State() returns (persisted writes via writeAtomicLocked,
   * notice clears, reopens); pure reads never bump it. The service memoizes
   * its serialized state map on it.
   */
  version = 0;
  /** §178 P0-A: the backups-listing cache. listBackups() size-probes
   *  EVERY backup file through the port — and on the sealed port a read
   *  is a full AES-GCM envelope open of a whole-vault copy, so an
   *  uncached listing made every State() read (every dispatch response,
   *  every model build) cost N full decrypts — the v0.46.2 device's
   *  "still delayed and lagging" core, invisible on the mem port.
   *  The store is the ONLY writer of backups/ (the vault folder is
   *  app-private); every write/removal funnels through the four locked
   *  sites that null this cache, so a cached entry can never be stale. */
  private backupsListCache: BackupInfo[] | null = null;

  constructor(dir: string, appVersion: string, port: PersistPort) {
    this.dir = dir;
    this.appVersion = appVersion;
    this.port = port;
    this.now = () => new Date();
    this.newID = NewUUID;
    this.data = {
      schemaVersion: 0,
      appVersion: "",
      encryption: { enabled: false },
      settings: {
        shortcut: "",
        startWithWindows: false,
        solidMode: false,
        glassIntensity: 0,
        showLast4: false,
        managerBounds: null,
      },
      categories: [],
      items: [],
      groups: [],
    };
  }

  /** SetClock is used by tests to control time (store.go:320). */
  SetClock(now: () => Date): void {
    this.now = now;
  }

  /** Close releases the data-folder lock in Go (store.go:292). No lock
   *  exists here (deviation 4-D5), so this is a semantic no-op — kept for
   *  API parity: the test fixtures call it between re-opens exactly like
   *  the Go fixture does. Production code never calls it. */
  Close(): void {
    /* no-op by design (4-D5: no lock file; the OS app model is
       single-instance) */
  }

  /* ── paths (store.go:247–250) ── */

  private dataFile(): string {
    return joinPath(this.dir, "clavis-data.json");
  }
  private backupsDir(): string {
    return joinPath(this.dir, "backups");
  }
  private backupIndex(): string {
    return joinPath(this.dir, "backups", "index.json");
  }

  /* ── open (store.go:256–362) ── */

  /**
   * initLocked (store.go:323): the load path. The tombstone log is loaded
   * before anything else so every path below (fresh, parse, recovery,
   * migration) can apply it. Go's os.MkdirAll(backupsDir) at open
   * ("cannot create data folder") is subsumed by the port's write contract
   * (write creates parent directories), and Go's errors.Is(err,
   * os.ErrNotExist) fresh-file probe becomes a data-dir listing check: the
   * port has no exists()/stat() method, and listBackups returns [] when the
   * directory (or file) is missing.
   */
  /** initLocked (store.go:323) — internal-by-convention: `New` (module
   *  level, like Go's package function) calls it. See the header doc. */
  initLocked(): string | null {
    this.tombs = loadTombsLocked(this);
    let names: string[];
    try {
      names = this.port.listBackups(this.dir);
    } catch (e) {
      // An unreadable data dir means an unreadable data file (Go:
      // "cannot read data file: %w", store.go:333).
      return `cannot read data file: ${errMsg(e)}`;
    }
    if (!names.includes("clavis-data.json")) {
      this.data = StarterVault(this.appVersion, this.newID, this.now());
      return this.writeAtomicLocked();
    }
    let raw: Uint8Array;
    try {
      raw = this.port.read(this.dataFile());
    } catch (e) {
      return `cannot read data file: ${errMsg(e)}`;
    }
    const parsed = this.parseVault(decodeBytes(raw));
    if (!parsed.ok) {
      const rerr = this.recoverFromBackupLocked(raw);
      if (rerr !== null) {
        return rerr;
      }
      return this.finishLoadLocked();
    }
    this.data = parsed.data;
    if (parsed.data.schemaVersion > CurrentSchemaVersion) {
      // Never touch a newer file. Run read-only.
      this.readOnly = true;
      this.readOnlyReason = NewerVersionMessage;
      return null;
    }
    if (parsed.data.schemaVersion < CurrentSchemaVersion) {
      const berr = this.backupLocked(kindPreMigration);
      if (berr !== null) {
        return berr;
      }
      this.data.schemaVersion = CurrentSchemaVersion;
      this.data.appVersion = this.appVersion;
      // (v1 is the only version today; migration steps would go here.)
      const werr = this.writeAtomicLocked();
      if (werr !== null) {
        return werr;
      }
    }
    return this.finishLoadLocked();
  }

  /**
   * finishLoadLocked (store.go:368): the shared tail of every load path
   * (v1.4.1) — re-apply deletion tombstones (anything a stale copy or an
   * old backup resurrected goes back to the Trash, with a banner), then the
   * usual 30-day trash purge.
   */
  private finishLoadLocked(): string | null {
    const n = applyTombsLocked(this);
    if (n > 0) {
      let notice = tombstoneNotice(n);
      if (this.recoveredNotice !== null) {
        notice = this.recoveredNotice + " " + notice;
      }
      this.recoveredNotice = notice;
      const werr = this.writeAtomicLocked();
      if (werr !== null) {
        return werr;
      }
    }
    return this.purgeTrashLocked();
  }

  /** parseVault mirrors the reference JSON.parse + normalizeVault pair
   *  (store.go:383). JSON.parse accepts a few inputs Go's json.Unmarshal
   *  rejects (e.g. the number 1e999, which overflows Go's float64) — a
   *  hand-edited-file-only divergence; every shape normalize.ts handles
   *  agrees with the Go normalize. */
  parseVault(text: string): ParseVaultResult {
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      return { ok: false };
    }
    const [data, ok] = NormalizeVault(parsed, this.appVersion, NowISO(this.now()), this.newID);
    if (!ok) {
      return { ok: false };
    }
    return { ok: true, data };
  }

  /**
   * recoverFromBackupLocked restores the newest valid backup (§4.4,
   * store.go:392). The damaged bytes are kept VERBATIM as
   * clavis-data.broken-<stamp> — the RAW bytes are carried through, exactly
   * like Go's `string(text)` (a Go string preserves arbitrary bytes; a JS
   * string cannot, so the raw Uint8Array travels instead).
   */
  private recoverFromBackupLocked(brokenBytes: Uint8Array): string | null {
    let stamp = tsName(this.now());
    stamp = stamp.slice("clavis-data-".length); // strings.TrimPrefix
    const brokenName = "clavis-data.broken-" + stamp;
    try {
      this.port.write(joinPath(this.dir, brokenName), brokenBytes);
    } catch {
      /* Go: `_ = os.WriteFile(...)` — best-effort keep of the damaged bytes */
    }

    const backups = this.listBackups(); // newest last → walk backwards
    for (let i = backups.length - 1; i >= 0; i--) {
      const b = backups[i]!;
      let text: string;
      try {
        text = decodeBytes(this.port.read(joinPath(this.backupsDir(), b.name)));
      } catch {
        continue;
      }
      const parsed = this.parseVault(text);
      if (parsed.ok) {
        this.data = parsed.data;
        this.recoveredNotice =
          "The data file was damaged, so Clavis restored your latest automatic backup. The damaged file was kept as " +
          brokenName +
          ".";
        return this.writeAtomicLocked();
      }
    }
    this.data = StarterVault(this.appVersion, this.newID, this.now());
    this.recoveredNotice =
      "The data file was damaged and no valid backup was found, so Clavis started fresh. The damaged file was kept as " +
      brokenName +
      ".";
    return this.writeAtomicLocked();
  }

  /**
   * sweepTmpFilesLocked (store.go:307): removes leftover atomic-write temp
   * files. Safe only in a single-writer world: any clavis-data.json.tmp-* /
   * deletions.json.tmp-* that exists belongs to a dead writer (4-D5: the
   * lock that proved this on desktop is replaced by the single-instance OS
   * app model).
   */
  /** sweepTmpFilesLocked (store.go:307) — internal-by-convention (called by
   *  the module-level `New`). */
  sweepTmpFilesLocked(): void {
    let entries: string[];
    try {
      entries = this.port.listBackups(this.dir);
    } catch {
      return;
    }
    for (const n of entries) {
      if (n.startsWith("clavis-data.json.tmp") || n.startsWith("deletions.json.tmp")) {
        try {
          this.port.remove(joinPath(this.dir, n));
        } catch {
          /* best-effort sweep (Go: `_ = os.Remove(...)`) */
        }
      }
    }
  }

  /**
   * §176 P0-1 — the interaction-first write queue. When the APP enables
   * deferral (EnableDeferredWrites — the app injects a scheduler that runs
   * the disk work AFTER the running interaction/animation commits, with a
   * bounded backstop), every RUNTIME persist (a star tap, a copy, a save)
   * mutates the in-memory state and bumps `version` synchronously (the UI
   * is instantly correct; GetState/stateMap serve the mutation) while the
   * marshal+seal+write+rename unit rides this queue, COALESCED per key
   * (units with the same key write the LATEST state, so a fresh unit
   * supersedes a queued one — N rapid mutations land as one write with
   * byte-identical final content). Boot-time writes (inside New) run
   * synchronously as ever — deferral is enabled only after the store
   * opens clean. The durability seam is FlushPendingWrites(): the app
   * calls it at every exit it already owns (session dispose, the
   * background drop, the vault switch) and backupLocked calls it before
   * READING the disk (a backup must capture the flushed state, never a
   * stale file). A flush failure retries once; a second failure flips the
   * store read-only with the write's error as the reason (the boot
   * philosophy — "Never touch a newer file. Run read-only." — applied to
   * a dying disk). Default (no EnableDeferredWrites): the queue never
   * engages and every write is synchronous, exactly as before this
   * round — the node-pure suites and the desktop-parity paths are
   * unchanged by construction.
   */
  private deferSchedule: ((fn: () => void) => void) | null = null;
  private flushQueue: Array<{ readonly key: string; readonly run: () => string | null }> = [];
  private flushTaskScheduled = false;
  private flushing = false;

  /** §176: turn the interaction-first queue on (the app's openStoreWith,
   * AFTER New() returns — boot writes stay synchronous). */
  EnableDeferredWrites(schedule: (fn: () => void) => void): void {
    this.deferSchedule = schedule;
  }

  /** §176: run any queued disk work NOW — the durability seam (dispose,
   * background, vault switch; backupLocked reaches it before reads). */
  FlushPendingWrites(): void {
    this.drainFlushQueueLocked();
  }

  /** Enqueue one unit, coalescing on the key. The caller already bumped
   * `version`. The scheduled task drains; a manual FlushPendingWrites
   * drains too (both are safe — idempotent + reentrancy-guarded). */
  private enqueueFlushLocked(key: string, run: () => string | null): string | null {
    this.flushQueue = this.flushQueue.filter((e) => e.key !== key);
    this.flushQueue.push({ key, run });
    if (!this.flushTaskScheduled) {
      this.flushTaskScheduled = true;
      this.deferSchedule!(() => {
        this.flushTaskScheduled = false;
        this.drainFlushQueueLocked();
      });
    }
    return null;
  }

  /** Drain the queue: run each unit, retry once on failure, and on a
   * second failure go read-only with the error as the reason (the disk is
   * failing; refusing further mutation attempts is the honest posture).
   * Reentrant calls (a unit's own backupLocked → FlushPendingWrites) are
   * no-ops — the running drain owns the queue, FIFO order preserved. */
  private drainFlushQueueLocked(): void {
    if (this.flushing) {
      return;
    }
    this.flushing = true;
    try {
      while (this.flushQueue.length > 0) {
        const entry = this.flushQueue.shift()!;
        let err = entry.run();
        if (err !== null) {
          err = entry.run(); // one retry (transient I/O)
          if (err !== null) {
            this.readOnly = true;
            this.readOnlyReason = err;
            this.flushQueue = [];
            break;
          }
        }
      }
    } finally {
      this.flushing = false;
    }
  }

  /**
   * writeDataNowLocked (§176): the data-file write WITHOUT the version
   * bump — the unit the queue carries. The bump happens synchronously in
   * the verbs (writeAtomicLocked/saveLocked), so the deferred unit never
   * double-bumps.
   */
  private writeDataNowLocked(): string | null {
    const jsonBytes = encodeBytes(marshalVault(this.data));
    const tmp = this.port.tmpPath(this.dataFile());
    try {
      this.port.write(tmp, jsonBytes);
    } catch (e) {
      try {
        this.port.remove(tmp); // Go: os.Remove(tmp) after a failed write
      } catch {
        /* best-effort cleanup */
      }
      return `cannot write temp file: ${errMsg(e)}`;
    }
    try {
      this.port.rename(tmp, this.dataFile());
    } catch (e) {
      try {
        this.port.remove(tmp);
      } catch {
        /* best-effort cleanup */
      }
      return `cannot replace data file: ${errMsg(e)}`;
    }
    return null;
  }

  /**
   * writeAtomicLocked (store.go:425): writes tmp, then renames over the real
   * file. Go's open/write/fsync/close stages collapse into the port's write
   * (its "cannot open/write/flush temp file" messages collapse with them —
   * "cannot write temp file" is the surviving pinned string); the tmp NAME
   * is the port's (tmpPath). Bumps the version first, like Go.
   *
   * §176 P0-1: in deferred mode the bump stays synchronous and the disk
   * work rides the queue (boot-time callers run before the app enables
   * deferral, so their writes stay synchronous exactly as before); in the
   * default mode the behavior is byte-identical to v0.46.1.
   */
  writeAtomicLocked(): string | null {
    this.version++; // the in-memory snapshot changes on every write path
    if (this.deferSchedule === null) {
      return this.writeDataNowLocked();
    }
    return this.enqueueFlushLocked("data-write", () => this.writeDataNowLocked());
  }

  /** ReadVaultBytes returns the current data as it would be written (backup
   *  export, store.go:474). Go returns ([]byte, error); the marshal cannot
   *  fail on VaultData shapes in TS, so the error arm is gone. */
  ReadVaultBytes(): string {
    return marshalVault(this.data);
  }

  /* ── backups (store.go:481–625) ── */

  private readBackupIndexLocked(): Record<string, string> {
    let raw: Uint8Array;
    try {
      raw = this.port.read(this.backupIndex());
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
    // Go unmarshals into map[string]string: any non-string value fails the
    // whole file → empty map (store.go:492).
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof v !== "string") {
        return {};
      }
      out[k] = v;
    }
    return out;
  }

  private writeBackupIndexLocked(index: Record<string, string>): string | null {
    // Go: json.MarshalIndent — HTML-escaped marshal with map keys in sorted
    // order (Go sorts map keys when marshaling); marshalIndentHTML below is
    // that behavior, unlike the vault's SetEscapeHTML(false) marshalJSON.
    const jsonBytes = encodeBytes(marshalIndentHTML(sortRecordKeys(index)));
    /* §178 P0-A (conservative): an index write always rides a listing
     * change (a backup write or a retention removal beside it) — null
     * the cache from this side too, so no path can serve a stale list. */
    this.backupsListCache = null;
    try {
      this.port.write(this.backupIndex(), jsonBytes);
    } catch (e) {
      return errMsg(e);
    }
    return null;
  }

  /**
   * backupLocked (store.go:509): copies the CURRENT on-disk data file into
   * backups/ with the spec'd name. Must be called BEFORE modifying data.
   * Same-second name collisions bump the timestamp by 1s.
   * §126 W4 (v0.28.0): the manual kind writes the suffixed name
   * (tsNameManual); every other kind keeps today's exact shape. The
   * collision bump parses with manualNameRe so the "-manual" suffix
   * survives the bump (the desktop twin's store.go:549).
   *
   * M1 (the Markdown import): public — Go's package-private helper, made
   * reachable for the folder-import engine (folderimport.ts), which needs a
   * pre-import backup WITHOUT the write that saveLocked adds (the desktop's
   * §213 one-backup-one-save rule); the saveLocked/findCategoryLocked
   * precedent (the *Locked surface mirrors the Go package it was).
   */
  backupLocked(kind: BackupKind): string | null {
    /* §176 P0-1: a backup copies the CURRENT ON-DISK data file — with the
     * interaction-first queue, the on-disk file may be one flush behind
     * the in-memory state, so the disk work is flushed FIRST (during a
     * running drain this is the reentrancy no-op: the unit's own write
     * lands after its backup, exactly the pre-§176 order). */
    this.FlushPendingWrites();
    const index = this.readBackupIndexLocked();
    let name = tsName(this.now());
    if (kind === kindManual) {
      name = tsNameManual(this.now());
    }
    while (Object.hasOwn(index, name) && index[name] !== "") {
      const m = manualNameRe.exec(name);
      if (m === null) {
        break;
      }
      const t = parseBackupStamp(`${m[1]}-${m[2]}`);
      if (t === null) {
        break;
      }
      name =
        kind === kindManual
          ? tsNameManual(new Date(t.getTime() + 1000))
          : tsName(new Date(t.getTime() + 1000));
    }
    let text: Uint8Array;
    try {
      text = this.port.read(this.dataFile());
    } catch {
      return null; // nothing to back up yet (e.g. first write)
    }
    try {
      this.port.write(joinPath(this.backupsDir(), name), text);
    } catch {
      return null; // backing up is best-effort
    }
    /* §178 P0-A: a backup file landed — the listing cache is stale. */
    this.backupsListCache = null;
    index[name] = kind;
    return this.applyRetentionLocked(index);
  }

  /** applyRetentionLocked (store.go:534): newest DailyKeep dailies + newest
   *  ManualKeep manual (§126 W4, v0.28.0 — the owner's "up to 30 backups" =
   *  10 daily + 20 manual) + every pre-* backup newer than PreKeepDays days
   *  (the pre-* rule untouched, the desktop twin's store.go:582); unknown
   *  names are never deleted. */
  private applyRetentionLocked(index: Record<string, string>): string | null {
    const names = Object.keys(index);
    sortStrings(names);

    const keep = new Set<string>();
    const daily: string[] = [];
    const manual: string[] = [];
    const pre: string[] = [];
    for (const n of names) {
      if (index[n] === kindDaily) {
        daily.push(n);
      } else if (index[n] === kindManual) {
        manual.push(n);
      } else {
        pre.push(n);
      }
    }
    for (const n of daily.slice(Math.max(0, daily.length - DailyKeep))) {
      keep.add(n);
    }
    // §126 W4: the manual slice keeps its own newest ManualKeep (the 30 cap).
    for (const n of manual.slice(Math.max(0, manual.length - ManualKeep))) {
      keep.add(n);
    }
    const cutoff = addDays(this.now(), -PreKeepDays);
    for (const n of pre) {
      const m = manualNameRe.exec(n);
      if (m === null) {
        keep.add(n); // unknown name → never delete
        continue;
      }
      const t = parseBackupStamp(`${m[1]}-${m[2]}`);
      if (t !== null && !(t.getTime() < cutoff.getTime())) {
        keep.add(n);
      }
    }
    for (const n of names) {
      if (!keep.has(n)) {
        try {
          this.port.remove(joinPath(this.backupsDir(), n));
        } catch {
          /* best-effort (Go ignores os.Remove's error here, store.go:568) */
        }
        delete index[n];
      }
    }
    return this.writeBackupIndexLocked(index);
  }

  /** ListBackups returns the backup files, oldest first (store.go:590). */
  ListBackups(): BackupInfo[] {
    return this.listBackups();
  }

  /**
   * BackupNow — §126 W4 (v0.28.0, the owner's "manual backup option"; the
   * desktop twin's BackupNow, store.go:667 — §71 W4, v1.28.0): the explicit,
   * user-triggered verb. Writes a `manual` kind backup of the CURRENT
   * on-disk data file through the same backupLocked path (the same-second
   * collision bump, the same index, the same retention), WITHOUT touching
   * this.data — the vault itself does not change, so no writeAtomic and no
   * vault write are needed; the backups listing is derived from the
   * folder, and the response carries the fresh list so the UI re-renders.
   * Read-only refuses (the store's blanket rule). The returned list rides
   * the service's done() state; the memoized state must not serve a stale
   * list after the new file lands, so the generation counter bumps exactly
   * like every other State()-visible change (the ClearRecoveredNotice
   * precedent: an in-memory-visible change without a vault write).
   */
  BackupNow(): { ok: true; backups: BackupInfo[] } | { ok: false; error: string } {
    const werr = this.assertWritable();
    if (werr !== null) {
      return { ok: false, error: werr };
    }
    const berr = this.backupLocked(kindManual);
    if (berr !== null) {
      return { ok: false, error: berr };
    }
    this.version++;
    return { ok: true, backups: this.listBackups() };
  }

  /** listBackups (store.go:597). Go sizes each file with os.Stat; the port
   *  has no stat, so the size comes from reading the file (the service
   *  memoizes State() on the store version, so this runs per write, not per
   *  read — an acceptable cost that keeps the port at ARCH §4's six
   *  methods). */
  private listBackups(): BackupInfo[] {
    /* §178 P0-A: serve the cached listing between backups-dir changes
     * (the invalidation sites null the cache; the store is the only
     * writer). The per-file size probe below is where the sealed port
     * decrypts — it must run once per CHANGE, not once per read. */
    if (this.backupsListCache !== null) {
      return this.backupsListCache;
    }
    let entries: string[];
    try {
      entries = this.port.listBackups(this.backupsDir());
    } catch {
      return [];
    }
    const names: string[] = [];
    for (const n of entries) {
      if (n.startsWith("clavis-data-") && n.endsWith(".json")) {
        names.push(n);
      }
    }
    sortStrings(names);
    const out: BackupInfo[] = [];
    for (const name of names) {
      let takenAt = "";
      // §126 W4 (v0.28.0): manualNameRe parses BOTH shapes (plain +
      // "-manual") so the suffixed backups list with their real timestamps
      // (the desktop twin's store.go:701).
      const m = manualNameRe.exec(name);
      if (m !== null) {
        const t = parseBackupStamp(`${m[1]}-${m[2]}`);
        if (t !== null) {
          takenAt = NowISO(t);
        }
      }
      let size = 0;
      try {
        size = this.port.read(joinPath(this.backupsDir(), name)).length;
      } catch {
        size = 0; // Go: a failed os.Stat leaves SizeBytes 0
      }
      out.push({ name, takenAt, sizeBytes: size });
    }
    /* §178 P0-A: the computed listing caches — the next State() read
     * (and the dispatch response's stateMap) serves from memory. */
    this.backupsListCache = out;
    return out;
  }

  /* ── trash purge (store.go:627) ── */

  /**
   * purgeTrashLocked removes entries deleted more than 30 days ago (§4.4).
   * v1.6.0 (DECISIONS.md §46): every auto-purged entry gets a tombstone, so
   * the purge is final — an old backup or import can never bring it back
   * live. (Go's comment says the timestamp is the entry's own deletedAt, but
   * the code stamps NowISO(now) — now is always NEWER than a deletedAt that
   * aged past the cutoff, so the stated invariant, "a tombstone added here
   * can never be older than the delete itself", holds; code wins over the
   * comment, desktop precedent. Entries deleted by pre-1.4.1 versions (no
   * tombstone of their own) become final at this moment — the one-time
   * retroactive healing for the reported bug.)
   */
  private purgeTrashLocked(): string | null {
    if (this.readOnly) {
      return null;
    }
    const cutoff = addDays(this.now(), -TrashDays);
    const deadItems = new Set<string>();
    const deadGroups = new Set<string>();
    for (const it of this.data.items) {
      if (it.deletedAt !== null && parseISO(it.deletedAt).getTime() < cutoff.getTime()) {
        deadItems.add(it.id);
      }
    }
    for (const g of this.data.groups) {
      if (g.deletedAt !== null && parseISO(g.deletedAt).getTime() < cutoff.getTime()) {
        deadGroups.add(g.id);
      }
    }
    if (deadItems.size === 0 && deadGroups.size === 0) {
      return null;
    }
    const nowISO = NowISO(this.now());
    const purgedIDs: string[] = [];
    for (const id of deadItems) {
      purgedIDs.push(id);
    }
    for (const id of deadGroups) {
      purgedIDs.push(id);
    }
    this.addTombsLocked(purgedIDs, nowISO);
    this.data.items = this.data.items.filter((it) => !deadItems.has(it.id));
    this.data.groups = this.data.groups.filter((g) => !deadGroups.has(g.id));
    for (const g of this.data.groups) {
      g.itemIds = g.itemIds.filter((id) => !deadItems.has(id));
    }
    return this.writeAtomicLocked();
  }

  /* ── the save path (store.go:698–733) ── */

  /**
   * saveDiskNowLocked (§176): saveLocked's disk unit — the daily-backup
   * check (and copy) then the atomic write, WITHOUT the version bump (the
   * verb bumped it synchronously). Message-or-null.
   */
  private saveDiskNowLocked(kind: BackupKind): string | null {
    if (kind === kindDaily) {
      const index = this.readBackupIndexLocked();
      const today = tsName(this.now()).slice(0, 20); // "clavis-data-YYYYMMDD" (the day prefix)
      let hasToday = false;
      for (const n of Object.keys(index)) {
        if (n.startsWith(today)) {
          hasToday = true;
          break;
        }
      }
      if (!hasToday) {
        const berr = this.backupLocked(kindDaily);
        if (berr !== null) {
          return berr;
        }
      }
    } else {
      const berr = this.backupLocked(kind);
      if (berr !== null) {
        return berr;
      }
    }
    return this.writeDataNowLocked();
  }

  /**
   * saveLocked (store.go:700): the standard save path — daily backup on the
   * first change of the day, then the atomic write. Message-or-null (the
   * SharedMergeStore contract in shared.ts).
   *
   * §176 P0-1: the version bumps SYNCHRONOUSLY (the verb's in-memory
   * mutation is immediately State()-visible — GetState/stateMap serve
   * it before the disk lands), and the disk unit rides the interaction-
   * first queue when the app enabled it, coalesced on the daily key
   * (rapid mutations → one write, latest bytes). Default mode: the exact
   * v0.46.1 behavior, byte for byte.
   */
  saveLocked(kind: BackupKind): string | null {
    if (this.readOnly) {
      return NewerVersionMessage; // Go: ErrReadOnly
    }
    this.version++; // §176: synchronous — deferred flushes never double-bump
    if (this.deferSchedule !== null) {
      return this.enqueueFlushLocked("save-daily", () => this.saveDiskNowLocked(kind));
    }
    return this.saveDiskNowLocked(kind);
  }

  /** assertWritable (store.go:725): the read-only refusal, message or null. */
  assertWritable(): string | null {
    if (this.readOnly) {
      if (this.readOnlyReason !== null) {
        return this.readOnlyReason;
      }
      return NewerVersionMessage; // Go: ErrReadOnly
    }
    return null;
  }

  /* ── reads (store.go:735–793) ── */

  /**
   * State returns the full snapshot for the frontend (store.go:736). Go
   * returns the struct by value — a SHALLOW copy whose slices share backing
   * arrays with the store; the TS snapshot shares the live references the
   * same way (the service redacts + memoizes on the version before anything
   * crosses the boundary, and the redaction layer builds fresh objects).
   */
  State(): State {
    return {
      data: this.data,
      backups: this.listBackups(),
      readOnly: this.readOnly,
      readOnlyReason: this.readOnlyReason,
      recoveredNotice: this.recoveredNotice,
      dataDir: this.dir,
      appVersion: this.appVersion,
    };
  }

  /**
   * ItemValue returns the value of a live item (store.go:754). The UI state
   * snapshot is redacted (values stripped); the edit form fetches exactly
   * one value through this on demand.
   */
  ItemValue(id: string): ValueResult {
    const item = this.findItem(id);
    if (item === undefined || item.deletedAt !== null) {
      return { ok: false, error: notFound("Item", id) };
    }
    return { ok: true, value: item.value };
  }

  /**
   * ItemValueFields is the editor's single on-demand read (desktop v1.17.0
   * §59, store.go's ItemValueFields): the item's value AND its custom
   * fields — field values are secret-class in the state snapshot (names +
   * count only), so the editor's once-per-mount fetch carries both payloads
   * in one round trip. The caller gets its OWN array (never the store's
   * backing reference).
   */
  ItemValueFields(id: string): ValueFieldsResult {
    const item = this.findItem(id);
    if (item === undefined || item.deletedAt !== null) {
      return { ok: false, error: notFound("Item", id) };
    }
    const fields = item.fields !== undefined ? item.fields.map((f) => ({ name: f.name, value: f.value })) : [];
    return { ok: true, value: item.value, fields };
  }

  /**
   * GroupDocument returns the verbatim document of a live document group
   * (store.go:767). The UI state snapshot is redacted (documents stripped,
   * like item values); the group editor fetches the document on demand.
   */
  GroupDocument(id: string): DocumentResult {
    const group = this.findGroup(id);
    if (group === undefined || group.deletedAt !== null) {
      return { ok: false, error: notFound("Group", id) };
    }
    if (!IsDocumentGroup(group)) {
      return { ok: false, error: "this group stores items, not a document" };
    }
    return { ok: true, document: group.document ?? "" };
  }

  /** ReadOnly reports the read-only guard state (store.go:784). */
  ReadOnly(): boolean {
    return this.readOnly;
  }

  /** DataDir is the folder that holds clavis-data.json (store.go:791). */
  DataDir(): string {
    return this.dir;
  }

  /* ── items (store.go:798–938) ── */

  /** CreateItem adds an item (§5.3, store.go:798). isSecret defaults per
   *  category (§4.2). No name validation — the service layer owns that. */
  CreateItem(input: NewItem): ItemResult {
    const werr = this.assertWritable();
    if (werr !== null) {
      return { ok: false, error: werr };
    }
    const categoryID = input.categoryId != null && input.categoryId !== "" ? input.categoryId : null;
    let isSecret = false;
    if (input.isSecret !== undefined) {
      isSecret = input.isSecret;
    } else if (categoryID !== null) {
      for (const c of this.data.categories) {
        if (c.id === categoryID && c.name === "Credentials") {
          isSecret = true;
          break;
        }
      }
    }
    const now = NowISO(this.now());
    const item: Item = {
      id: this.newID(),
      name: trimSpace(input.name ?? ""),
      // Icon (§88): omitempty — "" stays absent.
      icon: input.icon || undefined,
      // IconName (§135, the desktop's v1.32.0 twin): omitempty — "" stays
      // absent, verbatim in and out (the store never validates).
      iconName: input.iconName || undefined,
      key: trimSpace(input.key ?? ""),
      value: input.value ?? "",
      note: input.note ?? "",
      categoryId: categoryID,
      tags: cleanTags(input.tags ?? []),
      isSecret,
      // omitempty: false stays absent (model.ts header).
      shared: input.shared || undefined,
      // v1.17.0 §59: the additive custom fields + the per-item visibility.
      fields: cleanFields(input.fields),
      visibility: NormalizeVisibility(input.visibility ?? ""),
      pinned: input.pinned ?? false,
      useCount: 0,
      lastUsedAt: null,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    };
    this.data.items.push(item);
    const serr = this.saveLocked(kindDaily);
    return serr === null ? { ok: true, item } : { ok: false, error: serr };
  }

  /**
   * CreateItemInGroup (store.go:844, v1.5.0 §40): creates an item AND
   * appends it to a live group in ONE atomic save — the quick "Name + Value
   * + Add" form inside an open group. The only sanctioned add-an-item-to-a-
   * group path from the group view: it can never create a group as a side
   * effect, and there is no window where the item exists but is not yet a
   * member.
   */
  CreateItemInGroup(groupID: string, input: NewItem): ItemResult {
    const werr = this.assertWritable();
    if (werr !== null) {
      return { ok: false, error: werr };
    }
    const group = this.findGroup(groupID);
    if (group === undefined || group.deletedAt !== null) {
      return { ok: false, error: notFound("Group", groupID) };
    }
    if (IsDocumentGroup(group)) {
      return { ok: false, error: "this group stores a whole document and takes no items" };
    }
    const name = trimSpace(input.name ?? "");
    if (name === "") {
      return { ok: false, error: "give the item a name first" };
    }
    let categoryID: string | null;
    if (input.categoryId != null && input.categoryId !== "") {
      categoryID = input.categoryId;
    } else {
      // Default to the group's own category so a quick-added credential
      // lands where the group lives.
      categoryID = group.categoryId;
    }
    let isSecret = false;
    if (input.isSecret !== undefined) {
      isSecret = input.isSecret;
    } else if (categoryID !== null) {
      for (const c of this.data.categories) {
        if (c.id === categoryID && c.name === "Credentials") {
          isSecret = true;
          break;
        }
      }
    }
    const now = NowISO(this.now());
    const item: Item = {
      id: this.newID(),
      name,
      // Icon (§88): omitempty — "" stays absent.
      icon: input.icon || undefined,
      // IconName (§135, the desktop's v1.32.0 twin): omitempty — "" stays
      // absent, verbatim in and out (the store never validates).
      iconName: input.iconName || undefined,
      key: trimSpace(input.key ?? ""),
      value: input.value ?? "",
      note: input.note ?? "",
      categoryId: categoryID,
      tags: cleanTags(input.tags ?? []),
      isSecret,
      shared: input.shared || undefined,
      // v1.17.0 §59: the additive custom fields + the per-item visibility.
      fields: cleanFields(input.fields),
      visibility: NormalizeVisibility(input.visibility ?? ""),
      pinned: input.pinned ?? false,
      useCount: 0,
      lastUsedAt: null,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    };
    this.data.items.push(item);
    group.itemIds.push(item.id);
    group.updatedAt = now;
    const serr = this.saveLocked(kindDaily);
    return serr === null ? { ok: true, item } : { ok: false, error: serr };
  }

  /** UpdateItem edits an item in place (store.go:974). Works on trashed
   *  items too (Go never checks DeletedAt here). */
  UpdateItem(id: string, patch: ItemPatch): OkResult {
    const werr = this.assertWritable();
    if (werr !== null) {
      return { ok: false, error: werr };
    }
    const item = this.findItem(id);
    if (item === undefined) {
      return { ok: false, error: notFound("Item", id) };
    }
    applyItemPatch(item, patch);
    item.updatedAt = NowISO(this.now());
    const serr = this.saveLocked(kindDaily);
    return serr === null ? { ok: true } : { ok: false, error: serr };
  }

  /**
   * SplitItemForGroup implements §5.6 "Only for this group" (store.go:990):
   * a new copy replaces the reference in that group only. Note Go accepts a
   * deleted item/group here — only existence is checked.
   */
  SplitItemForGroup(id: string, groupID: string, patch: ItemPatch): ItemResult {
    const werr = this.assertWritable();
    if (werr !== null) {
      return { ok: false, error: werr };
    }
    const item = this.findItem(id);
    const group = this.findGroup(groupID);
    if (item === undefined) {
      return { ok: false, error: notFound("Item", id) };
    }
    if (group === undefined) {
      return { ok: false, error: notFound("Group", groupID) };
    }
    // Go's `copyItem := *item` shares the Tags slice backing array exactly
    // like this spread shares the tags reference; nothing mutates a tags
    // array in place (patches assign fresh arrays), so the sharing is safe.
    const copyItem: Item = { ...item };
    // v1.17.0 §59: the copy gets its OWN fields backing array (the Tags
    // deep-copy precedent) — patch.fields may replace the header, but a
    // keep-the-fields patch must never leave the two items aliasing one
    // slice. (Go: `copyItem.Fields = append([]CustomField{}, item.Fields...)`.)
    copyItem.fields = item.fields !== undefined ? item.fields.map((f) => ({ ...f })) : undefined;
    applyItemPatch(copyItem, patch);
    // (Go re-applies the name trim a second time at store.go:1008 — same
    // value, no behavioral difference.)
    copyItem.id = this.newID();
    copyItem.useCount = 0;
    copyItem.lastUsedAt = null;
    const now = NowISO(this.now());
    copyItem.createdAt = now;
    copyItem.updatedAt = now;
    copyItem.deletedAt = null;
    this.data.items.push(copyItem);
    for (let i = 0; i < group.itemIds.length; i++) {
      if (group.itemIds[i] === id) {
        group.itemIds[i] = copyItem.id;
      }
    }
    group.updatedAt = now;
    const serr = this.saveLocked(kindDaily);
    return serr === null ? { ok: true, item: copyItem } : { ok: false, error: serr };
  }

  /** DuplicateItem copies an item ("name (copy)") (store.go:1028). */
  DuplicateItem(id: string): ItemResult {
    const werr = this.assertWritable();
    if (werr !== null) {
      return { ok: false, error: werr };
    }
    const item = this.findItem(id);
    if (item === undefined) {
      return { ok: false, error: notFound("Item", id) };
    }
    const copyItem: Item = { ...item };
    copyItem.id = this.newID();
    copyItem.name = item.name + " (copy)";
    // v1.17.0 §59: own backing array (the Tags deep-copy precedent).
    copyItem.fields = item.fields !== undefined ? item.fields.map((f) => ({ ...f })) : undefined;
    copyItem.useCount = 0;
    copyItem.lastUsedAt = null;
    const now = NowISO(this.now());
    copyItem.createdAt = now;
    copyItem.updatedAt = now;
    copyItem.deletedAt = null;
    this.data.items.push(copyItem);
    const serr = this.saveLocked(kindDaily);
    return serr === null ? { ok: true, item: copyItem } : { ok: false, error: serr };
  }

  /* ── groups (store.go:911–1330) ── */

  /**
   * CreateGroupFromEnv (store.go:1052): creates a group AND its member items
   * in one shot from pasted credential lines. v1.6.0 (§45) parsing is
   * TOLERANT — classic KEY=value lines, spaced KEY = value, "Name: value"
   * lines and markdown bullets all work; # comment / blank lines are
   * skipped. Each line becomes an item (IsSecret = true — never under-mask).
   */
  CreateGroupFromEnv(input: NewGroup, text: string): GroupResult {
    const werr = this.assertWritable();
    if (werr !== null) {
      return { ok: false, error: werr };
    }
    const name = trimSpace(input.name ?? "");
    if (name === "") {
      return { ok: false, error: "give the group a name first" };
    }
    const { creds } = ParseCredentialBlock(text);
    if (creds.length === 0) {
      return {
        ok: false,
        error:
          "no credentials found in the pasted text; paste one per line, like DATABASE_URL=postgres://… or GitHub token: ghp_…",
      };
    }
    const categoryID = input.categoryId != null && input.categoryId !== "" ? input.categoryId : null;
    const now = NowISO(this.now());
    const itemIDs: string[] = [];
    for (const c of creds) {
      const item: Item = {
        id: this.newID(),
        name: c.name,
        key: c.key,
        value: c.value,
        note: "",
        categoryId: categoryID,
        tags: [],
        isSecret: true,
        pinned: false,
        useCount: 0,
        lastUsedAt: null,
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
      };
      this.data.items.push(item);
      itemIDs.push(item.id);
    }
    const group: Group = {
      id: this.newID(),
      name,
      // Icon (§88): omitempty — "" stays absent.
      icon: input.icon || undefined,
      // IconName (§135, the desktop's v1.32.0 twin): omitempty — "" stays
      // absent, verbatim in and out (the store never validates).
      iconName: input.iconName || undefined,
      categoryId: categoryID,
      tags: cleanTags(input.tags ?? []),
      itemIds: itemIDs,
      pinned: input.pinned ?? false,
      useCount: 0,
      lastUsedAt: null,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    };
    this.data.groups.push(group);
    const serr = this.saveLocked(kindDaily);
    return serr === null ? { ok: true, group } : { ok: false, error: serr };
  }

  /**
   * CreateGroupFromDoc (store.go:1116, v1.5.0 §40): the user pasted one
   * entire markdown/text file during creation and the group stores it
   * VERBATIM — byte-exact, every whitespace character, line break and blank
   * line preserved; nothing is trimmed, parsed or re-formatted.
   */
  CreateGroupFromDoc(input: NewGroup, document: string): GroupResult {
    const werr = this.assertWritable();
    if (werr !== null) {
      return { ok: false, error: werr };
    }
    const name = trimSpace(input.name ?? "");
    if (name === "") {
      return { ok: false, error: "give the group a name first" };
    }
    const categoryID = input.categoryId != null && input.categoryId !== "" ? input.categoryId : null;
    let isSecret = true; // never under-mask: a pasted credentials doc is secret by default
    if (input.isSecret !== undefined) {
      isSecret = input.isSecret;
    }
    const now = NowISO(this.now());
    const group: Group = {
      id: this.newID(),
      name,
      // Icon (§88): omitempty — "" stays absent.
      icon: input.icon || undefined,
      // IconName (§135, the desktop's v1.32.0 twin): omitempty — "" stays
      // absent, verbatim in and out (the store never validates).
      iconName: input.iconName || undefined,
      categoryId: categoryID,
      tags: cleanTags(input.tags ?? []),
      itemIds: [],
      mode: GroupModeDocument,
      // omitempty: an empty document stays absent (Go: Document "" omitted).
      document: document === "" ? undefined : document,
      isSecret: isSecret || undefined,
      pinned: input.pinned ?? false,
      useCount: 0,
      lastUsedAt: null,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    };
    this.data.groups.push(group);
    const serr = this.saveLocked(kindDaily);
    return serr === null ? { ok: true, group } : { ok: false, error: serr };
  }

  /**
   * SetGroupDocument replaces the stored document of a live document group
   * (store.go:1160). The replacement is verbatim (byte-exact) — the
   * "edit / re-paste the content later" path (§40).
   */
  SetGroupDocument(id: string, document: string): OkResult {
    const werr = this.assertWritable();
    if (werr !== null) {
      return { ok: false, error: werr };
    }
    const group = this.findGroup(id);
    if (group === undefined || group.deletedAt !== null) {
      return { ok: false, error: notFound("Group", id) };
    }
    if (!IsDocumentGroup(group)) {
      return { ok: false, error: "this group stores items, not a document" };
    }
    group.document = document === "" ? undefined : document; // omitempty
    group.updatedAt = NowISO(this.now());
    const serr = this.saveLocked(kindDaily);
    return serr === null ? { ok: true } : { ok: false, error: serr };
  }

  /** CreateGroup adds a group; itemIds are filtered to live items
   *  (store.go:1181). */
  CreateGroup(input: NewGroup): GroupResult {
    const werr = this.assertWritable();
    if (werr !== null) {
      return { ok: false, error: werr };
    }
    const categoryID = input.categoryId != null && input.categoryId !== "" ? input.categoryId : null;
    const itemIDs: string[] = [];
    for (const id of input.itemIds ?? []) {
      const it = this.findItem(id);
      if (it !== undefined && it.deletedAt === null) {
        itemIDs.push(id);
      }
    }
    const now = NowISO(this.now());
    const group: Group = {
      id: this.newID(),
      name: trimSpace(input.name ?? ""),
      // Icon (§88): omitempty — "" stays absent.
      icon: input.icon || undefined,
      // IconName (§135, the desktop's v1.32.0 twin): omitempty — "" stays
      // absent, verbatim in and out (the store never validates).
      iconName: input.iconName || undefined,
      categoryId: categoryID,
      tags: cleanTags(input.tags ?? []),
      itemIds: itemIDs,
      pinned: input.pinned ?? false,
      useCount: 0,
      lastUsedAt: null,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    };
    this.data.groups.push(group);
    const serr = this.saveLocked(kindDaily);
    return serr === null ? { ok: true, group } : { ok: false, error: serr };
  }

  /** UpdateGroup edits a group's metadata (store.go:1216). */
  UpdateGroup(id: string, patch: GroupPatch): OkResult {
    const werr = this.assertWritable();
    if (werr !== null) {
      return { ok: false, error: werr };
    }
    const group = this.findGroup(id);
    if (group === undefined) {
      return { ok: false, error: notFound("Group", id) };
    }
    if (patch.name !== undefined) {
      group.name = trimSpace(patch.name);
    }
    // Icon (§88): undefined keeps; "" clears (absent in the file).
    if (patch.icon !== undefined) {
      group.icon = patch.icon || undefined;
    }
    // IconName (§135): the icon twin — undefined keeps, "" clears.
    if (patch.iconName !== undefined) {
      group.iconName = patch.iconName || undefined;
    }
    if (patch.categoryId !== undefined && patch.categoryId !== null) {
      if (patch.categoryId === "") {
        group.categoryId = null;
      } else {
        group.categoryId = patch.categoryId;
      }
    }
    if (patch.tags !== undefined) {
      group.tags = cleanTags(patch.tags);
    }
    if (patch.pinned !== undefined) {
      group.pinned = patch.pinned;
    }
    if (patch.isSecret !== undefined && IsDocumentGroup(group)) {
      group.isSecret = patch.isSecret || undefined; // omitempty
    }
    group.updatedAt = NowISO(this.now());
    const serr = this.saveLocked(kindDaily);
    return serr === null ? { ok: true } : { ok: false, error: serr };
  }

  /** AddItemsToGroup appends members that are not already present
   *  (store.go:1250). */
  AddItemsToGroup(groupID: string, itemIDs: string[]): OkResult {
    const werr = this.assertWritable();
    if (werr !== null) {
      return { ok: false, error: werr };
    }
    const group = this.findGroup(groupID);
    if (group === undefined) {
      return { ok: false, error: notFound("Group", groupID) };
    }
    for (const id of itemIDs) {
      const it = this.findItem(id);
      if (it !== undefined && it.deletedAt === null && !containsStr(group.itemIds, id)) {
        group.itemIds.push(id);
      }
    }
    group.updatedAt = NowISO(this.now());
    const serr = this.saveLocked(kindDaily);
    return serr === null ? { ok: true } : { ok: false, error: serr };
  }

  /** RemoveItemFromGroup removes the reference only (never the item)
   *  (store.go:1279). */
  RemoveItemFromGroup(groupID: string, itemID: string): OkResult {
    const werr = this.assertWritable();
    if (werr !== null) {
      return { ok: false, error: werr };
    }
    const group = this.findGroup(groupID);
    if (group === undefined) {
      return { ok: false, error: notFound("Group", groupID) };
    }
    group.itemIds = group.itemIds.filter((id) => id !== itemID);
    group.updatedAt = NowISO(this.now());
    const serr = this.saveLocked(kindDaily);
    return serr === null ? { ok: true } : { ok: false, error: serr };
  }

  /** ReorderGroupItems sets the member order; unknown ids keep their
   *  position at the end (store.go:1301). */
  ReorderGroupItems(groupID: string, itemIDs: string[]): OkResult {
    const werr = this.assertWritable();
    if (werr !== null) {
      return { ok: false, error: werr };
    }
    const group = this.findGroup(groupID);
    if (group === undefined) {
      return { ok: false, error: notFound("Group", groupID) };
    }
    const current = new Set(group.itemIds);
    const next: string[] = [];
    for (const id of itemIDs) {
      if (current.has(id) && !containsStr(next, id)) {
        next.push(id);
      }
    }
    for (const id of group.itemIds) {
      if (!containsStr(next, id)) {
        next.push(id);
      }
    }
    group.itemIds = next;
    group.updatedAt = NowISO(this.now());
    const serr = this.saveLocked(kindDaily);
    return serr === null ? { ok: true } : { ok: false, error: serr };
  }

  /* ── delete / undo / trash (store.go:1333–1587) ── */

  /**
   * DeleteEntry soft-deletes and returns an undo token (§5.7, store.go:1333).
   * Deleting a group never deletes its items. The snapshot in the undo ring
   * carries the value (RAM only, capped, never serialized beyond the token).
   */
  DeleteEntry(kind: EntryKind, id: string): TokenResult {
    const werr = this.assertWritable();
    if (werr !== null) {
      return { ok: false, error: werr };
    }
    const token = this.newID();
    const now = NowISO(this.now());
    if (kind === KindItem) {
      const item = this.findItem(id);
      if (item === undefined) {
        return { ok: false, error: notFound("Item", id) };
      }
      const snapshot: Item = { ...item, tags: [...item.tags] }; // Go: struct copy + tags copy
      // v1.17.0 §59: the undo ring keeps its own copy of the fields (RAM
      // only, like the value itself — Go's append-copy precedent).
      snapshot.fields = item.fields !== undefined ? item.fields.map((f) => ({ ...f })) : undefined;
      const memberships: Membership[] = [];
      for (const g of this.data.groups) {
        if (g.deletedAt !== null) {
          continue;
        }
        for (let idx = 0; idx < g.itemIds.length; idx++) {
          if (g.itemIds[idx] === id) {
            memberships.push({ groupId: g.id, index: idx });
            break;
          }
        }
      }
      this.undoRing.set(token, { kind, item: snapshot, memberships });
      item.deletedAt = now;
      item.updatedAt = now;
      this.trackUndo(token);
    } else {
      const group = this.findGroup(id);
      if (group === undefined) {
        return { ok: false, error: notFound("Group", id) };
      }
      const snapshot: Group = { ...group, tags: [...group.tags], itemIds: [...group.itemIds] };
      this.undoRing.set(token, { kind, group: snapshot, memberships: [] });
      group.deletedAt = now;
      group.updatedAt = now;
      this.trackUndo(token);
    }
    const serr = this.saveLocked(kindDaily);
    if (serr !== null) {
      return { ok: false, error: serr };
    }
    // v1.4.1 (DECISIONS.md §42): remember the deletion so nothing can
    // resurrect this entry silently (tombstones.ts).
    addTomb(this, id, now);
    return { ok: true, token };
  }

  /** trackUndo (store.go:1390): FIFO append + eviction past the cap (a
   *  no-op for already-undone tokens). */
  private trackUndo(token: string): void {
    this.undoOrder.push(token);
    if (this.undoOrder.length <= maxUndoRecords) {
      return;
    }
    const drop = this.undoOrder[0]!;
    this.undoOrder = this.undoOrder.slice(1);
    this.undoRing.delete(drop);
  }

  /** forgetUndo (store.go:1400): removes a consumed token from the FIFO. */
  private forgetUndo(token: string): void {
    const i = this.undoOrder.indexOf(token);
    if (i >= 0) {
      this.undoOrder.splice(i, 1);
    }
  }

  /** UndoDelete restores the entry exactly, including group memberships
   *  (store.go:1410). "Nothing to undo" — capital N, no period. */
  UndoDelete(token: string): OkResult {
    const werr = this.assertWritable();
    if (werr !== null) {
      return { ok: false, error: werr };
    }
    const rec = this.undoRing.get(token);
    if (rec === undefined) {
      return { ok: false, error: "Nothing to undo" };
    }
    this.undoRing.delete(token);
    this.forgetUndo(token);
    if (rec.kind === KindItem) {
      const saved: Item = { ...rec.item!, deletedAt: null };
      const idx = this.itemIndex(saved.id);
      if (idx >= 0) {
        this.data.items[idx] = saved;
      } else {
        this.data.items.push(saved);
      }
      for (const m of rec.memberships) {
        const g = this.findGroup(m.groupId);
        if (g !== undefined && g.deletedAt === null && !containsStr(g.itemIds, saved.id)) {
          let at = m.index;
          if (at > g.itemIds.length) {
            at = g.itemIds.length;
          }
          g.itemIds.splice(at, 0, saved.id);
        }
      }
    } else if (rec.category !== undefined && rec.catEntries !== undefined && rec.catChildIDs !== undefined) {
      /* UX Round 15 (§157, the desktop's j.png mirror): the folder
       * restores exactly — itself, its re-parented children, its unfiled
       * entries. A child re-created meanwhile keeps its own parent
       * (never force-filed); a deleted entry is skipped (its own trash
       * rules own it — the desktop's own restore rules, mirrored). */
      const saved: Category = { ...rec.category };
      if (this.categoryByID(saved.id) === undefined) {
        this.data.categories.push(saved);
      }
      for (const childID of rec.catChildIDs) {
        const c = this.categoryByID(childID);
        if (c !== undefined && c.parentId != null && c.parentId !== saved.id) {
          c.parentId = saved.id;
        }
      }
      for (const m of rec.catEntries) {
        if (m.kind === KindItem) {
          const it = this.findItem(m.id);
          if (it !== undefined && it.deletedAt === null) {
            it.categoryId = saved.id;
          }
        } else {
          const g = this.findGroup(m.id);
          if (g !== undefined && g.deletedAt === null) {
            g.categoryId = saved.id;
          }
        }
      }
    } else {
      const saved: Group = { ...rec.group!, deletedAt: null };
      const idx = this.groupIndex(saved.id);
      if (idx >= 0) {
        this.data.groups[idx] = saved;
      } else {
        this.data.groups.push(saved);
      }
    }
    const serr = this.saveLocked(kindDaily);
    if (serr !== null) {
      return { ok: false, error: serr };
    }
    // v1.4.1: undo is an intentional un-delete — forget the tombstone.
    if (rec.kind === KindItem) {
      removeTombLocked(this, rec.item!.id);
    } else if (rec.category !== undefined) {
      // The category branch keeps no tombstone (nothing to forget).
    } else {
      removeTombLocked(this, rec.group!.id);
    }
    return { ok: true };
  }

  /** RestoreEntry takes an entry out of the trash (store.go:1461). */
  RestoreEntry(kind: EntryKind, id: string): OkResult {
    const werr = this.assertWritable();
    if (werr !== null) {
      return { ok: false, error: werr };
    }
    if (kind === KindItem) {
      const item = this.findItem(id);
      if (item === undefined) {
        return { ok: false, error: notFound("Item", id) };
      }
      item.deletedAt = null;
      item.updatedAt = NowISO(this.now());
    } else {
      const group = this.findGroup(id);
      if (group === undefined) {
        return { ok: false, error: notFound("Group", id) };
      }
      group.deletedAt = null;
      group.updatedAt = NowISO(this.now());
    }
    const serr = this.saveLocked(kindDaily);
    if (serr !== null) {
      return { ok: false, error: serr };
    }
    // v1.4.1: restoring from the Trash is an intentional un-delete —
    // forget the tombstone.
    removeTombLocked(this, id);
    return { ok: true };
  }

  /**
   * PurgeEntry removes an entry forever (store.go:1492). v1.6.0 (§46): the
   * purge writes a tombstone, so "Delete forever" is FINAL — no import,
   * fragment or backup can ever bring the entry back live. A missing id
   * silently succeeds (Go filters nothing out and saves).
   */
  PurgeEntry(kind: EntryKind, id: string): OkResult {
    const werr = this.assertWritable();
    if (werr !== null) {
      return { ok: false, error: werr };
    }
    if (kind === KindItem) {
      this.data.items = this.data.items.filter((it) => it.id !== id);
      for (const g of this.data.groups) {
        g.itemIds = g.itemIds.filter((x) => x !== id);
      }
    } else {
      this.data.groups = this.data.groups.filter((g) => g.id !== id);
    }
    const serr = this.saveLocked(kindDaily);
    if (serr !== null) {
      return { ok: false, error: serr };
    }
    addTomb(this, id, NowISO(this.now()));
    return { ok: true };
  }

  /**
   * EmptyTrash purges everything that is soft-deleted (store.go:1535).
   * v1.6.0: like PurgeEntry, every purged entry gets a tombstone — emptying
   * the trash is final too.
   */
  EmptyTrash(): OkResult {
    const werr = this.assertWritable();
    if (werr !== null) {
      return { ok: false, error: werr };
    }
    const deadItems = new Set<string>();
    for (const it of this.data.items) {
      if (it.deletedAt !== null) {
        deadItems.add(it.id);
      }
    }
    this.data.items = this.data.items.filter((it) => it.deletedAt === null);
    const purgedGroups: string[] = [];
    this.data.groups = this.data.groups.filter((g) => {
      if (g.deletedAt === null) {
        return true;
      }
      purgedGroups.push(g.id);
      return false;
    });
    for (const g of this.data.groups) {
      g.itemIds = g.itemIds.filter((id) => !deadItems.has(id));
    }
    const serr = this.saveLocked(kindDaily);
    if (serr !== null) {
      return { ok: false, error: serr };
    }
    const purged: string[] = [];
    for (const id of deadItems) {
      purged.push(id);
    }
    purged.push(...purgedGroups);
    addTombsImpl(this, purged, NowISO(this.now()));
    return { ok: true };
  }

  /* ── categories (store.go:1589–1783) ── */

  /**
   * CreateCategory adds a category at the end, optionally nested under
   * parentId (v1.4.0, DECISIONS.md §41) — null/undefined/"" = top level
   * (Go: resolveParentLocked treats nil and "" the same). The optional icon
   * pair (UX Round 17 §194 ask 4 — "pick while creating") rides the
   * Item/Group rule: "" stays absent (omitempty).
   */
  CreateCategory(name: string, parentID?: string | null, icon?: string, iconName?: string): CategoryResult {
    const werr = this.assertWritable();
    if (werr !== null) {
      return { ok: false, error: werr };
    }
    const parentRes = this.resolveParentLocked(parentID);
    if (parentRes.error !== null) {
      return { ok: false, error: parentRes.error };
    }
    const parent = parentRes.parent;
    if (parent !== undefined && this.categoryDepthLocked(parent) + 1 > MaxCategoryDepth) {
      return { ok: false, error: `categories cannot nest more than ${MaxCategoryDepth} levels deep` };
    }
    let sortOrder = -1;
    for (const c of this.data.categories) {
      if (c.sortOrder > sortOrder) {
        sortOrder = c.sortOrder;
      }
    }
    const cat: Category = { id: this.newID(), name: trimSpace(name), sortOrder: sortOrder + 1, parentId: parent };
    if (icon) cat.icon = icon;
    if (iconName) cat.iconName = iconName;
    this.data.categories.push(cat);
    const serr = this.saveLocked(kindDaily);
    return serr === null ? { ok: true, category: cat } : { ok: false, error: serr };
  }

  /**
   * SetCategoryParent re-parents a category (store.go:1615): refuses
   * self-parenting, unknown ids, parents inside the moved subtree (a
   * cycle), and results deeper than MaxCategoryDepth.
   */
  SetCategoryParent(id: string, parentID?: string | null): OkResult {
    const werr = this.assertWritable();
    if (werr !== null) {
      return { ok: false, error: werr };
    }
    const idx = this.categoryIndex(id);
    if (idx < 0) {
      return { ok: false, error: notFound("Category", id) };
    }
    const parentRes = this.resolveParentLocked(parentID);
    if (parentRes.error !== null) {
      return { ok: false, error: parentRes.error };
    }
    const parent = parentRes.parent;
    if (parent !== undefined) {
      if (parent === id) {
        return { ok: false, error: "a category cannot be its own parent" };
      }
      // The new parent must not live inside the moved subtree. (Go walks
      // with nil-pointer field access, which panics on a broken tree; the
      // walk stops at a missing id here — unreachable after normalize.)
      let cur: string | undefined = parent;
      while (cur !== undefined) {
        if (cur === id) {
          return { ok: false, error: "cannot move a category under one of its own subcategories" };
        }
        const pc = this.categoryByID(cur);
        cur = pc === undefined ? undefined : pc.parentId ?? undefined;
      }
      // Deepest resulting node: the moved node sits at depth(parent)+1,
      // its subtree adds height(id)-1 more — i.e. depth(parent)+height(id).
      if (this.categoryDepthLocked(parent) + this.categoryHeightLocked(id) > MaxCategoryDepth) {
        return { ok: false, error: `categories cannot nest more than ${MaxCategoryDepth} levels deep` };
      }
    }
    this.data.categories[idx]!.parentId = parent;
    const serr = this.saveLocked(kindDaily);
    return serr === null ? { ok: true } : { ok: false, error: serr };
  }

  /**
   * MoveCategory (desktop v1.20.0's reorder.go, ported for the mobile's
   * lockstep drag-and-drop): re-parents a category AND inserts it at
   * `index` among the new parent's children, renumbering that sibling
   * group's sortOrder 0..n-1 so the drop position sticks. Same guards as
   * SetCategoryParent (self, cycle, depth); same-parent call = pure
   * reorder. Parent + order in ONE atomic save.
   */
  MoveCategory(id: string, parentID?: string | null, index = -1): OkResult {
    const werr = this.assertWritable();
    if (werr !== null) {
      return { ok: false, error: werr };
    }
    const idx = this.categoryIndex(id);
    if (idx < 0) {
      return { ok: false, error: notFound("Category", id) };
    }
    const parentRes = this.resolveParentLocked(parentID);
    if (parentRes.error !== null) {
      return { ok: false, error: parentRes.error };
    }
    const parent = parentRes.parent;
    if (parent !== undefined) {
      if (parent === id) {
        return { ok: false, error: "a category cannot be its own parent" };
      }
      let cur: string | undefined = parent;
      while (cur !== undefined) {
        if (cur === id) {
          return { ok: false, error: "cannot move a category under one of its own subcategories" };
        }
        const pc = this.categoryByID(cur);
        cur = pc === undefined ? undefined : pc.parentId ?? undefined;
      }
      if (this.categoryDepthLocked(parent) + this.categoryHeightLocked(id) > MaxCategoryDepth) {
        return { ok: false, error: `categories cannot nest more than ${MaxCategoryDepth} levels deep` };
      }
    }
    /* Destination siblings in display order (sortOrder, name), the moved
     * category excluded; clamp the index; splice in; renumber 0..n-1. */
    const kids = this.data.categories.filter(
      (c) => c.id !== id && (c.parentId ?? null) === (parent ?? null),
    );
    kids.sort((a, b) =>
      a.sortOrder !== b.sortOrder ? a.sortOrder - b.sortOrder : a.name.localeCompare(b.name),
    );
    let at = index;
    if (at < 0 || at > kids.length) {
      at = kids.length;
    }
    const order = [...kids.slice(0, at).map((c) => c.id), id, ...kids.slice(at).map((c) => c.id)];
    for (let pos = 0; pos < order.length; pos++) {
      const c = this.categoryByID(order[pos]!);
      if (c !== undefined) {
        c.sortOrder = pos;
      }
    }
    this.data.categories[idx]!.parentId = parent;
    const serr = this.saveLocked(kindDaily);
    return serr === null ? { ok: true } : { ok: false, error: serr };
  }

  /**
   * MoveEntry (desktop v1.21.0's moveentry.go, the lockstep twin): re-
   * parents an item or group AND inserts it at `index` among the new
   * folder's SAME-KIND entries, renumbering that segment's sortOrder
   * 1..n (0/absent = never ordered, the finding rank). Groups and items
   * order independently (the tree renders separate segments). Parent +
   * order in ONE atomic save.
   */
  MoveEntry(kind: "item" | "group", id: string, categoryID?: string | null, index = -1): OkResult {
    const werr = this.assertWritable();
    if (werr !== null) {
      return { ok: false, error: werr };
    }
    const parentRes = this.resolveParentLocked(categoryID);
    if (parentRes.error !== null) {
      return { ok: false, error: parentRes.error };
    }
    const parent = parentRes.parent ?? null;
    const nowISO = NowISO(this.now());
    if (kind === "item") {
      const item = this.data.items.find((it) => it.id === id);
      if (item === undefined) {
        return { ok: false, error: notFound("Item", id) };
      }
      const siblings = this.entrySiblingsLocked("item", parent, id);
      let at = index;
      if (at < 0 || at > siblings.length) {
        at = siblings.length;
      }
      const order = [...siblings.slice(0, at), id, ...siblings.slice(at)];
      for (let pos = 0; pos < order.length; pos++) {
        const it = this.data.items.find((x) => x.id === order[pos]);
        if (it !== undefined) {
          it.sortOrder = pos + 1; // 1-based: 0/absent stays "never ordered"
        }
      }
      item.categoryId = parent;
      item.updatedAt = nowISO;
      const serr = this.saveLocked(kindDaily);
      return serr === null ? { ok: true } : { ok: false, error: serr };
    }
    const group = this.data.groups.find((g) => g.id === id);
    if (group === undefined) {
      return { ok: false, error: notFound("Group", id) };
    }
    const siblings = this.entrySiblingsLocked("group", parent, id);
    let at = index;
    if (at < 0 || at > siblings.length) {
      at = siblings.length;
    }
    const order = [...siblings.slice(0, at), id, ...siblings.slice(at)];
    for (let pos = 0; pos < order.length; pos++) {
      const g = this.data.groups.find((x) => x.id === order[pos]);
      if (g !== undefined) {
        g.sortOrder = pos + 1;
      }
    }
    group.categoryId = parent;
    group.updatedAt = nowISO;
    const serr = this.saveLocked(kindDaily);
    return serr === null ? { ok: true } : { ok: false, error: serr };
  }

  /**
   * ApplyTreeOrder (§122, the Custom-order round): writes a whole
   * display-order snapshot into the ranks in ONE atomic save — the
   * freeze half of a drag committed under a finding sort, so the
   * post-drop manual view is exactly "what was on screen, with the
   * dragged row where the finger left it". Categories renumber 0..n-1
   * per parent segment, entries 1..n per same-kind segment (the 0 =
   * "never ordered" convention preserved); ids resolve in their own
   * collection (an entry id must be an item OR a group, a category id a
   * category — never the other way). No re-parenting, no membership
   * changes: positions only, everything else stays byte-identical.
   */
  ApplyTreeOrder(
    categories: ReadonlyArray<{ id: string; sortOrder: number }>,
    entries: ReadonlyArray<{ id: string; sortOrder: number }>,
  ): OkResult {
    const werr = this.assertWritable();
    if (werr !== null) {
      return { ok: false, error: werr };
    }
    const clamp = (n: number): number => {
      const v = Math.floor(n);
      return Number.isFinite(v) && v > 0 ? v : 0;
    };
    for (const c of categories) {
      if (this.categoryIndex(c.id) < 0) {
        return { ok: false, error: notFound("Category", c.id) };
      }
    }
    for (const e of entries) {
      const item = this.data.items.find((it) => it.id === e.id);
      const group = this.data.groups.find((g) => g.id === e.id);
      if (item === undefined && group === undefined) {
        return { ok: false, error: notFound("Entry", e.id) };
      }
    }
    for (const c of categories) {
      const cat = this.categoryByID(c.id);
      if (cat !== undefined) {
        cat.sortOrder = clamp(c.sortOrder);
      }
    }
    const nowISO = NowISO(this.now());
    for (const e of entries) {
      const item = this.data.items.find((it) => it.id === e.id);
      if (item !== undefined) {
        item.sortOrder = clamp(e.sortOrder);
        item.updatedAt = nowISO;
        continue;
      }
      const group = this.data.groups.find((g) => g.id === e.id);
      if (group !== undefined) {
        group.sortOrder = clamp(e.sortOrder);
        group.updatedAt = nowISO;
      }
    }
    const serr = this.saveLocked(kindDaily);
    return serr === null ? { ok: true } : { ok: false, error: serr };
  }

  /**
   * entrySiblingsLocked (desktop moveentry.go's twin): the same-kind live
   * entries of one folder in display order — explicit sortOrder (> 0)
   * first, then never-ordered entries in the finding rank (pinned →
   * useCount → lastUsedAt → name), exceptID excluded.
   */
  private entrySiblingsLocked(
    kind: "item" | "group",
    parentID: string | null,
    exceptID: string,
  ): string[] {
    const inFolder = (catId: string | null): boolean => (catId ?? null) === parentID;
    const epoch = (iso: string | null): number => (iso ? Date.parse(iso) || 0 : 0);
    const pool =
      kind === "item"
        ? this.data.items.filter((it) => it.deletedAt === null && it.id !== exceptID && inFolder(it.categoryId))
        : this.data.groups.filter((g) => g.deletedAt === null && g.id !== exceptID && inFolder(g.categoryId));
    const ranked = [...pool].sort((a, b) => {
      const oa = a.sortOrder ?? 0;
      const ob = b.sortOrder ?? 0;
      const ea = oa > 0;
      const eb = ob > 0;
      if (ea !== eb) return ea ? -1 : 1;
      if (ea && oa !== ob) return oa - ob;
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      if (b.useCount !== a.useCount) return b.useCount - a.useCount;
      const la = epoch(a.lastUsedAt);
      const lb = epoch(b.lastUsedAt);
      if (lb !== la) return lb - la;
      return a.name.localeCompare(b.name);
    });
    return ranked.map((x) => x.id);
  }

  /**
   * resolveParentLocked validates a parent reference (store.go:1661):
   * null/undefined/"" → undefined (= top level); otherwise the id must
   * exist. Returns the validated id (or undefined for top level) and an
   * error message or null — Go's (*string, error) pair.
   */
  private resolveParentLocked(parentID?: string | null): { parent: string | undefined; error: string | null } {
    if (parentID == null || parentID === "") {
      return { parent: undefined, error: null };
    }
    if (this.categoryByID(parentID) === undefined) {
      return { parent: undefined, error: notFound("Category", parentID) };
    }
    return { parent: parentID, error: null };
  }

  /** categoryByID (store.go:1678, a VaultData method in Go). */
  private categoryByID(id: string): Category | undefined {
    for (const c of this.data.categories) {
      if (c.id === id) {
        return c;
      }
    }
    return undefined;
  }

  private categoryIndex(id: string): number {
    for (let i = 0; i < this.data.categories.length; i++) {
      if (this.data.categories[i]!.id === id) {
        return i;
      }
    }
    return -1;
  }

  /** categoryDepthLocked (store.go:1690): the category's depth (top = 1).
   *  Parent chains are acyclic by construction (validated on every write;
   *  NormalizeVault repairs foreign files). */
  private categoryDepthLocked(id: string): number {
    let d = 1;
    for (let c = this.categoryByID(id); c !== undefined && c.parentId != null; c = this.categoryByID(c.parentId)) {
      d++;
    }
    return d;
  }

  /** categoryHeightLocked (store.go:1698): the height of the subtree rooted
   *  at id (single node = 1). */
  private categoryHeightLocked(id: string): number {
    let h = 1;
    for (const c of this.data.categories) {
      if (c.parentId != null && c.parentId === id) {
        const sub = this.categoryHeightLocked(c.id);
        if (sub + 1 > h) {
          h = sub + 1;
        }
      }
    }
    return h;
  }

  /**
   * orderCategoryKeys rewrites a category record's OWN keys in the
   * canonical order — the Go struct order (id, name, sortOrder, parentId,
   * pinned) followed by the UX Round 17 icon pair — so a vault written
   * after an in-session pin/icon patch is byte-identical to one written
   * after a reload of the same data (normalize.ts builds the same order).
   * Absent keys stay absent (undefined never marshals). The Go struct has
   * no icon pair yet, so the pair's trailing position is the mobile's own
   * canonical choice until the desktop twin lands.
   */
  private orderCategoryKeys(c: Category): void {
    const ordered: Category = {
      id: c.id,
      name: c.name,
      sortOrder: c.sortOrder,
      parentId: c.parentId,
      pinned: c.pinned,
      icon: c.icon,
      iconName: c.iconName,
    };
    const rec = c as unknown as Record<string, unknown>;
    for (const k of Object.keys(rec)) {
      delete rec[k];
    }
    Object.assign(rec, ordered);
  }

  /** RenameCategory renames a category (store.go:1713). */
  RenameCategory(id: string, name: string): OkResult {
    const werr = this.assertWritable();
    if (werr !== null) {
      return { ok: false, error: werr };
    }
    for (let i = 0; i < this.data.categories.length; i++) {
      if (this.data.categories[i]!.id === id) {
        this.data.categories[i]!.name = trimSpace(name);
        const serr = this.saveLocked(kindDaily);
        return serr === null ? { ok: true } : { ok: false, error: serr };
      }
    }
    return { ok: false, error: notFound("Category", id) };
  }

  /**
   * SetCategoryIcon patches a category's icon pair (UX Round 17 §194 ask 4
   * — "folders carry icons like every other kind"): the Item/Group rule
   * verbatim — stored as given, "" clears the key (omitempty, so a cleared
   * pair re-saves byte-identical to a pre-Round-17 vault). The
   * presentation seam (EntryTile's chain) is the only validator — the
   * store never inspects a name, exactly like Item.iconName (§135).
   */
  SetCategoryIcon(id: string, icon: string, iconName: string): OkResult {
    const werr = this.assertWritable();
    if (werr !== null) {
      return { ok: false, error: werr };
    }
    for (const c of this.data.categories) {
      if (c.id === id) {
        c.icon = icon || undefined; // omitempty
        c.iconName = iconName || undefined; // omitempty
        this.orderCategoryKeys(c);
        const serr = this.saveLocked(kindDaily);
        return serr === null ? { ok: true } : { ok: false, error: serr };
      }
    }
    return { ok: false, error: notFound("Category", id) };
  }

  /**
   * SetCategoryPinned pins or unpins a category (v1.11.0, DECISIONS.md §51,
   * store.go:1729). A pinned folder rides the mini palette's top list and
   * drills into its whole subtree. Pinned is omitempty: false REMOVES the
   * key (Go: Pinned=false marshals absent).
   */
  SetCategoryPinned(id: string, pinned: boolean): OkResult {
    const werr = this.assertWritable();
    if (werr !== null) {
      return { ok: false, error: werr };
    }
    for (const c of this.data.categories) {
      if (c.id === id) {
        c.pinned = pinned || undefined; // omitempty
        this.orderCategoryKeys(c);
        const serr = this.saveLocked(kindDaily);
        return serr === null ? { ok: true } : { ok: false, error: serr };
      }
    }
    return { ok: false, error: notFound("Category", id) };
  }

  /**
   * DeleteCategory keeps its items (they become uncategorized) and lifts its
   * subcategories one level up — to the deleted category's own parent, or
   * the top level. No subcategory is ever deleted by side effect
   * (store.go:1747).
   *
   * UX Round 15 (§157, the desktop's j.png delete rule mirror — every
   * deletion carries an UNDO): the category delete joins the undo ring.
   * The snapshot is a VALUE copy — the filtering below reuses the
   * categories slice's backing array in place (cats is built over the same
   * elements), so holding the victim by reference would see it overwritten
   * by the survivors' shifts (the desktop's own Go find, mirrored before
   * it could bite here); the collateral lists (CatChildIDs + CatEntries)
   * record the moves so UndoDelete restores exactly — itself, its
   * re-parented children, its unfiled entries. A category record keeps no
   * tombstone (the desktop's store.go:1705 note — the phone's
   * DeleteCategory has never carried one either).
   */
  DeleteCategory(id: string): TokenResult {
    const werr = this.assertWritable();
    if (werr !== null) {
      return { ok: false, error: werr };
    }
    const victim = this.categoryByID(id);
    if (victim === undefined) {
      return { ok: false, error: notFound("Category", id) };
    }
    const token = this.newID();
    const snapshot: Category = { ...victim };
    const childIDs: string[] = [];
    for (const c of this.data.categories) {
      if (c.parentId != null && c.parentId === id) {
        childIDs.push(c.id);
      }
    }
    const entries: CatEntryMove[] = [];
    for (const it of this.data.items) {
      if (it.categoryId === id) {
        entries.push({ kind: KindItem, id: it.id });
      }
    }
    for (const g of this.data.groups) {
      if (g.categoryId === id) {
        entries.push({ kind: KindGroup, id: g.id });
      }
    }
    this.undoRing.set(token, {
      kind: KindGroup, // the ring's own kind tag is the entry kind; the
      // category branch is reached by the record's own fields below.
      category: snapshot,
      catChildIDs: childIDs,
      catEntries: entries,
      memberships: [],
      item: undefined,
      group: undefined,
    });
    this.trackUndo(token);
    const orphan = victim.parentId ?? undefined; // where the children go
    const cats: Category[] = [];
    for (const c of this.data.categories) {
      if (c.id === id) {
        continue;
      }
      if (c.parentId != null && c.parentId === id) {
        c.parentId = orphan;
      }
      cats.push(c);
    }
    this.data.categories = cats;
    for (const it of this.data.items) {
      if (it.categoryId === id) {
        it.categoryId = null;
      }
    }
    for (const g of this.data.groups) {
      if (g.categoryId === id) {
        g.categoryId = null;
      }
    }
    const serr = this.saveLocked(kindDaily);
    if (serr !== null) {
      return { ok: false, error: serr };
    }
    return { ok: true, token };
  }

  /* ── settings (store.go:1785) ── */

  /** UpdateSettings applies a partial settings patch (§5.9, store.go:1785). */
  UpdateSettings(patch: SettingsPatch): OkResult {
    const werr = this.assertWritable();
    if (werr !== null) {
      return { ok: false, error: werr };
    }
    const st = this.data.settings;
    if (patch.shortcut !== undefined && trimSpace(patch.shortcut) !== "") {
      st.shortcut = trimSpace(patch.shortcut);
    }
    if (patch.startWithWindows !== undefined) {
      st.startWithWindows = patch.startWithWindows;
    }
    if (patch.solidMode !== undefined) {
      st.solidMode = patch.solidMode;
    }
    if (patch.glassIntensity !== undefined) {
      let g = patch.glassIntensity;
      if (g < 0) {
        g = 0;
      }
      if (g > 100) {
        g = 100;
      }
      st.glassIntensity = g;
    }
    if (patch.showLast4 !== undefined) {
      st.showLast4 = patch.showLast4;
    }
    if (patch.managerBoundsSet) {
      st.managerBounds = patch.managerBounds ?? null;
    }
    const serr = this.saveLocked(kindDaily);
    return serr === null ? { ok: true } : { ok: false, error: serr };
  }

  /* ── members / copy / use (store.go:1821–1980) ── */

  /** GroupMembers resolves a group's live members and their dotenv keys
   *  (§4.2 auto-key + dedupe, store.go:1827). Members hold LIVE references
   *  into data.items (Go copies the struct; nothing mutates a member's
   *  fields through this list, so the reference is the store's own state —
   *  the shared.ts findItem precedent). */
  GroupMembers(groupID: string): MembersResult {
    return this.groupMembersLocked(groupID);
  }

  groupMembersLocked(groupID: string): MembersResult {
    const group = this.findGroup(groupID);
    if (group === undefined) {
      return { ok: false, error: notFound("Group", groupID) };
    }
    const live: Item[] = [];
    for (const id of group.itemIds) {
      const it = this.findItem(id);
      if (it !== undefined && it.deletedAt === null) {
        live.push(it);
      }
    }
    const rawKeys = live.map((it) => (trimSpace(it.key) !== "" ? it.key : AutoKey(it.name)));
    const keys = DedupeKeys(rawKeys);
    return { ok: true, members: live.map((it, i) => ({ item: it, key: keys[i]! })) };
  }

  /**
   * Copy prepares the §5.2 clipboard payload (store.go:1862) — the item
   * value exactly; a group as KEY=value lines; a document group as its
   * plain text (rich documents convert, v1.15.0 §57). It does NOT record
   * use: the counter moves only after the caller's clipboard write
   * succeeded (MarkUsed) — counting intent alone inflated the "most used"
   * ranking for copies that never landed.
   */
  Copy(kind: EntryKind, id: string): CopyResultUnion {
    if (kind === KindItem) {
      const item = this.findItem(id);
      if (item === undefined || item.deletedAt !== null) {
        return { ok: false, error: notFound("Item", id) };
      }
      /* UX Round 16 A5 (the desktop's U1, store.go:2185): a rich value
       * copies its PLAIN text — the words without markup, the document
       * precedent (§57/§130). The stored sentinel + HTML never reaches a
       * clipboard. DocumentPlainText returns plain values verbatim. */
      return {
        ok: true,
        copy: { text: DocumentPlainText(item.value), lineCount: 1, containsSecret: item.isSecret },
      };
    }
    const group = this.findGroup(id);
    if (group === undefined || group.deletedAt !== null) {
      return { ok: false, error: notFound("Group", id) };
    }
    // Document groups copy the stored document VERBATIM — the identical
    // bytes that were pasted, not a summary or a re-formatting (§40). Rich
    // documents (v1.15.0 §57) copy their plain text: the words without
    // markup, exactly what the editor's stats count.
    if (IsDocumentGroup(group)) {
      let doc = group.document ?? "";
      if (IsRichDocument(doc)) {
        doc = DocumentPlainText(doc);
      }
      let lines = 0;
      if (doc !== "") {
        lines = countChar(doc, "\n") + 1;
      }
      return { ok: true, copy: { text: doc, lineCount: lines, containsSecret: group.isSecret ?? false } };
    }
    const members = this.groupMembersLocked(id);
    if (!members.ok) {
      return members;
    }
    // v1.17.0 §59: field lines ride the copy block (membersToCopyPairs) and
    // lineCount counts every emitted line (member lines + field lines).
    const pairs = membersToCopyPairs(members.members);
    const block = FormatGroupBlock(pairs);
    let containsSecret = false;
    for (const m of members.members) {
      if (m.item.isSecret) {
        containsSecret = true;
        break;
      }
    }
    return { ok: true, copy: { text: block, lineCount: pairs.length, containsSecret } };
  }

  /**
   * GroupCopyText returns the exact text a Copy would put on the clipboard
   * (store.go:1910) — the verbatim (plain-text) document for document
   * groups, the KEY=value block otherwise. Exposed ONLY for the
   * manual-copy fallback after a failed clipboard write (§40): the normal
   * copy path never carries the payload through the UI.
   */
  GroupCopyText(id: string): GroupCopyTextResult {
    const group = this.findGroup(id);
    if (group === undefined || group.deletedAt !== null) {
      return { ok: false, error: notFound("Group", id) };
    }
    if (IsDocumentGroup(group)) {
      // v1.15.0 §57: rich documents hand back their plain text — the same
      // bytes a successful copy would have written.
      let doc = group.document ?? "";
      if (IsRichDocument(doc)) {
        doc = DocumentPlainText(doc);
      }
      return { ok: true, text: doc, containsSecret: group.isSecret ?? false };
    }
    const members = this.groupMembersLocked(id);
    if (!members.ok) {
      return members;
    }
    let secret = false;
    for (const m of members.members) {
      if (m.item.isSecret) {
        secret = true;
        break;
      }
    }
    // v1.17.0 §59: the manual-copy fallback returns EXACTLY what a Copy
    // would have written — field lines included.
    return { ok: true, text: FormatGroupBlock(membersToCopyPairs(members.members)), containsSecret: secret };
  }

  /**
   * ClearRecent (UX Round 16 A3, §171): nulls `lastUsedAt` on EVERY live
   * entry — the Recent tab's whole list — as one vault write. The
   * destructive pattern's core half: useCount and pinned are NOT this
   * verb's business (favorites and the "most used" ranking stay exactly
   * as they are; the §5.1 contract's other arm is untouched), and the
   * entries themselves are not deleted — only the recency stamps go.
   * Read-only stores refuse through assertWritable like every write.
   */
  ClearRecent(): OkResult {
    const werr = this.assertWritable();
    if (werr !== null) {
      return { ok: false, error: werr };
    }
    for (const it of this.data.items) {
      if (it.deletedAt === null) {
        it.lastUsedAt = null;
      }
    }
    for (const g of this.data.groups) {
      if (g.deletedAt === null) {
        g.lastUsedAt = null;
      }
    }
    const serr = this.saveLocked(kindDaily);
    return serr === null ? { ok: true } : { ok: false, error: serr };
  }

  /**
   * MarkUsed records one successful use (useCount + lastUsedAt + daily save,
   * store.go:1944). It runs AFTER the clipboard write, so it is
   * best-effort by design: a stats-save failure must never fail a payload
   * the user already has on the clipboard. Missing or deleted entries (a
   * delete can race the write) and read-only stores are silent no-ops.
   */
  MarkUsed(kind: EntryKind, id: string): OkResult {
    if (this.readOnly) {
      return { ok: true }; // Go returns nil
    }
    const now = NowISO(this.now());
    if (kind === KindItem) {
      const item = this.findItem(id);
      if (item === undefined || item.deletedAt !== null) {
        return { ok: true };
      }
      item.useCount++;
      item.lastUsedAt = now;
    } else {
      const group = this.findGroup(id);
      if (group === undefined || group.deletedAt !== null) {
        return { ok: true };
      }
      group.useCount++;
      group.lastUsedAt = now;
    }
    const serr = this.saveLocked(kindDaily);
    return serr === null ? { ok: true } : { ok: false, error: serr };
  }

  /* ── version / notices (store.go:1982–1997) ── */

  /** Version returns the snapshot generation (store.go:1982): callers can
   *  memoize State()-derived data and re-derive only when it moves. */
  Version(): number {
    return this.version;
  }

  /** ClearRecoveredNotice dismisses the recovery banner (store.go:1991). */
  ClearRecoveredNotice(): void {
    this.version++; // in-memory snapshot change without a disk write
    this.recoveredNotice = null;
  }

  /* ── restore / reset / reopen (store.go:1999–2145) ── */

  /**
   * RestoreBackup replaces the data with a named backup (§5.9 Data list,
   * store.go:1999). v1.6.0 (DECISIONS.md §46): tombstones are cleared ONLY
   * for entries the backup itself contains (their fate follows the user's
   * explicit choice of this past state); tombstones for entries ABSENT from
   * the backup stay, so older deletions cannot sneak back live through a
   * later import or recovery.
   */
  RestoreBackup(name: string): OkResult {
    const werr = this.assertWritable();
    if (werr !== null) {
      return { ok: false, error: werr };
    }
    const safe = baseName(name);
    // §126 W4 (v0.28.0): manualNameRe accepts both the plain and the
    // "-manual" shapes — a manual backup restores exactly like the rest
    // (the desktop twin's store.go:2220).
    if (!manualNameRe.test(safe)) {
      return { ok: false, error: "Invalid backup name" };
    }
    let text: string;
    try {
      text = decodeBytes(this.port.read(joinPath(this.backupsDir(), safe)));
    } catch {
      return { ok: false, error: "This backup could not be read." };
    }
    const parsed = this.parseVault(text);
    if (!parsed.ok) {
      return { ok: false, error: "This backup is not valid." };
    }
    const serr = this.saveLocked(kindPreRestore);
    if (serr !== null) {
      return { ok: false, error: serr };
    }
    this.data = parsed.data;
    this.data.appVersion = this.appVersion;
    // v1.6.0: the backup's own LIVE entries follow the user's explicit
    // choice — forget exactly their tombstones, nothing else. Entries the
    // backup holds TRASHED keep their tombstone (their fate in the chosen
    // past state is "deleted"), so a stale rewrite can never resurrect them
    // as live afterwards.
    const resentried: string[] = [];
    for (const it of parsed.data.items) {
      if (it.deletedAt === null) {
        resentried.push(it.id);
      }
    }
    for (const g of parsed.data.groups) {
      if (g.deletedAt === null) {
        resentried.push(g.id);
      }
    }
    removeTombLocked(this, ...resentried);
    const werr2 = this.writeAtomicLocked();
    return werr2 === null ? { ok: true } : { ok: false, error: werr2 };
  }

  /**
   * ResetAllData wipes the vault back to the first-run state (v1.7.0,
   * DECISIONS.md §47, store.go:2046): every item, group and category, the
   * Trash, the deletion memory AND every automatic backup are erased. No
   * pre-reset backup is taken: a reset that quietly kept a copy of
   * everything would defeat its own purpose — the user confirms a
   * destructive action, exactly like EmptyTrash.
   */
  ResetAllData(keepSettings: boolean): OkResult {
    const werr = this.assertWritable();
    if (werr !== null) {
      return { ok: false, error: werr };
    }
    // Erase the backups FIRST and loudly: it is the one step that can fail
    // (a file held by something), and until it succeeds the store is still
    // completely untouched — a failed reset must not leave a fresh vault
    // with the old backups still on disk, nor a half-wiped state.
    const eerr = this.eraseBackupsLocked();
    if (eerr !== null) {
      return { ok: false, error: eerr };
    }
    const fresh = StarterVault(this.appVersion, this.newID, this.now());
    if (keepSettings) {
      fresh.settings = this.data.settings;
    }
    this.data = fresh;
    // The deletion memory goes too: nothing it remembers exists anymore,
    // and a clean slate means no file left carrying the old world.
    saveTombsLocked(this, {});
    // Undo tokens and any pending banner reference a world that no longer
    // exists.
    this.undoRing.clear();
    this.undoOrder = [];
    this.recoveredNotice = null;
    const werr2 = this.writeAtomicLocked();
    return werr2 === null ? { ok: true } : { ok: false, error: werr2 };
  }

  /**
   * eraseBackupsLocked removes every file inside backups/ (v1.7.0 §47,
   * store.go:2098). The folder itself stays (a later daily backup rebuilds
   * the index); on any error the reset aborts with the store untouched.
   * Go skips subdirectories (e.IsDir()); the port's listing carries no type
   * information, so a subdirectory inside backups/ — which the store never
   * creates — would fail the remove and abort instead of being skipped.
   */
  private eraseBackupsLocked(): string | null {
    let entries: string[];
    try {
      entries = this.port.listBackups(this.backupsDir());
    } catch (e) {
      return `cannot read the backups folder: ${errMsg(e)}`;
    }
    for (const n of entries) {
      try {
        this.port.remove(joinPath(this.backupsDir(), n));
      } catch (e) {
        return `cannot erase the backup ${n}: ${errMsg(e)}`;
      }
    }
    /* §178 P0-A: every backup file died — the cached listing with them. */
    this.backupsListCache = null;
    return null;
  }

  /**
   * Reopen re-reads the data file from disk (used after external restore,
   * store.go:2120).
   */
  Reopen(): OkResult {
    this.version++; // the re-read can replace the whole snapshot
    /* §178 P0-A: Reopen follows an EXTERNAL change to the vault folder —
     * the backups listing can no longer be assumed (the cache dies with
     * the rest of the on-disk assumptions). */
    this.backupsListCache = null;
    let text: string;
    try {
      text = decodeBytes(this.port.read(this.dataFile()));
    } catch (e) {
      return { ok: false, error: errMsg(e) }; // Go: the raw read error
    }
    const parsed = this.parseVault(text);
    if (!parsed.ok) {
      return { ok: false, error: "The data file is no longer valid." };
    }
    this.data = parsed.data;
    this.readOnly = parsed.data.schemaVersion > CurrentSchemaVersion;
    this.readOnlyReason = this.readOnly ? NewerVersionMessage : null;
    // v1.4.1: same load-time guarantees as a fresh start — reload the
    // tombstone log and re-apply it to whatever the file now says.
    this.tombs = loadTombsLocked(this);
    const err = this.finishLoadLocked();
    return err === null ? { ok: true } : { ok: false, error: err };
  }

  /* ── shared internal lookups (used by the sibling modules) ── */

  /** findItem (store.go:922): a LIVE reference into data.items — mutations
   *  through it are the store's own state (the SharedMergeStore contract). */
  findItem(id: string): Item | undefined {
    for (const it of this.data.items) {
      if (it.id === id) {
        return it;
      }
    }
    return undefined;
  }

  /** findGroup (store.go:931): a LIVE reference into data.groups. */
  findGroup(id: string): Group | undefined {
    for (const g of this.data.groups) {
      if (g.id === id) {
        return g;
      }
    }
    return undefined;
  }

  /** findCategoryLocked (import.go:276). */
  findCategoryLocked(id: string): Category | undefined {
    for (const c of this.data.categories) {
      if (c.id === id) {
        return c;
      }
    }
    return undefined;
  }

  /** Index of an item by id (Go's `*existing = inc` writes through a
   *  pointer; TS replaces the array slot — the index is the pointer). */
  private itemIndex(id: string): number {
    for (let i = 0; i < this.data.items.length; i++) {
      if (this.data.items[i]!.id === id) {
        return i;
      }
    }
    return -1;
  }

  private groupIndex(id: string): number {
    for (let i = 0; i < this.data.groups.length; i++) {
      if (this.data.groups[i]!.id === id) {
        return i;
      }
    }
    return -1;
  }

  /**
   * addTombsLocked (tombstones.go:110) as a Store method: shared.ts's
   * SharedMergeStore requires it structurally (MergeSharedDuplicates calls
   * s.addTombsLocked), so the tombstones.ts function is exposed here — the
   * one Go *Store method that a landed cross-module contract pins as a
   * method.
   */
  addTombsLocked(ids: string[], iso: string): void {
    addTombsImpl(this, ids, iso);
  }
}

/* ───────────────────────────── the open path ───────────────────────────── */

/**
 * New opens (or creates) the store in dir and returns it ready to use
 * (store.go:256). Go's NewWithClock variant folds into New + SetClock (the
 * landed harness pattern, shared.test.ts). Go's os.MkdirAll(backupsDir)
 * ("cannot create data folder") is subsumed by the port's write-creates-
 * parents contract, and the data-folder lock is absent by design (4-D5).
 */
export function New(dir: string, appVersion: string, port: PersistPort): OpenResult {
  const s = new Store(dir, appVersion, port);
  s.sweepTmpFilesLocked();
  const err = s.initLocked();
  if (err !== null) {
    return { ok: false, error: err };
  }
  return { ok: true, store: s };
}

/* ─────────────── package helpers (store.go's free functions) ───────────── */

/** cleanTags (store.go:911): trims and drops empties. */
function cleanTags(tags: string[]): string[] {
  const out: string[] = [];
  for (const t of tags) {
    const trimmed = trimSpace(t);
    if (trimmed !== "") {
      out.push(trimmed);
    }
  }
  return out;
}

/**
 * cleanFields (desktop v1.17.0 §59, store.go's cleanFields): copies a
 * field list and drops rows that are entirely empty (no name AND no value —
 * the "+ Add field" affordance makes them easy to leave behind). Name/value
 * strings pass through verbatim (only whitespace around the NAME is
 * trimmed, like the item key), and the result is always a FRESH slice, so
 * callers can never alias the store's backing array. An empty result is
 * undefined so omitempty keeps the key absent.
 */
function cleanFields(fields: CustomField[] | undefined): CustomField[] | undefined {
  if (fields === undefined) {
    return undefined;
  }
  const out: CustomField[] = [];
  for (const f of fields) {
    const name = trimSpace(f.name);
    /* §174: the per-field icon emoji survives the clean verbatim, and a
     * row carrying ONLY the decoration stays too (the owner picked it —
     * dropping it silently would be hostile; the desktop's own name/value
     * drop rule is unchanged for icon-less rows). */
    const icon = f.icon !== undefined && f.icon !== "" ? f.icon : undefined;
    if (name === "" && f.value === "" && icon === undefined) {
      continue;
    }
    out.push(icon === undefined ? { name, value: f.value } : { name, value: f.value, icon });
  }
  return out.length > 0 ? out : undefined;
}

/** applyItemPatch (store.go:940): nil-pointer fields (absent properties)
 *  keep the current value. The categoryId semantics follow Go's *string:
 *  null and undefined keep, "" clears. */
function applyItemPatch(item: Item, patch: ItemPatch): void {
  if (patch.name !== undefined) {
    item.name = trimSpace(patch.name);
  }
  // Icon (§88): undefined keeps; "" clears (absent in the file).
  if (patch.icon !== undefined) {
    item.icon = patch.icon || undefined;
  }
  // IconName (§135): the icon twin — undefined keeps, "" clears.
  if (patch.iconName !== undefined) {
    item.iconName = patch.iconName || undefined;
  }
  if (patch.key !== undefined) {
    item.key = trimSpace(patch.key);
  }
  if (patch.value !== undefined) {
    item.value = patch.value;
  }
  if (patch.note !== undefined) {
    item.note = patch.note;
  }
  if (patch.categoryId !== undefined && patch.categoryId !== null) {
    if (patch.categoryId === "") {
      item.categoryId = null;
    } else {
      item.categoryId = patch.categoryId;
    }
  }
  if (patch.tags !== undefined) {
    item.tags = cleanTags(patch.tags);
  }
  if (patch.isSecret !== undefined) {
    item.isSecret = patch.isSecret;
  }
  if (patch.shared !== undefined) {
    item.shared = patch.shared || undefined; // omitempty: false → absent
  }
  if (patch.pinned !== undefined) {
    item.pinned = patch.pinned;
  }
  // v1.17.0 §59: present = replace the whole list ([] = clear),
  // absent = keep; visibility: present = set ("" clears), absent = keep.
  if (patch.fields !== undefined) {
    item.fields = cleanFields(patch.fields);
  }
  if (patch.visibility !== undefined) {
    item.visibility = NormalizeVisibility(patch.visibility);
  }
}

/**
 * membersToPairs (store.go:1974) — the plain member block the .txt/.md
 * EXPORTS render. Its TS twin lives in import.ts (the private-twin
 * precedent — Go shares the function across the package's files; the
 * export call sites are all there), so it is not re-declared here.
 */

/**
 * membersToCopyPairs renders the GROUP COPY block (desktop v1.17.0 §59):
 * each member's own KEY=value line followed by its custom-field lines
 * (FIELDNAME=value). The whole key sequence — member keys and field keys
 * together, in block order — dedupes through the one _2 rule, first come
 * first served, so a field named like a later member's key gets the suffix,
 * never the other way around. The .txt/.md EXPORTS keep the plain member
 * block (membersToPairs): their importers parse KEY=value lines as members,
 * so field lines would inflate a re-import; the interactive copy is the
 * convenience path, the item .md and the JSON backup the lossless ones.
 * (Go membersToCopyPairs, store.go.)
 */
function membersToCopyPairs(members: Member[]): ExchangeMember[] {
  const rows: string[] = [];
  const rawKeys: string[] = [];
  for (const m of members) {
    const key = trimSpace(m.item.key) !== "" ? trimSpace(m.item.key) : AutoKey(m.item.name);
    rawKeys.push(key);
    rows.push(m.item.value);
    if (m.item.fields !== undefined) {
      for (const f of m.item.fields) {
        rawKeys.push(FieldKey(f.name));
        rows.push(f.value);
      }
    }
  }
  const keys = DedupeKeys(rawKeys);
  return rows.map((row, i) => ({ key: keys[i]!, value: row }));
}

/** containsStr (store.go:1270). */
function containsStr(a: string[], x: string): boolean {
  for (const v of a) {
    if (v === x) {
      return true;
    }
  }
  return false;
}

function countChar(s: string, ch: string): number {
  return s.split(ch).length - 1;
}

/**
 * marshalVault (store.go:458): renders the file exactly like the reference —
 * 2-space indent, no HTML escaping (values keep <, >, & verbatim), no
 * trailing newline. That is precisely json.ts's marshalJSON (which also
 * re-escapes U+2028/U+2029 the way Go's encoder does unconditionally).
 */
function marshalVault(v: VaultData): string {
  return marshalJSON(v);
}

/**
 * Go json.MarshalIndent (used for backups/index.json here and for
 * deletions.json / fragments in the sibling modules): 2-space indent, no
 * trailing newline — and, unlike the vault encoder, HTML ESCAPING of <, >
 * & (\u003c \u003e \u0026). A private twin per file follows the house
 * precedent for Go-stdlib shims (dotenv.ts / markdown.ts; Go shares these
 * inside the package, but exporting them would widen the module's public
 * API beyond the Go package's own exported surface).
 */
function marshalIndentHTML(value: unknown): string {
  return marshalJSON(value)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026");
}

/**
 * Go marshals a map with its keys SORTED (encoding/json); JSON.stringify
 * keeps insertion order, so the record is rebuilt in sorted key order
 * before marshaling. (cmpGo: Go compares strings by UTF-8 bytes = code
 * points; JS compares UTF-16 units, which reorders astral characters.)
 */
function sortRecordKeys(record: Record<string, string>): Record<string, string> {
  const keys = Object.keys(record);
  sortStrings(keys);
  const out: Record<string, string> = {};
  for (const k of keys) {
    out[k] = record[k]!;
  }
  return out;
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

/** Go byte-wise string comparison (the shared.ts cmpGo twin — see the
 *  precedent note on marshalIndentHTML). */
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

/** Go strings.TrimSpace (unicode.IsSpace at both ends) — the GO space set,
 *  not JS trim()'s (which swaps U+0085 for U+FEFF). The dotenv.ts /
 *  markdown.ts / normalize.ts twins carry the full rationale; ids, names,
 *  keys, tags and shortcuts all trim with Go's exact semantics. */
const GO_SPACE_CLASS =
  "\\t\\n\\v\\f\\r \\u0085\\u00a0\\u1680\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000";
const LEADING_GO_SPACE = new RegExp(`^[${GO_SPACE_CLASS}]+`);
const TRAILING_GO_SPACE = new RegExp(`[${GO_SPACE_CLASS}]+$`);
function trimSpace(s: string): string {
  return s.replace(LEADING_GO_SPACE, "").replace(TRAILING_GO_SPACE, "");
}

/**
 * backupNameRe (store.go:245) — retired by §126 W4 (v0.28.0): manualNameRe
 * above parses BOTH the plain shape and the "-manual" suffix, mirroring the
 * desktop twin's single manualNameRe (store.go:279). No caller remains.
 */

/**
 * §126 W4 (v0.28.0, the desktop twin's store.go:279 — §71 W4, v1.28.0):
 * manualNameRe matches BOTH shapes (the plain daily/pre-* name and the
 * "-manual" suffix). The dailies and pre-* kinds keep today's exact name
 * bytes; the manual kind carries the suffix the owner asked to see.
 */
const manualNameRe = /^clavis-data-(\d{8})-(\d{6})(?:-manual)?\.json$/;

/**
 * tsName (store.go:481): `t.Format("clavis-data-20060102-150405.json")` —
 * the LOCAL wall clock (Go formats in the time's own location; the test
 * fixtures use time.Now()/new Date(), local in both).
 */
function tsName(t: Date): string {
  const p2 = (n: number): string => (n < 10 ? "0" + n : String(n));
  return (
    `clavis-data-${String(t.getFullYear()).padStart(4, "0")}${p2(t.getMonth() + 1)}${p2(t.getDate())}` +
    `-${p2(t.getHours())}${p2(t.getMinutes())}${p2(t.getSeconds())}.json`
  );
}

/**
 * §126 W4 (v0.28.0, the desktop twin's store.go:282): the manual backup's
 * name — the existing tsName shape + "-manual" (the spec's wording,
 * mirrored by the desktop twin's spec). The name is what RestoreBackup
 * reads and the Settings list shows.
 */
function tsNameManual(t: Date): string {
  return tsName(t).replace(/\.json$/, "-manual.json");
}

/**
 * time.Parse("20060102-150405", …) (store.go:517): parses as UTC — unlike
 * tsName, which formats local. Returns null on a non-matching stamp (the
 * regex already guarantees the digit shape; this guards the impossible
 * calendar values like month 99).
 */
function parseBackupStamp(stamp: string): Date | null {
  const m = /^(\d{4})(\d{2})(\d{2})-(\d{2})(\d{2})(\d{2})$/.exec(stamp);
  if (m === null) {
    return null;
  }
  const t = new Date(
    Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5]), Number(m[6])),
  );
  return isNaN(t.getTime()) ? null : t;
}

/** Go t.AddDate(0, 0, days) (store.go:554/634): calendar-day arithmetic on
 *  the day field, normalized (JS setDate normalizes overflow the same way). */
function addDays(t: Date, days: number): Date {
  const d = new Date(t);
  d.setDate(d.getDate() + days);
  return d;
}

/**
 * parseISO (store.go:691): time.Parse(time.RFC3339Nano, s), zero time on
 * failure. The regex is RFC3339Nano's shape (full date-time, optional
 * fraction, Z or ±hh:mm); the fraction is cut to milliseconds for the Date
 * constructor (NowISO never emits more; sub-ms differences cannot reorder
 * anything that matters). The zero time is Go's year-1 epoch so failed
 * parses sort/purge exactly like the desktop.
 */
const GO_ZERO_TIME = new Date("0001-01-01T00:00:00Z");
function parseISO(s: string): Date {
  const m = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})(?:\.(\d+))?(Z|[+-]\d{2}:\d{2})$/.exec(s);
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

/**
 * filepath.Join over the port's logical "/" separator (store.go:248):
 * trailing-slash-safe, any number of segments. Private twins of this helper
 * live in the sibling modules (the Go-stdlib-shim precedent again).
 */
function joinPath(...segments: string[]): string {
  const parts: string[] = [];
  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i]!;
    if (i === 0) {
      parts.push(seg.replace(/\/+$/, ""));
    } else if (seg !== "") {
      parts.push(seg);
    }
  }
  return parts.join("/");
}

/**
 * filepath.Base (store.go:2010): the last path component. Windows (the
 * desktop parity baseline) splits on BOTH separators, so backslashes are
 * normalized first — the markdown.ts baseName precedent. Go's "" → "."
 * edge is unreachable here ("" fails the backup-name regex either way).
 */
function baseName(p: string): string {
  let s = p.replaceAll("\\", "/");
  while (s.endsWith("/")) {
    s = s.slice(0, -1);
  }
  const slash = s.lastIndexOf("/");
  return slash >= 0 ? s.slice(slash + 1) : s;
}

/** Go's %w / %v rendering of a thrown error. */
function errMsg(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}

const textEncoder = new TextEncoder();
// Non-fatal (replacement) decoding on purpose: Go's json.Unmarshal replaces
// invalid UTF-8 inside string literals with U+FFFD instead of failing
// (encoding/json docs) — a vault with a mangled byte inside a VALUE loads
// with the replacement character on the desktop, and the same bytes must
// load the same way here; mangled bytes in structural positions break the
// JSON.parse syntax check exactly like Go's syntax error, landing in the
// corrupt-file recovery path. (The envelope's decoder is fatal: envelope
// bytes are exact or the open fails — a different contract.)
const textDecoder = new TextDecoder("utf-8");

function encodeBytes(s: string): Uint8Array {
  return textEncoder.encode(s);
}

function decodeBytes(b: Uint8Array): string {
  return textDecoder.decode(b);
}
