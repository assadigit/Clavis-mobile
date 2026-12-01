/**
 * KeyPort — the app-side implementation over expo-secure-store
 * (02-ARCHITECTURE §4, D34; the interface lives in the core at
 * packages/core/src/envelope/ports.ts and stays RN-free).
 *
 * §79 (owner override of D20's mandatory auth binding): the 32-byte envelope
 * key is wrapped by the OS keystore/keychain under the item name
 * `clavis.envelope.key` WITHOUT `requireAuthentication` — a plain item,
 * readable whenever the device is unlocked. The lock is OPT-IN: when the
 * user enables "Lock with fingerprint" in Settings, the app gates the whole
 * open flow with an expo-local-authentication prompt BEFORE unwrapping
 * (single system prompt, no keystore user-auth binding — the exotic native
 * path that crashed the owner's POCO in v0.1.0 is gone entirely).
 *
 * Failure routing:
 * - `unwrapKey()` resolving `null` ⇔ no entry OR the key was invalidated
 *   (keystore wiped by the OS, restore to a new device) ⇒ the port's
 *   KEY_LOSS value ⇒ the D21 key-loss screen. The envelope file stays on
 *   disk untouched.
 * - `unwrapKey()` REJECTING ⇔ a v0.1.0 artifact (the item was written with
 *   `requireAuthentication: true` — the v0.1.0 install crashed at its
 *   second prompt, potentially leaving that item behind; a plain read of an
 *   auth-bound item cannot be authorized without the very prompt class that
 *   crashed) or a hard keystore failure. No user data can live behind such
 *   an item (v0.1.0 never reached a state where the owner entered any), so
 *   the session wiring routes a rejection to KEY_LOSS too — the key-loss
 *   screen's "Import a backup" / "Start a new vault" exits are exactly the
 *   right recoveries.
 */

import type { KeyLoss, KeyPort } from "@clavis/core";
import { KEY_LOSS } from "@clavis/core";
import * as SecureStore from "expo-secure-store";

/** ARCH §3: the secure-store item that wraps the envelope key. */
const KEY_ITEM = "clavis.envelope.key";

/** The secure-store options every access uses — §79: no auth binding. */
function itemOptions(): SecureStore.SecureStoreOptions {
  return {
    // The wrapped key must never migrate off this device with a backup —
    // the keychain copy would be unreadable where this device's keystore/
    // keychain does not exist (D21's restore case).
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  };
}

export const secureKeyPort: KeyPort = {
  requiresAuth: false, // §79 — the opt-in lock gates app-side, before unwrap

  async wrapKey(bytes: Uint8Array): Promise<void> {
    await SecureStore.setItemAsync(KEY_ITEM, base64Encode(bytes), itemOptions());
  },

  async unwrapKey(): Promise<Uint8Array | KeyLoss> {
    let stored: string | null;
    try {
      stored = await SecureStore.getItemAsync(KEY_ITEM, itemOptions());
    } catch {
      // A v0.1.0 auth-bound item or a hard keystore failure — see the
      // module header; D21's key-loss route, never the corruption banner.
      return KEY_LOSS;
    }
    if (stored === null) {
      // No entry, or the OS dropped it (keystore wipe, OS repair):
      // D21 — the key-loss route, never the corruption banner.
      return KEY_LOSS;
    }
    return base64Decode(stored, KEY_ITEM);
  },
};

/**
 * Drops the wrapped-key item (the key-loss "start fresh" path and every
 * re-key — create/import — D21): a leftover entry (including a dead v0.1.0
 * auth-bound one) must not collide with the re-key's write. Best-effort —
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
