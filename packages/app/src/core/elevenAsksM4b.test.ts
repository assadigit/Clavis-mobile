/**
 * The eleven asks A9 pins — the Farsi-numerals preference (§139's recorded
 * mechanism):
 *
 * - toFarsiDigits: the rune-count-preserving map (the A6 accent ranges
 *   stay valid over shaped text).
 * - mapTypedDigits (the WRITE map): fa+ON maps Farsi-scripted input's
 *   Latin digits; the pure-Latin secret voice survives; OFF and the
 *   en-locale null path map nothing.
 * - shapeDigits (the DISPLAY shape): the same rule over the STORED text
 *   — the chrome (ISO dates, counts) passes the rune gate untouched.
 * - The stored-bytes rule: the mapping happens at INPUT
 *   (onChangeText) and at RENDER (read-only displays) only — the editor
 *   sheets never import shapeDigits (a shaped value prop would feed the
 *   shaped bytes back through the keystroke and rewrite the vault).
 * - The matcher's Latin↔Farsi digit equivalence, BOTH directions
 *   (ParseQuery folds Farsi digits → Latin; the fields fold the same
 *   way), on the engine's name and content tiers, and on the display
 *   side's accent/snippet derivation (searchMatch).
 * - The locale seam: the SecureStore item beside clavis.mobile.locale
 *   (default ON; "off" opts out), its mirror pair, the fa-only Settings
 *   row, the App boot/sync, the en+fa string pair.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

vi.mock("expo-secure-store", () => ({
  getItemAsync: vi.fn(async () => null),
  setItemAsync: vi.fn(async () => undefined),
}));

import {
  foldDigits,
  ParseQuery,
  Search,
  type SearchEntry,
} from "@clavis/core";
import {
  loadFaNumerals,
  mirrorFaNumerals,
  saveFaNumerals,
  setMirrorFaNumerals,
  setMirrorLocale,
} from "./locale";
import { faNumeralsActive, mapTypedDigits, shapeDigits, toFarsiDigits } from "./farsiDigits";
import { nameRangesOf, snippetAround } from "./searchMatch";
import { appStringsFor } from "../strings";

const src = (rel: string): string => readFileSync(join(__dirname, rel), "utf8");

/* Every mirror manipulation resets: the pure suites run English. */
beforeEach(() => {
  setMirrorLocale("en");
  setMirrorFaNumerals(true);
});
afterEach(() => {
  setMirrorLocale("en");
  setMirrorFaNumerals(true);
});

describe("§139 A9 — toFarsiDigits (the rune map)", () => {
  it("maps Latin 0-9 to ۰-۹, rune-count preserving", () => {
    expect(toFarsiDigits("0123")).toBe("۰۱۲۳");
    expect(toFarsiDigits("a1b2c3")).toBe("a۱b۲c۳");
    expect([...toFarsiDigits("a1b2")].length).toBe(4);
  });
  it("leaves everything else untouched", () => {
    expect(toFarsiDigits("")).toBe("");
    expect(toFarsiDigits("۱۲۳")).toBe("۱۲۳"); // already Farsi
    expect(toFarsiDigits("کد")).toBe("کد");
  });
});

describe("§139 A9 — mapTypedDigits (the WRITE map at input)", () => {
  it("fa + ON: a Farsi-scripted text's Latin digits map", () => {
    setMirrorLocale("fa");
    setMirrorFaNumerals(true);
    expect(mapTypedDigits("کد پستی من 12345")).toBe("کد پستی من ۱۲۳۴۵");
    expect(mapTypedDigits("شماره 4۲1")).toBe("شماره ۴۲۱");
  });
  it("fa + ON: the pure-Latin secret voice survives (the A8 rule)", () => {
    setMirrorLocale("fa");
    setMirrorFaNumerals(true);
    expect(mapTypedDigits("ghp_1234567890")).toBe("ghp_1234567890");
    expect(mapTypedDigits("12345")).toBe("12345"); // digits alone are not script
  });
  it("fa + OFF: nothing maps", () => {
    setMirrorLocale("fa");
    setMirrorFaNumerals(false);
    expect(mapTypedDigits("کد 123")).toBe("کد 123");
  });
  it("the en-locale NULL PATH: nothing maps whatever the preference says", () => {
    setMirrorLocale("en");
    setMirrorFaNumerals(true);
    expect(mapTypedDigits("کد 123")).toBe("کد 123");
    expect(faNumeralsActive()).toBe(false);
  });
});

describe("§139 A9 — shapeDigits (the DISPLAY shape over stored bytes)", () => {
  it("fa + ON: stored Latin digits shape in Farsi content renders", () => {
    setMirrorLocale("fa");
    setMirrorFaNumerals(true);
    expect(shapeDigits("کد 123")).toBe("کد ۱۲۳");
  });
  it("the chrome stays Latin: ISO dates and counts pass the rune gate", () => {
    setMirrorLocale("fa");
    setMirrorFaNumerals(true);
    expect(shapeDigits("2026-12-22T10:00:00Z")).toBe("2026-12-22T10:00:00Z");
    expect(shapeDigits("42 items")).toBe("42 items");
    expect(shapeDigits("••••• 8hl6")).toBe("••••• 8hl6"); // the masked hint
  });
  it("fa + OFF and the en null path shape nothing", () => {
    setMirrorLocale("fa");
    setMirrorFaNumerals(false);
    expect(shapeDigits("کد 123")).toBe("کد 123");
    setMirrorLocale("en");
    setMirrorFaNumerals(true);
    expect(shapeDigits("کد 123")).toBe("کد 123");
  });
});

describe("§139 A9 — the locale seam (the SecureStore item + the mirror)", () => {
  it("loadFaNumerals: absent/corrupt → the ON default; 'off' opts out", async () => {
    const store = await import("expo-secure-store");
    vi.mocked(store.getItemAsync).mockResolvedValue(null);
    expect(await loadFaNumerals()).toBe(true);
    vi.mocked(store.getItemAsync).mockResolvedValue("on");
    expect(await loadFaNumerals()).toBe(true);
    vi.mocked(store.getItemAsync).mockResolvedValue("off");
    expect(await loadFaNumerals()).toBe(false);
    vi.mocked(store.getItemAsync).mockRejectedValue(new Error("keystore"));
    expect(await loadFaNumerals()).toBe(true); // never blocks boot
  });
  it("saveFaNumerals persists the choice through the faNumerals item", async () => {
    const store = await import("expo-secure-store");
    await saveFaNumerals(false);
    expect(store.setItemAsync).toHaveBeenCalledWith("clavis.mobile.faNumerals", "off");
    await saveFaNumerals(true);
    expect(store.setItemAsync).toHaveBeenCalledWith("clavis.mobile.faNumerals", "on");
  });
  it("the mirror pair: defaults ON, follows the setter", () => {
    expect(mirrorFaNumerals()).toBe(true);
    setMirrorFaNumerals(false);
    expect(mirrorFaNumerals()).toBe(false);
    setMirrorFaNumerals(true);
  });
});

describe("§139 A9 — the matcher's Latin↔Farsi digit equivalence (×2 directions)", () => {
  const entry = (over: Partial<SearchEntry>): SearchEntry => ({
    kind: "item",
    id: "e1",
    name: "",
    key: "",
    note: "",
    categoryName: "",
    parentId: "",
    tags: [],
    fieldNames: [],
    pinned: false,
    useCount: 0,
    lastUsedAt: 0,
    ...over,
  });

  it("ParseQuery folds Farsi digits → Latin (the canonical direction)", () => {
    expect(ParseQuery("۱۲۳").words).toEqual(["123"]);
    expect(ParseQuery("کد ۱۲۳").words).toEqual(["کد", "123"]);
    expect(foldDigits("۰۱۲۳۴۵۶۷۸۹")).toBe("0123456789");
    expect(foldDigits("0123")).toBe("0123"); // Latin passes through
  });
  it("DIRECTION 1: a LATIN-digit query hits FARSI-digit content (and names)", () => {
    const e = entry({ name: "کد ۱۲۳", content: "کد پستی من ۱۲۳۴۵ است" });
    expect(Search("123", [e]).map((x) => x.id)).toEqual(["e1"]);
    expect(Search("12345", [e]).map((x) => x.id)).toEqual(["e1"]); // the content tier
  });
  it("DIRECTION 2: a FARSI-digit query hits LATIN-digit content (and names)", () => {
    const e = entry({ name: "GitHub token 123", content: "fake-graf-123" });
    expect(Search("۱۲۳", [e]).map((x) => x.id)).toEqual(["e1"]);
    const doc = entry({ name: "note", content: "backup-2026" });
    expect(Search("۲۰۲۶", [doc]).map((x) => x.id)).toEqual(["e1"]);
  });
  it("the display side folds the same way: accents + snippets derive across digit shapes", () => {
    // A Latin query accents Farsi digits in the name — range indices over
    // the ORIGINAL runes.
    const ranges = nameRangesOf("123", "کد ۱۲۳");
    expect(ranges.length).toBeGreaterThan(0);
    expect(ranges[0]!.end - ranges[0]!.start).toBe(3);
    // A Latin query derives the snippet + accents from Farsi-digit content.
    const snippet = snippetAround("123", "کد من ۱۲۳۴۵ است اینجا");
    expect(snippet).not.toBeNull();
    expect(snippet!.ranges.length).toBeGreaterThan(0);
    // And the reverse: a Farsi-digit query derives from Latin-digit text.
    const reverse = snippetAround("۱۲۳", "my code 12345 lives here");
    expect(reverse).not.toBeNull();
  });
});

describe("§139 A9 — the wiring scans (every seat)", () => {
  it("EditorSheet: the write map rides the value/env/doc/field-value inputs", () => {
    const ui = src("../ui/EditorSheet.tsx");
    expect(ui).toContain("onChangeText={(next) => setValue(mapTypedDigits(next))}");
    expect(ui).toContain("onChangeText={(next) => setEnvText(mapTypedDigits(next))}");
    expect(ui).toContain("onChangeText={(next) => setDocText(mapTypedDigits(next))}");
    /* UX Round 17 (§194 ask 9) re-aim BY NAME: the custom-field VALUE
     * seat became its own component (FieldValueInput — a spawn-focus hook
     * per row); the write map rides that seat's own onChangeText now. The
     * intent — every typed value is mapped before the store sees it — holds. */
    expect(ui).toContain("onChangeText={(text) => onChangeDraftValue(mapTypedDigits(text))}");
    expect(ui).toContain("onChangeDraftValue={(text) => setFields((rows) => rows.map((row, j) => (j === i ? { ...row, value: text } : row)))}");
  });
  it("DocumentEditorSheet: the draft seat carries the write map", () => {
    expect(src("../ui/DocumentEditorSheet.tsx")).toContain(
      "onChangeText={(next) => setDraft(mapTypedDigits(next))}",
    );
  });
  it("THE STORED-BYTES RULE: the editor sheets never import the display shape", () => {
    expect(src("../ui/EditorSheet.tsx")).not.toContain("shapeDigits");
    expect(src("../ui/DocumentEditorSheet.tsx")).not.toContain("shapeDigits");
  });
  it("EntryDetail: the display shape rides the value/note/field renders (the document's 300-cap died into UX16 A4's paragraph rule)", () => {
    const ui = src("../ui/EntryDetail.tsx");
    /* UX16 A4 (§171): the one-paragraph rule replaced the 300-character
     * cap — the shown text (first paragraph OR the expanded original)
     * rides the display shape inside ClampedPlain; the rich blocks speak
     * the composer's runs. */
    expect(ui).toContain("shapeDigits(expanded ? text : split.head)");
    expect(ui).toContain("shapeDigits(row.note)");
    expect(ui).toContain('shapeDigits(revealedFields?.[i]?.value ?? "")');
    expect(ui).not.toContain("slice(0, 300)");
  });
  it("EntryRow + SharedView: the snippet lines and the value preview shape (the QuickSheet's seat died with A2 — UX16 §171)", () => {
    expect(src("../ui/EntryRow.tsx")).toContain("shapeDigits(row.value)");
    expect(src("../ui/EntryRow.tsx")).toContain("shapeDigits(match.snippet)");
    expect(src("../ui/SharedView.tsx")).toContain("shapeDigits(maskFromLast4(cluster.valueLast4))");
  });
  it("SettingsScreen: the row is fa-locale-only, a TokenSwitch, label + note", () => {
    const ui = src("../ui/SettingsScreen.tsx");
    expect(ui).toContain('locale === "fa" ?');
    expect(ui).toContain("faNumerals, setFaNumerals } = useLocale()");
    expect(ui).toContain("{t.settingsContent.faNumerals}");
    expect(ui).toContain("{t.settingsContent.faNumeralsNote}");
  });
  it("App.tsx: the boot load, the mirror sync, the persistence, the provider fields", () => {
    const ui = src("../App.tsx");
    expect(ui).toContain("void loadFaNumerals().then(setFaNumeralsState)");
    expect(ui).toContain("setMirrorFaNumerals(faNumerals)");
    expect(ui).toContain("void saveFaNumerals(on)");
    expect(ui).toContain("faNumerals,");
    expect(ui).toContain("setFaNumerals: handleFaNumeralsChange,");
  });
  it("the strings pair: en + fa, the fa-seam walk's shape", () => {
    expect(appStringsFor("en").settingsContent.faNumerals).toBe("Farsi numerals");
    expect(appStringsFor("fa").settingsContent.faNumerals).toBe("عددهای فارسی");
    expect(appStringsFor("en").settingsContent.faNumeralsNote).toContain("۰-۹");
    expect(appStringsFor("fa").settingsContent.faNumeralsNote).toContain("۰-۹");
  });
  it("the pure module rides the A8 predicate (Farsi script gates the map)", () => {
    expect(src("farsiDigits.ts")).toContain('from "./farsiText"');
    expect(src("farsiDigits.ts")).toContain("hasFarsiScript(text)");
  });
});
