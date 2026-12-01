/**
 * The clipboard port adapter suite (§85; node-pure, D36 — the native seam
 * is mocked, exactly the discipline persistPort.test.ts set in §84).
 *
 * Pins the SC-10 fail-closed contract: a missing module, a throwing write,
 * any failure ⇒ copied=false, never a phantom success; D19: every write
 * carries the 60-second auto-clear; sensitive payloads keep their §5.2
 * verdict through to the native call.
 *
 * The adapter resolves the native module ONCE (a module-level cache), so
 * each case here re-imports the adapter fresh (vi.resetModules + dynamic
 * import) after arming the mock — the production contract stays resolve-
 * once, the tests exercise every arm state.
 */

import { beforeEach, describe, expect, it, vi } from "vitest";

/* ── the mock: "expo"'s requireOptionalNativeModule + the native module ── */

const calls: Array<{ text: string; html: string | null; sensitive: boolean; autoClearMs: number | null }> = [];

let nativeImpl: {
  write?: (text: string, html: string | null, sensitive: boolean, autoClearMs: number | null) => boolean;
  clear?: () => void;
} | null = {};

vi.mock("expo", () => ({
  requireOptionalNativeModule: () => nativeImpl,
}));

/** Fresh adapter over the current arm state (module cache reset). */
async function freshPort() {
  const { createClipboardPort } = await import("./clipboardPort");
  return createClipboardPort();
}

beforeEach(() => {
  vi.resetModules();
  calls.length = 0;
  nativeImpl = {
    write: (text, html, sensitive, autoClearMs) => {
      calls.push({ text, html, sensitive, autoClearMs });
      return true;
    },
    clear: () => {},
  };
});

describe("§85 clipboardPort — the D36 adapter over the native seam", () => {
  it("writes text with the sensitive verdict and the D19 60 s auto-clear", async () => {
    const port = await freshPort();
    expect(port.write({ text: "tok", sensitive: true })).toBe(true);
    expect(calls).toEqual([{ text: "tok", html: null, sensitive: true, autoClearMs: 60_000 }]);
  });

  it("non-secret writes auto-clear too (D19: EVERY copy clears 60 s later)", async () => {
    const port = await freshPort();
    port.write({ text: "just a note" });
    expect(calls[0]).toEqual({ text: "just a note", html: null, sensitive: false, autoClearMs: 60_000 });
  });

  it("carries the html flavor through when given", async () => {
    const port = await freshPort();
    port.write({ text: "plain", html: "<b>rich</b>", sensitive: false });
    expect(calls[0]!.html).toBe("<b>rich</b>");
  });

  it("fails closed when the native module is absent (copied=false, never phantom)", async () => {
    nativeImpl = null;
    const port = await freshPort();
    expect(port.write({ text: "tok", sensitive: true })).toBe(false);
    expect(calls).toHaveLength(0);
  });

  it("fails closed when the native write throws", async () => {
    nativeImpl = {
      write: () => {
        throw new Error("clipboard service gone");
      },
    };
    const port = await freshPort();
    expect(port.write({ text: "tok" })).toBe(false);
  });

  it("clear() is best-effort: a throwing clear never propagates", async () => {
    nativeImpl = {
      clear: () => {
        throw new Error("nope");
      },
    };
    const port = await freshPort();
    expect(() => port.clear()).not.toThrow();
  });

  it("clear() with no native module is a silent no-op", async () => {
    nativeImpl = null;
    const port = await freshPort();
    expect(() => port.clear()).not.toThrow();
  });
});
