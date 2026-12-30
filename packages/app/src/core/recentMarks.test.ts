/**
 * docs/picker/SPEC.md §6 — Recently used marks (core/recentMarks.ts): the
 * last seven picks, newest first, no duplicates, in the secure store
 * (never the vault); parse-defended; unknown values dropped on load; a
 * store failure never crashes the sheet. The pure helpers are tested
 * alone; the store seam through the same mock the sort/search preference
 * suites use.
 */

import { beforeEach, describe, expect, it, vi } from "vitest";

/* ── the mock: expo-secure-store (the whole native surface the list touches) ── */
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

import {
  RECENT_ITEM,
  RECENT_LIMIT,
  loadRecentMarks,
  parseRecent,
  pushRecent,
  saveRecentMarks,
} from "./recentMarks";

/* A stand-in for the packs' predicate: three known values, everything
 * else "unknown" (a retired glyph, a name the pack dropped, a corrupt
 * string). */
const KNOWN = new Set(["😀", "Star", "brand:github"]);
const isKnown = (value: string): boolean => KNOWN.has(value);

describe("pushRecent — the pure rule", () => {
  it("the newest pick goes first", () => {
    expect(pushRecent(["Star"], "😀")).toEqual(["😀", "Star"]);
  });

  it("no duplicates — picking a value again moves it to the front", () => {
    expect(pushRecent(["😀", "Star", "brand:github"], "Star")).toEqual(["Star", "😀", "brand:github"]);
  });

  it("never more than seven (the oldest falls off)", () => {
    let marks: string[] = [];
    for (const v of ["a", "b", "c", "d", "e", "f", "g", "h"]) {
      marks = pushRecent(marks, v);
    }
    expect(marks).toHaveLength(RECENT_LIMIT);
    expect(marks).toEqual(["h", "g", "f", "e", "d", "c", "b"]);
    expect(RECENT_LIMIT).toBe(7);
  });

  it("never mutates the input; an empty value records nothing", () => {
    const input = ["Star"];
    const out = pushRecent(input, "😀");
    expect(input).toEqual(["Star"]);
    expect(out).not.toBe(input);
    expect(pushRecent(input, "")).toEqual(["Star"]);
  });
});

describe("parseRecent — defended on every edge", () => {
  it("absent → empty", () => {
    expect(parseRecent(null, isKnown)).toEqual([]);
  });

  it("not JSON → empty (never throws)", () => {
    expect(parseRecent("{not json", isKnown)).toEqual([]);
    expect(parseRecent("", isKnown)).toEqual([]);
  });

  it("not an array → empty", () => {
    expect(parseRecent('{"a":1}', isKnown)).toEqual([]);
    expect(parseRecent('"Star"', isKnown)).toEqual([]);
    expect(parseRecent("42", isKnown)).toEqual([]);
  });

  it("non-strings, blanks and UNKNOWN values are dropped (SPEC §6)", () => {
    const stored = JSON.stringify(["😀", 7, null, {}, "", "brand:retired", "OldName", " retired glyph ", "Star"]);
    expect(parseRecent(stored, isKnown)).toEqual(["😀", "Star"]);
  });

  it("duplicates collapse (first wins) and the list caps at seven", () => {
    const stored = JSON.stringify(["😀", "😀", "Star", "brand:github", "Star", "😀", "brand:github", "😀", "Star"]);
    expect(parseRecent(stored, isKnown)).toEqual(["😀", "Star", "brand:github"]);
  });

  it("the order the store holds is the order shown (newest first is the writer's job)", () => {
    expect(parseRecent('["brand:github","😀"]', isKnown)).toEqual(["brand:github", "😀"]);
  });
});

describe("the store seam (the sort preference's own policy)", () => {
  beforeEach(() => {
    secureStore.items.clear();
    secureStore.failReads(false);
    secureStore.failWrites(false);
  });

  it("saves as a JSON array under the picker's own item, capped", async () => {
    await saveRecentMarks(["a", "b", "c", "d", "e", "f", "g", "h"]);
    expect(secureStore.items.get(RECENT_ITEM)).toBe('["a","b","c","d","e","f","g"]');
    expect(RECENT_ITEM).toBe("clavis.mobile.recentMarks");
  });

  it("loads what was saved, through the predicate", async () => {
    await saveRecentMarks(["brand:github", "😀", "gone"]);
    expect(await loadRecentMarks(isKnown)).toEqual(["brand:github", "😀"]);
  });

  it("an absent item loads empty; a corrupt item loads empty", async () => {
    expect(await loadRecentMarks(isKnown)).toEqual([]);
    secureStore.items.set(RECENT_ITEM, "]]]");
    expect(await loadRecentMarks(isKnown)).toEqual([]);
  });

  it("a read failure never crashes (empty list, the sheet still opens)", async () => {
    secureStore.items.set(RECENT_ITEM, '["😀"]');
    secureStore.failReads(true);
    expect(await loadRecentMarks(isKnown)).toEqual([]);
  });

  it("a write failure never crashes (the old stored value stays)", async () => {
    await saveRecentMarks(["😀"]);
    secureStore.failWrites(true);
    await expect(saveRecentMarks(["Star"])).resolves.toBeUndefined();
    expect(secureStore.items.get(RECENT_ITEM)).toBe('["😀"]');
  });
});
