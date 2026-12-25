/**
 * §120 suite — the Language preference seam (locale.ts), node-pure under
 * the D36 discipline: the secure store (the only native seam) is mocked
 * faithfully (values in/out, read/write failures), everything else is the
 * real module. The theme.test.ts pattern, applied to the locale.
 *
 * Pins the behaviors the Settings Language row and the pure-module mirror
 * depend on:
 * - "en" is the default for a missing/corrupt/unreadable item (v0.21.0
 *   ships with English — a keystore failure must never block boot);
 * - only the two valid words parse; anything else falls back to en;
 * - the mirror defaults to "en" and follows setMirrorLocale (the pure
 *   suites run against the default, the app keeps it in sync).
 */

import { beforeEach, describe, expect, it, vi } from "vitest";

/* ── the mock: expo-secure-store (the whole native surface locale touches) ── */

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

import { loadLocale, mirrorLocale, saveLocale, setMirrorLocale } from "./locale";

describe("locale preference (§120)", () => {
  beforeEach(() => {
    secureStore.items.clear();
    secureStore.failReads(false);
    secureStore.failWrites(false);
    vi.clearAllMocks();
    setMirrorLocale("en");
  });

  it("defaults to en when nothing is stored", async () => {
    expect(await loadLocale()).toBe("en");
  });

  it("keeps en when the stored value is corrupt", async () => {
    secureStore.items.set("clavis.mobile.locale", "klingon");
    expect(await loadLocale()).toBe("en");
  });

  it("round-trips every valid choice", async () => {
    for (const locale of ["en", "fa"] as const) {
      await saveLocale(locale);
      expect(await loadLocale()).toBe(locale);
    }
  });

  it("falls back to en on a keystore read failure (never blocks boot)", async () => {
    secureStore.failReads(true);
    expect(await loadLocale()).toBe("en");
  });

  it("swallows a keystore write failure (language never crashes the app)", async () => {
    secureStore.failWrites(true);
    await expect(saveLocale("fa")).resolves.toBeUndefined();
  });

  it("never touches the wrapped-key item", async () => {
    await saveLocale("fa");
    expect([...secureStore.items.keys()]).toEqual(["clavis.mobile.locale"]);
  });

  describe("the current-locale mirror", () => {
    it("defaults to en (the pure suites run against English)", () => {
      expect(mirrorLocale()).toBe("en");
    });

    it("follows setMirrorLocale", () => {
      setMirrorLocale("fa");
      expect(mirrorLocale()).toBe("fa");
      setMirrorLocale("en");
      expect(mirrorLocale()).toBe("en");
    });
  });
});
