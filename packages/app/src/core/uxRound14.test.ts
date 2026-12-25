/**
 * UX Round 14's phone pins (§154, DECISIONS; the desktop's §175–§176 is
 * the contract). The node-pure + source-scan discipline (the elevenAsks
 * precedent): the React-state surfaces are pinned by source scan, the
 * pure helpers (shadow.ts's parse) by direct assertion against the
 * TOKEN's own text — never a hand-typed second value.
 *
 * M1 (this block): A1 the copy affordance's prominence + the pale
 * action-shadow tokens; A2 the header identity tile.
 */

import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { actionShadowStyle } from "../ui/shadow";
import { tokens } from "@clavis/tokens";

const src = (rel: string): string => readFileSync(join(__dirname, rel), "utf8");

/* ── A1 — the pale action-shadow tokens + the parsed recipe ─────────────── */

describe("UX14 A1 — the action-shadow tokens (the desktop's --shadow-action verbatim)", () => {
  it("the light token carries the desktop's exact two-layer string (.06/.08)", () => {
    expect(tokens.light.actionShadow).toBe("0 1px 2px rgba(0, 0, 0, 0.06), 0 4px 12px rgba(0, 0, 0, 0.08)");
  });

  it("the dark token carries the desktop's .28/.35 alphas", () => {
    expect(tokens.dark.actionShadowDark).toBe("0 1px 2px rgba(0, 0, 0, 0.28), 0 4px 12px rgba(0, 0, 0, 0.35)");
  });
});

describe("UX14 A1 — actionShadowStyle parses the token (never a hand-typed second value)", () => {
  it("the light recipe's numbers come from the LIGHT token's wide layer (4/12/.08)", () => {
    const style = actionShadowStyle(false);
    expect(style.shadowOffset).toEqual({ width: 0, height: 4 });
    expect(style.shadowRadius).toBe(12);
    expect(style.shadowOpacity).toBe(0.08);
    expect(style.elevation).toBeGreaterThan(0); // Android paints the elevation
  });

  it("the dark recipe's numbers come from the DARK token's wide layer (4/12/.35)", () => {
    const style = actionShadowStyle(true);
    expect(style.shadowOffset).toEqual({ width: 0, height: 4 });
    expect(style.shadowRadius).toBe(12);
    expect(style.shadowOpacity).toBe(0.35);
  });

  it("the helper keeps NO hand-typed hex (the token-lint rule, source-scanned)", () => {
    const helper = src("../ui/shadow.ts");
    expect(helper).not.toMatch(/#[0-9a-fA-F]{3,8}/);
  });
});

describe("UX14 A1 — the three row-copy seats + the compact button (the source scans)", () => {
  it("EntryRow: the glyph steps to the large form + the shadow rides + the 44dp box unchanged", () => {
    const row = src("../ui/EntryRow.tsx");
    expect(row).toContain("<CopyGlyph large />");
    expect(row).toContain("style={actionShadowStyle(useColorScheme() === \"dark\")}");
    // The platform rule holds: the box keeps its 44dp minimums (never grows).
    expect(row).toContain("min-h-11 min-w-11 items-center justify-center rounded-lg border border-line px-2.5");
  });

  it("the group member row's copy box (EntryDetail): the large glyph + the shadow", () => {
    const detail = src("../ui/EntryDetail.tsx");
    expect(detail).toContain("<CopyGlyph large />");
    expect(detail).toContain("style={actionShadowStyle(useColorScheme() === \"dark\")}");
  });

  it("the QuickSheet's group-row copy box: the large glyph + the shadow", () => {
    const sheet = src("../ui/QuickSheet.tsx");
    expect(sheet).toContain("<CopyGlyph large />");
    expect(sheet).toContain("style={actionShadowStyle(useColorScheme() === \"dark\")}");
  });

  it("CompactCopyButton joins the family (the disabled state drops the shadow)", () => {
    const compact = src("../ui/CompactCopyButton.tsx");
    expect(compact).toContain("style={disabled ? undefined : actionShadowStyle(useColorScheme() === \"dark\")}");
  });

  it("CopyGlyph grows the large prop (the family's 20dp form) without losing the default", () => {
    const glyphs = src("../ui/TypeGlyph.tsx");
    expect(glyphs).toContain("export function CopyGlyph({ large }: { large?: boolean })");
    expect(glyphs).toContain("${large ? \"h-5 w-5\" : \"h-4 w-4\"}");
  });
});

/* ── A2 — the header identity tile ──────────────────────────────────────── */

describe("UX14 A2 — the detail header's identity tile (the source scans)", () => {
  it("the header identity renders inside the lg EntryTile well with the stronger line + the elevation", () => {
    const detail = src("../ui/EntryDetail.tsx");
    expect(detail).toContain("function HeaderIdentityTile");
    expect(detail).toContain("h-10 w-10 items-center justify-center"); // the lg well carries the 40dp truth
    expect(detail).toContain("border-wellLine bg-well dark:border-wellLine-night dark:bg-well-night");
    // the pale elevation carries the identity's prominence (A1's recipe).
    expect(detail).toContain("style={actionShadowStyle(useColorScheme() === \"dark\")}");
    // the chain inside is the family's own — EntryTile large (brand → lucide → emoji → glyph).
    expect(detail).toContain("<EntryTile\n          kind={kind}\n          isSecret={isSecret}\n          isDocument={isDocument}\n          large");
  });

  it("the bare-glyph header cluster retires (the emoji-at-text-xl / brand-at-h-5 seats die)", () => {
    const detail = src("../ui/EntryDetail.tsx");
    expect(detail).not.toContain("<BrandGlyph slug={resolveBrandIcon(iconName)!} large />");
    expect(detail).not.toMatch(/\{icon !== undefined && icon !== "" \|\| null \? \(\s*<Text className="text-xl"/);
  });

  it("the three DetailShell call sites carry the tile's kind truth", () => {
    const detail = src("../ui/EntryDetail.tsx");
    expect(detail).toContain('iconKind="item"');
    expect(detail.match(/iconKind="group"/g)?.length).toBe(2); // GroupDetail + DocumentGroupDetail
  });

  it("the ROW tiles stay compact (prominence is a heading-only concept)", () => {
    const row = src("../ui/EntryRow.tsx");
    // the row's own tile call carries no `large` — rows keep the 32dp well.
    expect(row).not.toMatch(/<EntryTile[^>]*large/);
  });
});
