/**
 * docs/picker/SPEC.md §5 — the emoji search (core/emojiSearch.ts): the
 * dataset names, across every category; case does not matter; EVERY
 * typed word must match; a Farsi word stands for its English twins
 * through the alias table. The dataset itself is pinned whole (§178:
 * nothing filters the browse view — the v0.46.2 "empty picker" rule).
 */

import { describe, expect, it } from "vitest";
import { EMOJI_BY_GLYPH, EMOJI_CATEGORIES, isKnownEmoji, searchEmoji } from "./emojiSearch";

describe("the dataset — whole, by group (§178: the full set always renders)", () => {
  it("carries every category the dataset ships (the Android set)", () => {
    expect(EMOJI_CATEGORIES.map((c) => c.name)).toEqual([
      "Smileys & Emotion",
      "People & Body",
      "Animals & Nature",
      "Food & Drink",
      "Travel & Places",
      "Activities",
      "Objects",
      "Symbols",
      "Flags",
    ]);
    const total = EMOJI_CATEGORIES.reduce((n, c) => n + c.emojis.length, 0);
    expect(total).toBe(1914);
    expect(EMOJI_BY_GLYPH.size).toBe(1914);
  });

  it("each category keeps the dataset's own entries (glyph + English name)", () => {
    expect(EMOJI_CATEGORIES[0]?.emojis[0]).toEqual({ emoji: "😀", name: "grinning face" });
    expect(EMOJI_CATEGORIES[3]?.name).toBe("Food & Drink");
  });

  it("isKnownEmoji answers for the set and nothing else", () => {
    expect(isKnownEmoji("😀")).toBe(true);
    expect(isKnownEmoji("🏦")).toBe(true);
    expect(isKnownEmoji("🧪")).toBe(true);
    expect(isKnownEmoji("not an emoji")).toBe(false);
    expect(isKnownEmoji("")).toBe(false);
    expect(isKnownEmoji("brand:github")).toBe(false);
    expect(isKnownEmoji("Star")).toBe(false);
  });
});

describe("searchEmoji — the §5 rule", () => {
  it("case does not matter", () => {
    expect(searchEmoji("AIRPLANE").map((e) => e.emoji)).toEqual(searchEmoji("airplane").map((e) => e.emoji));
    expect(searchEmoji("Airplane").length).toBeGreaterThan(0);
  });

  it("spans ALL categories (not the open chip)", () => {
    // 📧 lives in Objects, ✈️ in Travel & Places, 🏦 in Travel & Places
    const glyphs = searchEmoji("e-mail").map((e) => e.emoji);
    expect(glyphs).toContain("📧");
    expect(searchEmoji("bank").map((e) => e.emoji)).toContain("🏦");
  });

  it("EVERY typed word must match (a narrowing AND, never an OR)", () => {
    expect(searchEmoji("credit card").map((e) => e.emoji)).toEqual(["💳"]);
    expect(searchEmoji("card credit").map((e) => e.emoji)).toEqual(["💳"]);
    // one matching word + one that matches nothing → nothing
    expect(searchEmoji("credit zzz")).toEqual([]);
    // "house" and "garden" both in the name
    expect(searchEmoji("house garden").map((e) => e.emoji)).toEqual(["🏡"]);
  });

  it("a word matches as a substring of the name (the rule as written — 'key' finds monkey too)", () => {
    expect(searchEmoji("key").map((e) => e.emoji)).toContain("🔑");
    expect(searchEmoji("key").map((e) => e.emoji)).toContain("🐒"); // "monkey"
    expect(searchEmoji("bank").map((e) => e.emoji)).toContain("💵"); // "dollar banknote"
  });

  it("the empty result and the non-search", () => {
    expect(searchEmoji("zzqqxx")).toEqual([]);
    expect(searchEmoji("")).toEqual([]);
    expect(searchEmoji("   ")).toEqual([]);
  });

  it("a Farsi word stands for its group's English words (the alias table)", () => {
    expect(searchEmoji("ایمیل").map((e) => e.emoji)).toEqual(searchEmoji("email").map((e) => e.emoji));
    expect(searchEmoji("ایمیل").map((e) => e.emoji)).toContain("📧");
    expect(searchEmoji("بانک").map((e) => e.emoji)).toContain("🏦");
    expect(searchEmoji("فروشگاه").map((e) => e.emoji)).toContain("🛒");
    expect(searchEmoji("تلفن").map((e) => e.emoji)).toContain("☎️"); // "telephone"
    // the bridge is honest about the dataset: no emoji NAME holds the word
    // "travel", so «سفر」 finds exactly what typing "travel" finds
    expect(searchEmoji("سفر")).toEqual(searchEmoji("travel"));
    expect(searchEmoji("سفر")).toEqual([]);
  });

  it("mixed Farsi + English words all have to match", () => {
    // "credit" AND «کارت」 (card) → the credit card
    expect(searchEmoji("credit کارت").map((e) => e.emoji)).toEqual(["💳"]);
    // «کارت» alone also reaches the names holding "card"
    expect(searchEmoji("کارت").map((e) => e.emoji)).toContain("💳");
  });

  it("the ZWNJ compound resolves joined or split", () => {
    const joined = searchEmoji("وای‌فای").map((e) => e.emoji);
    const split = searchEmoji("وای فای").map((e) => e.emoji);
    expect(joined).toEqual(split);
    expect(joined).toEqual(searchEmoji("wifi").map((e) => e.emoji));
  });

  it("results keep the dataset's order and never repeat an emoji", () => {
    const glyphs = searchEmoji("house").map((e) => e.emoji);
    expect(new Set(glyphs).size).toBe(glyphs.length);
    expect(glyphs.length).toBeGreaterThan(1);
  });
});
