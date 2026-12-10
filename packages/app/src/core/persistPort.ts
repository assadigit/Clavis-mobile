/**
 * SealedPersistPort — the app-side PersistPort over expo-file-system/next's
 * synchronous File/Directory API (02-ARCHITECTURE §2/§4, D35, DECISIONS §67).
 *
 * The store (packages/core) speaks LOGICAL paths built from the dir passed to
 * `New` — "vault/clavis-data.json", "vault/deletions.json",
 * "vault/backups/<name>" — using the desktop's file names. The plaintext
 * NEVER touches disk (D6/D32): this adapter is the layer ARCH §2 prescribes
 * that seals every vault-family write into an envelope and opens every
 * vault-family read, transparently to the store.
 *
 * ── The complete logical↔physical mapping (ARCH §3, D35) ──────────
 *
 *   LOGICAL (store)                     PHYSICAL (app sandbox)      TREATMENT
 *   vault/clavis-data.json          →   <root>/clavis-mobile-envelope  SEALED
 *                                      (the D32 envelope file: read =
 *                                      openEnvelope, write = sealEnvelope
 *                                      with a fresh nonce)
 *   vault/clavis-data.json.tmp-*    →   <root>/clavis-mobile-envelope.tmp-*
 *                                      (atomic-write temps: sealed too —
 *                                      the tmp holds the full plaintext
 *                                      payload, never unsealed on disk)
 *   vault/clavis-data.broken-*      →   <root>/clavis-mobile-envelope.broken-*
 *                                      (recoverFromBackupLocked's verbatim
 *                                      keep of damaged bytes — sealed; the
 *                                      store's "kept verbatim" refers to
 *                                      the bytes it hands this port)
 *   vault/deletions.json            →   <root>/deletions.json          PLAIN
 *   vault/deletions.json.tmp-*      →   <root>/deletions.json.tmp-*    PLAIN
 *   vault/backups/clavis-data-*.json →  <root>/backups/clavis-data-*.json
 *                                      SEALED (4-D3: a plaintext backup
 *                                      would defeat D6; same envelope
 *                                      shape, fresh nonce per copy)
 *   vault/backups/index.json        →   <root>/backups/index.json     SEALED
 *                                      (sealed with the backups family — a
 *                                      re-keyed vault cannot read the old
 *                                      index, matching the fact that it
 *                                      cannot read the old backups either)
 *
 * <root> is the port's PHYSICAL ROOT under `Paths.document`:
 *   - `["vault"]` (the default) — the pre-v0.23.0 single-vault root;
 *   - `["vaults", "<id>"]` — §124's multi-vault per-vault folder
 *     (core/vaults.ts owns the registry and the migration). The LOGICAL
 *     root ("vault") the store speaks NEVER changes — the mapping above
 *     holds verbatim inside whichever physical root the port is built on.
 *
 * Names outside the sealed set map 1:1 and stay plain (the store writes no
 * such names today; the default is explicit so a future file kind fails
 * visibly in review, not silently).
 *
 * ── Crash-safe rename (the atomic-write commit) ──────────────────────
 *
 * The port contract is os.Rename semantics: atomically move `from` onto
 * `to`. expo-file-system's `moveSync(..., { overwrite: true })` DELETES the
 * destination first (CopyMoveStrategy.kt: `target.deleteRecursively()` runs
 * before the rename) — a crash in that window loses BOTH files, and the
 * store's tmp sweep would then silently start a fresh vault. So the replace
 * path uses park-and-swap, with recovery:
 *
 *   1. moveSync(dest → dest.rename-keep, overwrite: false)   (atomic)
 *   2. moveSync(tmp  → dest,              overwrite: false)   (atomic)
 *   3. remove(dest.rename-keep)
 *
 * §84 (the v0.6.0 device report): moveSync REWRITES THE MOVED OBJECT'S URI
 * to the destination (FileSystemPath.move: `uri = finalUri` — the JS File
 * IS the native shared object; uri, name, exists and parentDirectory all
 * read the mutated uri afterwards; the .d.ts says so: "Updates the `uri`
 * property that now points to the new location"). A File handle is only
 * valid until its file moves. The original swap step reused the park's
 * `toFile` handle — which the park had just rewritten to the KEEP path —
 * and so moved the temp ONTO the parked keep: "Destination already exists"
 * (CopyMoveStrategy.LocalFile.prepareAsDestination) on EVERY replace
 * rename, i.e. every write of the data file after the first. The import
 * flow was simply the first place a second write happens (its pre-import
 * save); the store wrapped it into the pinned "cannot replace data file:
 * …" and the landing showed it. Every step below re-resolves its handles
 * (fileAt()/new File) so a mutated one is never reused, and the park is
 * idempotent: a keep left by a replace that died AFTER this port's
 * recovery pass already ran (recovery runs once, at ensureReady) is stale
 * by the parked-with-dest rule — dropped, then parked fresh.
 *
 * Every crash point is recoverable: parked-without-dest ⇒ a crash between
 * (1) and (2) ⇒ restore the parked pre-image (the store's tmp sweep then
 * discards the orphaned temp); parked-with-dest ⇒ (2) committed ⇒ the
 * parked copy is stale, delete it. The recovery pass runs lazily before
 * this port's FIRST operation (ensureReady), i.e. before the store's tmp
 * sweep can observe an inconsistent tree. Same-directory moves are plain
 * rename(2) calls on both platforms, so each step is individually atomic.
 *
 * ── Key lifetime ───────────────────────────────────────────────────
 *
 * The adapter holds the RAW 32-byte key it is constructed with (post-unlock,
 * KeyPort-unwrapped) and zeroes it in `dispose()` — the session calls that
 * on re-lock (D18) alongside dropping every reference to the store.
 */

import {
  CurrentSchemaVersion,
  openEnvelope,
  sealEnvelope,
  type PersistPort,
} from "@clavis/core";
import { Directory, File, Paths } from "expo-file-system/next";

/** The store's logical root (the dir passed to `New`) — the logical path
 *  prefix every store write speaks, unchanged under §124. */
export const LOGICAL_ROOT = "vault";

/** The logical vault data path the store reads/writes through this port. */
export const VAULT_DATA_PATH = "vault/clavis-data.json";

/** The D32 envelope file name inside the vault folder. */
const ENVELOPE_NAME = "clavis-mobile-envelope";

/** The logical vault file name (the desktop's, kept by the store). */
const DATA_FILE = "clavis-data.json";

/** Suffix used by the park-and-swap rename protocol (never swept: the store only sweeps `<name>.tmp-*`). */
const RENAME_KEEP_SUFFIX = ".rename-keep";

/** Per-process temp-name counter (Go's per-store tmpSeq equivalent). */
let tmpSeq = 0;

export interface SealedPersistOptions {
  /** The raw 32-byte envelope key, already unwrapped via KeyPort (D34). */
  readonly key: Uint8Array;
  /** Stamped into every envelope header verbatim (D52: informational, not AAD-bound). */
  readonly appVersion: string;
  /** §124: the PHYSICAL root under the app documents dir that the logical
   *  "vault/" family maps onto — `["vault"]` (the legacy single-vault
   *  root, the default) or `["vaults", "<id>"]` (the multi-vault folder,
   *  vaults.ts's vaultDirOf). The logical paths never change. */
  readonly physicalRoot?: ReadonlyArray<string>;
}

export interface SealedPersistPort extends PersistPort {
  /**
   * D18 re-lock hygiene: zero the in-memory key bytes. The session drops
   * every reference to the port and store afterwards.
   */
  dispose(): void;
}

export function createSealedPersistPort(options: SealedPersistOptions): SealedPersistPort {
  const { key, appVersion, physicalRoot = [LOGICAL_ROOT] } = options;

  let ready = false;

  /* ── name translation ─────────────────────────────────────── */

  /** Splits a logical store path into its physical parent directory + file name. */
  function resolve(logicalPath: string): { parent: Directory; name: string } {
    const segments = logicalPath.split("/");
    if (segments.length < 2 || segments[0] !== LOGICAL_ROOT) {
      throw new Error(`persistPort: path outside the vault root: ${logicalPath}`);
    }
    const name = segments[segments.length - 1]!;
    // The logical root segment ("vault") is replaced by the physical root —
    // the store's paths never know the difference (§124's mapping).
    const parent = new Directory(Paths.document, ...physicalRoot, ...segments.slice(1, -1));
    return { parent, name };
  }

  /** Logical store name → physical file name (the mapping table above). */
  function physicalName(name: string): string {
    if (name === DATA_FILE) {
      return ENVELOPE_NAME;
    }
    if (name.startsWith(`${DATA_FILE}.tmp`)) {
      return ENVELOPE_NAME + name.slice(DATA_FILE.length);
    }
    if (name.startsWith("clavis-data.broken-")) {
      return ENVELOPE_NAME + name.slice("clavis-data".length);
    }
    return name;
  }

  /** Physical file name → logical store name (the inverse, for listings). */
  function logicalName(physical: string): string {
    if (physical === ENVELOPE_NAME) {
      return DATA_FILE;
    }
    if (physical.startsWith(`${ENVELOPE_NAME}.tmp`)) {
      return DATA_FILE + physical.slice(ENVELOPE_NAME.length);
    }
    if (physical.startsWith(`${ENVELOPE_NAME}.broken-`)) {
      return "clavis-data" + physical.slice(ENVELOPE_NAME.length);
    }
    return physical;
  }

  /**
   * The sealing decision, by path: the vault file family and everything in
   * backups/ is sealed (D6/4-D3); deletions.json and its temps stay plain
   * (ARCH §3). Unknown names default to plain — loudly re-reviewable if the
   * store ever grows a new file kind.
   */
  function isSealed(logicalPath: string): boolean {
    const dir = dirOf(logicalPath);
    if (dir.endsWith("/backups")) {
      return true;
    }
    const name = logicalPath.slice(dir.length + 1);
    return (
      name === DATA_FILE ||
      name.startsWith(`${DATA_FILE}.tmp`) ||
      name.startsWith("clavis-data.broken-")
    );
  }

  function fileAt(logicalPath: string): File {
    const { parent, name } = resolve(logicalPath);
    return new File(parent, physicalName(name));
  }

  /* ── the port ─────────────────────────────────────────────── */

  const port: SealedPersistPort = {
    write(logicalPath: string, bytes: Uint8Array): void {
      ensureReady();
      const { parent, name } = resolve(logicalPath);
      // The port contract: write creates parent directories (Go's MkdirAll).
      parent.create({ intermediates: true, idempotent: true });
      const out = isSealed(logicalPath)
        ? sealEnvelope(bytes, key, appVersion, CurrentSchemaVersion)
        : bytes;
      new File(parent, physicalName(name)).writeSync(out);
    },

    read(logicalPath: string): Uint8Array {
      ensureReady();
      const raw = fileAt(logicalPath).bytesSync();
      return isSealed(logicalPath) ? openEnvelope(raw, key, CurrentSchemaVersion) : raw;
    },

    rename(from: string, to: string): void {
      ensureReady();
      // §84: a File handle is only valid until its file moves — moveSync
      // rewrites the moved object's uri to the destination. Every step
      // below re-resolves its handles (fileAt()/new File) so a mutated one
      // is never reused; the probe objects are never moved through.
      const toFile = fileAt(to);
      if (!toFile.exists) {
        // First write of this target — a plain atomic rename.
        fileAt(from).moveSync(fileAt(to), { overwrite: false });
        return;
      }
      // Replace: park the current target, move the new file in, drop the
      // parked copy. Every step is an atomic same-directory rename(2).
      const parent = toFile.parentDirectory;
      const keepName = `${toFile.name}${RENAME_KEEP_SUFFIX}`;
      const staleKeep = new File(parent, keepName);
      if (staleKeep.exists) {
        // A previous replace in this port instance's lifetime died between
        // the swap and the keep-drop (recovery runs once, at ensureReady,
        // so it can no longer clean this up). The target exists, so by the
        // parked-with-dest rule the parked copy is stale — drop it and
        // park fresh.
        staleKeep.delete();
      }
      toFile.moveSync(new File(parent, keepName), { overwrite: false }); // toFile's uri now names the keep copy
      try {
        fileAt(from).moveSync(fileAt(to), { overwrite: false });
      } catch (e) {
        // Best-effort rollback so a clean throw leaves the pre-rename
        // state; if this also fails, the lazy recovery heals on next open.
        try {
          if (!fileAt(to).exists) {
            new File(parent, keepName).moveSync(fileAt(to), { overwrite: false });
          }
        } catch {
          /* recovery will handle it */
        }
        throw e;
      }
      const keep = new File(parent, keepName);
      if (keep.exists) {
        keep.delete();
      }
    },

    remove(logicalPath: string): void {
      ensureReady();
      const f = fileAt(logicalPath);
      // Force semantics: a missing file is not an error (the store's call
      // sites tolerate os.ErrNotExist).
      if (f.exists) {
        f.delete();
      }
    },

    listBackups(logicalDir: string): string[] {
      ensureReady();
      const segments = logicalDir.split("/");
      if (segments[0] !== LOGICAL_ROOT) {
        return [];
      }
      const dir = new Directory(Paths.document, ...physicalRoot, ...segments.slice(1));
      if (!dir.exists) {
        return [];
      }
      const names: string[] = [];
      for (const entry of dir.list()) {
        names.push(logicalName(entry.name));
      }
      names.sort();
      return names;
    },

    tmpPath(base: string): string {
      // Uniqueness is the port's job (Go's per-store tmpSeq, store.go:231).
      // The `.tmp-*` shape keeps the store's sweep pattern
      // (`clavis-data.json.tmp*`) matching after the name mapping. The
      // counter is module-level so successive adapter instances (re-lock ⇒
      // new port) never reuse a name a crashed session left behind.
      tmpSeq++;
      return `${base}.tmp-${Date.now().toString(36)}-${tmpSeq}`;
    },

    dispose(): void {
      key.fill(0);
    },
  };

  /** Lazy one-shot: crash recovery before the store's first filesystem call. */
  function ensureReady(): void {
    if (!ready) {
      ready = true;
      recoverParkedFiles(rootDir(physicalRoot));
    }
  }

  return port;
}

/* ── physical root helpers ──────────────────────────────────── */

/** The port's physical root folder under the app documents dir. */
function rootDir(physicalRoot: ReadonlyArray<string>): Directory {
  return new Directory(Paths.document, ...physicalRoot);
}

/**
 * Key-loss "Start a new vault" / every re-key (D21, per vault under §124):
 * remove the target vault's physical folder before re-keying. The old
 * envelope, backups and tombstones are all sealed with the lost key —
 * unreadable forever; the explicit user action discards them (the key-loss
 * screen warns that only an earlier exported backup can bring the data
 * back). The folder is recreated on demand by the next write. Only the
 * TARGET vault's folder is ever touched — the others stay.
 */
export function wipeVaultData(physicalRoot: ReadonlyArray<string> = [LOGICAL_ROOT]): void {
  const dir = rootDir(physicalRoot);
  if (dir.exists) {
    dir.delete();
  }
}

/* ── helpers ────────────────────────────────────────────── */

function dirOf(logicalPath: string): string {
  const segments = logicalPath.split("/");
  segments.pop();
  return segments.join("/");
}

/**
 * The park-and-swap recovery pass. For every `*.rename-keep` file in the
 * vault folder or backups/: target missing ⇒ a crash happened between park
 * and swap — restore the parked pre-image (the store's tmp sweep then
 * discards the orphaned temp); target present ⇒ the swap committed — the
 * parked copy is stale, delete it.
 */
function recoverParkedFiles(root: Directory): void {
  // §124: the pass is wired by the CURRENT port instance over its own
  // physical root — a port opened for another vault heals its own tree
  // when IT is next opened (its own ensureReady).
  for (const dir of [root, new Directory(root, "backups")]) {
    if (!dir.exists) {
      continue;
    }
    for (const entry of dir.list()) {
      const physical = entry.name;
      if (!physical.endsWith(RENAME_KEEP_SUFFIX)) {
        continue;
      }
      const keep = new File(dir, physical);
      const target = new File(dir, physical.slice(0, -RENAME_KEEP_SUFFIX.length));
      if (target.exists) {
        keep.delete(); // swap committed; parked copy is stale
      } else {
        keep.moveSync(target, { overwrite: false }); // crash mid-swap: restore
      }
    }
  }
}