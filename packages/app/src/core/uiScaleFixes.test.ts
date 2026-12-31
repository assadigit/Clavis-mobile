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
    // (Phase 3's sweep re-aimed the pin BY NAME: the class list now rides
    // sc() — the sized seats scale with the interface; the intent — flex-1
    // kept, the searchMax cap, the unchanged non-sized neighbors — holds.)
    expect(home).toContain('className={sc("relative min-h-toolbar max-w-searchMax flex-1 justify-center")}');
    // The pair rides one wrapper so justify-between cannot split it.
    expect(home).toContain('className="flex-row items-center gap-2"');
    // The pair's members stay the toolbar squares they were.
    expect(home).toContain('className={sc("h-toolbar w-toolbar items-center justify-center rounded-control border border-line bg-surface active:opacity-80 dark:border-line-night dark:bg-surface-night")}');
  });

  it("the token: searchMax 208 exists in the layout record and the config classes derive from it", () => {
    expect(tokens.layout.searchMax).toBe(208);
    const config = readFileSync(join(here, "../../tailwind.config.ts"), "utf8");
    expect(config).toContain("maxWidth:");
    expect(config).toContain("searchMax: rem(L.searchMax)");
    // The phantom `w-toolbar` made real (the measurement driver's find):
    // the width scale carries the entry so the 52dp squares compile.
    expect(config).toContain("toolbar: rem(L.toolbar),");
    // The phantom `min-w-touch` made real (the same driver's second find):
    // the minHeight scale had `touch` but NO minWidth scale existed, so the
    // 14 touch-floor seats' WIDTH axis compiled to nothing (content width,
    // ~22dp) — the 48dp box this round's DOM verification measures.
    expect(config).toContain("minWidth: {");
    expect(config).toContain("touch: rem(L.touch),");
    // The harness mirror carries the same cap + width (the own-baseline rule).
    const harness = readFileSync(join(here, "../../../../harness/tailwind.config.cjs"), "utf8");
    expect(harness).toContain('searchMax: "13rem"');
    expect(harness).toContain('toolbar: "3.25rem"');
    expect(harness).toContain('touch: "3rem"');
  });

  it("the geometry: at 360 and 393 the field never exceeds 208, the pair never shrinks or crowds the field, and the row never overflows (en and fa are one arithmetic) — AT EVERY PRESET", () => {
    /* The paper arithmetic of the SPEC §6 rule, from the live tokens —
     * iterated over the three presets (the Phase-3 matrix's own rule: the
     * toolbar rule holds at every density; the pair's squares ride the
     * preset's own toolbar size): row = width − 2×screenPadding; field =
     * min(row − pair − gap, 208); the between-gap ≥ 0 at both widths and
     * both locales (the row is direction-symmetric — justify-between
     * mirrors under RTL, so the fa arithmetic IS the en arithmetic). */
    const L = tokens.layout;
    for (const key of ["small", "normal", "large"] as const) {
      const s = tokens.scales[key];
      const pair = 2 * s.toolbar + L.rowGap; // sort + collapse + their inner gap
      for (const width of [360, 393]) {
        const row = width - 2 * s.screenPadding;
        const field = Math.min(row - pair - L.rowGap, L.searchMax);
        expect(field).toBeLessThanOrEqual(L.searchMax);
        expect(field).toBeGreaterThan(0);
        const betweenGap = row - field - pair - L.rowGap;
        expect(betweenGap).toBeGreaterThanOrEqual(0);
        // The pair's squares never shrink: they fit beside the capped
        // field at BOTH widths with the floor gap honored.
        expect(pair + L.rowGap + field).toBeLessThanOrEqual(row);
      }
      // At the 360 floor the full pair still fits with the floor gaps
      // (never crowded — the field caps and the leftover widens instead):
      expect(pair + 2 * L.rowGap).toBeLessThanOrEqual(360 - 2 * s.screenPadding);
    }
    // The field at 393 (large, today's look) no longer stretches to the
    // row's end (the owner's audit row C measured 241 there before the fix):
    // the uncapped available was exactly 241; the cap holds it at 208.
    const availableLarge = 393 - 2 * L.screenPadding - (2 * L.toolbar + L.rowGap) - L.rowGap;
    expect(availableLarge).toBe(241);
    expect(Math.min(availableLarge, L.searchMax)).toBe(L.searchMax);
  });
});

describe("Fix D — the drag grips always on, the Reorder mode retired (SPEC §7)", () => {
  it("the grip-always-on rule: both seats gate on readOnly alone (the owner's 'not in sight' report)", () => {
    const tree = src("../ui/TreeList.tsx");
    // The folder row's grip and the item row's grip — the reorder gate is
    // gone from both; a read-only vault alone disables the drag.
    expect(tree).toContain("disabled={readOnly}\n            onDragStart={onDragStart}");
    expect(tree).toContain("disabled={readOnly}\n        onDragStart={onDragStart}");
    expect(tree).not.toContain("readOnly || !reorderMode");
    expect(tree).not.toContain("reorderMode");
  });

  it("the blank band is dead: no reserved empty w-touch box on non-expandable rows (the owner's wasted-space report)", () => {
    const tree = src("../ui/TreeList.tsx");
    // The old reserved BLANK band — an empty 48dp View before every
    // non-expandable row's grip — replaced by the grip itself.
    expect(tree).not.toContain('<View className="w-touch" />');
    // The chevron column still renders for expandable rows (its own 48dp
    // slot), the null arm for the rest — the grip is the leading seat.
    expect(tree).toContain('className="min-h-touch w-touch items-center justify-center"');
  });

  it("the grip's ink rose from the whisper to full ink, at the glyph size — unmistakable (the spec's own words)", () => {
    const tree = src("../ui/TreeList.tsx");
    // (Phase 3's sweep re-aimed the pin BY NAME — the grip's class list
    // rides sc(); the intent — full ink, glyph size — holds.)
    expect(tree).toContain('className={sc("h-glyph w-glyph text-ink dark:text-ink-night")}');
    expect(tree).not.toContain('className="h-glyph w-glyph text-ink-muted dark:text-ink-muted-night"');
  });

  it("the grip keeps its button role and label for screen readers", () => {
    const tree = src("../ui/TreeList.tsx");
    expect(tree).toContain('accessibilityRole="button"');
    expect(tree).toContain("accessibilityLabel={t.tree.dragGrip(name)}");
  });

  it("the Reorder mode retired whole: the state, the Done button, the sort-sheet row, the Back arm, the hideCopy thread", () => {
    const home = src("../ui/LibraryHome.tsx");
    const tree = src("../ui/TreeList.tsx");
    const row = src("../ui/EntryRow.tsx");
    // The mode's state and its setter are gone from the owner.
    expect(home).not.toContain("reorderMode");
    expect(home).not.toContain("setReorderMode");
    // The floating New button is unconditional on a writable vault (the
    // Done button that replaced it in reorder mode retired with the mode).
    expect(home).toContain("{!model.readOnly ? (");
    // The sort sheet's Reorder row is gone.
    expect(home).not.toContain("t.sortMenu.reorder");
    // The hideCopy thread (the mode's row-Copy hiding) is gone from the
    // row — the Copy stays always now. (The supersession COMMENTS keep
    // the word; the seam itself — the prop and its pass — is what died.)
    expect(row).not.toContain("hideCopy");
    expect(tree).not.toContain("hideCopy={");
    expect(tree).not.toContain("hideCopy?:");
    // The strings: the reorder key went with its only seat, en and fa.
    expect(src("../strings.ts")).not.toContain('reorder: "Reorder"');
    expect(src("../strings-fa.ts")).not.toContain('reorder: "تغییر ترتیب"');
  });

  it("the drag behaviour itself is untouched: the pan handlers, the hold timer, the collapse-preview seam all stay", () => {
    const tree = src("../ui/TreeList.tsx");
    expect(tree).toContain("PanResponder.create({");
    expect(tree).toContain("DRAG_HOLD");
    expect(tree).toContain("onPanResponderGrant");
    expect(tree).toContain("onPanResponderRelease");
    // The sort-override confirmation's seam stays in LibraryHome.
    const home = src("../ui/LibraryHome.tsx");
    expect(home).toContain("sortConfirm");
    expect(home).toContain("setCustomActive");
  });
});

describe("Phase 3 — the sweep + the matrix finds (SPEC §10)", () => {
  it("the header row's Edit action shrinks with a truncating label (the matrix find: fa × font 1.3 × large — the last header action escaped the RTL start edge)", () => {
    const detail = src("../ui/EntryDetail.tsx");
    // The header EditAction: the button shrinks, the label truncates.
    expect(detail).toContain('className="min-h-touch shrink items-center justify-center rounded-control px-3 active:opacity-80"');
    expect(detail).toContain(
      '<Text numberOfLines={1} className={sc("shrink text-button text-brand")}>{t.detail.edit}</Text>',
    );
    // The half-row action labels (Edit / Share / Export) truncate-shrink too.
    expect(detail).toContain(
      '<Text numberOfLines={1} className={sc("shrink text-button text-brand dark:text-brandNight")}>{t.detail.edit}</Text>',
    );
    expect(detail).toContain(
      '<Text numberOfLines={1} className={sc("shrink text-button text-brand")}>{busy ? "…" : t.detail.share}</Text>',
    );
    expect(detail).toContain(
      '<Text numberOfLines={1} className={sc("shrink text-button text-brand dark:text-brandNight")}>{t.exportRows.disclosure}</Text>',
    );
  });

  it("the sweep: every sized seat rides sc() — the token lint's own rule (the phase's discipline, pinned at its gate)", () => {
    /* The rule lives in tools/check-tokens.mjs (lint:tokens — the gate
     * itself); this pin holds the MECHANISM: the sc helper is imported by
     * every sized screen, and the shared field constant rides the marker. */
    for (const f of ["../ui/LibraryHome.tsx", "../ui/EntryDetail.tsx", "../ui/SettingsScreen.tsx", "../ui/EditorSheet.tsx", "../ui/TreeList.tsx", "../ui/EntryRow.tsx"]) {
      expect(src(f), `${f} imports useSc`).toContain('from "../core/uiScale"');
    }
    expect(src("../ui/EditorSheet.tsx")).toContain("ui-scale: consumed via sc()");
    expect(src("../ui/LoginSheet.tsx")).toContain("ui-scale: consumed via sc()");
  });
});

describe("Fix E — the GitHub row in About (SPEC §8)", () => {
  it("the row: menu height, the out-link affordance glyph, the clavis-mobile URL, the a11y label — the trash row's own idiom", () => {
    const settings = src("../ui/SettingsScreen.tsx");
    // The URL the spec names, verbatim.
    expect(settings).toContain('Linking.openURL("https://github.com/assadigit/clavis-mobile")');
    // The row's shape: the family's menu-height bordered row with the
    // leading glyph seat. (Phase 3's sweep re-aimed the pin BY NAME — the
    // class list rides sc(); the intent — menu height, the family idiom —
    // holds.)
    expect(settings).toContain('className={sc("min-h-menu flex-row items-center justify-between gap-3 border-t border-divider px-screen active:opacity-80 dark:border-divider-night")}');
    expect(settings).toContain('<IcExternalLink');
    expect(settings).toContain("accessibilityLabel={t.settingsContent.aboutGithubA11y}");
    expect(settings).toContain("{t.settingsContent.aboutGithub}");
    // React Native's own Linking — no new dependency (§8's own rule):
    expect(settings).toContain('import { Linking, Pressable, ScrollView, View } from "react-native"');
    // The out-link mark is exported from the pack's seam.
    const icons = src("../ui/icons.tsx");
    expect(icons).toContain("export const IcExternalLink = withClasses(ExternalLink);");
  });

  it("the words, both languages (§9: every new word through the strings tables)", () => {
    expect(src("../strings.ts")).toContain('aboutGithub: "GitHub"');
    expect(src("../strings.ts")).toContain('aboutGithubA11y: "Open the Clavis mobile project on GitHub"');
    expect(src("../strings-fa.ts")).toContain('aboutGithub: "گیت‌هاب"');
    expect(src("../strings-fa.ts")).toContain(
      'aboutGithubA11y: "بازکردن صفحهٔ پروژهٔ Clavis mobile در گیت‌هاب"',
    );
  });

  it("the no-INTERNET posture holds: app.config.ts gained no permission, no queries edit — the merged manifest's own https queries entry (Expo's prebuild default, verified on the local production prebuild) carries the visibility", () => {
    /* The spec's §8 verification arm: Android 11+ package visibility needs
     * the merged manifest's <queries> https entry for a browser VIEW
     * intent to resolve without the INTERNET permission. The local
     * production prebuild (CLAVIS_ENV=production expo prebuild) was run
     * this round and its merged AndroidManifest.xml carries:
     *   <queries><intent>
     *     <action android:name="android.intent.action.VIEW"/>
     *     <category android:name="android.intent.category.BROWSABLE"/>
     *     <data android:scheme="https"/>
     *   </intent></queries>
     * with INTERNET still tools:node="remove" — the default sufficed, so
     * app.config.ts was NOT touched. This pin holds that posture: no
     * permissions list, no manifest edits riding this fix. */
    const config = readFileSync(join(here, "../../app.config.ts"), "utf8");
    expect(config).not.toContain("queries");
    expect(config).toContain('// §80: no `permissions` — Phase 1 requests nothing of its own.');
  });
});
