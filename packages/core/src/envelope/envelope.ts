/**
 * The mobile-only vault envelope (SPEC §4, ARCH §3; D32–D35).
 *
 * The desktop writes `clavis-data.json` in plaintext (its `encryption` hook
 * unused); mobile never lets those bytes touch disk unsealed (D6/D32). This
 * module seals and opens `vault/clavis-mobile-envelope`:
 *
 *   payload   the byte-exact `clavis-data.json` bytes — the caller (the store)
 *             marshals them; this module never builds or parses vault JSON;
 *   cipher    AES-256-GCM via @noble/ciphers (D33), 32-byte key;
 *   nonce     fresh random 96 bits per seal, never reused (test-pinned);
 *   AAD       "clavis-mobile-envelope|1|<schemaVersion>" (D32) — a tampered
 *             format, envelopeVersion or schemaVersion fails the open;
 *   file      the JSON header `{format, envelopeVersion, appVersion, nonce,
 *             ciphertext}` with keys in exactly that order (D32), serialized
 *             with the core's `marshalJSON` discipline (2-space indent, no
 *             trailing newline), nonce and ciphertext as RFC 4648 §4 base64
 *             (standard alphabet, `=` padding). @noble/ciphers appends GCM's
 *             16-byte tag to the ciphertext (ciphertext ‖ tag).
 *
 * This module takes a RAW 32-byte key. Wrapping that key in the OS
 * keystore/keychain is the app's job through `KeyPort` (./ports; D34) — tests
 * use an in-memory fake. Randomness comes from @noble/ciphers' `randomBytes`
 * (the runtime's global CSPRNG: Node in tests, Expo's `getRandomValues` in
 * the app).
 *
 * Envelope errors are mobile-only (no desktop parity to keep) but stable —
 * error surfaces must not drift (D38's spirit). A small class set the app can
 * branch on:
 *
 *   EnvelopeFormatError  the file is not a well-formed clavis-mobile-envelope
 *                        of a version we understand — corruption or a foreign
 *                        file, NOT key loss;
 *   EnvelopeKeyError     the key did not open the envelope — authentication
 *                        failed. GCM cannot tell a wrong key from altered
 *                        sealed bytes apart; D21's causes (keystore
 *                        invalidated, biometric re-enrollment, vault restored
 *                        to a new device) are all key-side, so the app routes
 *                        this to the dedicated key-loss screen and leaves the
 *                        envelope file on disk for later attempts.
 */

import { gcm } from "@noble/ciphers/aes.js";
import { randomBytes } from "@noble/ciphers/utils.js";
import { marshalJSON } from "../store/json";

/** Header discriminator (D32). */
export const ENVELOPE_FORMAT = "clavis-mobile-envelope";

/** Envelope format version (D32: `envelopeVersion: 1`). */
export const ENVELOPE_VERSION = 1;

/** Envelope key length in bytes — AES-256 (D34: random 32-byte data key). */
export const ENVELOPE_KEY_BYTES = 32;

/** Fresh per-seal nonce length in bytes — 96 bits (SPEC §4). */
export const ENVELOPE_NONCE_BYTES = 12;

/** GCM authentication tag length in bytes (appended to the ciphertext). */
export const ENVELOPE_TAG_BYTES = 16;

/** Stable error code: the file is not a well-formed envelope of a known version. */
export const ENVELOPE_ERROR_FORMAT = "clavis.envelope.format";

/** Stable error code: the key did not open the envelope (the D21 key-loss route). */
export const ENVELOPE_ERROR_KEY = "clavis.envelope.key";

/**
 * The sealed file's JSON header. Property order is the wire order (D32):
 * format, envelopeVersion, appVersion, nonce, ciphertext — `sealEnvelope`
 * builds the literal in exactly this order.
 */
export interface EnvelopeHeader {
  format: typeof ENVELOPE_FORMAT;
  envelopeVersion: typeof ENVELOPE_VERSION;
  appVersion: string;
  nonce: string;
  ciphertext: string;
}

/** Base class of every envelope failure (never thrown directly). */
export class EnvelopeError extends Error {
  /** Stable machine-readable code (`clavis.envelope.*`). */
  readonly code: string;

  constructor(code: string, message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = "EnvelopeError";
    this.code = code;
  }
}

/** The file is not a well-formed clavis-mobile-envelope we understand. */
export class EnvelopeFormatError extends EnvelopeError {
  constructor(message: string, options?: ErrorOptions) {
    super(ENVELOPE_ERROR_FORMAT, message, options);
    this.name = "EnvelopeFormatError";
  }
}

/**
 * The key did not open the envelope: authentication failed (wrong key, or
 * altered nonce/ciphertext bytes). The app routes this to the dedicated
 * key-loss screen (D21), never the corruption banner, and leaves the envelope
 * file on disk for later attempts.
 */
export class EnvelopeKeyError extends EnvelopeError {
  constructor(message: string, options?: ErrorOptions) {
    super(ENVELOPE_ERROR_KEY, message, options);
    this.name = "EnvelopeKeyError";
  }
}

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder("utf-8", { fatal: true });

/**
 * Seals the byte-exact `clavis-data.json` bytes into envelope-file bytes.
 *
 * @param payload  the vault bytes exactly as the store marshaled them (this
 *                 module treats them as opaque);
 * @param key      the raw 32-byte envelope key (unwrapped by the caller via
 *                 KeyPort, D34);
 * @param appVersion  stamped into the header verbatim (D52: any string is safe
 *                 — it is informational, not AAD-bound);
 * @param schemaVersion  the vault schema version bound into the AAD. Defaults
 *                 to `1`, the only schema version the core writes
 *                 (CurrentSchemaVersion, 01-ANALYSIS §2; pinned at 1 by D3/D52).
 * @returns the bytes of `vault/clavis-mobile-envelope` (hand to
 *          `PersistPort.write`).
 * @throws EnvelopeKeyError if `key` is not exactly 32 bytes.
 */
export function sealEnvelope(
  payload: Uint8Array,
  key: Uint8Array,
  appVersion: string,
  schemaVersion: number = 1,
): Uint8Array {
  requireEnvelopeKey(key);
  const nonce = randomBytes(ENVELOPE_NONCE_BYTES);
  const ciphertext = gcm(key, nonce, aadBytes(schemaVersion)).encrypt(payload);
  const header: EnvelopeHeader = {
    format: ENVELOPE_FORMAT,
    envelopeVersion: ENVELOPE_VERSION,
    appVersion,
    nonce: base64Encode(nonce),
    ciphertext: base64Encode(ciphertext),
  };
  return textEncoder.encode(marshalJSON(header));
}

/**
 * Opens envelope-file bytes back into the byte-exact `clavis-data.json` bytes.
 * JSON whitespace is not validated — only the header values are.
 *
 * @param sealed  the bytes read from `vault/clavis-mobile-envelope`
 *                (`PersistPort.read`);
 * @param key     the raw 32-byte envelope key (`KeyPort.unwrapKey`, D34);
 * @param schemaVersion  must equal the schemaVersion the envelope was sealed
 *                 with (part of the AAD, not stored in the file); defaults to
 *                 `1` like `sealEnvelope`.
 * @returns the payload bytes, byte-exact.
 * @throws EnvelopeFormatError if the file is not a well-formed
 *         clavis-mobile-envelope of a version we understand (corruption or a
 *         foreign file — NOT the key-loss route);
 * @throws EnvelopeKeyError if the key did not authenticate the envelope — the
 *         D21 key-loss route (wrong key, or altered nonce/ciphertext bytes).
 */
export function openEnvelope(
  sealed: Uint8Array,
  key: Uint8Array,
  schemaVersion: number = 1,
): Uint8Array {
  requireEnvelopeKey(key);
  const { nonce, ciphertext } = parseEnvelopeFile(sealed);
  try {
    return gcm(key, nonce, aadBytes(schemaVersion)).decrypt(ciphertext);
  } catch (cause) {
    throw new EnvelopeKeyError(
      "the key did not open the envelope: authentication failed (wrong key, or altered sealed bytes)",
      { cause },
    );
  }
}

function requireEnvelopeKey(key: Uint8Array): void {
  if (key.length !== ENVELOPE_KEY_BYTES) {
    throw new EnvelopeKeyError(
      `the envelope key must be ${ENVELOPE_KEY_BYTES} bytes (AES-256), got ${key.length}`,
    );
  }
}

/**
 * The D32 AAD: `format|envelopeVersion|schemaVersion` as UTF-8 — e.g.
 * "clavis-mobile-envelope|1|1" for the v1 vault schema.
 */
function aadBytes(schemaVersion: number): Uint8Array {
  return textEncoder.encode(`${ENVELOPE_FORMAT}|${ENVELOPE_VERSION}|${schemaVersion}`);
}

/** Validates the header and decodes the nonce/ciphertext fields to bytes. */
function parseEnvelopeFile(sealed: Uint8Array): { nonce: Uint8Array; ciphertext: Uint8Array } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(textDecoder.decode(sealed));
  } catch {
    throw new EnvelopeFormatError("not a clavis-mobile-envelope file");
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    throw new EnvelopeFormatError("not a clavis-mobile-envelope file");
  }
  const header = parsed as Record<string, unknown>;
  if (header.format !== ENVELOPE_FORMAT || typeof header.appVersion !== "string") {
    throw new EnvelopeFormatError("not a clavis-mobile-envelope file");
  }
  if (header.envelopeVersion !== ENVELOPE_VERSION) {
    throw new EnvelopeFormatError(
      `unsupported clavis-mobile-envelope version: ${JSON.stringify(header.envelopeVersion)}`,
    );
  }
  if (typeof header.nonce !== "string") {
    throw new EnvelopeFormatError("invalid envelope nonce");
  }
  if (typeof header.ciphertext !== "string") {
    throw new EnvelopeFormatError("invalid envelope ciphertext");
  }
  const nonce = base64Decode(header.nonce, "nonce");
  const ciphertext = base64Decode(header.ciphertext, "ciphertext");
  if (nonce.length !== ENVELOPE_NONCE_BYTES) {
    throw new EnvelopeFormatError("invalid envelope nonce");
  }
  if (ciphertext.length < ENVELOPE_TAG_BYTES) {
    throw new EnvelopeFormatError("invalid envelope ciphertext");
  }
  return { nonce, ciphertext };
}

const BASE64_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

const BASE64_REVERSE = (() => {
  const reverse = new Uint8Array(128).fill(255);
  for (let i = 0; i < BASE64_ALPHABET.length; i++) {
    reverse[BASE64_ALPHABET.charCodeAt(i)] = i;
  }
  return reverse;
})();

/** RFC 4648 §4 base64 encode (standard alphabet, `=` padding).
 *
 * §174 (the v0.46.0 device report's performance round): the first draft
 * appended one character per 6 bits to a growing string (`out +=` per
 * triple) — measured at 81 of the 104 ms a 1 MB seal spent on a
 * desktop-class CPU, several times that on the phone's Hermes (EVERY vault
 * mutation seals the whole vault — the report's global delay). The
 * rewrite packs 6-bit groups into UTF-16 code units and flushes one native
 * `String.fromCharCode.apply` batch per chunk, joined ONCE — no
 * intermediate strings, byte-identical output (the envelope's pinned tests
 * seal→open round-trip; the wire format is D32-frozen). */
const B64_CHUNK_TRIPLES = 2048; /* 2048 triples → 8192 chars per batch */
function base64Encode(bytes: Uint8Array): string {
  const totalTriples = (bytes.length / 3) | 0;
  const parts: string[] = [];
  /* The scratch window: char codes for the current batch (the alphabet is
   * all ASCII, so one code unit is one base64 character). */
  const scratch = new Uint16Array(B64_CHUNK_TRIPLES * 4);
  let at = 0;
  const flush = () => {
    if (at > 0) {
      /* apply accepts any array-like at runtime (the ES spec's arg-list
       * conversion); TS's fromCharCode overload only knows number[]. */
      parts.push(
        String.fromCharCode.apply(null, scratch.subarray(0, at) as unknown as number[]),
      );
      at = 0;
    }
  };
  for (let i = 0; i < totalTriples; i++) {
    const j = i * 3;
    const n = ((bytes[j]! << 16) | (bytes[j + 1]! << 8)) | bytes[j + 2]!;
    scratch[at++] = BASE64_ALPHABET.charCodeAt(n >>> 18);
    scratch[at++] = BASE64_ALPHABET.charCodeAt((n >>> 12) & 63);
    scratch[at++] = BASE64_ALPHABET.charCodeAt((n >>> 6) & 63);
    scratch[at++] = BASE64_ALPHABET.charCodeAt(n & 63);
    if (at === scratch.length) {
      flush();
    }
  }
  const rem = bytes.length - totalTriples * 3;
  flush(); /* the pending batch, whatever the tail (the rem=0 path owns no
            * tail push — its chars live in the scratch alone). */
  if (rem === 1) {
    const b0 = bytes[bytes.length - 1]!;
    parts.push(BASE64_ALPHABET[b0 >>> 2]! + BASE64_ALPHABET[(b0 << 4) & 63]! + "==");
  } else if (rem === 2) {
    const b0 = bytes[bytes.length - 2]!;
    const b1 = bytes[bytes.length - 1]!;
    parts.push(
      BASE64_ALPHABET[b0 >>> 2]! +
        BASE64_ALPHABET[((b0 << 4) | (b1 >>> 4)) & 63]! +
        BASE64_ALPHABET[(b1 << 2) & 63]! +
        "=",
    );
  }
  return parts.join("");
}

/**
 * Strict RFC 4648 §4 base64 decode: multiple-of-4 length, standard alphabet
 * only, `=` only as final padding, and canonical (zero) trailing bits. Rejects
 * everything Node's lenient decoder would accept (whitespace, URL-safe
 * alphabet, unpadded or non-canonical input) — the envelope file is written
 * only by this module, so there is no lenient producer to accommodate.
 */
function base64Decode(text: string, what: "nonce" | "ciphertext"): Uint8Array {
  const fail = (): never => {
    throw new EnvelopeFormatError(`invalid envelope ${what}`);
  };
  if (text.length === 0 || text.length % 4 !== 0) {
    fail();
  }
  let padding = 0;
  if (text.endsWith("==")) {
    padding = 2;
  } else if (text.endsWith("=")) {
    padding = 1;
  }
  const dataLength = text.length - padding;
  const out = new Uint8Array((text.length / 4) * 3 - padding);
  let acc = 0;
  let bits = 0;
  let offset = 0;
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (i >= dataLength) {
      if (code !== 61 /* "=" */) {
        fail();
      }
      continue;
    }
    const value = code < 128 ? BASE64_REVERSE[code] : 255;
    if (value === 255) {
      fail();
    }
    acc = (acc << 6) | value;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      out[offset++] = (acc >>> bits) & 0xff;
      acc &= (1 << bits) - 1;
    }
  }
  if ((acc & ((1 << bits) - 1)) !== 0) {
    fail();
  }
  return out;
}
