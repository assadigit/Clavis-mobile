/**
 * KeyPort (02-ARCHITECTURE §4, D34/D36) — the port the app uses to wrap the
 * envelope key in the OS keystore/keychain.
 *
 * `packages/core` stays pure TypeScript with zero React Native imports (D36):
 * the port is an interface the app implements (expo-secure-store +
 * expo-local-authentication: item `clavis.envelope.key`, `requireAuthentication`
 * per D20); core code and tests run against in-memory fakes.
 *
 * Placement note: 02-ARCHITECTURE §4 lists the ports but fixes no file. The
 * envelope's port lives beside the envelope (src/envelope/ports.ts); the other
 * ports (PersistPort, ClipboardPort, PickerPort, SharePort, LogPort) belong to
 * the modules that consume them and are defined when those modules land.
 */

/**
 * Sentinel `unwrapKey()` returns when the wrapped key cannot be retrieved
 * (keystore invalidated by OS update, biometric re-enrollment, vault restored
 * to a new device — D21). A registered symbol, so identity survives module
 * duplication in bundlers.
 */
export const KEY_LOSS = Symbol.for("clavis.envelope.key-loss");
export type KeyLoss = typeof KEY_LOSS;

/** Type guard for the D21 key-loss sentinel. */
export function isKeyLoss(value: unknown): value is KeyLoss {
  return value === KEY_LOSS;
}

/**
 * The OS-wrapping of the random 32-byte envelope key (D34). The core's
 * envelope functions take the raw unwrapped key; this port is how the app
 * obtains it.
 *
 * `requiresAuth` records whether `unwrapKey()` itself needs a fresh OS auth
 * event (biometric/passcode). v0.1.0 pinned the literal `true` (D20: the
 * secure-store read itself was auth-gated). §79 relaxes it to `boolean`:
 * the lock is now OPT-IN, so the app-side implementation stores the key
 * without an auth binding (`false`) and — when the user turns the lock on —
 * gates the app with a plain expo-local-authentication prompt BEFORE
 * unwrapping. The field keeps the contract honest: an implementation cannot
 * silently claim one mode while implementing the other.
 */
export interface KeyPort {
  readonly requiresAuth: boolean;

  /** Stores the raw 32-byte envelope key under OS protection (first run). */
  wrapKey(bytes: Uint8Array): Promise<void>;

  /**
   * Returns the raw envelope key, or `KEY_LOSS` when the wrapped key cannot be
   * retrieved. Refusal is a VALUE, not a thrown error: the app routes it to
   * the dedicated key-loss screen (D21 — start a new vault or import a backup,
   * never the corruption banner) and never calls the envelope's open.
   */
  unwrapKey(): Promise<Uint8Array | KeyLoss>;
}
