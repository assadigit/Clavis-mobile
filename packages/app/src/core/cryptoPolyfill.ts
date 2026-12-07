/**
 * The WebCrypto global polyfill (SPEC §4/§6.2, ARCH §3).
 *
 * Hermes provides no `globalThis.crypto`, but two landed core paths need it:
 * - `@noble/ciphers`' `randomBytes` (the envelope's fresh 96-bit nonce per
 *   seal — envelope.ts) calls `globalThis.crypto.getRandomValues`;
 * - the core's `NewUUID` (normalize.ts) calls `crypto.randomUUID()`.
 *
 * expo-crypto exposes both primitives from the platform CSPRNG but — as of
 * SDK 58 — does not install the global itself, so this module does it,
 * imported FIRST from the entry (index.ts) before anything can seal or
 * generate IDs. Values never pass through here — only random bytes and
 * UUIDs, so the D12/01-ANALYSIS §4.10 "no values in logs" contract is not
 * touched.
 */

import { getRandomValues, randomUUID } from "expo-crypto";

type MinimalCrypto = Pick<typeof globalThis.crypto, "getRandomValues" | "randomUUID">;

const scope = globalThis as { crypto?: MinimalCrypto };

if (scope.crypto === undefined || typeof scope.crypto.getRandomValues !== "function") {
  // expo-crypto's signatures are structurally compatible with WebCrypto's;
  // the cast only reconciles the generic-parameter variance TS sees.
  scope.crypto = {
    getRandomValues: getRandomValues as MinimalCrypto["getRandomValues"],
    randomUUID: randomUUID as MinimalCrypto["randomUUID"],
  };
}

export {};
