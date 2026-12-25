/**
 * §126 W2 suite — the search-scope preference seam (searchPref.ts),
 * node-pure under the D36 discipline: the secure store (the only native
 * seam) is mocked faithfully (values in/out, read/write failures), the
 * locale.test.ts pattern applied to the new preference.
 *
 * Pins the behaviors the Settings "Redact content from search" row and the
 * live re-index depend on:
 * - FALSE (the DEFAULT — nothing redacted, the full content search) for a
 *   missing/corrupt/unreadable item (a keystore failure must never block
 *   boot, and the owner's "off mode" is the default);
 * - only the two valid words parse; anything else falls back to false;
 * - the write failure keeps the process on its in-memory choice.
 */

import { beforeEach, describe, expect, it, vi } from "vitest";

/* ── the mock: expo-secure-store (the whole native surface the pref touches) ── */

const secureStore = vi.hoisted(() => {
  const items = new Map<string, string>();
  let failReads = false;
  let failWrites = false;
  return {
    items,
    failReads(fail: boolean) {
      failReads = fail;
    },
    failWrites(fail: boolean) {
      failWrites = fail;
    },
    getItemAsync: vi.fn(async (key: string) => {
      if (failReads) {
        throw new Error("keystore unavailable");
      }
      return items.get(key) ?? null;
    }),
    setItemAsync: vi.fn(async (key: string, value: string) => {
      if (failWrites) {
        throw new Error("keystore unavailable");
      }
      items.set(key, value);
    }),
  };
});

vi.mock("expo-secure-store", () => ({ ...secureStore }));

import { loadSearchRedact, saveSearchRedact } from "./searchPref";

describe("search-scope preference (§126 W2)", () => {
  beforeEach(() => {
    secureStore.items.clear();
    secureStore.failReads(false);
    secureStore.failWrites(false);
    vi.clearAllMocks();
  });

  it("defaults to false (nothing redacted — the full content search) when nothing is stored", async () => {
    expect(await loadSearchRedact()).toBe(false);
  });

  it("round-trips the ON choice (metadata-only, the old §59 behavior)", async () => {
    await saveSearchRedact(true);
    expect(await loadSearchRedact()).toBe(true);
  });

  it("round-trips the OFF choice explicitly", async () => {
    await saveSearchRedact(true);
    await saveSearchRedact(false);
    expect(await loadSearchRedact()).toBe(false);
  });

  it("a corrupt or unknown stored value falls back to the default OFF", async () => {
    secureStore.items.set("clavis.mobile.searchRedact", "maybe");
    expect(await loadSearchRedact()).toBe(false);
    secureStore.items.set("clavis.mobile.searchRedact", "TRUE");
    expect(await loadSearchRedact()).toBe(false);
  });

  it("a keystore read failure never blocks boot — the default OFF", async () => {
    secureStore.failReads(true);
    expect(await loadSearchRedact()).toBe(false);
  });

  it("a keystore write failure keeps the choice for this process (the load still answers the default)", async () => {
    secureStore.failWrites(true);
    await saveSearchRedact(true); // must not throw
    secureStore.failWrites(false);
    expect(await loadSearchRedact()).toBe(false); // nothing landed
  });
});
