/**
 * KeyPort — the app-side implementation over expo-secure-store
 * (02-ARCHITECTURE §4, D34; the interface lives in the core at
 * packages/core/src/envelope/ports.ts and stays RN-free).
 *
 * §79, then §80 (owner instruction on the v0.2.0 device report): the
 * 32-byte envelope key is wrapped by the OS keystore/keychain under the
 * item name `clavis.envelope.key` WITHOUT `requireAuthentication` — a
 * plain item, readable whenever the device is unlocked. Phase 1 has NO
 * lock surface at all (no prompt, no toggle, no lock screen); the security
 * options return in a later phase, designed against a working MVP. No
 * biometric API is reachable in any code path.
 *
 * §124 (the multi-vault round, docs/specs/multi-vault.md §4): the key
 * becomes PER VAULT — `clavis.envelope.key.<vaultId>` — so key loss,
 * keystore invalidation and the key-loss screen become per-vault ("Clavis
 * can't unlock «<vault>» on this device") and one vault's invalidated key
 * never locks the others. The one-time handoff from the legacy single item
 * (`clavis.envelope.key`) rides the UNWRAP path, self-healing: when the
 * per-vault item is absent but the legacy item exists, the bytes are
 * written to the per-vault item, VERIFIED by reading back (a keystore that
 * silently dropped the write must not lose the only copy — the delete-old
 * runs only after the verify), and the legacy item deleted. This closes the
 * crash window between the data migration (registry written last) and the
 * key handoff: ANY later boot heals the key exactly where it left off.
 *
 * Failure routing (unchanged in kind, now per vault):
 * - `unwrapKey()` resolving `null` ⇔ no entry OR the key was invalidated
 *   (keystore wiped by the OS, restore to a new device) ⇒ the port's
 *   KEY_LOSS value ⇒ the D21 key-loss screen. The envelope file stays on
 *   disk untouched.
 * - `unwrapKey()` REJECTING ⇔ a v0.1.0 artifact (the item was written with
 *   `requireAuthentication: true` — the v0.1.0 install crashed at its
 *   second prompt, potentially leaving that item behind; a plain read of an
 *   auth-bound item cannot be authorized without the very prompt class
 *   that crashed) or a hard keystore failure. No user data can live behind
 *   such an item (v0.1.0 never reached a state where the owner entered
 *   any), so the session wiring routes a rejection to KEY_LOSS too — the
 *   key-loss screen's "Import a backup" / "Start a new vault" exits are
 *   exactly the right recoveries.
 */

import type { KeyLoss, KeyPort } from "@clavis/core";
import { KEY_LOSS } from "@clavis/core";
import * as SecureStore from "expo-secure-store";

/** ARCH §3 → §124: the legacy single wrapped-key item — pre-v0.23.0's only
 *  key; the migration source, kept until the per-vault handoff verifies. */
const LEGACY_KEY_ITEM = "clavis.envelope.key";

/** The secure-store options every access uses — §79/§80: no auth binding. */
function itemOptions(): SecureStore.SecureStoreOptions {
  return {
    // The wrapped key must never migrate off this device with a backup —
    // the keychain copy would be unreadable where this device's keystore/
    // keychain does not exist (D21's restore case).
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  };
}

/** The per-vault wrapped-key item: clavis.envelope.key.<vaultId>. */
function keyItemFor(vaultId: string): string {
  return `${LEGACY_KEY_ITEM}.${vaultId}`;
}

/**
 * The per-vault KeyPort (§124): wrapKey writes THIS vault's item; unwrapKey
 * reads it, healing the legacy single-key handoff when the per-vault item
 * is still absent (see the module header — write-new, verify, delete-old,
 * self-healing on any later boot).
 */
export function secureKeyPortFor(vaultId: string): KeyPort {
  const item = keyItemFor(vaultId);
  return {
    requiresAuth: false, // §80 — no lock surface anywhere in Phase 1

    async wrapKey(bytes: Uint8Array): Promise<void> {
      await SecureStore.setItemAsync(item, base64Encode(bytes), itemOptions());
    },

    async unwrapKey(): Promise<Uint8Array | KeyLoss> {
      let stored: string | null;
      try {
        stored = await SecureStore.getItemAsync(item, itemOptions());
      } catch {
        // A hard keystore failure — see the module header; D21's key-loss
        // route, never the corruption banner.
        return KEY_LOSS;
      }
      if (stored !== null) {
        // The per-vault item is authoritative: a stale legacy item (the
        // handoff died between write-new and delete-old) must never shadow
        // it — best-effort drop, the bytes never re-read from it.
        await dropItem(LEGACY_KEY_ITEM);
        return base64Decode(stored, item);
      }

      // The per-vault item is absent — the legacy handoff window.
      let legacy: string | null;
      try {
        legacy = await SecureStore.getItemAsync(LEGACY_KEY_ITEM, itemOptions());
      } catch {
        // A v0.1.0 auth-bound artifact or a hard keystore failure — the
        // module header's rejection class; D21's key-loss route.
        return KEY_LOSS;
      }
      if (legacy === null) {
        // No entry anywhere, or the OS dropped it (keystore wipe, OS
        // repair): D21 — the key-loss route, never the corruption banner.
        return KEY_LOSS;
      }

      // §124's handoff: write-new, VERIFY, delete-old. A failed write (the
      // catch) or an unverified one leaves the legacy item in place — the
      // bytes still open the vault this boot, and the next unwrap retries
      // the handoff exactly where it left off.
      try {
        await SecureStore.setItemAsync(item, legacy, itemOptions());
        const verified = await SecureStore.getItemAsync(item, itemOptions());
        if (verified === legacy) {
          await SecureStore.deleteItemAsync(LEGACY_KEY_ITEM, itemOptions());
        }
      } catch {
        /* the handoff retries on the next unwrap; the legacy bytes below
           still open the vault */
      }
      return base64Decode(legacy, LEGACY_KEY_ITEM);
    },
  };
}

/** Best-effort item drop (a missing item is fine; a dead entry failing to
 *  delete is harmless: setItemAsync overwrites either way). */
async function dropItem(item: string): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(item, itemOptions());
  } catch {
    /* see the header */
  }
}

/**
 * Drops the wrapped-key artifacts before a re-key (the key-loss "start
 * fresh" path and every create/import re-key, D21): the vault's own item
 * AND the legacy single item — a leftover entry (including a dead v0.1.0
 * auth-bound one) must not collide with the re-key's write, and a dead
 * legacy item must never resurrect through the handoff's fallback.
 */
export async function deleteWrappedKey(vaultId: string): Promise<void> {
  await dropItem(keyItemFor(vaultId));
  await dropItem(LEGACY_KEY_ITEM);
}

/* ── base64 (RFC 4648 §4) ──────────────────────────────────────────────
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