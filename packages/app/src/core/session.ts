/**
 * The vault session wiring — the app-side lifecycle glue for the §79 flows
 * (SPEC §6.1/§6.2, ARCH §3/§6, D21/D22; D17/D18/D20 as amended by §79).
 *
 * §79 (owner instruction, on the v0.1.0 device report): the app opens
 * NORMALLY by default — no PIN, no fingerprint. The lock is an opt-in
 * Settings toggle; when on, ONE expo-local-authentication prompt (with the
 * device-passcode fallback) gates the open. The vault key itself is stored
 * as a plain secure-store item (keyPort.ts, §79) — v0.1.0's
 * `requireAuthentication` keystore binding (the double-prompt exotic native
 * path that crashed the owner's POCO after the fingerprint dialog) is gone.
 *
 * This module owns the five flows; components only render and call:
 *
 * ── Cold start / return — openVault({ gate }) ─────────────────────────────
 *   The caller (App.tsx) probes the envelope file + the settings file:
 *   no vault ⇒ the Welcome landing (below); vault + lock OFF ⇒ openVault
 *   with gate:false — straight in, no prompt; vault + lock ON ⇒ gate:true —
 *   the single biometric/passcode prompt first. The gate failing or being
 *   cancelled is the retryable "auth" outcome; the vault never opens behind
 *   a cancelled prompt.
 *
 * ── First run — the Welcome landing (owner's exact shape) ────────────────
 *   "Import from Backup" | "Create new Clavis". Create: re-key + the sealed
 *   StarterVault (D22). Import: pick a desktop clavis-backup .json (or a
 *   clavis-fragment), VALIDATE it over an in-memory store first — an
 *   invalid pick touches nothing on disk — then re-key + starter +
 *   ImportBackup(replace): the imported world becomes the vault in one
 *   action.
 *
 * ── Key loss (D21) ────────────────────────────────────────────────────────
 *   The wrapped key is gone/invalidated (or is a dead v0.1.0 auth-bound
 *   artifact — keyPort.ts's header). The key-loss screen keeps both exits:
 *   "Start a new vault" (createNewVault — the old-key artifacts are wiped
 *   only by that explicit action) and "Import a backup" (the same
 *   importFromBackup as the landing; the old vault is replaced).
 *
 * ── Re-lock (D18) — the session's dispose() ───────────────────────────────
 *   AppState → background: the caller disposes the session (zeroes the
 *   in-memory key, drops the store) and renders the MASK; on return, lock
 *   ON ⇒ LOCKED again, lock OFF ⇒ openVault({ gate: false }) — the mask
 *   stays up until the silent reopen finishes. Lock clears every in-memory
 *   secret in both modes; only the PROMPT is optional now.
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
} from "@clavis/core";
import { strings } from "@clavis/strings";
import * as LocalAuthentication from "expo-local-authentication";
import { getRandomValues } from "expo-crypto";
import { deleteWrappedKey, secureKeyPort } from "./keyPort";
import { createMemPort } from "./memPort";
import {
  createSealedPersistPort,
  type SealedPersistPort,
  LOGICAL_ROOT,
  VAULT_DATA_PATH,
  wipeVaultData,
} from "./persistPort";
import { createService, type StateEnvelope } from "./serviceClient";

/* ── the view model the Library home renders ────────────────────────────── */

/** What LibraryHome needs from the redacted snapshot (values never cross — T3). */
export interface LibraryView {
  /** §5.11 first-run voice: no items and no groups yet. */
  readonly firstRun: boolean;
  readonly categories: ReadonlyArray<{
    readonly id: string;
    readonly name: string;
    readonly itemCount: number;
  }>;
  /** Live (non-trash) items + groups. */
  readonly entryCount: number;
  /** Read-only banner (§5.11) — the store's readOnlyReason is a core constant, passed through. */
  readonly readOnly: boolean;
  readonly readOnlyReason: string | null;
  /** Recovered banner (§5.11) — a core constant, passed through. */
  readonly recoveredNotice: string | null;
}

function toLibraryView(state: StateEnvelope): LibraryView {
  const live = (entry: { deletedAt: string | null }): boolean => entry.deletedAt === null;
  const items = state.data.items;
  const groups = state.data.groups;
  return {
    firstRun: items.length === 0 && groups.length === 0,
    categories: state.data.categories.map((category) => ({
      id: category.id,
      name: category.name,
      itemCount: items.filter((item) => item.categoryId === category.id && live(item)).length,
    })),
    entryCount: items.filter(live).length + groups.filter(live).length,
    readOnly: state.readOnly,
    readOnlyReason: state.readOnlyReason,
    recoveredNotice: state.recoveredNotice,
  };
}

/* ── the session ────────────────────────────────────────────────────────── */

/** An open vault: the service (GetState/Dispatch — §9.2) + re-lock hygiene. */
export interface VaultSession {
  readonly store: Store;
  /** The redacted snapshot rendered by the Library home (§9.2 seam). */
  libraryView(): LibraryView;
  /** D18: zero the in-memory key; the caller then drops every reference. */
  dispose(): void;
}

export type VaultOpenOutcome =
  | { readonly ok: true; readonly session: VaultSession }
  /** An OS auth prompt failed/cancelled — stay LOCKED (retryable, never key loss). */
  | { readonly ok: false; readonly kind: "auth" }
  /** D21 — the key cannot unwrap this vault (or did not open the envelope). */
  | { readonly ok: false; readonly kind: "keyloss" }
  /** §5.11 load-failure panel — corrupt envelope / unreadable data. */
  | { readonly ok: false; readonly kind: "loadfailed" };

/** The landing/key-loss exits: create + import (§79). */
export type VaultBootstrapOutcome =
  | { readonly ok: true; readonly session: VaultSession }
  /** The store could not be opened/bootstrapped (rare, catastrophic). */
  | { readonly ok: false; readonly kind: "loadfailed" }
  /** The backup was rejected — the core's error string, verbatim (§8.1). */
  | { readonly ok: false; readonly kind: "import"; readonly error: string };

/**
 * The opt-in gate (§6.1 as amended by §79): biometric via
 * expo-local-authentication, with the device-passcode fallback per its API.
 */
async function authenticateGate(): Promise<boolean> {
  try {
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: strings.lock.unlock,
      disableDeviceFallback: false, // the device passcode/pattern remains a valid unlock
    });
    return result.success;
  } catch {
    // A throwing prompt (OEM quirks) is a failed gate, not a crash loop:
    // the user stays on the lock screen and can try again.
    return false;
  }
}

/**
 * Opens the existing vault. `gate: true` (the lock setting is on) runs the
 * single biometric/passcode prompt FIRST — a cancelled prompt never touches
 * the key. `gate: false` opens silently (§79 default).
 */
export async function openVault(options: { gate: boolean }): Promise<VaultOpenOutcome> {
  if (options.gate) {
    const authenticated = await authenticateGate();
    if (!authenticated) {
      return { ok: false, kind: "auth" };
    }
  }
  return openExistingVault();
}

/**
 * "Create new Clavis" (the Welcome landing) and the key-loss "Start a new
 * vault" (D21) — one flow: wipe any old-key artifacts, re-key, seal the
 * StarterVault (D22). No gate: with the lock off there is nothing to prompt
 * with, and with it on the caller already sat behind one.
 */
export async function createNewVault(): Promise<VaultBootstrapOutcome> {
  const port = await rekeyFreshPort();
  if ("fail" in port) {
    return { ok: false, kind: "loadfailed" };
  }
  const outcome = openStoreWith(port.port);
  return outcome.ok
    ? { ok: true, session: outcome.session }
    : { ok: false, kind: "loadfailed" };
}

/**
 * "Import from Backup" (the Welcome landing) and the key-loss "Import a
 * backup" (D21's second exit) — validate over an in-memory store first
 * (an invalid pick changes nothing on disk), then re-key + starter vault +
 * ImportBackup(replace): the backup's world becomes the vault in one
 * action. The pre-import backup the core takes lands in the NEW vault's
 * backups/ (sealed), exactly like the desktop's import.
 */
export async function importFromBackup(jsonText: string): Promise<VaultBootstrapOutcome> {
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

  // 2. Commit — re-key (wipes the old-key artifacts: an import IS a start-
  //    fresh for the key) + starter vault, then replace with the backup.
  const port = await rekeyFreshPort();
  if ("fail" in port) {
    return { ok: false, kind: "loadfailed" };
  }
  const outcome = openStoreWith(port.port);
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
  return { ok: true, session: outcome.session };
}

/* ── internals ──────────────────────────────────────────────────────────── */

/** Opens the existing vault: plain key unwrap → envelope pre-flight → New. */
async function openExistingVault(): Promise<VaultOpenOutcome> {
  let unwrapped: Uint8Array | KeyLoss;
  try {
    unwrapped = await secureKeyPort.unwrapKey();
  } catch {
    // keyPort returns KEY_LOSS for the recoverable classes; a throw here is
    // a corrupted item (invalid base64) — the same D21 route.
    return { ok: false, kind: "keyloss" };
  }
  if (isKeyLoss(unwrapped)) {
    // D21: the wrapped key is gone or invalidated (including a dead v0.1.0
    // auth-bound artifact — keyPort.ts). The envelope file stays on disk
    // for the import exit.
    return { ok: false, kind: "keyloss" };
  }

  const port = createSealedPersistPort({ key: unwrapped, appVersion: APP_VERSION });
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
  return openStoreWith(port);
}

/**
 * Wipes the old-key artifacts (no-op on a fresh install), deletes any dead
 * wrapped-key item, and wraps a fresh 32-byte key (expo-crypto CSPRNG).
 * The starter vault is NOT written here — the caller's `New` (inside
 * openStoreWith) writes it through the returned sealed port.
 */
async function rekeyFreshPort(): Promise<
  { readonly port: SealedPersistPort } | { readonly fail: "loadfailed" }
> {
  wipeVaultData();
  await deleteWrappedKey();
  const key = new Uint8Array(ENVELOPE_KEY_BYTES);
  getRandomValues(key);
  try {
    await secureKeyPort.wrapKey(key);
  } catch {
    // A keystore write failure is catastrophic-but-retryable: nothing was
    // half-created (the wipe already ran; the vault folder is gone).
    return { fail: "loadfailed" };
  }
  return { port: createSealedPersistPort({ key, appVersion: APP_VERSION }) };
}

/** Opens the store over a sealed port (the single `New` call site). */
function openStoreWith(port: SealedPersistPort): VaultOpenOutcome {
  const opened = New(LOGICAL_ROOT, APP_VERSION, port);
  if (!opened.ok) {
    port.dispose();
    // The store's load path already exhausted its recovery branches
    // (tombstones, migration, read-only, corrupt-recovery) — what reaches
    // here is a hard §5.11 load failure.
    return { ok: false, kind: "loadfailed" };
  }
  const service = createService(opened.store);
  return {
    ok: true,
    session: {
      store: opened.store,
      libraryView: () => toLibraryView(service.GetState()),
      dispose: () => port.dispose(),
    },
  };
}
