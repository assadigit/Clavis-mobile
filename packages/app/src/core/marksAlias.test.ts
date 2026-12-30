/**
 * docs/picker/SPEC.md §5 + §7 — the mark alias table (core/marksAlias.ts).
 * The spec's own table, English and Farsi; the lookup is exact-word (a
 * Farsi word never fires on a longer word that merely contains it), and a
 * ZWNJ compound resolves typed joined or split.
 */

import { describe, expect, it } from "vitest";
import {
  ALIAS_GROUPS,
  aliasGroupFor,
  englishWordsOf,
  queryWords,
  searchTermsFor,
  wordMatchesName,
} from "./marksAlias";

const isFarsi = (w: string): boolean => /[\u0600-\u06FF]/.test(w);

describe("the alias table — its shape (the spec's sixteen concepts)", () => {
  it("carries the spec's groups, each with at least one English word", () => {
    expect(ALIAS_GROUPS.length).toBe(16);
    for (const group of ALIAS_GROUPS) {
      expect(englishWordsOf(group).length).toBeGreaterThan(0);
    }
  });

  it("every word is lowercase and unique across the table (one word, one concept)", () => {
    const all = ALIAS_GROUPS.flatMap((g) => g.words);
    for (const w of all) {
      expect(w).toBe(w.toLowerCase());
      expect(w).toBe(w.trim());
    }
    expect(new Set(all).size).toBe(all.length);
  });

  it("the Farsi half covers the concepts the spec names", () => {
    const farsi = new Set(ALIAS_GROUPS.flatMap((g) => g.words.filter(isFarsi)));
    for (const word of ["ایمیل", "بانک", "کارت", "رمز", "سرور", "وای‌فای", "تلفن", "کار", "خانه", "فروشگاه", "پول", "ارز", "یادداشت", "سفر"]) {
      expect(farsi.has(word), word).toBe(true);
    }
  });
});

describe("the lookup — exact word, both spellings of a ZWNJ compound", () => {
  it("an English word finds its group; a Farsi word finds the same group", () => {
    expect(aliasGroupFor("Email")?.words).toContain("mail");
    expect(aliasGroupFor("ایمیل")).toBe(aliasGroupFor("email"));
    expect(aliasGroupFor("BANK")).toBe(aliasGroupFor("بانک"));
  });

  it("a word that merely CONTAINS a table word does not match (never substrings)", () => {
    expect(aliasGroupFor("کاربر")).toBeUndefined(); // "user" contains کار (work)
    expect(aliasGroupFor("keyboard")).toBeUndefined(); // contains "key"
    expect(aliasGroupFor("cards")).toBeUndefined();
    expect(aliasGroupFor("")).toBeUndefined();
  });

  it("«وای‌فای» resolves whether typed joined (ZWNJ) or with a space", () => {
    const joined = queryWords("وای‌فای");
    const split = queryWords("وای فای");
    expect(joined).toEqual(["وای", "فای"]);
    expect(split).toEqual(["وای", "فای"]);
    for (const w of joined) {
      expect(aliasGroupFor(w)?.words).toContain("wifi");
    }
  });

  it("the query words: lowercase, whitespace- and ZWNJ-separated, empties dropped", () => {
    expect(queryWords("  Mail   EMAIL ")).toEqual(["mail", "email"]);
    expect(queryWords("")).toEqual([]);
    expect(queryWords("   ")).toEqual([]);
  });
});

describe("the bridge to the English dataset names (§5)", () => {
  it("a Farsi word stands for its group's English words", () => {
    expect(searchTermsFor("ایمیل")).toEqual(["ایمیل", "mail", "email"]);
    expect(searchTermsFor("بانک")).toEqual(["بانک", "bank"]);
    expect(searchTermsFor("فروشگاه")).toEqual(["فروشگاه", "shop", "store"]);
  });

  it("an English word in the table stands for its siblings too; a word outside it stands for itself alone", () => {
    expect(searchTermsFor("store")).toEqual(["store", "shop"]);
    expect(searchTermsFor("zap")).toEqual(["zap"]);
    expect(searchTermsFor("GitHub")).toEqual(["github"]);
  });

  it("wordMatchesName: the word or any word it stands for is part of the name (case-insensitive)", () => {
    expect(wordMatchesName("ایمیل", "e-mail")).toBe(true);
    expect(wordMatchesName("ایمیل", "envelope")).toBe(false);
    expect(wordMatchesName("MAIL", "E-Mail")).toBe(true);
    expect(wordMatchesName("bank", "Banknote")).toBe(true);
    expect(wordMatchesName("zap", "zzz")).toBe(false);
  });
});
