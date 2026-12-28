/**
 * The vault session wiring — the app-side lifecycle glue for the §80 flows
 * (SPEC §6.1/§6.2, ARCH §3/§6, D21/D22; D17/D18/D20 as amended by §79, then
 * §80; the multi-vault round §124 reshapes the boot/create/import paths over
 * the registry — core/vaults.ts, docs/specs/multi-vault.md).
 *
 * §80 (owner instruction, on the v0.2.0 device report): Phase 1 has NO lock
 * surface at all. The app opens straight in — no PIN, no fingerprint, no
 * lock screen, no Settings toggle — the objective is a working MVP; the
 * security options return in a later phase, designed against a working app.
 * There is no expo-local-authentication dependency anywhere in the project,
 * and the vault key is a plain secure-store item (keyPort.ts, §79/§124) — no
 * biometric API is reachable in any code path, robust whatever the OEM.
 *
 * This module owns the flows; components only render and call:
 *
 * ── Cold start / return — openVault(id) ──────────────────────────────
 *   The caller (App.tsx) boots through ensureVaultLayout() (the §124 seam:
 *   the one-time legacy migration, the registry heal, the active
 *   resolution) and hands the resolved id here: per-vault key unwrap
 *   (keyPort.ts's item per vault, the legacy handoff self-healing inside
 *   it) → envelope pre-flight on THAT vault's folder → New. §80: straight
 *   in, no prompt. Every successful open stamps the registry's
 *   lastOpenedAt + the per-device pointer (the Obsidian reopen rule).
 *
 * ── First run — the Welcome landing (owner's exact shape) ────────────
 *   "Import from backup" | "Create a new vault" (labels reworded by the
 *   owner on the v0.4.0 report, §82). Under §124 these operate on the
 *   TARGET vault: the registry's active one (an empty vault's create
 *   re-keys it in place — §82's pre-setup rule; a key-loss vault's create
 *   re-keys THAT vault — one vault's dead key never locks the others), or,
 *   with no vaults at all, the FIRST vault (created into the registry as
 *   "Main", the desktop's createFirst rule, mobile-shaped: nothing is
 *   auto-created — the landing's tap is the creation).
 *
 * ── New vault (the switcher's "New vault…") — createAdditionalVault ─
 *   A NEW registry entry + folder + a fresh per-vault key + the starter
 *   vault, switched to in one action. The other vaults' data and keys are
 *   never touched (§124: sealed worlds).
 *
 * ── Key loss (D21, per vault under §124) ──────────────────────────────
 *   The wrapped key is gone/invalidated for THE VAULT being opened (or is a
 *   dead v0.1.0 auth-bound artifact — keyPort.ts's header). The key-loss
 *   screen keeps both exits, both targeting that vault: "Start a new vault"
 *   (createNewVault(targetId) — the old-key artifacts are wiped only by
 *   that explicit action) and "Import a backup" (the same import, into the
 *   re-keyed target).
 *
 * ── Re-lock (D18) — the session's dispose() ──────────────────────────
 *   AppState → background: the caller disposes the session (zeroes the
 *   in-memory key, drops the store) and renders the MASK; on return,
 *   openVault(activeId) reopens silently — the mask stays up until it
 *   finishes. Backgrounding still clears every in-memory secret; the
 *   PROMPT class is gone entirely in Phase 1 (§80).
 */

import {
  APP_VERSION,
  ENVELOPE_KEY_BYTES,
  EnvelopeKeyError,
  ImportBackup,
  ImportBackupPreview,
  type KeyLoss,
  New,
  isKeyLoss,
  type Store,
  type VaultData,
} from "@clavis/core";
import { getRandomValues } from "expo-crypto";
import { createClipboardPort } from "./clipboardPort";
import { deleteWrappedKey, secureKeyPortFor } from "./keyPort";
import { buildLibraryModel, type LibraryModel } from "./libraryModel";
import { loadSearchRedact, saveSearchRedact } from "./searchPref";
import { createMemPort } from "./memPort";
import {
  createSealedPersistPort,
  type SealedPersistPort,
  LOGICAL_ROOT,
  VAULT_DATA_PATH,
  wipeVaultData,
} from "./persistPort";
import { createService, type StateEnvelope } from "./serviceClient";
import {
  DEFAULT_VAULT_NAME,
  VAULTS_DIR,
  createVaultEntry,
  ensureVaultLayout,
  envelopeExistsFor,
  stampOpenedVault,
  type VaultEntry,
} from "./vaults";

/* ── the view model the Library home renders ────────────────────── */

/** What LibraryHome needs — §85's LibraryModel (every live entry visible).
 *  Re-exported so the screens import it from their session seam. */
export type { LibraryModel } from "./libraryModel";

/** What LibraryHome needs from the redacted snapshot (values never cross — T3).
 *  §85: v2 — the full model (rows, chips, counts) from libraryModel.ts; the
 *  v0.2.0 toLibraryView() hid uncategorized items and every group, which the
 *  v0.7.0 device report read as "only 10% of my data imported".
 *  §126 W2: the store's FULL VaultData is handed in beside the redacted
 *  envelope (the content index is built IN-PROCESS — no envelope crossed),
 *  gated on the LIVE search-scope state (device-local, never the vault).
 */
function toLibraryView(state: StateEnvelope, fullData: VaultData, searchRedact: boolean): LibraryModel {
  return buildLibraryModel(state, fullData, searchRedact);
}

/* ── the session ────────────────────────────────────────────── */

/** §176 P0-1: the app's flush scheduler — the disk work runs when the
 *  JS thread goes idle (after the tap's frame commits; RN 0.88 retired
 *  InteractionManager from core and its removal notice recommends exactly
 *  this primitive), with a bounded timeout as the backstop so the on-disk
 *  state can never trail the in-memory vault by more than 750 ms. The
 *  scheduled task is idempotent (the store's drain no-ops on an empty
 *  queue), so a double trigger is safe by construction. */
const FLUSH_BACKSTOP_MS = 750;

function scheduleFlushAfterInteraction(run: () => void): void {
  const idle = (globalThis as { requestIdleCallback?: (fn: () => void, opts?: { timeout: number }) => number })
    .requestIdleCallback;
  if (typeof idle === "function") {
    idle(() => run(), { timeout: FLUSH_BACKSTOP_MS });
    return;
  }
  // The fallback (older WebViews without requestIdleCallback): the next
  // macrotask — still after the current commit.
  setTimeout(run, 0);
}

/** An open vault: the service (GetState/Dispatch — §9.2) + re-lock hygiene.
 *  §124: the session names its vault — the export filename's slug and the
 *  UI's switcher read it from here. */
export interface VaultSession {
  /** The open vault's registry id (§124 — the per-vault key + folder). */
  readonly vaultId: string;
  /** The open vault's registry name (renames are registry-only, Q2=A). */
  readonly vaultName: string;
  readonly store: Store;
  /** §126 W2: the LIVE search-scope state (device-local — read at model
   *  build; a flip re-reads the model for an instant re-index). */
  searchRedact: boolean;
  libraryView(): LibraryModel;
  /** §126 W2: flips the live scope and re-reads the model (the Settings
   *  row's one call — an instant re-index, no restart). */
  setSearchRedact(next: boolean): void;
  /** §85: the screens' dispatch seam — actions through the service (the
   *  values never cross to the UI: copy/getValue/getGroupDocument read them
   *  inside the core and return metadata only, T3). */
  dispatch(action: string, payload: Record<string, unknown>): Record<string, unknown>;
  /** D18: zero the in-memory key; the caller then drops every reference. */
  dispose(): void;
}

export type VaultOpenOutcome =
  | { readonly ok: true; readonly session: VaultSession }
  /** D21 — the key cannot unwrap this vault (or did not open the envelope). */
  | { readonly ok: false; readonly kind: "keyloss" }
  /** §5.11 load-failure panel — corrupt envelope / unreadable data / the
   *  §124 seam's migration failure. */
  | { readonly ok: false; readonly kind: "loadfailed" };

/** The landing/key-loss exits: create + import (§79), §124-shaped. */
export type VaultBootstrapOutcome =
  | { readonly ok: true; readonly session: VaultSession; /** §85: the import summary's added count, for the "Imported N entries" notice. */ readonly importedCount: number | null }
  /** The store could not be opened/bootstrapped (rare, catastrophic). */
  | { readonly ok: false; readonly kind: "loadfailed" }
  /** The backup was rejected — the core's error string, verbatim (§8.1). */
  | { readonly ok: false; readonly kind: "import"; readonly error: string };

/** The vault-switcher's "New vault…" outcome: the new session + its id. */
export type VaultCreateOutcome =
  | { readonly ok: true; readonly session: VaultSession; readonly id: string }
  | { readonly ok: false; readonly kind: "loadfailed" };

/**
 * Opens an EXISTING vault by id — straight in, no prompt (§80; §124: the
 * per-vault key + folder). The envelope pre-flight only guards the
 * envelope's own error classes (D21 / §5.11): a vault folder WITHOUT an
 * envelope (freshly created, or recreated after a folder loss — the
 * registry guarantees the folder) falls through to New, which writes the
 * StarterVault — the §82 empty-vault landing's path. A successful open
 * stamps the registry's lastOpenedAt + the per-device pointer (the
 * Obsidian reopen rule, §124's active record).
 */
export async function openVault(vaultId: string, entries?: ReadonlyArray<VaultEntry>): Promise<VaultOpenOutcome> {
  let unwrapped: Uint8Array | KeyLoss;
  try {
    unwrapped = await secureKeyPortFor(vaultId).unwrapKey();
  } catch {
    // keyPort returns KEY_LOSS for the recoverable classes; a throw here is
    // a corrupted item (invalid base64) — the same D21 route.
    return { ok: false, kind: "keyloss" };
  }
  if (isKeyLoss(unwrapped)) {
    // D21: the wrapped key is gone or invalidated for THIS vault
    // (including a dead v0.1.0 auth-bound artifact — keyPort.ts). The
    // envelope file stays on disk for the import exit.
    return { ok: false, kind: "keyloss" };
  }

  const port = createSealedPersistPort({
    key: unwrapped,
    appVersion: APP_VERSION,
    physicalRoot: [VAULTS_DIR, vaultId],
  });
  if (envelopeExistsFor(vaultId)) {
    try {
      // ARCH §6: envelope open BEFORE the store load, so the envelope's own
      // error classes route to their dedicated surfaces (D21 / §5.11).
      port.read(VAULT_DATA_PATH);
    } catch (e) {
      port.dispose();
      if (e instanceof EnvelopeKeyError) {
        return { ok: false, kind: "keyloss" };
      }
      return { ok: false, kind: "loadfailed" };
    }
  }
  const name = vaultNameOf(vaultId, entries);
  const outcome = openStoreWith(port, vaultId, name);
  if (outcome.ok) {
    // The Obsidian reopen rule: the registry stamp + the per-device
    // pointer (§124's active record; best-effort — see stampOpenedVault).
    await stampOpenedVault(vaultId);
  }
  return outcome;
}

/**
 * "Create a new vault" (the Welcome landing) and the key-loss "Start a new
 * vault" (D21) — one flow over the §124 TARGET: the caller's explicit vault
 * (the key-loss vault), else the registry's active vault (§82: an empty
 * vault's create re-keys it in place), else — with NO vaults at all — the
 * FIRST vault, registered as "Main" (the desktop's createFirst rule,
 * mobile-shaped: nothing is auto-created, the landing's tap IS the
 * creation). Re-key + the sealed StarterVault (D22). No gate (§80).
 */
export async function createNewVault(targetVaultId?: string | null): Promise<VaultBootstrapOutcome> {
  const target = await resolveTarget(targetVaultId);
  if ("fail" in target) {
    return { ok: false, kind: "loadfailed" };
  }
  const port = await rekeyFreshPort(target.id);
  if ("fail" in port) {
    return { ok: false, kind: "loadfailed" };
  }
  const outcome = openStoreWith(port.port, target.id, target.name);
  if (outcome.ok) {
    await stampOpenedVault(target.id);
    return { ok: true, session: outcome.session, importedCount: null };
  }
  return { ok: false, kind: "loadfailed" };
}

/**
 * The vault switcher's "New vault…" (§124): a NEW registry entry + folder +
 * a fresh per-vault key + the StarterVault, switched to in one action. The
 * other vaults are never touched — sealed worlds. A blank name is refused
 * (the dialog validates first; the defensive refusal surfaces as the
 * load-failed panel, which never happens through the UI).
 */
export async function createAdditionalVault(name: string): Promise<VaultCreateOutcome> {
  const created = createVaultEntry(name);
  if ("error" in created) {
    return { ok: false, kind: "loadfailed" };
  }
  const port = await rekeyFreshPort(created.id);
  if ("fail" in port) {
    return { ok: false, kind: "loadfailed" };
  }
  const outcome = openStoreWith(port.port, created.id, created.name);
  if (outcome.ok) {
    await stampOpenedVault(created.id);
    return { ok: true, session: outcome.session, id: created.id };
  }
  return { ok: false, kind: "loadfailed" };
}

/**
 * "Import from Backup" (the Welcome landing) and the key-loss "Import a
 * backup" (D21's second exit) — validate over an in-memory store first
 * (an invalid pick changes nothing on disk), then re-key + starter vault +
 * ImportBackup(replace): the backup's world becomes the TARGET vault in one
 * action. The pre-import backup the core takes lands in the NEW vault's
 * backups/ (sealed), exactly like the desktop's import.
 */
export async function importFromBackup(
  jsonText: string,
  targetVaultId?: string | null,
): Promise<VaultBootstrapOutcome> {
  // 1. Validate — in memory only; the key-loss screen's old vault must
  //    survive an invalid pick byte-identical.
  const probe = New(LOGICAL_ROOT, APP_VERSION, createMemPort());
  if (!probe.ok) {
    return { ok: false, kind: "loadfailed" };
  }
  const preview = ImportBackupPreview(probe.store, jsonText);
  if (!preview.valid) {
    // The core always sets its pinned error on invalid (§8.1 constant); the
    // fallback keeps the type honest without inventing new copy.
    return { ok: false, kind: "import", error: preview.error ?? "Not a valid Clavis backup file." };
  }

  // 2. Commit — re-key (wipes the old-key artifacts of the TARGET vault
  //    only: an import IS a start-fresh for the key) + starter vault, then
  //    replace with the backup.
  const target = await resolveTarget(targetVaultId);
  if ("fail" in target) {
    return { ok: false, kind: "loadfailed" };
  }
  const port = await rekeyFreshPort(target.id);
  if ("fail" in port) {
    return { ok: false, kind: "loadfailed" };
  }
  const outcome = openStoreWith(port.port, target.id, target.name);
  if (!outcome.ok) {
    return { ok: false, kind: "loadfailed" };
  }
  const applied = ImportBackup(outcome.session.store, "replace", jsonText);
  if (!applied.ok) {
    // Near-impossible after a passed preview (only the read-only refusal
    // reaches here) — surface the core's error verbatim (§8.1). The disk
    // then holds the fresh starter vault, which opens normally next time.
    outcome.session.dispose();
    return { ok: false, kind: "import", error: applied.error };
  }
  await stampOpenedVault(target.id);
  // §85: the replace-mode summary counts everything the backup brought
  // (items + groups) — the Library shows "Imported N entries" so the owner
  // can SEE the import was complete (the v0.7.0 report could not tell).
  return { ok: true, session: outcome.session, importedCount: applied.summary.added };
}

/* ── internals ──────────────────────────────────────────── */

/** The create/import target: the caller's explicit vault, else the active
 *  vault, else the FIRST vault (minted into the registry as "Main"). */
async function resolveTarget(
  explicit: string | null | undefined,
): Promise<{ readonly id: string; readonly name: string } | { readonly fail: "loadfailed" }> {
  const layout = await ensureVaultLayout();
  if (!layout.ok) {
    return { fail: "loadfailed" };
  }
  if (explicit != null) {
    return { id: explicit, name: vaultNameOf(explicit, layout.entries) };
  }
  if (layout.entries.length > 0 && layout.activeId !== null) {
    return { id: layout.activeId, name: vaultNameOf(layout.activeId, layout.entries) };
  }
  // No vaults at all — the FIRST vault (the Welcome landing's tap).
  const created = createVaultEntry(DEFAULT_VAULT_NAME);
  if ("error" in created) {
    return { fail: "loadfailed" };
  }
  return { id: created.id, name: created.name };
}

/** The vault's registry name (the id is the fallback — a scan-rebuilt
 *  registry names vaults by id until renamed). */
function vaultNameOf(id: string, entries?: ReadonlyArray<VaultEntry>): string {
  return entries?.find((e) => e.id === id)?.name ?? id;
}

/**
 * Wipes the TARGET vault's old-key artifacts (no-op on a fresh folder),
 * deletes that vault's wrapped-key items (per-vault AND the legacy single
 * item — a dead artifact must never resurrect through the handoff
 * fallback), and wraps a fresh 32-byte key (expo-crypto CSPRNG). The
 * starter vault is NOT written here — the caller's `New` (inside
 * openStoreWith) writes it through the returned sealed port.
 */
async function rekeyFreshPort(
  vaultId: string,
): Promise<{ readonly port: SealedPersistPort } | { readonly fail: "loadfailed" }> {
  wipeVaultData([VAULTS_DIR, vaultId]);
  await deleteWrappedKey(vaultId);
  const key = new Uint8Array(ENVELOPE_KEY_BYTES);
  getRandomValues(key);
  try {
    await secureKeyPortFor(vaultId).wrapKey(key);
  } catch {
    // A keystore write failure is catastrophic-but-retryable: nothing was
    // half-created (the wipe already ran; the vault folder is gone).
    return { fail: "loadfailed" };
  }
  return {
    port: createSealedPersistPort({ key, appVersion: APP_VERSION, physicalRoot: [VAULTS_DIR, vaultId] }),
  };
}

/** Opens the store over a sealed port (the single `New` call site). */
function openStoreWith(port: SealedPersistPort, vaultId: string, vaultName: string): VaultOpenOutcome {
  const opened = New(LOGICAL_ROOT, APP_VERSION, port);
  if (!opened.ok) {
    port.dispose();
    // The store's load path already exhausted its recovery branches
    // (tombstones, migration, read-only, corrupt-recovery) — what reaches
    // here is a hard §5.11 load failure.
    return { ok: false, kind: "loadfailed" };
  }
  // §85: the clipboard port is wired — copy becomes real (the D36 seam
  // over modules/clipboard-html; fail-closed when the native side is gone).
  const service = createService(opened.store, createClipboardPort());
  /* §126 W2: the search-scope state — device-local (never the vault), read
   * once at open (the async load lands before any model read in practice;
   * Settings' row re-syncs it on every flip). The closure reads it live so
   * a flip is an instant re-index with no restart. */
  let searchRedact = true; // the safe default until the pref lands
  void loadSearchRedact().then((loaded) => {
    searchRedact = loaded;
  });
  /* §176 P0-2: the model cache. Every State()-visible change bumps the
   * store's version (writes, BackupNow, notice clears, restores — the
   * service's stateMap memoization rides the same key), so the session
   * caches its LibraryModel on (version, searchRedact) and rebuilds ONLY
   * on a real vault change. Before this round the pipeline built the
   * model TWO–THREE times per mutation (the shell's refresh + the home's
   * reRead + any remount initializer) — each one a full GetState
   * redaction walk PLUS a native listBackups listing; now one build per
   * mutation serves every consumer, and a tab remount reads the cache. */
  let modelCache: { version: number; redact: boolean; model: LibraryModel } | null = null;
  /* §176 P0-1: the interaction-first write queue — the tap's frame commits
   * before the seal+write runs (boot writes already landed synchronously
   * inside New; every RUNTIME persist now rides the queue). */
  opened.store.EnableDeferredWrites(scheduleFlushAfterInteraction);
  return {
    ok: true,
    session: {
      vaultId,
      vaultName,
      store: opened.store,
      /* §126 W2: the LIVE scope — a getter over the closure variable, so
       * the interface's `searchRedact` reads the truth at call time (the
       * placeholder above is never observed: Object.defineProperty
       * installs the getter over it). */
      get searchRedact() {
        return searchRedact;
      },
      libraryView: () => {
        const version = opened.store.Version();
        if (modelCache !== null && modelCache.version === version && modelCache.redact === searchRedact) {
          return modelCache.model;
        }
        const model = toLibraryView(service.GetState(), opened.store.data, searchRedact);
        modelCache = { version, redact: searchRedact, model };
        return model;
      },
      setSearchRedact: (next: boolean) => {
        searchRedact = next;
        void saveSearchRedact(next);
      },
      /* §178 P0-C: the LIGHT dispatch — the app never reads the response's
       * embedded state (only the extras), so the per-mutation full-envelope
       * JSON round-trip rides only the Go-parity default (the tests). */
      dispatch: (action: string, payload: Record<string, unknown>) =>
        service.DispatchLight(action, JSON.stringify(payload)),
      dispose: () => {
        /* §176 P0-1: the durability exit — everything the queue still owes
         * the disk lands BEFORE the key zeroes (a pending seal cannot run
         * after dispose: the key bytes are gone). */
        try {
          opened.store.FlushPendingWrites();
        } catch {
          /* the seal's own failure path already flipped the store
           * read-only; disposing must still zero the key */
        }
        port.dispose();
      },
    },
  };
}
