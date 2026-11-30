/**
 * KeyPort — the app-side implementation over expo-secure-store
 * (02-ARCHITECTURE §4, D20/D34; the interface lives in the core at
 * packages/core/src/envelope/ports.ts and stays RN-free).
 *
 * The 32-byte envelope key is wrapped by the OS keystore/keychain under the
 * item name `clavis.envelope.key` (ARCH §3) with `requireAuthentication:
 * true` — there is no non-authenticated variant (D20: the read itself gates
 * on a fresh biometric event; on Android the Keystore key is
 * user-authentication-required for ALL operations, on iOS the item is
 * `biometryCurrentSet` + `WHEN_UNLOCKED_THIS_DEVICE_ONLY`).
 *
 * Failure routing, per the expo-secure-store contract:
 * - `unwrapKey()` resolving `null` ⇔ no entry OR the key was invalidated
 *   (biometric re-enrollment, keystore invalidation, restore to a new
 *   device) ⇒ the port's KEY_LOSS value ⇒ the D21 key-loss screen. The
 *   envelope file stays on disk untouched.
 * - `unwrapKey()`/`wrapKey()` REJECTING ⇔ the authentication prompt itself
 *   failed (user cancelled, no biometrics enrolled, hardware unavailable,
 *   lockout, timeout). That is an auth-flow outcome — retryable, NOT key
 *   loss — so this adapter rethrows it as `UnlockCancelledError` and the
 *   session wiring keeps the app LOCKED. The KeyPort interface's two happy
 *   arms (bytes | KEY_LOSS) stay exactly as the core defines them; the
 *   thrown type is app-internal.
 */

import type { KeyLoss, KeyPort } from "@clavis/core";
import { KEY_LOSS } from "@clavis/core";
import * as SecureStore from "expo-secure-store";
import { strings } from "@clavis/strings";

/** ARCH §3: the secure-store item that wraps the envelope key. */
const KEY_ITEM = "clavis.envelope.key";

/** The OS-auth prompt failed (cancel / not enrolled / lockout / timeout). */
export class UnlockCancelledError extends Error {
  constructor(cause: unknown) {
    super("the device authentication prompt did not complete", { cause });
    this.name = "UnlockCancelledError";
  }
}

/** The secure-store options every access uses — D20, no un-gated variant. */
function gatedOptions(): SecureStore.SecureStoreOptions {
  return {
    requireAuthentication: true,
    // The wrapped key must never migrate off this device with a backup —
    // the keychain copy would be unreadable where the keystore/keychain
    // biometric binding does not exist (D21's restore case).
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    authenticationPrompt: strings.lock.title,
  };
}

export const secureKeyPort: KeyPort = {
  requiresAuth: true,

  async wrapKey(bytes: Uint8Array): Promise<void> {
    try {
      await SecureStore.setItemAsync(KEY_ITEM, base64Encode(bytes), gatedOptions());
    } catch (e) {
      throw new UnlockCancelledError(e);
    }
  },

  async unwrapKey(): Promise<Uint8Array | KeyLoss> {
    let stored: string | null;
    try {
      stored = await SecureStore.getItemAsync(KEY_ITEM, gatedOptions());
    } catch (e) {
      throw new UnlockCancelledError(e);
    }
    if (stored === null) {
      // No entry, or the OS invalidated the key (biometrics changed):
      // D21 — the key-loss route, never the corruption banner.
      return KEY_LOSS;
    }
    return base64Decode(stored, KEY_ITEM);
  },
};

/**
 * Drops the wrapped-key item (the key-loss "start fresh" path, D21): an
 * invalidated entry must not collide with the re-key's write. Best-effort —
 * a missing item is fine; the subsequent wrapKey overwrites either way.
 */
export async function deleteWrappedKey(): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(KEY_ITEM);
  } catch {
    /* a dead entry failing to delete is harmless: setItemAsync overwrites */
  }
}

/* ── base64 (RFC 4648 §4) ──────────────────────────────────────────────────
 * expo-secure-store stores strings; the raw 32-byte key travels as standard
 * padded base64. A local codec (like the envelope module's, which keeps its
 * own) avoids any dependency on a DOM/btoa polyfill. */

const BASE64_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

export function base64Encode(bytes: Uint8Array): string {
  let out = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const byte0 = bytes[i]!;
    const byte1 = i + 1 < bytes.length ? bytes[i + 1]! : 0;
    const byte2 = i + 2 < bytes.length ? bytes[i + 2]! : 0;
    out += BASE64_ALPHABET[byte0 >> 2]!;
    out += BASE64_ALPHABET[((byte0 & 0x03) << 4) | (byte1 >> 4)]!;
    out += i + 1 < bytes.length ? BASE64_ALPHABET[((byte1 & 0x0f) << 2) | (byte2 >> 6)]! : "=";
    out += i + 2 < bytes.length ? BASE64_ALPHABET[byte2 & 0x3f]! : "=";
  }
  return out;
}

function base64Decode(text: string, what: string): Uint8Array {
  if (text.length === 0 || text.length % 4 !== 0) {
    throw new Error(`invalid base64 in secure-store item ${what}`);
  }
  let padding = 0;
  if (text.endsWith("==")) {
    padding = 2;
  } else if (text.endsWith("=")) {
    padding = 1;
  }
  const out = new Uint8Array((text.length / 4) * 3 - padding);
  let acc = 0;
  let bits = 0;
  let offset = 0;
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code === 61 /* "=" */) {
      continue;
    }
    const value = BASE64_ALPHABET.indexOf(text[i]!);
    if (value < 0) {
      throw new Error(`invalid base64 in secure-store item ${what}`);
    }
    acc = (acc << 6) | value;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      out[offset++] = (acc >>> bits) & 0xff;
      acc &= (1 << bits) - 1;
    }
  }
  return out;
}
