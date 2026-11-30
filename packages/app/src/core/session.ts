/**
 * The vault session wiring — the app-side lifecycle glue for the lock
 * (SPEC §6.1/§6.2, ARCH §3/§6, D17/D18/D20/D21/D22).
 *
 * This module owns the four flows; components only render and call:
 *
 * ── First run (no envelope file) — unlockVault() → openOrCreateVault ──────
 *   authenticateAsync gate → generate a 32-byte key (expo-crypto CSPRNG) →
 *   KeyPort.wrapKey (expo-secure-store, requireAuthentication — on Android
 *   the OS gates the WRITE too) → `New(vault, …)` over the sealed port: the
 *   store's initLocked finds no data file and writes the StarterVault
 *   (D22), which this port seals into `vault/clavis-mobile-envelope`. The
 *   envelope file's existence is the first-run probe (ARCH §3).
 *
 * ── Unlock (envelope exists) — unlockVault() → openOrCreateVault ──────────
 *   authenticateAsync gate → KeyPort.unwrapKey (requireAuthentication read —
 *   D20: the read itself gates on the fresh biometric event) →
 *   KEY_LOSS ⇒ key-loss screen; prompt failure ⇒ stay LOCKED →
 *   envelope PRE-FLIGHT OPEN (ARCH §6's "envelope open" step — before the
 *   store load, so the envelope's error classes route to their dedicated
 *   surfaces: EnvelopeKeyError ⇒ key-loss (D21), EnvelopeFormatError ⇒ the
 *   §5.11 load-failure panel; New() would otherwise collapse them into
 *   "cannot read data file") → New(vault, …) → the redacted snapshot via
 *   the service seam (SPEC §9.2).
 *
 * ── Key loss, start fresh — restartAfterKeyLoss() (D21) ───────────────────
 *   The old envelope stays on disk until the user EXPLICITLY starts fresh;
 *   then: wipe the vault folder (the old backups/tombstones are sealed with
 *   the lost key — unreadable forever), drop any dead wrapped-key item,
 *   re-key + bootstrap exactly like first run. Importing an exported backup
 *   instead is the other key-loss exit — it arrives with the import-UI
 *   phase (the keyloss.import string is already in the table for it).
 *
 * ── Re-lock (D18) — the session's dispose() ───────────────────────────────
 *   AppState → background: the caller disposes the session (zeroes the
 *   in-memory key, drops the store) and renders the MASK; active again →
 *   LOCKED with no grace. Lock clears every in-memory secret — for this
 *   slice that is the unwrapped key and the store instance.
 */

import {
  APP_VERSION,
  ENVELOPE_KEY_BYTES,
  EnvelopeKeyError,
  type KeyLoss,
  New,
  isKeyLoss,
  type Store,
} from "@clavis/core";
import { strings } from "@clavis/strings";
import * as LocalAuthentication from "expo-local-authentication";
import { getRandomValues } from "expo-crypto";
import { deleteWrappedKey, secureKeyPort } from "./keyPort";
import {
  createSealedPersistPort,
  envelopeFileExists,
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

/** An unlocked vault: the service (GetState/Dispatch — §9.2) + re-lock hygiene. */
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

/** The unlock gate (§6.1): biometric via expo-local-authentication, with the device-passcode fallback per its API (D17). */
async function authenticateGate(): Promise<boolean> {
  const result = await LocalAuthentication.authenticateAsync({
    promptMessage: strings.lock.unlock,
    disableDeviceFallback: false, // D17: device-passcode fallback per the API
  });
  return result.success;
}

/**
 * Unlock: the user-facing gate first, then first-run bootstrap or the
 * unlock/open path (see the module header for both flows).
 */
export async function unlockVault(): Promise<VaultOpenOutcome> {
  const authenticated = await authenticateGate();
  if (!authenticated) {
    return { ok: false, kind: "auth" };
  }
  return openOrCreateVault();
}

/**
 * Key-loss "Start a new vault" (D21). The gate runs again because the
 * destructive action deserves a fresh auth event (and on Android the wrap
 * write prompts anyway; on iOS a fresh item creation otherwise would not).
 */
export async function restartAfterKeyLoss(): Promise<VaultOpenOutcome> {
  const authenticated = await authenticateGate();
  if (!authenticated) {
    return { ok: false, kind: "auth" };
  }
  wipeVaultData();
  // A wrapped-key item left by the lost key may itself be dead (invalidated
  // keystore entry) — remove it so the re-key cannot collide with it.
  await deleteWrappedKey();
  return bootstrapFreshVault();
}

async function openOrCreateVault(): Promise<VaultOpenOutcome> {
  if (!envelopeFileExists()) {
    return bootstrapFreshVault();
  }

  let unwrapped: Uint8Array | KeyLoss;
  try {
    unwrapped = await secureKeyPort.unwrapKey();
  } catch {
    // The secure-store biometric prompt failed (cancel / lockout / timeout):
    // an auth-flow outcome, not key loss — the user can simply try again.
    return { ok: false, kind: "auth" };
  }
  if (isKeyLoss(unwrapped)) {
    // D21: the wrapped key is gone or invalidated. The envelope file stays
    // on disk for later attempts (e.g. an imported backup).
    return { ok: false, kind: "keyloss" };
  }

  const port = createSealedPersistPort({ key: unwrapped, appVersion: APP_VERSION });
  try {
    // ARCH §6: envelope open BEFORE the store load, so the envelope's own
    // error classes route to their dedicated surfaces (D21 / §5.11) — `New`
    // collapses port read errors into "cannot read data file". The store
    // re-reads the file inside initLocked; the double open is the accepted
    // cost of clean routing (a millisecond-scale GCM run on this file).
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

/** First-run bootstrap: generate + wrap the key, then let `New` write the sealed StarterVault (D22). */
async function bootstrapFreshVault(): Promise<VaultOpenOutcome> {
  const key = new Uint8Array(ENVELOPE_KEY_BYTES);
  getRandomValues(key);
  try {
    await secureKeyPort.wrapKey(key);
  } catch {
    return { ok: false, kind: "auth" };
  }
  return openStoreWith(createSealedPersistPort({ key, appVersion: APP_VERSION }));
}

/** Opens the store over an existing sealed port (the single `New` call site). */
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
