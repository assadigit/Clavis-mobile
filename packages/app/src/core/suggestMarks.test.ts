/**
 * docs/picker/SPEC.md §7 — suggestions from the name (core/suggestMarks.ts):
 * the name's words only; words under three letters ignored; WHOLE words,
 * never fragments; the order brand → alias table → lucide/emoji names;
 * up to seven; never applied automatically (the function only returns).
 * Pure and offline: the catalog is injected, so the suite runs in Node
 * against a small fake — plus one pass over the REAL packs to prove the
 * alias table carries no dead mark.
 */

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ALIAS_GROUPS } from "./marksAlias";
import { nameWords, suggestMarks, SUGGEST_LIMIT, type SuggestCatalog } from "./suggestMarks";
import { EMOJI_BY_GLYPH } from "./emojiSearch";

/** A small fake catalog — enough to exercise every branch. */
const CATALOG: SuggestCatalog = {
  brands: [
    { slug: "github", words: ["GitHub", "git hub"] },
    { slug: "gmail", words: ["Gmail", "google mail", "email"] },
  ],
  lucide: new Set(["Key", "Hash", "Home", "CreditCard", "Wallet", "Notebook", "KeyRound"]),
  emoji: new Map(
    Object.entries({
      "🔑": "key",
      "🏠": "house",
      "💳": "credit card",
      "📝": "memo",
      "📧": "e-mail",
      "🏦": "bank",
      "💻": "laptop",
    }).map(([glyph, name]) => [glyph, { name }] as const),
  ),
};

describe("nameWords — what may match", () => {
  it("lowercases, splits on punctuation and digits, drops words under three letters", () => {
    expect(nameWords("e.g. Postal code")).toEqual(["postal", "code"]);
    expect(nameWords("Prod-API_v2")).toEqual(["prod", "api"]); // digits and separators split
  });

  it("keeps three-letter words, drops shorter ones and bare digits", () => {
    expect(nameWords("AWS key")).toEqual(["aws", "key"]);
    expect(nameWords("PIN 4656757")).toEqual(["pin"]);
    expect(nameWords("")).toEqual([]);
    expect(nameWords("   ")).toEqual([]);
    expect(nameWords("a b cd")).toEqual([]);
  });

  it("keeps Farsi script and splits a ZWNJ compound into its parts", () => {
    expect(nameWords("ایمیل بانک")).toEqual(["ایمیل", "بانک"]);
    expect(nameWords("وای‌فای خانه")).toEqual(["وای", "فای", "خانه"]);
  });
});

describe("suggestMarks — the §7 rule", () => {
  it("a brand match comes first — the label or an alias, as a WHOLE word", () => {
    expect(suggestMarks("Gmail login", "both", CATALOG)).toContain("brand:gmail");
    expect(suggestMarks("GitHub token", "both", CATALOG)[0]).toBe("brand:github");
    expect(suggestMarks("git hub repo", "both", CATALOG)).toContain("brand:github");
  });

  it("whole words, never fragments", () => {
    expect(suggestMarks("Gmaillogin", "both", CATALOG)).toEqual([]);
    expect(suggestMarks("keyboard", "both", CATALOG)).toEqual([]); // contains "key" as a fragment
    expect(suggestMarks("homework", "both", CATALOG)).toEqual([]); // contains "home"
    expect(suggestMarks("wallet", "both", CATALOG)).toEqual(["Wallet"]); // the whole word
  });

  it("the order: brand match, then the alias table's marks, then lucide and emoji names", () => {
    // words: github, key, house
    const out = suggestMarks("GitHub key house", "both", CATALOG);
    expect(out[0]).toBe("brand:github");
    // the alias table's key group: Key, Hash live; 🔐 is not in the fake emoji set → dropped
    expect(out.slice(1, 4)).toEqual(["Key", "Hash", "🔑"]);
    // then the name matches: KeyRound (its camel words hold "key") and
    // 🏠 "house" (Key and 🔑 are duplicates, already placed)
    expect(out.slice(4)).toEqual(["KeyRound", "🏠"]);
  });

  it("a Farsi word reaches its concept's marks through the alias table", () => {
    const out = suggestMarks("ایمیل بانک", "both", CATALOG);
    expect(out).toContain("brand:gmail");
    expect(out).toContain("📧");
    expect(out).toContain("🏦"); // "bank" emoji; the bank group's lucide marks are not in the fake
    // the English words give the same suggestions
    expect(suggestMarks("email bank", "both", CATALOG)).toEqual(out);
  });

  it("up to seven marks, no duplicates", () => {
    const many = suggestMarks("key token api home wallet credit card email bank", "both", CATALOG);
    expect(many.length).toBeLessThanOrEqual(SUGGEST_LIMIT);
    expect(new Set(many).size).toBe(many.length);
    expect(SUGGEST_LIMIT).toBe(7);
    // two words of one concept never double its marks
    expect(new Set(suggestMarks("key token", "both", CATALOG)).size).toBe(suggestMarks("key token", "both", CATALOG).length);
  });

  it("the emoji-only seat (the custom field) gets emoji alone", () => {
    const out = suggestMarks("GitHub key house", "emoji", CATALOG);
    expect(out).toEqual(["🔑", "🏠"]);
    expect(out.every((v) => CATALOG.emoji.has(v))).toBe(true);
  });

  it("nothing matches, or the name is blank → empty (the row hides)", () => {
    expect(suggestMarks("FAKE Postal code", "both", CATALOG)).toEqual([]);
    expect(suggestMarks("", "both", CATALOG)).toEqual([]);
    expect(suggestMarks("ab cd", "both", CATALOG)).toEqual([]);
  });

  it("an alias mark the catalog does not carry is dropped (a pack change never surfaces a dead cell)", () => {
    // the key group lists 🔐 (locked with key) — the fake emoji set has no such glyph
    expect(suggestMarks("key", "both", CATALOG)).not.toContain("🔐");
    const noLucide = { ...CATALOG, lucide: new Set<string>() };
    expect(suggestMarks("key", "both", noLucide)).toEqual(["🔑"]);
    const noBrands = { ...CATALOG, brands: [] };
    expect(suggestMarks("Gmail", "both", noBrands)).toEqual([]);
  });

  it("it only returns values — a suggestion is never applied (the caller commits a tap)", () => {
    const before = JSON.stringify([...CATALOG.lucide]);
    const out = suggestMarks("key", "both", CATALOG);
    expect(JSON.stringify([...CATALOG.lucide])).toBe(before);
    expect(Array.isArray(out)).toBe(true);
  });
});

describe("the REAL alias table against the REAL packs (no dead mark)", () => {
  it("every alias mark is a pack lucide name, a pack brand slug, or a dataset glyph", () => {
    /* The icon pack's names are pinned at the source seam (the suite's
     * node purity: icon-pack.ts imports the lucide components). */
    const packSrc = readFileSync(join(__dirname, "..", "ui", "icon-pack.ts"), "utf8");
    const lucide = new Set([...packSrc.matchAll(/"([A-Z][A-Za-z0-9]+)"/g)].map((m) => m[1]));
    const brandSrc = readFileSync(join(__dirname, "..", "ui", "brand-pack.ts"), "utf8");
    const slugs = new Set([...brandSrc.matchAll(/^\s*\["([a-z0-9]+)", \{ slug:/gm)].map((m) => m[1]));
    const glyphs = EMOJI_BY_GLYPH; // the dataset, loaded by the core module itself
    const dead: string[] = [];
    for (const group of ALIAS_GROUPS) {
      for (const mark of group.marks) {
        const ok = mark.startsWith("brand:")
          ? slugs.has(mark.slice("brand:".length))
          : /^[A-Z]/.test(mark)
            ? lucide.has(mark)
            : glyphs.has(mark);
        if (!ok) {
          dead.push(`${mark} (in "${group.words[0]}")`);
        }
      }
    }
    expect(dead).toEqual([]);
    expect(lucide.size).toBe(176);
    expect(slugs.size).toBeGreaterThan(100);
  });
});
