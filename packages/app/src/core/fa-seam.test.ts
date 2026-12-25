/**
 * §120 — the fa-mode smoke test, NODE-PURE (this repo has no component-test
 * infra; the §110 discipline applies): what a device render would show is
 * asserted at the SEAM instead — the Farsi tables' completeness over every
 * app table, the Farsi-digit chrome, the pluralization rule, the language
 * row's self-describing labels, and the restart-notice contract. The device
 * checklist riding the Release notes carries the visual check (RTL layout,
 * mirrored indents, the restart notice in place).
 *
 * The expo-secure-store mock is the theme.test.ts pattern: locale.ts (the
 * mirror) is the only native-seam module in this suite's import graph.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("expo-secure-store", () => ({
  getItemAsync: vi.fn(async () => null),
  setItemAsync: vi.fn(async () => undefined),
}));

import { appStringsFor } from "../strings";
import { mirrorLocale, setMirrorLocale } from "./locale";

/* ── the key-tree walk (the strings package's locales.test.ts shape) ── */
function walk(value: unknown, prefix: string, out: Map<string, string>): void {
  if (typeof value === "function") {
    out.set(prefix, "function");
    return;
  }
  if (typeof value === "object" && value !== null) {
    for (const [k, v] of Object.entries(value)) walk(v, `${prefix}.${k}`, out);
    return;
  }
  out.set(prefix, typeof value === "string" && value === "" ? "EMPTY" : "leaf");
}

const enApp = appStringsFor("en");
const faApp = appStringsFor("fa");

const enTree = new Map<string, string>();
const faTree = new Map<string, string>();
walk(enApp, "", enTree);
walk(faApp, "", faTree);

describe("the app seam's fa/en completeness (§120, §7.1's app half)", () => {
  it("carries every English key across all tables", () => {
    const missing = [...enTree.keys()].filter((k) => !faTree.has(k));
    expect(missing).toEqual([]);
  });

  it("adds no extra keys", () => {
    const extra = [...faTree.keys()].filter((k) => !enTree.has(k));
    expect(extra).toEqual([]);
  });

  it("matches every leaf's shape (function vs value)", () => {
    const mismatches: string[] = [];
    for (const [k, shape] of enTree) {
      if (faTree.get(k) !== shape) mismatches.push(`${k}: ${shape} vs ${faTree.get(k)}`);
    }
    expect(mismatches).toEqual([]);
  });

  it("has no empty leaves", () => {
    expect([...faTree.entries()].filter(([, v]) => v === "EMPTY")).toEqual([]);
  });
});

describe("the Farsi chrome (digits, plurals, quotes)", () => {
  it("renders Farsi digits in counts (U+06F3, the Extended set — never U+0663)", () => {
    expect(faApp.tree.folderCount(3)).toBe("\u06F3 \u0648\u0631\u0648\u062F\u06CC");
    expect(faApp.library.imported(3)).toContain("\u06F3");
    expect(faApp.library.imported(3)).not.toContain("\u0663");
  });

  it("keeps the noun singular after a numeral (Farsi pluralization)", () => {
    expect(faApp.settingsContent.entries(1)).toBe("\u06F1 \u0648\u0631\u0648\u062F\u06CC");
    expect(faApp.settingsContent.entries(5)).toBe("\u06F5 \u0648\u0631\u0648\u062F\u06CC");
  });

  it("quotes names with « » and ends toast sentences with a period", () => {
    expect(faApp.editorToasts.deleted("X")).toBe(`\u00AB${"X"}\u00BB \u062D\u0630\u0641 \u0634\u062F.`);
    expect(faApp.detail.deleteConfirmTitle("X")).toContain(`\u061F`);
  });
});

describe("the Language row's contract (§120 item 6)", () => {
  it("labels itself bilingually and identically in either mode", () => {
    expect(faApp.settingsContent.language).toBe(enApp.settingsContent.language);
    expect(faApp.settingsContent.language).toBe("\u0632\u0628\u0627\u0646 / Language");
  });

  it("offers each option in its own script in either mode", () => {
    expect(faApp.settingsContent.languageEn).toBe("English");
    expect(faApp.settingsContent.languageFa).toBe("\u0641\u0627\u0631\u0633\u06CC");
    expect(enApp.settingsContent.languageFa).toBe("\u0641\u0627\u0631\u0633\u06CC");
  });

  it("carries the honest restart notice, translated (not echoed)", () => {
    for (const table of [enApp, faApp]) {
      expect(table.settingsContent.languageRestartNotice.length).toBeGreaterThan(0);
    }
    expect(faApp.settingsContent.languageRestartNotice).not.toBe(
      enApp.settingsContent.languageRestartNotice,
    );
  });
});

describe("the current-locale mirror (the pure modules' resolver)", () => {
  beforeEach(() => {
    setMirrorLocale("en");
  });

  afterEach(() => {
    setMirrorLocale("en");
  });

  it("defaults to en (the node-pure suites run against English)", () => {
    expect(mirrorLocale()).toBe("en");
    expect(appStringsFor(mirrorLocale()).importFlow.pickerFailed).toBe(
      enApp.importFlow.pickerFailed,
    );
  });

  it("follows the live choice (the tree toasts' failures speak Farsi under fa)", () => {
    setMirrorLocale("fa");
    const fa = appStringsFor(mirrorLocale());
    expect(fa.importFlow.pickerFailed).toBe(faApp.importFlow.pickerFailed);
    expect(fa.strings.copy.label).toBe(faApp.strings.copy.label);
    setMirrorLocale("en");
    expect(appStringsFor(mirrorLocale()).strings.copy.label).toBe(
      enApp.strings.copy.label,
    );
  });
});
