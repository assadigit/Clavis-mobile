/**
 * The ui-scale round (docs/ui-scale/SPEC.md) — Phase 1's four fixes, pinned
 * at their seats through source scans (the folderImportSheet.test.ts pattern)
 * plus, for Fix B, a MECHANISM probe against the installed
 * react-native-css-interop itself: the array-vs-object style semantics that
 * made every RTL chevron invisible on the device are pinned against the
 * real library so a regression (the wrapper regrowing an array style, or a
 * library upgrade flipping the semantics) fails THIS file, not the owner's
 * eyes on the phone.
 *
 * Fix B is §187's root-cause record: the owner's v0.46.7 report "when user
 * goes in an item, there is no back button on top corner" was the Farsi
 * device walk of DetailShell — the English walk drew the chevron fine
 * (v0.46.4's checklist item "the back chevron's weight"), and the harness
 * (web CSS, not the cssInterop bridge) never showed the difference — the
 * §178 F9 blind-spot class, twice over.
 */
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { assignToTarget } from "react-native-css-interop/dist/shared.js";
import { tokens } from "@clavis/tokens";

const here = dirname(fileURLToPath(import.meta.url));
const src = (rel: string) => readFileSync(join(here, rel), "utf8");

describe("Fix B — the back chevron on every detail page (§187 root cause)", () => {
  it("the mechanism: the className declarations MERGE into an object style target — an ARRAY target swallows them (the probed library semantics)", () => {
    /* The exact call shape withRtlFlip's RTL branch presents to the
     * interop: assignToTarget(props, descriptor, ["style"]) with the
     * descriptor a whole-object rule ({height: 24} etc. — the compiled
     * bundle's form for h-6/w-6/text-brand, verified via
     * harness/verify-compiled.mjs). The cleanup semantics that follow
     * (nativeStyleToProp: color → prop, height/width → size) are
     * reproduced verbatim from native-interop.js. */
    const moves: ReadonlyArray<readonly [string, string]> = [
      ["color", "color"],
      ["height", "size"],
      ["width", "size"],
    ];
    const cleanup = (props: Record<string, unknown>): void => {
      for (const [source, target] of moves) {
        const style = props.style as Record<string, unknown> | undefined;
        if (style && source in style) {
          props[target] = style[source];
          delete style[source];
        }
      }
    };

    // The FIXED form — the flip rides a plain OBJECT style:
    const objectProps: Record<string, unknown> = {
      className: "h-6 w-6 text-brand dark:text-brandNight",
      strokeWidth: 2.5,
      style: { transform: [{ scaleX: -1 }] },
    };
    assignToTarget(objectProps, { height: 24, width: 24, color: "#175DDC" }, ["style"]);
    cleanup(objectProps);
    expect(objectProps.style).toEqual({ transform: [{ scaleX: -1 }] });
    expect(objectProps.color).toBe("#175DDC");
    expect(objectProps.size).toBe(24);

    // The RETIRED form — the array style — pinned as still swallowing the
    // declarations, so the wrapper can never regrow it:
    const arrayProps: Record<string, unknown> = {
      className: "h-6 w-6 text-brand dark:text-brandNight",
      strokeWidth: 2.5,
      style: [{ transform: [{ scaleX: -1 }] }, undefined],
    };
    assignToTarget(arrayProps, { height: 24, width: 24, color: "#175DDC" }, ["style"]);
    // Pushed as an array element — the `in` check in cleanup finds no
    // color/height/width keys on the array itself:
    expect((arrayProps.style as unknown[]).length).toBe(3);
    expect(arrayProps.color).toBeUndefined();
  });

  it("withRtlFlip carries the flip as a plain-object style (the array form retired)", () => {
    const icons = src("../ui/icons.tsx");
    // The fixed shape: flatten-merge + the transform override.
    expect(icons).toContain("StyleSheet.flatten(props.style) ?? {}");
    expect(icons).toContain("transform: [{ scaleX: -1 }]");
    // The retired array form must not return.
    expect(icons).not.toContain("style={[{ transform: [{ scaleX: -1 }] }, props.style]}");
    // Both direction-aware exports stay through the one wrapper.
    expect(icons).toContain("export const IcChevronLeft = withRtlFlip(ChevronLeft);");
    expect(icons).toContain("export const IcChevronRight = withRtlFlip(ChevronRight);");
  });

  it("the DetailShell back seat keeps its 48dp box, its label and its mark (SPEC §5: they stay)", () => {
    const detail = src("../ui/EntryDetail.tsx");
    expect(detail).toContain('accessibilityLabel={t.detail.back}');
    expect(detail).toContain('<IcChevronLeft');
    // §180 ask 5: 24dp glyph at the 2.5 stroke (the phone's readability
    // ask) — unchanged by this round.
    expect(detail).toContain("strokeWidth={2.5}");
    expect(detail).toContain('className="min-h-touch min-w-touch items-center justify-center rounded-control active:opacity-80"');
  });
});

describe("Fix C — the toolbar (SPEC §6: the field capped, the pair anchored)", () => {
  it("the seat: the field keeps flex-1 under the searchMax cap; the pair anchors the end edge; the row's leftover is the BETWEEN gap", () => {
    const home = src("../ui/LibraryHome.tsx");
    // The row anchors its pair at the end edge through justify-between;
    // gap-2 stays the minimum between the field and the pair.
    expect(home).toContain('className="flex-row items-center justify-between gap-2"');
    // The field's wrapper: flex-1 KEPT (SPEC §6's own words) with the cap.
    expect(home).toContain('className="relative min-h-toolbar max-w-searchMax flex-1 justify-center"');
    // The pair rides one wrapper so justify-between cannot split it.
    expect(home).toContain('className="flex-row items-center gap-2"');
    // The pair's members stay the toolbar squares they were.
    expect(home).toContain('className="h-toolbar w-toolbar items-center justify-center rounded-control border border-line bg-surface active:opacity-80 dark:border-line-night dark:bg-surface-night"');
  });

  it("the token: searchMax 208 exists in the layout record and the config classes derive from it", () => {
    expect(tokens.layout.searchMax).toBe(208);
    const config = readFileSync(join(here, "../../tailwind.config.ts"), "utf8");
    expect(config).toContain("maxWidth:");
    expect(config).toContain("searchMax: rem(L.searchMax)");
    // The harness mirror carries the same cap (the own-baseline rule).
    const harness = readFileSync(join(here, "../../../../harness/tailwind.config.cjs"), "utf8");
    expect(harness).toContain('searchMax: "13rem"');
  });

  it("the geometry: at 360 and 393 the field never exceeds 208, the pair never shrinks or crowds the field, and the row never overflows (en and fa are one arithmetic)", () => {
    /* The paper arithmetic of the SPEC §6 rule, from the live tokens:
     * row = width − 2×screenPadding; field = min(row − pair − gap, 208);
     * the between-gap = row − field − pair − gap ≥ 0 at both widths and
     * both locales (the row is direction-symmetric — justify-between
     * mirrors under RTL, so the fa arithmetic IS the en arithmetic). */
    const L = tokens.layout;
    const pair = 2 * L.toolbar + L.rowGap; // sort + collapse + their inner gap
    for (const width of [360, 393]) {
      const row = width - 2 * L.screenPadding;
      const field = Math.min(row - pair - L.rowGap, L.searchMax);
      expect(field).toBeLessThanOrEqual(L.searchMax);
      expect(field).toBeGreaterThan(0);
      const betweenGap = row - field - pair - L.rowGap;
      expect(betweenGap).toBeGreaterThanOrEqual(0);
      // The pair's squares never shrink: they fit beside the capped field
      // at BOTH widths with the floor gap honored.
      expect(pair + L.rowGap + field).toBeLessThanOrEqual(row);
      // The field at 393 no longer stretches to the row's end (the
      // owner's audit row C measured 241 there before the fix).
      expect(field).toBeLessThan(241);
    }
    // At the 360 floor the cap still leaves the full pair its room:
    expect(360 - 2 * L.screenPadding - pair - L.rowGap).toBeLessThanOrEqual(L.searchMax);
  });
});
