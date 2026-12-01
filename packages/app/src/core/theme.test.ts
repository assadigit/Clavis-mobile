/**
 * §86 suite — the Appearance preference seam (theme.ts), node-pure under
 * the D36 discipline: the secure store (the only native seam) is mocked
 * faithfully (values in/out, read/write failures), everything else is the
 * real module.
 *
 * Pins the three behaviors the Settings screen depends on:
 * - "system" is the default for a missing/corrupt/unreadable item (the
 *   pre-§86 OS-following behavior — a keystore failure must never change
 *   the app's look or block boot);
 * - only the three valid words parse; anything else falls back to system;
 * - effectiveDark resolves the matrix (manual wins, system follows the OS).
 */

import { beforeEach, describe, expect, it, vi } from "vitest";

/* ── the mock: expo-secure-store (the whole native surface theme touches) ── */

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

import { effectiveDark, loadThemePref, saveThemePref } from "./theme";

describe("theme preference (§86)", () => {
  beforeEach(() => {
    secureStore.items.clear();
    secureStore.failReads(false);
    secureStore.failWrites(false);
    vi.clearAllMocks();
  });

  it("defaults to system when nothing is stored", async () => {
    expect(await loadThemePref()).toBe("system");
  });

  it("keeps system when the stored value is corrupt", async () => {
    secureStore.items.set("clavis.mobile.theme", "solarized");
    expect(await loadThemePref()).toBe("system");
  });

  it("round-trips every valid choice", async () => {
    for (const pref of ["system", "light", "dark"] as const) {
      await saveThemePref(pref);
      expect(await loadThemePref()).toBe(pref);
    }
  });

  it("falls back to system on a keystore read failure (never blocks boot)", async () => {
    secureStore.failReads(true);
    expect(await loadThemePref()).toBe("system");
  });

  it("swallows a keystore write failure (appearance never crashes the app)", async () => {
    secureStore.failWrites(true);
    await expect(saveThemePref("dark")).resolves.toBeUndefined();
  });

  it("never touches the wrapped-key item", async () => {
    await saveThemePref("light");
    expect([...secureStore.items.keys()]).toEqual(["clavis.mobile.theme"]);
  });

  describe("effectiveDark", () => {
    it("manual choices win over the OS scheme", () => {
      expect(effectiveDark("dark", false)).toBe(true);
      expect(effectiveDark("light", true)).toBe(false);
    });

    it("system follows the OS scheme", () => {
      expect(effectiveDark("system", true)).toBe(true);
      expect(effectiveDark("system", false)).toBe(false);
    });
  });
});
