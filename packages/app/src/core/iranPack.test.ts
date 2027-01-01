/**
 * The 2027-01-01 round's Iran-pack pins — the brandIcons.test.ts shape
 * (the §110 node-pure discipline: pure data + pure helpers, no
 * react-native imports; the component source gets pinned by scans).
 */

import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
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

/* ── UX Round 17 (§194 ask 7): the white-space trim ─────────────────────────
 * The measured table IS the fixture: the spec's finding (the seven rasters'
 * content coverage on their shipped canvases) is re-measured here against
 * the SOURCES, and the SHIPPED assets are re-measured with the SAME module
 * the generator ran — so an untrimmed or wrongly-cropped raster can never
 * ship again. tools/iran-trim.mjs is the one measurement; this file only
 * reads (node-pure: pngjs never crosses into the TS pin — the module's own
 * encodeRgba builds the synthetic fixtures). */
import {
  TRIM,
  contentBox,
  coverageOf,
  decodePng,
  opaquePaperCount,
  encodeRgba,
  isFullBleed,
  isWhitespace,
  trimRaster,
} from "../../../../tools/iran-trim.mjs";

const RASTERS = [
  "bank-sepah",
  "bank-tejarat",
  "bank-keshavarzi",
  "cafebazaar",
  "mci",
  "mobinnet",
  "dolateman",
] as const;
const shippedAsset = (slug: string): Buffer => readFileSync(join(__dirname, `../../assets/iran-icons/${slug}.png`));
const sourceRaster = (slug: string): Buffer =>
  readFileSync(join(__dirname, `../../../../tools/iran-icons/${slug}.png`));

describe("UX Round 17 §194 ask 7 — the white-space trim (the generator pass)", () => {
  it("the finding, re-measured: the SOURCES' coverage is the spec's measured table", () => {
    /* The spec's table (DECISIONS §194): mci 69%×44%, cafabazaar 66%×69%,
     * sepah 69%×75%, mobinnet 86%×86% AND 800×514, keshavarzi 94%×62%,
     * dolateman 95%×62%, tejarat 100%×100%. The whitespace rule is
     * the spec's own: alpha < 10 OR (r, g, b) all ≥ 245. (The spec also
     * listed "tapsi 100%×100%" — that was the orphan raster under the
     * Tapsi name, never the mark; DECISIONS §196.) */
    const finding: Record<(typeof RASTERS)[number], [number, number]> = {
      "bank-sepah": [69, 75],
      "bank-tejarat": [100, 100],
      "bank-keshavarzi": [94, 62],
      cafebazaar: [66, 69],
      mci: [69, 44],
      mobinnet: [86, 86],
      dolateman: [95, 62],
    };
    for (const slug of RASTERS) {
      const img = decodePng(sourceRaster(slug));
      const cov = coverageOf(img);
      /* the spec's integers are its own truncation of this measure — every
       * axis lands within one point of the published table */
      expect(Math.abs(cov.w * 100 - finding[slug][0]), slug).toBeLessThan(1);
      expect(Math.abs(cov.h * 100 - finding[slug][1]), slug).toBeLessThan(1);
    }
    /* the precise table (the generator's own run — the ledger's record) */
    const precise: Record<string, [number, number]> = {
      mci: [69.1, 44.7],
      cafebazaar: [66.0, 69.1],
      "bank-sepah": [69.9, 75.2],
      mobinnet: [86.3, 86.4],
    };
    for (const [slug, [w, h]] of Object.entries(precise)) {
      const cov = coverageOf(decodePng(sourceRaster(slug)));
      /* percent to one decimal — the generator's own printed numbers */
      expect(Math.round(cov.w * 1000) / 10, slug).toBe(w);
      expect(Math.round(cov.h * 1000) / 10, slug).toBe(h);
    }
    const mobinnet = decodePng(sourceRaster("mobinnet"));
    expect([mobinnet.width, mobinnet.height]).toEqual([800, 514]);
  });

  it("the shipped rasters: every one a 512×512 square with ≥ 96% content on its longer axis", () => {
    for (const slug of RASTERS) {
      const img = decodePng(shippedAsset(slug));
      const cov = coverageOf(img);
      expect([img.width, img.height], slug).toEqual([512, 512]);
      expect(Math.max(cov.w, cov.h), slug).toBeGreaterThanOrEqual(TRIM.coverageMin);
    }
    /* the headline: the owner's screenshot mark fills its well now */
    const mci = coverageOf(decodePng(shippedAsset("mci")));
    expect(mci.w).toBeGreaterThan(0.96);
    expect(mci.h).toBeGreaterThan(0.6);
  });

  it("the full-bleed guard: tejarat ships byte-identical to its source", () => {
    expect(isFullBleed(coverageOf(decodePng(sourceRaster("bank-tejarat"))))).toBe(true);
    expect(shippedAsset("bank-tejarat").equals(sourceRaster("bank-tejarat"))).toBe(true);
    expect(trimRaster(sourceRaster("bank-tejarat")).mode).toBe("passthrough");
  });

  it("the white paper becomes transparent (the owner's order, 2027-01-02 — both apps): every TRIMMED raster carries zero opaque paper; tejarat keeps its own white by design", () => {
    for (const slug of RASTERS.filter((r) => r !== "bank-tejarat")) {
      expect(opaquePaperCount(decodePng(shippedAsset(slug)).data), slug).toBe(0);
    }
    /* the full-bleed icon's white is the DESIGN's (its Persian text on blue) */
    expect(opaquePaperCount(decodePng(shippedAsset("bank-tejarat")).data)).toBeGreaterThan(0);
    expect(shippedAsset("bank-tejarat").equals(sourceRaster("bank-tejarat"))).toBe(true);
  });

  it("the orphan class stays gone (DECISIONS §196): the rasters on disk are exactly the pack's raster marks — no stray source beside a vector, no shipped asset without an owner", () => {
    const pngs = (dir: string) => readdirSync(dir).filter((f) => f.endsWith(".png")).map((f) => f.replace(/\.png$/, "")).sort();
    const packRasters = [...IRAN_LOOKUP.values()].filter((i) => i.png !== undefined).map((i) => i.slug).sort();
    const sources = pngs(join(__dirname, "../../../../tools/iran-icons"));
    const shipped = pngs(join(__dirname, "../../assets/iran-icons"));
    expect(packRasters).toEqual(RASTERS.slice().sort());
    /* every shipped asset is an emitted raster, and every raster mark ships */
    expect(shipped).toEqual(packRasters);
    /* a source raster only ever rides a slug WITHOUT a vector */
    expect(sources).toEqual(packRasters);
    /* the find itself: the Tapsi mark is the vector, and nothing sits under its name */
    expect(IRAN_LOOKUP.get("tapsi")?.png).toBeUndefined();
    expect(IRAN_LOOKUP.get("tapsi")?.paths.length).toBeGreaterThan(0);
    for (const dir of ["../../../../tools/iran-icons", "../../assets/iran-icons"]) {
      expect(statSync(join(__dirname, dir, "tapsi.png"), { throwIfNoEntry: false }), dir).toBeUndefined();
    }
  });

  it("the pass is deterministic: re-running trimRaster over every source reproduces the shipped bytes", () => {
    for (const slug of RASTERS) {
      const pass = trimRaster(sourceRaster(slug));
      if (pass.mode === "passthrough") continue;
      expect(pass.mode, slug).toBe("trimmed");
      expect(Buffer.from(pass.png!).equals(shippedAsset(slug)), slug).toBe(true);
    }
  });

  it("the rules: the whitespace predicate, the margin, the letterbox, the refusals", () => {
    /* the whitespace predicate — the spec's words */
    expect(isWhitespace(255, 255, 255, 255)).toBe(true);
    expect(isWhitespace(245, 245, 245, 255)).toBe(true);
    expect(isWhitespace(244, 244, 244, 255)).toBe(false);
    expect(isWhitespace(0, 0, 255, 9)).toBe(true);
    expect(isWhitespace(0, 0, 255, 10)).toBe(false);
    expect(TRIM.alpha).toBe(10);
    expect(TRIM.luma).toBe(245);
    /* 2% IN TOTAL around the content (1% a side — TRIM.margin's own note:
     * a per-side 2% lands at 96.15% and real edges spend it) */
    expect(TRIM.margin * 2).toBeCloseTo(0.02, 10);
    expect(TRIM.canvas).toBe(512);
    expect(TRIM.fullBleed).toBe(0.99);
    expect(TRIM.coverageMin).toBe(0.96);

    /* a mark lost in white: a 20×20 red square on a 64×64 white paper */
    const white = Buffer.alloc(64 * 64 * 4);
    for (let i = 0; i < white.length; i += 4) {
      white[i] = 255;
      white[i + 1] = 255;
      white[i + 2] = 255;
      white[i + 3] = 255;
    }
    const square = white;
    for (let y = 10; y < 30; y++) {
      for (let x = 10; x < 30; x++) {
        const i = (y * 64 + x) * 4;
        square[i] = 220;
        square[i + 1] = 30;
        square[i + 2] = 30;
      }
    }
    const before = coverageOf(decodePng(encodeRgba(64, 64, square)));
    expect(before.w).toBeCloseTo(20 / 64, 3);
    const pass = trimRaster(encodeRgba(64, 64, square));
    expect(pass.mode).toBe("trimmed");
    expect([pass.width, pass.height]).toEqual([512, 512]);
    const after = decodePng(Buffer.from(pass.png!));
    /* bbox + 2% margin each side → the content spans 1/1.04 ≈ 96.15% */
    /* the floor holds and the margin still reads as paper (no ringing eating it) */
    expect(pass.after.w).toBeGreaterThanOrEqual(TRIM.coverageMin);
    expect(pass.after.h).toBeGreaterThanOrEqual(TRIM.coverageMin);
    /* The crop IS the asset (the spec: the content bbox + margin, rescaled):
     * a square mark on WHITE PAPER ships as its paper — the corners are
     * opaque white (the designed app-icon look on both wells), never a
     * keyed-out transparency; only a non-square crop letterboxes onto the
     * transparent canvas (the wide case below). The mark is red at the
     * centre. */
    /* (the synthetic mark sits a hair under a source pixel from its
     * margin, so the extreme corner carries a pink sliver — opaque paper
     * either way: the alpha is 255, never a keyed-out 0) */
    expect(after.data[3]).toBe(255);
    expect(after.data[(512 * 512 - 1) * 4 + 3]).toBe(255);
    const centre = ((256 * 512) + 256) * 4;
    expect(centre && after.data[centre]).toBeGreaterThan(200);
    expect(after.data[centre + 1]).toBeLessThan(60);

    /* non-square content keeps its aspect and letterboxes centered */
    const wide = Buffer.alloc(200 * 120 * 4);
    for (let y = 0; y < 120; y++) {
      for (let x = 0; x < 200; x++) {
        const i = (y * 200 + x) * 4;
        wide[i] = 255;
        wide[i + 1] = 255;
        wide[i + 2] = 255;
        wide[i + 3] = 255;
      }
    }
    for (let y = 40; y < 80; y++) {
      for (let x = 60; x < 140; x++) {
        const i = (y * 200 + x) * 4;
        wide[i] = 0;
        wide[i + 1] = 0;
        wide[i + 2] = 200;
      }
    }
    const widePass = trimRaster(encodeRgba(200, 120, wide));
    expect(widePass.after.w).toBeGreaterThan(0.96);
    expect(Math.abs(widePass.after.h / widePass.after.w - 0.5)).toBeLessThan(0.06);
    const wideImg = decodePng(Buffer.from(widePass.png!));
    /* the letterbox rows OUTSIDE the non-square crop are transparent */
    expect(wideImg.data[3]).toBe(0);
    expect(wideImg.data[(511 * 512) * 4 + 3]).toBe(0);
    const wideBox = contentBox(wideImg)!;
    expect(wideBox.x0 + wideBox.w / 2).toBeCloseTo(256, 0);
    expect(wideBox.y0 + wideBox.h / 2).toBeCloseTo(256, 0);

    /* full-bleed passes through untouched; an all-whitespace raster never ships */
    const bleed = Buffer.alloc(16 * 16 * 4);
    for (let i = 0; i < bleed.length; i += 4) {
      bleed[i] = 10;
      bleed[i + 1] = 20;
      bleed[i + 2] = 200;
      bleed[i + 3] = 255;
    }
    expect(trimRaster(encodeRgba(16, 16, bleed)).mode).toBe("passthrough");
    /* (a FRESH paper — `white` above was painted into the red square) */
    const paper = Buffer.alloc(64 * 64 * 4);
    for (let i = 0; i < paper.length; i += 4) {
      paper[i] = 255;
      paper[i + 1] = 255;
      paper[i + 2] = 255;
      paper[i + 3] = 255;
    }
    expect(trimRaster(encodeRgba(64, 64, paper)).mode).toBe("unchanged");
  });

  it("the generator runs the pass and refuses under the coverage floor (the source contract)", () => {
    const gen = src("../../../../tools/generate-iran-pack.mjs");
    expect(gen).toContain(`import { trimRaster, coverageLine, TRIM } from "./iran-trim.mjs";`);
    expect(gen).toContain("const pass = trimRaster(readFileSync(pngFile));");
    expect(gen).toContain('if (pass.mode === "passthrough") {\n        copyFileSync(pngFile, dest);');
    expect(gen).toContain("writeFileSync(dest, pass.png);");
    expect(gen).toContain("if (longer < TRIM.coverageMin) {");
    expect(gen).toContain("the raster has no content (every pixel reads as whitespace)");
    /* the pre-Round-17 verbatim copy is gone */
    expect(gen).not.toContain("      copyFileSync(pngFile, new URL(`${slug}.png`, PNG_ASSET_DIR).pathname);");
    /* the README records the pass */
    expect(src("../../../../tools/iran-icons/README.md")).toContain("The white-space trim (UX Round 17");
  });
});
