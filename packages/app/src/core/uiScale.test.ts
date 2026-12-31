/**
 * The ui-scale round's foundation pins (docs/ui-scale/SPEC.md §4 + §11):
 * the uiScale module's parse/defend/default contract (the theme.ts /
 * recentMarks.ts seam shape, mocked SecureStore), the sc()/scaleClasses
 * mapper for all three scales, the Large≡today equivalence (the top-level
 * tokens stay ≡ the large column, seat by seat — the round's own
 * "every existing pin holds" guarantee), the floors per preset (no text
 * under 13, no touch under 48 — the §2 rules that hold at every preset),
 * the Small-exceeds-v0.46.4 density pin (Small stays larger than the
 * pre-redesign rhythm: row 58 > 56, bottom bar 60 > 56, primary 50 > 48,
 * and nothing under the 13 floor), the reset-path posture ("Start from
 * scratch" leaves it alone — the app-local seam), and the Settings
 * control's seat (the Theme switch's own shape and a11y).
 *
 * Node-pure: SecureStore is mocked through vitest's module mock — the
 * same seam vaults.test.ts drives.
 */
import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { tokens } from "@clavis/tokens";

const here = dirname(fileURLToPath(import.meta.url));
const src = (rel: string) => readFileSync(join(here, rel), "utf8");

/* The SecureStore mock: getItemAsync answers from a map the test fills;
 * every verb can be told to throw (the never-crash arms). */
const store = new Map<string, string>();
vi.mock("expo-secure-store", () => ({
  getItemAsync: async (item: string) => {
    if (store.get("__throw__") === "get") throw new Error("keystore down");
    const value = store.get(item);
    return value === undefined ? null : value;
  },
  setItemAsync: async (item: string, value: string) => {
    if (store.get("__throw__") === "set") throw new Error("keystore down");
    store.set(item, value);
  },
  deleteItemAsync: async () => undefined,
}));

import type { UiScale } from "./uiScale";
const { loadUiScale, saveUiScale, scaleClasses, UI_SCALE_ITEM, DEFAULT_UI_SCALE } =
  await import("./uiScale");

describe("uiScale — the SecureStore seam (the theme.ts shape)", () => {
  it("defaults to normal when nothing is stored (the spec's own default)", async () => {
    store.clear();
    expect(await loadUiScale()).toBe("normal");
  });
  it("round-trips every valid value", async () => {
    store.clear();
    for (const value of ["small", "normal", "large"] as const) {
      await saveUiScale(value);
      expect(await loadUiScale()).toBe(value);
    }
    // The item is the module's own name — never the keyPort's KEY_ITEM.
    expect(UI_SCALE_ITEM).toBe("clavis.mobile.uiScale");
  });
  it("parse-defends: corrupt or unknown values fall to the default", async () => {
    store.clear();
    for (const junk of ["huge", "NORMAL", "", "3", "small-normal"]) {
      store.set(UI_SCALE_ITEM, junk);
      expect(await loadUiScale(), `junk=${junk}`).toBe("normal");
    }
  });
  it("never crashes: a keystore read or write failure falls back silently", async () => {
    store.clear();
    store.set("__throw__", "get");
    expect(await loadUiScale()).toBe("normal");
    store.set("__throw__", "set");
    await expect(saveUiScale("large")).resolves.toBeUndefined();
    store.delete("__throw__");
    // The failed write left the old value untouched.
    expect(await loadUiScale()).toBe("normal");
  });
  it("the default constant is exported and normal (the spec's §14 decision)", () => {
    expect(DEFAULT_UI_SCALE).toBe("normal");
  });
});

describe("sc()/scaleClasses — the class mapper for all three scales", () => {
  it("suffixed every scaled family, at every scale", () => {
    const cases: ReadonlyArray<[UiScale, string, string]> = [
      ["small", "min-h-row", "min-h-row-sm"],
      ["normal", "min-h-row", "min-h-row-nm"],
      ["large", "min-h-row", "min-h-row-lg"],
      ["small", "text-title", "text-title-sm"],
      ["normal", "text-button", "text-button-nm"],
      ["large", "h-tile", "h-tile-lg"],
      ["small", "w-pill", "w-pill-sm"],
      ["normal", "min-h-cta", "min-h-cta-nm"],
      ["large", "text-detail", "text-detail-lg"],
      ["normal", "h-bar", "h-bar-nm"],
      ["small", "min-h-menu", "min-h-menu-sm"],
      ["large", "w-toolbar", "w-toolbar-lg"],
    ];
    for (const [scale, input, output] of cases) {
      expect(scaleClasses(scale, input), `${scale}: ${input}`).toBe(output);
    }
  });
  it("passes the UNSCALED seats through untouched (touch, tab, radius, search cap, Tailwind's own)", () => {
    for (const scale of ["small", "normal", "large"] as const) {
      expect(scaleClasses(scale, "min-h-touch text-tab rounded-card max-w-searchMax bg-surface p-4 gap-2 h-touch w-touch")).toBe(
        "min-h-touch text-tab rounded-card max-w-searchMax bg-surface p-4 gap-2 h-touch w-touch",
      );
    }
  });
  it("maps a whole class list — only the sized seats suffix, whitespace-safe", () => {
    expect(scaleClasses("small", "min-h-row flex-row items-center gap-2 text-row")).toBe(
      "min-h-row-sm flex-row items-center gap-2 text-row-sm",
    );
    expect(scaleClasses("normal", "  ")).toBe("");
    expect(scaleClasses("large", "h-glyph w-glyph text-ink")).toBe("h-glyph-lg w-glyph-lg text-ink");
  });
});

describe("Large ≡ today — the equivalence the round promises", () => {
  it("the large column is identical to the top-level tokens, seat by seat", () => {
    const L = tokens.layout;
    const T = tokens.typography;
    const g = tokens.scales.large;
    expect(g.row).toBe(L.row);
    expect(g.toolbar).toBe(L.toolbar);
    expect(g.buttonPrimary).toBe(L.buttonPrimary);
    expect(g.menu).toBe(L.menu);
    expect(g.bottomBar).toBe(L.bottomBar);
    expect(g.tile).toBe(L.tile);
    expect(g.glyph).toBe(L.glyph);
    expect(g.tabPillWidth).toBe(L.tabPillWidth);
    expect(g.tabPillHeight).toBe(L.tabPillHeight);
    expect(g.touch).toBe(L.touch);
    expect(g.textTitle).toBe(T.textTitle);
    expect(g.textSection).toBe(T.textSection);
    expect(g.textRow).toBe(T.textRow);
    expect(g.textBody).toBe(T.textLg);
    expect(g.textDetail).toBe(T.textMd);
    expect(g.textTab).toBe(T.textSm);
    expect(g.screenPadding).toBe(L.screenPadding);
    expect(g.cardPadding).toBe(L.cardPadding);
  });
  it("the -lg classes the config derives ARE the base classes (the compiled equivalence)", () => {
    const config = src("../../tailwind.config.ts");
    // The families are built through perScale over tokens.scales — the
    // generator the equivalence above already proves value-for-value.
    expect(config).toContain("perScale");
    expect(config).toContain('small: "sm",');
    expect(config).toContain('normal: "nm",');
    expect(config).toContain('large: "lg",');
    // The safelist compiles every variant (sc() is dynamic — the compile
    // guarantee has to live in the config).
    expect(config).toContain("safelist: [");
    expect(config).toContain("/^text-(?:title|section|row|body|button|detail)-(?:sm|nm|lg)$/");
    expect(config).toContain("/^min-h-(?:toolbar|cta|row|menu|bar)-(?:sm|nm|lg)$/");
    // The harness mirror carries the same families + safelist.
    const harness = src("../../../../harness/tailwind.config.cjs");
    expect(harness).toContain("scaleSizes([");
    expect(harness).toContain("scaleFontSizes()");
    expect(harness).toContain("safelist: [");
  });
});

describe("the floors per preset (SPEC §2: the rules that hold at every preset)", () => {
  it("no text under 13 and no touch under 48, at every preset", () => {
    for (const key of ["small", "normal", "large"] as const) {
      const s = tokens.scales[key];
      expect(s.touch, `${key} touch`).toBeGreaterThanOrEqual(48);
      expect(s.textTab, `${key} tab`).toBeGreaterThanOrEqual(13);
      expect(s.textDetail, `${key} detail`).toBeGreaterThanOrEqual(13);
      expect(s.textRow, `${key} row`).toBeGreaterThanOrEqual(13);
      expect(s.textBody, `${key} body`).toBeGreaterThanOrEqual(13);
      expect(s.textSection, `${key} section`).toBeGreaterThanOrEqual(13);
      expect(s.textTitle, `${key} title`).toBeGreaterThanOrEqual(13);
    }
  });
  it("Small stays larger than the pre-redesign v0.46.4 rhythm (the §2 rule, measured)", () => {
    /* v0.46.4's own seats (the pre-redesign "Comfortable"-before rhythm):
     * row 56, bottom bar 56, primary 48, touch 44, nothing under 13 text
     * (the old min text was 12-13; the floor comparison rides the sizes). */
    const s = tokens.scales.small;
    expect(s.row).toBeGreaterThan(56);
    expect(s.bottomBar).toBeGreaterThan(56);
    expect(s.buttonPrimary).toBeGreaterThan(48);
    expect(s.touch).toBeGreaterThan(44);
    // And Small stays smaller than Normal (a real step, not a label).
    expect(s.row).toBeLessThan(tokens.scales.normal.row);
    expect(s.bottomBar).toBeLessThan(tokens.scales.normal.bottomBar);
    expect(s.buttonPrimary).toBeLessThan(tokens.scales.normal.buttonPrimary);
    expect(s.textTitle).toBeLessThan(tokens.scales.normal.textTitle);
  });
  it("the §2 table verbatim — the three columns the spec drew", () => {
    expect(tokens.scales.small).toMatchObject({
      row: 58, toolbar: 48, buttonPrimary: 50, menu: 50, bottomBar: 60, tile: 36,
      glyph: 18, tabPillWidth: 48, tabPillHeight: 24, touch: 48,
      textTitle: 20, textSection: 18, textRow: 16, textBody: 14, textDetail: 13, textTab: 13,
      screenPadding: 12, cardPadding: 12,
    });
    expect(tokens.scales.normal).toMatchObject({
      row: 64, toolbar: 48, buttonPrimary: 52, menu: 52, bottomBar: 64, tile: 40,
      glyph: 20, tabPillWidth: 56, tabPillHeight: 28, touch: 48,
      textTitle: 22, textSection: 19, textRow: 16, textBody: 15, textDetail: 14, textTab: 13,
      screenPadding: 14, cardPadding: 14,
    });
    expect(tokens.scales.large).toMatchObject({
      row: 72, toolbar: 52, buttonPrimary: 56, menu: 56, bottomBar: 72, tile: 44,
      glyph: 22, tabPillWidth: 64, tabPillHeight: 32, touch: 48,
      textTitle: 24, textSection: 20, textRow: 17, textBody: 16, textDetail: 14, textTab: 13,
      screenPadding: 16, cardPadding: 16,
    });
  });
});

describe("the reset path — \"Start from scratch\" leaves the scale alone", () => {
  it("the module owns exactly one item and two verbs; the reset never references it", () => {
    /* The recentMarks seam's own verification shape: resetAllData wipes the
     * VAULT and its backups (packages/core's service verb) — the app-local
     * SecureStore items survive by construction. The pin: the service's
     * reset verb and the Settings reset flow carry no uiScale touch. */
    const module = src("./uiScale.ts");
    expect(module).toContain('UI_SCALE_ITEM = "clavis.mobile.uiScale"');
    const settings = src("../ui/SettingsScreen.tsx");
    expect(settings).not.toContain("resetVaultWithScale");
    // The reset verb list in the service: no app-local item writes there.
    const service = readFileSync(
      join(here, "../../../core/src/service/service.ts"),
      "utf8",
    );
    const resetAt = service.indexOf('case "resetAllData"');
    expect(resetAt).toBeGreaterThan(0);
    const resetBlock = service.slice(resetAt, resetAt + 1200);
    expect(resetBlock).not.toContain("uiScale");
    expect(resetBlock).not.toContain("clavis.mobile");
  });
});

describe("the Settings control — the Theme switch's own shape and a11y", () => {
  it("the Interface size row: the label + helper + the three-way segmented control with radiogroup/radio/selected", () => {
    const settings = src("../ui/SettingsScreen.tsx");
    expect(settings).toContain("t.settingsContent.uiSizeHelper");
    expect(settings).toContain("uiScaleChoices.map");
    expect(settings).toContain("accessibilityRole=\"radiogroup\"");
    expect(settings).toContain("accessibilityLabel={t.settingsContent.uiSize}");
    expect(settings).toContain("onPress={() => onUiScaleChange(choice.value)}");
    // The Theme control's own segmented shape (the same row classes).
    // (Phase 3's sweep re-aimed the pin BY NAME: the theme control's class
    // list rides sc() with the sized seat; the shape comparison holds.)
    expect(settings).toContain(
      "className={sc(`min-h-toolbar flex-1 items-center justify-center rounded-control active:opacity-80 ${",
    );
  });
  it("the words, both languages (§9)", () => {
    expect(src("../strings.ts")).toContain('uiSize: "Interface size"');
    expect(src("../strings.ts")).toContain('uiSizeHelper: "Makes everything smaller or larger."');
    expect(src("../strings.ts")).toContain('uiSizeSmall: "Small"');
    expect(src("../strings.ts")).toContain('uiSizeNormal: "Normal"');
    expect(src("../strings.ts")).toContain('uiSizeLarge: "Large"');
    expect(src("../strings-fa.ts")).toContain('uiSize: "اندازهٔ نمایش"');
    expect(src("../strings-fa.ts")).toContain(
      'uiSizeHelper: "همه‌چیز را کوچک‌تر یا بزرگ‌تر می‌کند."',
    );
    expect(src("../strings-fa.ts")).toContain('uiSizeSmall: "کوچک"');
    expect(src("../strings-fa.ts")).toContain('uiSizeNormal: "معمولی"');
    expect(src("../strings-fa.ts")).toContain('uiSizeLarge: "بزرگ"');
  });
  it("the provider rides the app root (App.tsx) — the context flows through every Modal (the §86 arm, by construction)", () => {
    const app = src("../App.tsx");
    expect(app).toContain("<UiScaleContext.Provider value={uiScale}>");
    expect(app).toContain("void loadUiScale().then(setUiScaleState)");
    expect(app).toContain("void saveUiScale(scale)");
    // The module's own record of WHY one provider suffices.
    const module = src("./uiScale.ts");
    expect(module).toContain(
      "A React\n *  context flows through an RN Modal's content",
    );
  });
});
