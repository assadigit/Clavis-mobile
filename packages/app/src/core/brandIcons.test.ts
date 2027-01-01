/**
 * The brand icon pack round's own suite (v0.38.0), NODE-PURE under the
 * §110 discipline (the iconPack.test.ts precedent: no react-native
 * imports at runtime — the mocks answer the native seams the imports
 * ride). The desktop's §173 lesson is this suite's own rule: the DATA
 * pins prove the table's invariants, and the RENDER proof rides the
 * harness captures + the VLM family review (generated tables get
 * verified by RENDERING, not data-shape checks alone).
 *
 * The pins, per the spec's M4:
 *   1. the pack invariants — unique slugs; ^[a-z0-9]+$ shape; non-empty
 *      paths; #-less hex fills; boolean flips; the owner's 17 present;
 *      the 43-count + the 30–60 window; the byte-parity with the
 *      desktop's shipped slug table (a desktop curation change can
 *      never drift in silently).
 *   2. the gate — resolveBrandIcon's five answers.
 *   3. the search helper — the alias probes + the both-pack span.
 *   4. the chain seats (source pins, the §135 A9 source-scan precedent)
 *      — EntryTile's brand branch precedes the lucide branch; the editor
 *      trigger renders BrandGlyph + the label (no raw-slug text); the
 *      picker's cell renders BrandGlyph with the label as its a11y name.
 *   5. the strings — catBrands en+fa.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";

/* The lucide deep modules import react-native-svg at module scope — the
 * node-pure suite mocks the native seam (the iconPack.test.ts precedent);
 * TypeGlyph itself imports react-native (useColorScheme), so the whole
 * chain of source-pin reads stays textual (never imported). */
vi.mock("react-native-svg", () => ({ Svg: () => null, Path: () => null }));
vi.mock("react-native", () => ({
  useColorScheme: () => "light",
  View: () => null,
  I18nManager: { isRTL: false },
}));

import {
  BRAND_CATEGORIES,
  BRAND_LOOKUP,
  BRAND_NAME_SET,
  BRAND_PREFIX,
  brandSearch,
  resolveBrandIcon,
} from "../ui/brand-pack";
import { appStringsFor } from "../strings";

function src(...parts: string[]): string {
  return readFileSync(join(...parts), "utf8");
}

const OWNER_17 = [
  "gmail", "facebook", "linkedin", "telegram", "whatsapp", "tiktok",
  "microsoftoutlook", "instagram", "wordpress", "x", "tumblr", "reddit",
  "openai", "claude", "deepseek", "grok", "steam",
];

describe("brand round — the pack invariants (the desktop's shipped 43, verbatim)", () => {
  it("105 entries, unique slugs, the 60–110 window (the gap-fill round: 43→105)", () => {
    expect(BRAND_LOOKUP.size).toBe(105);
    expect(BRAND_NAME_SET.size).toBe(105);
    expect(BRAND_NAME_SET.size).toBeGreaterThanOrEqual(60);
    expect(BRAND_NAME_SET.size).toBeLessThanOrEqual(110);
  });

  it("every slug matches ^[a-z0-9]+$ and keys its own entry", () => {
    for (const [slug, icon] of BRAND_LOOKUP) {
      expect(slug).toMatch(/^[a-z0-9]+$/);
      expect(icon.slug).toBe(slug);
    }
  });

  it("every entry: a non-empty label, non-empty paths, #-less hex fills, boolean flips", () => {
    for (const icon of BRAND_LOOKUP.values()) {
      expect(icon.label.length).toBeGreaterThan(0);
      expect(icon.paths.length).toBeGreaterThan(0);
      for (const p of icon.paths) {
        expect(p.d.length).toBeGreaterThan(0);
        // The token lint's answer: the fill is stored WITHOUT the '#'.
        expect(p.fill.startsWith("#")).toBe(false);
        expect(p.fill).toMatch(/^[0-9a-fA-F]{6}$/);
        expect(typeof p.flip).toBe("boolean");
      }
    }
  });

  it("the owner's own 17 are all present", () => {
    for (const slug of OWNER_17) {
      expect(BRAND_NAME_SET.has(slug)).toBe(true);
    }
  });

  it("the single Brands category carries all 105, ordered per the desktop's table", () => {
    expect(BRAND_CATEGORIES.length).toBe(1);
    const cat = BRAND_CATEGORIES[0];
    expect(cat.id).toBe("brands");
    expect(cat.labelKey).toBe("catBrands");
    expect(cat.icons).toEqual([...BRAND_LOOKUP.keys()]);
  });

  it("the priority order: Gmail first, the deterministic tier sequence (the owner's gap-fill spec)", () => {
    const slugs = [...BRAND_LOOKUP.keys()];
    expect(slugs[0]).toBe("gmail");
    expect(slugs[1]).toBe("google");
    expect(slugs[2]).toBe("apple");
    const idx = (s: string) => slugs.indexOf(s);
    expect(idx("amazon")).toBeLessThan(idx("ebay"));
    expect(idx("ebay")).toBeLessThan(idx("netflix"));
    expect(idx("netflix")).toBeLessThan(idx("tenplay"));
    expect(idx("tenplay")).toBeLessThan(idx("commbank"));
    expect(idx("commbank")).toBeLessThan(idx("mygov"));
    expect(idx("mygov")).toBeLessThan(idx("telstra"));
    expect(idx("telstra")).toBeLessThan(idx("agl"));
    expect(idx("agl")).toBeLessThan(idx("flybuys"));
    expect(idx("flybuys")).toBeLessThan(idx("seek"));
    expect(idx("seek")).toBeLessThan(idx("realestatecomau"));
    expect(idx("realestatecomau")).toBeLessThan(idx("australiansuper"));
    expect(idx("australiansuper")).toBeLessThan(idx("steam"));
  });

  it("the byte-parity pin: the phone's slug table is the desktop's shipped table exactly (43 slugs, same order, same paths)", () => {
    /* The desktop's table is the source of truth; this pin reads the
     * phone's module text and asserts the entries are byte-identical to
     * the desktop's file when it is present (the dev clone), so a
     * desktop curation change can never drift in silently. On CI (no
     * desktop clone) the structural pins above carry the invariant. */
    let desktopTable: string | undefined;
    try {
      desktopTable = src(
        "/home/z/my-project/repos/Clavis/frontend/src/components/clavis/editors/brand-pack.ts",
      );
    } catch {
      desktopTable = undefined;
    }
    const phoneText = src("packages/app/src/ui/brand-pack.ts");
    if (desktopTable !== undefined) {
      const extract = (text: string): string[] => {
        const out: string[] = [];
        for (const m of text.matchAll(/\["([a-z0-9]+)", \{ slug: "([a-z0-9]+)"/g)) {
          out.push(m[1]);
        }
        return out;
      };
      expect(extract(phoneText)).toEqual(extract(desktopTable));
      // The path bytes: every desktop entry line appears verbatim in the phone module.
      const desktopLines = desktopTable
        .split("\n")
        .filter((l) => l.trimStart().startsWith('["') && l.includes("{ slug:"));
      expect(desktopLines.length).toBe(105);
      for (const line of desktopLines) {
        expect(phoneText).toContain(line.trimEnd());
      }
    } else {
      // CI shape: the 43 slugs are pinned literally (the desktop ledger's set).
      expect([...BRAND_NAME_SET].join(",")).toBe(
        [        "gmail", "google", "apple", "microsoft", "amazon", "microsoftoutlook", "protonmail", "yahoo", "youtube", "whatsapp", "facebook", "instagram", "tiktok", "x", "linkedin", "snapchat", "telegram", "reddit", "messenger", "discord", "threads", "pinterest", "tumblr", "signal", "openai", "claude", "googlegemini", "deepseek", "grok", "perplexity", "ebay", "aliexpress", "temu", "airbnb", "bookingdotcom", "uber", "github", "gitlab", "notion", "figma", "canva", "adobe", "dropbox", "wordpress", "slack", "zoom", "paypal", "afterpay", "netflix", "disneyplus", "primevideo", "appletvplus", "paramountplus", "applemusic", "soundcloud", "spotify", "stan", "binge", "kayo", "abciview", "sbs", "sevenplus", "ninenow", "tenplay", "imdb", "quora", "commbank", "nab", "anz", "westpac", "macquarie", "ing", "up", "ubank", "bankwest", "bendigo", "commsec", "stake", "mygov", "myid", "servicevictoria", "telstra", "optus", "vodafone", "aussiebroadband", "agl", "origin", "energyaustralia", "flybuys", "everydayrewards", "auspost", "seek", "indeed", "jora", "careerone", "adzuna", "workforceaustralia", "realestatecomau", "qantas", "australiansuper", "hostplus", "restsuper", "awaresuper", "steam", "twitch",].join(","),
      );
    }
  });
});

describe("brand round — the gate (resolveBrandIcon, pure)", () => {
  it("a valid pick answers its slug; everything else answers undefined", () => {
    expect(resolveBrandIcon("brand:gmail")).toBe("gmail");
    expect(resolveBrandIcon("brand:openai")).toBe("openai");
    expect(resolveBrandIcon("brand:unknown")).toBeUndefined();
    expect(resolveBrandIcon("Github")).toBeUndefined(); // a lucide name
    expect(resolveBrandIcon("")).toBeUndefined();
    expect(resolveBrandIcon(undefined)).toBeUndefined();
    expect(BRAND_PREFIX).toBe("brand:");
  });

  it("the flip family is real data (the dark flip rides flags, not a theme check)", () => {
    // X, Steam, GitHub, Grok, Threads, Notion, Apple are the near-black
    // marks the desktop's generator flagged — the phone's table carries
    // the same flags verbatim.
    for (const slug of ["x", "steam", "github", "grok", "threads", "notion", "apple"]) {
      const icon = BRAND_LOOKUP.get(slug)!;
      expect(icon.paths.some((p) => p.flip)).toBe(true);
    }
    // Gmail's five official colors never flip.
    const gmail = BRAND_LOOKUP.get("gmail")!;
    expect(gmail.paths.every((p) => !p.flip)).toBe(true);
    expect(gmail.paths.map((p) => p.fill)).toEqual([
      "4285f4", "34a853", "ea4335", "fbbc04", "c5221f",
    ]);
  });
});

describe("brand round — the search helper (the alias table, pure)", () => {
  it("the alias probes: label + aliases, case-insensitive", () => {
    expect(brandSearch("chatgpt")).toEqual(["openai"]);
    expect(brandSearch("google mail")).toEqual(["gmail"]);
    expect(brandSearch("wp")).toContain("wordpress");
    expect(brandSearch("GMAIL")).toEqual(["gmail"]); // case-insensitive
    expect(brandSearch("twitter")).toEqual(["x"]);
    expect(brandSearch("xai")).toEqual(["grok"]);
    expect(brandSearch("hotmail")).toEqual(["microsoftoutlook"]);
    expect(brandSearch("anthropic")).toEqual(["claude"]);
    expect(brandSearch("")).toEqual([]); // empty query: no hits
    // the gap-fill round's AU aliases (the new 62-service span)
    expect(brandSearch("netbank")).toEqual(["commbank"]);
    expect(brandSearch("commonwealth securities")).toEqual(["commsec"]);
    expect(brandSearch("my gov")).toEqual(["mygov"]);
    expect(brandSearch("aware super")).toEqual(["awaresuper"]);
    expect(brandSearch("rest super")).toEqual(["restsuper"]);
    expect(brandSearch("fly buys")).toEqual(["flybuys"]);
    expect(brandSearch("network 10")).toEqual(["tenplay"]);
    expect(brandSearch("woolworths rewards")).toEqual(["everydayrewards"]);
    expect(brandSearch("national australia bank")).toEqual(["nab"]);
    expect(brandSearch("qantas airways")).toEqual(["qantas"]);
  });

  it("a lucide-only query still finds lucide names — the picker's own span (source pin)", () => {
    /* The both-pack span is the picker's seam: brandSearch answers the
     * brand half and the lucide loop the other; the picker composes them
     * (pinned below, the chrome section). A lucide-shaped query answers
     * nothing here and the lucide loop carries it — the span of BOTH
     * packs, the desktop's own rule. */
    expect(brandSearch("Key")).toEqual([]); // a lucide name is not a brand
  });
});

describe("brand round — the chain at ALL THREE seats (source pins)", () => {
  it("EntryTile: the brand branch PRECEDES the lucide branch (the centralized gate)", () => {
    const typeGlyph = src("packages/app/src/ui/TypeGlyph.tsx");
    expect(typeGlyph).toContain("const brandSlug = resolveBrandIcon(iconName);");
    const brandAt = typeGlyph.indexOf(") : brandSlug !== undefined ?");
    const markAt = typeGlyph.indexOf(") : mark !== undefined ?");
    const emojiAt = typeGlyph.indexOf('icon !== undefined && icon !== ""');
    /* 2027-01-01 re-aim: the chain's last step carries the xl tier the
     * detail header's grown tile rides, and the brand step lost its
     * opening brace to the iran ternary (the ORDER itself is unchanged:
     * iran → brand → lucide → emoji → the type glyph). */
    const glyphAt = typeGlyph.indexOf("<TypeGlyph kind={glyph} large={large} xl={xl} />");
    expect(brandAt).toBeGreaterThanOrEqual(0);
    expect(markAt).toBeGreaterThan(brandAt);
    expect(emojiAt).toBeGreaterThan(markAt);
    expect(glyphAt).toBeGreaterThan(emojiAt);
  });

  it("EntryTile renders BrandGlyph inside the SAME well (the family look; §180 ask 2 re-aim: the well gains the visible line border; redesign re-aim: rounded-control; 2027-01-01 re-aim: the xl tier joins the ladder)", () => {
    const typeGlyph = src("packages/app/src/ui/TypeGlyph.tsx");
    expect(typeGlyph).toContain("<BrandGlyph slug={brandSlug} large={large} xl={xl} />");
    /* §180 ask 2 (the v0.46.3 device report) — the supersession, recorded:
     * the bare well fill read as "no square around the item" on the device;
     * the full-strength line border joins the fill. Redesign "Comfortable"
     * (SPEC §3): the control radius is the 14dp rounded-control now. */
    expect(typeGlyph).toContain("rounded-control border border-line bg-well dark:border-line-night dark:bg-well-night");
    /* the size ladder: xl 56dp well (the 2027-01-01 detail header) rides
     * ahead of large 40 / the row tile. */
    expect(typeGlyph).toContain('xl ? "h-14 w-14" : large ? "h-10 w-10" : "h-tile w-tile"');
  });

  it("§180 ask 1: BrandGlyph sizes through EXPLICIT numeric props (the className alone was ignored on the device — no cssInterop for Svg; redesign re-aim: the 22/24 ladder; 2027-01-01 re-aim: the 28/24/22 ladder)", () => {
    const typeGlyph = src("packages/app/src/ui/TypeGlyph.tsx");
    expect(typeGlyph).toContain("width={xl ? 28 : large ? 24 : 22}");
    expect(typeGlyph).toContain("height={xl ? 28 : large ? 24 : 22}");
    /* the root-cause note rides the source, so the next reader sees why. */
    expect(typeGlyph).toContain("cssInterop");
  });

  it("the editor's avatar tile renders the chain through EntryTile (the Round-15 re-aim: the trigger row died, the tile carries the preview)", () => {
    const sheet = src("packages/app/src/ui/EditorSheet.tsx");
    /* UX Round 15 (§157): the retired §139 A10 trigger row carried the
     * BrandGlyph + LABEL inline preview; the editor's own header tile
     * (EntryTile, the avatar-as-trigger) now carries the same chain —
     * the BRAND branch renders inside EntryTile itself (TypeGlyph's own
     * seat, pinned above), so the editor's proof is the TILE + the
     * icon/iconName props feeding it (never a raw-slug text — the
     * Round-12 trap stays dead at this seat). */
    expect(sheet).toContain(    /* UX Round 17 (§194 ask 8) re-aim BY NAME: the tile rides the xl 56dp tier inside its bordered frame (one level deeper — the hint line joined the column); the intent — the header tile IS the trigger, the chain renders inside it — holds. */
"<EntryTile\n                  kind={isFolder ? \"category\" : isItem ? \"item\" : \"group\"}");
    expect(sheet).toContain("xl\n                  icon={icon}\n                  iconName={iconName}");
    // the raw-slug text seat is gone from the editor entirely (no
    // inline chain copy to drift — the tile owns it).
    expect(sheet).not.toContain("BRAND_LOOKUP.get(brandSlug)?.label ?? brandSlug");
    expect(sheet).not.toContain('{iconName !== "" ? iconName : t.iconPicker.searchPlaceholder}');
  });

  it("the picker's cells: BrandGlyph with the LABEL as the a11y name (never the slug)", () => {
    /* docs/picker/SPEC.md (the 2026-12-30 picker spec) re-aim: the two picker levels became ONE
     * sheet (`IconPickerSheet.tsx`), so this pin moves to its new seat — the intent is unchanged. */
    const picker = src("packages/app/src/ui/IconPickerSheet.tsx");
    expect(picker).toContain("const brandSlug = resolveBrandIcon(item);");
    expect(picker).toContain("accessibilityLabel={BRAND_LOOKUP.get(brandSlug)?.label ?? brandSlug}");
    expect(picker).toContain("<BrandGlyph slug={brandSlug} large />");
  });

  it("the Brands tab (the composed tab list) and the brand cells commit brand:<slug>", () => {
    /* docs/picker/SPEC.md re-aim: ONE sheet (`IconPickerSheet.tsx`); the
     * category index is the CHIP's index now (`chip`), the Brands seat is
     * still ICON_CATEGORIES.length — the "LAST" intent is unchanged.
     * 2027-01-01 re-aim: the Iran division rides after Brands (the
     * owner's round), so Brands is SECOND-TO-LAST and Iran LAST. */
    const picker = src("packages/app/src/ui/IconPickerSheet.tsx");
    expect(picker).toContain("const TABS = [...ICON_CATEGORIES, ...BRAND_CATEGORIES, ...IRAN_CATEGORIES];");
    expect(picker).toContain('...brandSearch(search).map((slug) => "brand:" + slug)');
    /* 2027-01-01 re-aim: the chip index moved to the named seat (BRAND_CHIP) — the intent is unchanged */
    expect(picker).toContain("const BRAND_CHIP = ICON_CATEGORIES.length");
    expect(picker).toContain("if (chip === BRAND_CHIP)");
  });
});

describe("brand round — the strings (catBrands en + fa)", () => {
  it("the key exists in both dictionaries with the desktop's own words", () => {
    const en = appStringsFor("en").iconPicker;
    const fa = appStringsFor("fa").iconPicker;
    expect(en.catBrands).toBe("Brands");
    expect(fa.catBrands).toBe("برندها");
  });
});
