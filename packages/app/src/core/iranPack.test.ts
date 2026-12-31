/**
 * The 2027-01-01 round's Iran-pack pins — the brandIcons.test.ts shape
 * (the §110 node-pure discipline: pure data + pure helpers, no
 * react-native imports; the component source gets pinned by scans).
 */

import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  IRAN_CATEGORIES,
  IRAN_LOOKUP,
  IRAN_NAME_SET,
  IRAN_PREFIX,
  iranSearch,
  resolveIranIcon,
} from "../ui/iran-pack";
import { suggestMarks } from "./suggestMarks";

function src(rel: string): string {
  return readFileSync(join(__dirname, rel), "utf8");
}

describe("the Iran pack — the data contract (the generator's output)", () => {
  it("every mark: a slug, a Persian label, a Latin label, and a paint (vector paths or the raster fallback)", () => {
    expect(IRAN_LOOKUP.size).toBeGreaterThan(40);
    let raster = 0;
    for (const icon of IRAN_LOOKUP.values()) {
      expect(icon.slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
      expect(icon.labelFa.trim()).not.toBe("");
      expect(icon.labelEn.trim()).not.toBe("");
      if (icon.png !== undefined) {
        /* the raster fallback: paths empty, the Metro asset present */
        raster += 1;
        expect(icon.paths).toEqual([]);
        expect(icon.png).toBeTruthy();
        continue;
      }
      expect(icon.paths.length).toBeGreaterThan(0);
      for (const p of icon.paths) {
        expect(p.d).toMatch(/^[MZLcz]/);
        /* fill XOR stroke — a path renders exactly one paint */
        expect(p.fill !== undefined || p.stroke !== undefined).toBe(true);
        expect(p.fill !== undefined && p.stroke !== undefined).toBe(false);
        /* the fills carry NO '#' (the token lint's hex rule passes by
         * construction — the renderer adds it at draw time) */
        if (p.fill !== undefined) expect(p.fill).toMatch(/^[0-9a-f]{6}$/);
        /* the flip vocabulary: the boolean dark-flip or the paper-flip */
        expect(p.flip === true || p.flip === false || p.flip === "paper").toBe(true);
        if (p.stroke !== undefined) expect(p.stroke ?? "").toMatch(/^[0-9a-f]{6}$/);
      }
    }
    /* the raster set stays the RARE exception (the vector contract) */
    expect(raster).toBeLessThan(10);
  });

  it("the banks ride first, then the payment services, then the organizations", () => {
    const slugs = IRAN_CATEGORIES[0].icons;
    expect(slugs[0]).toBe("bank-melli");
    expect(slugs.findIndex((s) => s === "bank-markazi")).toBeLessThan(slugs.findIndex((s) => s === "shaparak"));
    expect(slugs.findIndex((s) => s === "shaparak")).toBeLessThan(slugs.findIndex((s) => s === "tci"));
    expect(slugs).toContain("tapsi"); // «تبسی» read as Tapsi — the owner confirmed
    expect(slugs).toContain("bank-mellat");
    expect(slugs).toContain("bank-pasargad");
    expect(slugs).toContain("blu-bank");
    expect(slugs).toContain("snapp");
    expect(slugs).toContain("cafebazaar");
    /* the Iran chip rides LAST in the composed tab list (after Brands) */
    expect(slugs.length).toBe(IRAN_LOOKUP.size);
  });

  it("the render gate: iran:<slug> resolves; unknowns, brands and lucide names fall through", () => {
    expect(IRAN_PREFIX).toBe("iran:");
    expect(resolveIranIcon("iran:bank-mellat")).toBe("bank-mellat");
    expect(resolveIranIcon("iran:snapp")).toBe("snapp");
    expect(resolveIranIcon("iran:unknown-bank")).toBeUndefined();
    expect(resolveIranIcon("brand:gmail")).toBeUndefined();
    expect(resolveIranIcon("Key")).toBeUndefined();
    expect(resolveIranIcon("")).toBeUndefined();
    expect(resolveIranIcon(undefined)).toBeUndefined();
    expect(IRAN_NAME_SET.has("bank-mellat")).toBe(true);
  });

  it("the search: both scripts, the Persian normalization (ي/ك unify, ZWNJ collapses)", () => {
    expect(iranSearch("ملت")).toContain("bank-mellat");
    expect(iranSearch("mellat")).toContain("bank-mellat");
    expect(iranSearch("اسنپ")).toContain("snapp");
    expect(iranSearch("snapp")).toContain("snapp");
    /* a stray Arabic yeh finds the Persian label; a spaced ZWNJ too */
    expect(iranSearch("ديجي كالا")).toContain("digikala");
    expect(iranSearch("دیجی کالا")).toContain("digikala");
    expect(iranSearch("")).toEqual([]);
    expect(iranSearch("  ")).toEqual([]);
    /* a query that matches nothing answers empty (the sheet's no-match) */
    expect(iranSearch("zzz-nonexistent")).toEqual([]);
  });

  it("no slug collides with the brand namespace or lucide's PascalCase", () => {
    for (const slug of IRAN_NAME_SET) {
      expect(slug).not.toContain(":");
      expect(/^[A-Z]/.test(slug)).toBe(false);
    }
  });
});

describe("the Iran pack — the integration seams (source pins)", () => {
  it("EntryTile's chain: the iran gate FIRST, then brand, lucide, emoji, the type glyph", () => {
    const typeGlyph = src("../ui/TypeGlyph.tsx");
    const iranAt = typeGlyph.indexOf("{iranSlug !== undefined ?");
    const brandAt = typeGlyph.indexOf(") : brandSlug !== undefined ?");
    const markAt = typeGlyph.indexOf(") : mark !== undefined ?");
    const emojiAt = typeGlyph.indexOf('icon !== undefined && icon !== ""');
    expect(iranAt).toBeGreaterThanOrEqual(0);
    expect(brandAt).toBeGreaterThan(iranAt);
    expect(markAt).toBeGreaterThan(brandAt);
    expect(emojiAt).toBeGreaterThan(markAt);
    expect(typeGlyph).toContain("<IranGlyph slug={iranSlug} large={large} xl={xl} />");
  });

  it("the picker: the Iran chip rides LAST, the search spans it, the a11y name is the FA label", () => {
    const picker = src("../ui/IconPickerSheet.tsx");
    expect(picker).toContain("const TABS = [...ICON_CATEGORIES, ...BRAND_CATEGORIES, ...IRAN_CATEGORIES];");
    expect(picker).toContain("...iranSearch(query).map((slug) => \"iran:\" + slug)");
    expect(picker).toContain("IRAN_LOOKUP.get(iranSlug)?.labelFa ?? iranSlug");
    /* isKnownMark learns the iran: gate (the Recent row never surfaces a
     * dead cell) */
    expect(picker).toContain("IRAN_NAME_SET.has(value.slice(IRAN_PREFIX.length))");
    /* the suggestion catalog carries the Iran words */
    expect(picker).toContain("iran: [...IRAN_LOOKUP.values()].map((m) => ({ slug: m.slug, words: iranWordsOf(m) }))");
  });

  it("suggestMarks: an Iranian name suggests the iran: mark (ملت → bank-mellat, اسنپ → snapp)", () => {
    const catalog = {
      brands: [],
      iran: [...IRAN_LOOKUP.values()].map((m) => ({
        slug: m.slug,
        words: iranWordsForTest(m.slug),
      })),
      lucide: new Set<string>(["Key"]),
      emoji: new Map<string, { name: string }>(),
    };
    expect(suggestMarks("حساب بانک ملت", "both", catalog)).toContain("iran:bank-mellat");
    expect(suggestMarks("اکانت اسنپ", "both", catalog)).toContain("iran:snapp");
    expect(suggestMarks("GitHub", "both", catalog)).not.toContain("iran:bank-mellat");
  });
});

/** The picker's own word builder, mirrored for the pure test (the
 * distinctive fa words + aliases + the en label — the generic
 * organization words never join; the source pin above owns the picker's
 * copy). */
function iranWordsForTest(slug: string): string[] {
  const icon = IRAN_LOOKUP.get(slug);
  if (icon === undefined) return [];
  const generic = new Set(["بانک", "ایران", "شرکت", "سامانه", "مؤسسه", "اعتباری", "سازمان"]);
  const faWords = icon.labelFa
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w !== "" && !generic.has(w));
  return [...faWords, ...icon.aliases, icon.labelEn.toLowerCase()];
}
