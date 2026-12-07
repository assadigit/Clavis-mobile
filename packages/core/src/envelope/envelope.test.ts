/**
 * Envelope pins (SPEC §11.1, the Session-3 set; D32–D35).
 *
 * The four pins, clearly named:
 *   1. seal/open round-trip (byte-exact payload back);
 *   2. AAD tamper — format/envelopeVersion/schemaVersion mutations fail the
 *      open, never wrong-key gibberish;
 *   3. nonce freshness — two seals of one payload draw different nonces and
 *      both open; 100 seals draw 100 unique 96-bit nonces;
 *   4. key-loss path — KeyPort unwrap refusal (KEY_LOSS) and a wrong raw key
 *      are the distinct key-loss failure (D21), never corruption, and the
 *      envelope file is left untouched.
 *
 * Sharpening cases: wire-format cross-checks against raw @noble/ciphers and
 * Node's base64, header shape/order/serialization, ciphertext/nonce tamper,
 * malformed files, key-length validation, stable error names/codes.
 */
import { Buffer } from "node:buffer";
import { describe, expect, it } from "vitest";
import { gcm } from "@noble/ciphers/aes.js";
import { randomBytes } from "@noble/ciphers/utils.js";
import { marshalJSON } from "../store/json";
import {
  ENVELOPE_FORMAT,
  ENVELOPE_KEY_BYTES,
  ENVELOPE_NONCE_BYTES,
  ENVELOPE_TAG_BYTES,
  ENVELOPE_VERSION,
  EnvelopeError,
  EnvelopeFormatError,
  EnvelopeKeyError,
  openEnvelope,
  sealEnvelope,
} from "./envelope";
import { KEY_LOSS, isKeyLoss, type KeyLoss, type KeyPort } from "./ports";

const encoder = new TextEncoder();
const decoder = new TextDecoder();

const toHex = (bytes: Uint8Array): string => Buffer.from(bytes).toString("hex");

/**
 * A representative byte-exact `clavis-data.json` payload, built the way the
 * store will build it (marshalJSON). The envelope is payload-agnostic — the
 * HTML-ish and U+2028 characters are there to prove any bytes pass through
 * untouched.
 */
const payload = encoder.encode(
  marshalJSON({
    schemaVersion: 1,
    appVersion: "1.16.0",
    settings: { theme: "dark", showLast4: true },
    categories: [{ id: "cat-1", name: "Credentials" }],
    items: [
      {
        id: "item-1",
        name: "Example <service> & \u2028co",
        key: "API_KEY",
        value: "<value>",
        category: "cat-1",
      },
    ],
    groups: [],
  }),
);

function makeKey(): Uint8Array {
  return randomBytes(ENVELOPE_KEY_BYTES);
}

type SealedFile = {
  format: string;
  envelopeVersion: number;
  appVersion: string;
  nonce: string;
  ciphertext: string;
};

/** Test-side parse of the sealed file bytes (JSON.parse preserves key order). */
function parseHeader(sealed: Uint8Array): SealedFile {
  return JSON.parse(decoder.decode(sealed)) as SealedFile;
}

/** Rebuilds sealed bytes from a header with mutated fields (compact JSON is fine — open does not validate whitespace). */
function restringify(header: SealedFile, overrides: Partial<SealedFile>): Uint8Array {
  return encoder.encode(JSON.stringify({ ...header, ...overrides }));
}

/** Runs `failing`, asserts it throws, and returns the caught error. */
function captureError(failing: () => unknown): unknown {
  try {
    failing();
  } catch (caught) {
    return caught;
  }
  throw new Error("expected the call to throw");
}

/** In-memory KeyPort fake (D36): the app's expo-secure-store implementation
 *  in miniature — §79 mode: no auth binding on the stored item. */
class MemoryKeyPort implements KeyPort {
  readonly requiresAuth = false;
  private wrapped: Uint8Array | undefined;
  refuseUnwrap = false;

  async wrapKey(bytes: Uint8Array): Promise<void> {
    this.wrapped = bytes;
  }

  async unwrapKey(): Promise<Uint8Array | KeyLoss> {
    if (this.refuseUnwrap || this.wrapped === undefined) {
      return KEY_LOSS;
    }
    return this.wrapped;
  }
}

describe("envelope", () => {
  it("pin 1 — seal/open round-trip returns the byte-exact payload", () => {
    const key = makeKey();
    const sealed = sealEnvelope(payload, key, "1.0.0");
    const opened = openEnvelope(sealed, key);
    expect(opened.length).toBe(payload.length);
    expect(toHex(opened)).toBe(toHex(payload));
  });

  it("seal leaves the caller's payload bytes untouched", () => {
    const before = toHex(payload);
    sealEnvelope(payload, makeKey(), "1.0.0");
    expect(toHex(payload)).toBe(before);
  });

  it("seal writes the D32 header: exact keys, exact order, exact values", () => {
    const sealed = sealEnvelope(payload, makeKey(), "1.2.3");
    const header = parseHeader(sealed);
    expect(Object.keys(header)).toEqual([
      "format",
      "envelopeVersion",
      "appVersion",
      "nonce",
      "ciphertext",
    ]);
    expect(header.format).toBe(ENVELOPE_FORMAT);
    expect(header.format).toBe("clavis-mobile-envelope");
    expect(header.envelopeVersion).toBe(ENVELOPE_VERSION);
    expect(header.envelopeVersion).toBe(1);
    expect(header.appVersion).toBe("1.2.3");
    // nonce: 12 bytes (96 bits) as base64; ciphertext: payload + 16-byte GCM tag
    expect(Buffer.from(header.nonce, "base64")).toHaveLength(ENVELOPE_NONCE_BYTES);
    expect(Buffer.from(header.ciphertext, "base64")).toHaveLength(
      payload.length + ENVELOPE_TAG_BYTES,
    );
  });

  it("seal serializes the header with the marshalJSON discipline (2-space indent, no trailing newline)", () => {
    const sealed = sealEnvelope(payload, makeKey(), "1.2.3");
    const text = decoder.decode(sealed);
    expect(text.endsWith("\n")).toBe(false);
    // Re-marshaling the parsed header must reproduce the exact file bytes.
    expect(text).toBe(marshalJSON(parseHeader(sealed)));
  });

  it("wire cross-check: the seal is raw AES-256-GCM with AAD \"clavis-mobile-envelope|1|1\"", () => {
    const key = makeKey();
    const sealed = sealEnvelope(payload, key, "1.0.0");
    const header = parseHeader(sealed);
    // Rebuild the seal by hand from the raw @noble/ciphers API: same key, the
    // header's nonce, and the D32 AAD string with schemaVersion 1.
    const nonce = Buffer.from(header.nonce, "base64");
    const manual = gcm(key, nonce, encoder.encode("clavis-mobile-envelope|1|1")).encrypt(payload);
    expect(header.ciphertext).toBe(Buffer.from(manual).toString("base64"));
  });

  it("a hand-built envelope (Node-encoded base64, compact JSON) opens — the decoder interoperates", () => {
    const key = makeKey();
    const nonce = randomBytes(ENVELOPE_NONCE_BYTES);
    const ciphertext = gcm(key, nonce, encoder.encode("clavis-mobile-envelope|1|1")).encrypt(
      payload,
    );
    const file = encoder.encode(
      JSON.stringify({
        format: "clavis-mobile-envelope",
        envelopeVersion: 1,
        appVersion: "hand-built",
        nonce: Buffer.from(nonce).toString("base64"),
        ciphertext: Buffer.from(ciphertext).toString("base64"),
      }),
    );
    expect(toHex(openEnvelope(file, key))).toBe(toHex(payload));
  });

  it("header base64 is canonical RFC 4648 §4 (cross-checked against Node across payload lengths 1–64)", () => {
    const key = makeKey();
    for (let length = 1; length <= 64; length++) {
      const data = randomBytes(length);
      const header = parseHeader(sealEnvelope(data, key, "1.0.0"));
      // Padded standard base64: 4 * ceil(bytes/3) characters.
      expect(header.ciphertext.length).toBe(
        Math.ceil((length + ENVELOPE_TAG_BYTES) / 3) * 4,
      );
      // Node's lenient decode followed by re-encode reproduces the string
      // exactly — i.e. the encoder emits the canonical form.
      expect(header.ciphertext).toBe(
        Buffer.from(header.ciphertext, "base64").toString("base64"),
      );
    }
  });

  it("the default schemaVersion is 1 (seal default and open default agree)", () => {
    const key = makeKey();
    const sealed = sealEnvelope(payload, key, "1.0.0"); // default schemaVersion
    expect(toHex(openEnvelope(sealed, key))).toBe(toHex(payload)); // default schemaVersion
    expect(toHex(openEnvelope(sealed, key, 1))).toBe(toHex(payload)); // explicit 1 agrees
  });

  it("the envelope is payload-agnostic: empty bytes round-trip", () => {
    const key = makeKey();
    const sealed = sealEnvelope(new Uint8Array(0), key, "1.0.0");
    expect(openEnvelope(sealed, key)).toHaveLength(0);
  });

  it("pin 2 — AAD tamper: format/envelopeVersion/schemaVersion mutations fail the open, never wrong-key gibberish", () => {
    const key = makeKey();
    const sealed = sealEnvelope(payload, key, "1.0.0");

    // format — header field; guarded structurally and bound in the AAD.
    const formatTampered = restringify(parseHeader(sealed), { format: "clavis-desktop-vault" });
    expect(() => openEnvelope(formatTampered, key)).toThrow(EnvelopeFormatError);

    // envelopeVersion — header field.
    const versionTampered = restringify(parseHeader(sealed), { envelopeVersion: 2 });
    expect(() => openEnvelope(versionTampered, key)).toThrow(EnvelopeFormatError);

    // schemaVersion — AAD-only (not a header field): opening the same file
    // under a different vault schema version must fail authentication.
    expect(() => openEnvelope(sealed, key, 2)).toThrow(EnvelopeKeyError);
  });

  it("appVersion is informational (not AAD-bound): a tampered appVersion still opens", () => {
    const key = makeKey();
    const sealed = sealEnvelope(payload, key, "1.0.0");
    const tampered = restringify(parseHeader(sealed), { appVersion: "9.9.9-tampered" });
    expect(toHex(openEnvelope(tampered, key))).toBe(toHex(payload));
  });

  it("ciphertext tamper fails authentication (never wrong-key gibberish)", () => {
    const key = makeKey();
    const sealed = sealEnvelope(payload, key, "1.0.0");
    const header = parseHeader(sealed);
    const bytes = Buffer.from(header.ciphertext, "base64");
    bytes[0] ^= 0xff;
    const tampered = restringify(header, { ciphertext: bytes.toString("base64") });
    expect(() => openEnvelope(tampered, key)).toThrow(EnvelopeKeyError);
  });

  it("nonce tamper fails authentication", () => {
    const key = makeKey();
    const sealed = sealEnvelope(payload, key, "1.0.0");
    const header = parseHeader(sealed);
    const bytes = Buffer.from(header.nonce, "base64");
    bytes[5] ^= 0x01;
    const tampered = restringify(header, { nonce: bytes.toString("base64") });
    expect(() => openEnvelope(tampered, key)).toThrow(EnvelopeKeyError);
  });

  it("a malformed file is a format error, not an auth attempt", () => {
    const key = makeKey();
    const sealed = sealEnvelope(payload, key, "1.0.0");
    const header = parseHeader(sealed);

    // Not JSON / invalid UTF-8 / not an object.
    expect(() => openEnvelope(encoder.encode("not json at all"), key)).toThrow(
      EnvelopeFormatError,
    );
    expect(() => openEnvelope(new Uint8Array([0xff, 0xfe, 0xfd]), key)).toThrow(
      EnvelopeFormatError,
    );
    expect(() => openEnvelope(encoder.encode("[]"), key)).toThrow(EnvelopeFormatError);
    expect(() => openEnvelope(encoder.encode("{}"), key)).toThrow(EnvelopeFormatError);

    // Missing header fields.
    expect(() =>
      openEnvelope(encoder.encode(JSON.stringify({ format: "clavis-mobile-envelope" })), key),
    ).toThrow(EnvelopeFormatError);

    // Bad base64 in the sealed fields (whitespace, URL-safe alphabet, wrong length).
    expect(() =>
      openEnvelope(restringify(header, { nonce: "not base64!" }), key),
    ).toThrow(EnvelopeFormatError);
    expect(() =>
      openEnvelope(restringify(header, { ciphertext: "%%%$" }), key),
    ).toThrow(EnvelopeFormatError);

    // Non-canonical base64 (nonzero trailing bits): 17 zero bytes would encode
    // as ...AAAAAA= — the B makes the trailing bits nonzero, which Node's
    // lenient decoder accepts but this one rejects by design.
    expect(() =>
      openEnvelope(
        restringify(header, { ciphertext: "AAAAAAAAAAAAAAAAAAAAAAB=" }),
        key,
      ),
    ).toThrow(EnvelopeFormatError);

    // A nonce that is not 96 bits, and a ciphertext shorter than the 16-byte tag.
    expect(() =>
      openEnvelope(
        restringify(header, { nonce: Buffer.from(randomBytes(11)).toString("base64") }),
        key,
      ),
    ).toThrow(EnvelopeFormatError);
    expect(() =>
      openEnvelope(
        restringify(header, { ciphertext: Buffer.from(randomBytes(15)).toString("base64") }),
        key,
      ),
    ).toThrow(EnvelopeFormatError);
  });

  it("pin 3 — nonce freshness: two seals of one payload draw different nonces and both open", () => {
    const key = makeKey();
    const first = sealEnvelope(payload, key, "1.0.0");
    const second = sealEnvelope(payload, key, "1.0.0");
    const firstHeader = parseHeader(first);
    const secondHeader = parseHeader(second);
    expect(firstHeader.nonce).not.toBe(secondHeader.nonce);
    // A different nonce means different sealed bytes for the same payload…
    expect(firstHeader.ciphertext).not.toBe(secondHeader.ciphertext);
    // …while every other header field is identical.
    expect(secondHeader.format).toBe(firstHeader.format);
    expect(secondHeader.envelopeVersion).toBe(firstHeader.envelopeVersion);
    expect(secondHeader.appVersion).toBe(firstHeader.appVersion);
    // …and both open to the same byte-exact payload.
    expect(toHex(openEnvelope(first, key))).toBe(toHex(payload));
    expect(toHex(openEnvelope(second, key))).toBe(toHex(payload));
  });

  it("pin 3 (SPEC §11.1) — 100 seals draw 100 unique 96-bit nonces", () => {
    const key = makeKey();
    const nonces = new Set<string>();
    for (let i = 0; i < 100; i++) {
      const header = parseHeader(sealEnvelope(payload, key, "1.0.0"));
      expect(Buffer.from(header.nonce, "base64")).toHaveLength(ENVELOPE_NONCE_BYTES);
      nonces.add(header.nonce);
    }
    expect(nonces.size).toBe(100);
  });

  it("pin 4 — key-loss path: unwrap refusal and wrong key are the distinct key-loss failure, never corruption; the envelope file is untouched", async () => {
    // The app-level flow (ARCH §3/§6.2, §79): wrap once at first run, unwrap
    // (no auth binding — the opt-in lock gates BEFORE unwrap, app-side), open
    // the envelope with the raw key.
    const port = new MemoryKeyPort();
    expect(port.requiresAuth).toBe(false);
    const deviceKey = makeKey();
    await port.wrapKey(deviceKey);

    const sealed = sealEnvelope(payload, deviceKey, "1.0.0");

    // Happy path: unwrap → open.
    const unwrapped = await port.unwrapKey();
    if (isKeyLoss(unwrapped)) {
      throw new Error("unwrap should have succeeded");
    }
    expect(toHex(openEnvelope(sealed, unwrapped))).toBe(toHex(payload));

    // Refusal (keystore invalidated, D21): KEY_LOSS is a value, not a thrown
    // error — the app shows the key-loss screen and never calls open.
    port.refuseUnwrap = true;
    const refused = await port.unwrapKey();
    expect(refused).toBe(KEY_LOSS);
    expect(isKeyLoss(refused)).toBe(true);
    expect(refused instanceof EnvelopeError).toBe(false);
    expect(() => {
      if (isKeyLoss(refused)) {
        return; // the app stops here: key-loss screen, envelope untouched
      }
      openEnvelope(sealed, refused);
    }).not.toThrow();

    // Wrong key (vault restored to a new device, D21): unwrap succeeds with a
    // different device's key → open fails with the DISTINCT key-loss failure,
    // never the corruption route.
    const otherDeviceKey = makeKey();
    const error = captureError(() => openEnvelope(sealed, otherDeviceKey));
    expect(error).toBeInstanceOf(EnvelopeKeyError);
    expect(error).toBeInstanceOf(EnvelopeError);
    expect(error).not.toBeInstanceOf(EnvelopeFormatError);
    expect((error as EnvelopeKeyError).code).toBe("clavis.envelope.key");

    // The failed attempt left the envelope file untouched (D21: it stays on
    // disk for later attempts) — it still opens with the right key.
    expect(toHex(openEnvelope(sealed, deviceKey))).toBe(toHex(payload));
  });

  it("a wrong-length or absent key is the key-loss failure, for both seal and open", () => {
    const key = makeKey();
    const sealed = sealEnvelope(payload, key, "1.0.0");
    expect(() => openEnvelope(sealed, new Uint8Array(0))).toThrow(EnvelopeKeyError); // absent
    expect(() => openEnvelope(sealed, randomBytes(ENVELOPE_KEY_BYTES - 1))).toThrow(
      EnvelopeKeyError,
    );
    expect(() => openEnvelope(sealed, randomBytes(ENVELOPE_KEY_BYTES + 1))).toThrow(
      EnvelopeKeyError,
    );
    // AES-128 is not the envelope.
    expect(() => sealEnvelope(payload, randomBytes(16), "1.0.0")).toThrow(EnvelopeKeyError);
  });

  it("envelope errors carry stable names and codes", () => {
    const key = makeKey();
    const sealed = sealEnvelope(payload, key, "1.0.0");

    const formatError = captureError(() => openEnvelope(encoder.encode("not json"), key));
    expect(formatError).toBeInstanceOf(EnvelopeFormatError);
    expect(formatError).toBeInstanceOf(EnvelopeError);
    expect(formatError).toBeInstanceOf(Error);
    expect((formatError as EnvelopeFormatError).name).toBe("EnvelopeFormatError");
    expect((formatError as EnvelopeFormatError).code).toBe("clavis.envelope.format");
    expect((formatError as EnvelopeFormatError).message).toBe(
      "not a clavis-mobile-envelope file",
    );

    const keyError = captureError(() => openEnvelope(sealed, makeKey()));
    expect(keyError).toBeInstanceOf(EnvelopeKeyError);
    expect((keyError as EnvelopeKeyError).name).toBe("EnvelopeKeyError");
    expect((keyError as EnvelopeKeyError).code).toBe("clavis.envelope.key");
    // The underlying @noble/ciphers tag failure rides along as `cause`.
    expect((keyError as EnvelopeKeyError).cause).toBeInstanceOf(Error);
  });
});
