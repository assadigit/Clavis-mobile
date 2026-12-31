/**
 * The eleven asks M1 pins (A1 the collapse-all, A2 the scope retirement,
 * A6 the search-match derivation):
 *
 * - A1 (the wiring, source-scanned per the §114 discipline — the tree's
 *   expand state is React state, node-untestable): the lift (LibraryHome
 *   owns the set, TreeList consumes it read-only), the two-tap verb's
 *   snapshot discipline (the ref write outside the updater), the
 *   visibility gate, the live-state a11y pair, the session-only rule.
 * - A2 (the paired removal): both render surfaces retired, the shared
 *   keys gone from BOTH locales, the Settings copy untouched.
 * - A6 (pure derivation — the module's own pins): the name ranges, the
 *   snippet bound + word-walk + ellipsis pad, the RED LINE (secret and
 *   masked hits keep the NEUTRAL label — never a snippet), the note
 *   path, the redact-gate null path, Farsi runes, the two render
 *   surfaces' wiring scans.
 *
 * Node-pure (D36): searchMatch + libraryModel are pure modules; the UI
 * wiring is the source-scan discipline.
 */

import { describe, expect, it } from "vitest";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import {
  nameRangesOf,
  rowMatchInfo,
  snippetAround,
} from "./searchMatch";
import {
  buildLibraryModel,
  matchInfoForRows,
  filterAndRank,
} from "./libraryModel";
import type { SearchEntry, StateEnvelope, VaultData } from "@clavis/core";
import { StarterVault, NewUUID } from "@clavis/core";

const src = (rel: string): string => readFileSync(join(__dirname, rel), "utf8");

/* ── helpers ────────────────────────────────────────────────────────────── */

/** A content-bearing entry over the pure derivation. */
function entry(over: Partial<SearchEntry> & { name: string }): SearchEntry {
  return {
    kind: "item",
    id: "i1",
    key: "",
    note: "",
    categoryName: "",
    parentId: "",
    tags: [],
    fieldNames: [],
    ...over,
  } as SearchEntry;
}

/** A full VaultData carrying one item + one document group (the §126 W2
 * content index's own fixtures — searchScope.test.ts's shape). */
function contentVault(): VaultData {
  const v = StarterVault("test", NewUUID, new Date());
  v.items.push({
    id: "val1",
    name: "Postal code",
    key: "",
    value: "the postal answer lives at 145678 and nowhere else in this long value",
    visibility: "full",
    note: "",
    categoryId: null,
    tags: [],
    isSecret: false,
    pinned: false,
    useCount: 0,
    lastUsedAt: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    deletedAt: null,
    fields: [],
  } as never);
  v.items.push({
    id: "sec1",
    name: "Bank card",
    key: "",
    value: "secret cvv code 987 lives here",
    note: "",
    categoryId: null,
    tags: [],
    isSecret: true,
    pinned: false,
    useCount: 0,
    lastUsedAt: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    deletedAt: null,
    fields: [],
  } as never);
  v.items.push({
    id: "noted1",
    name: "Wi-Fi guest",
    key: "",
    value: "",
    note: "tell the neighbors the guest network password is on the fridge",
    categoryId: null,
    tags: [],
    isSecret: false,
    pinned: false,
    useCount: 0,
    lastUsedAt: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    deletedAt: null,
    fields: [],
  } as never);
  return v;
}

/* ── A6 — the pure derivation ───────────────────────────────────────────── */

describe("A6 — searchMatch (the pure derivation)", () => {
  it("nameRangesOf: every occurrence of the query's word in the name", () => {
    const r = nameRangesOf("post", "Postal code");
    expect(r.length).toBe(1);
    expect(r[0]).toEqual({ start: 0, end: 4 });
  });

  it("nameRangesOf: a word that is not in the name answers empty (no accent)", () => {
    expect(nameRangesOf("zzz", "Postal code")).toEqual([]);
  });

  it("snippetAround: the window centers the first hit, walks to word edges, pads the ellipsis", () => {
    const text = "blah blah keyword blah blah";
    const s = snippetAround("keyword", text);
    expect(s).not.toBeNull();
    // The hit is the whole short text: no ellipses, one accented range
    // ("blah " ×2 = runes 0-9, "keyword" at 10-17).
    expect(s!.snippet).toBe(text);
    expect(s!.ranges).toEqual([{ start: 10, end: 17 }]);
  });

  it("snippetAround: a long value keeps a bounded window with one ellipsis per flank", () => {
    const long = `start ${"word ".repeat(30)}the keyword here ${"more ".repeat(30)}end`;
    const s = snippetAround("keyword", long);
    expect(s).not.toBeNull();
    expect(s!.snippet.length).toBeLessThan(long.length);
    expect([...s!.snippet][0]).toBe("…");
    expect(s!.snippet.endsWith("…")).toBe(true);
    expect(s!.snippet).toContain("keyword");
  });

  it("snippetAround: Farsi runes ride exactly (code points, never split)", () => {
    const s = snippetAround("کد", "کد پستی من اینجاست");
    expect(s).not.toBeNull();
    expect(s!.snippet).toContain("کد");
    expect(s!.ranges.every((r) => r.end > r.start)).toBe(true);
  });

  it("rowMatchInfo: a note hit renders the NOTE's snippet (displayable metadata)", () => {
    const e = entry({
      name: "Wi-Fi guest",
      note: "tell the neighbors the guest network password is on the fridge",
    });
    const m = rowMatchInfo("fridge", { entry: e, visibility: "", isSecret: false });
    expect(m.secretHit).toBe(false);
    expect(m.snippet).toContain("fridge");
  });

  it("THE RED LINE: a SECRET item's content hit keeps the neutral label — never a snippet", () => {
    const e = entry({
      name: "Bank card",
      content: "secret cvv code 987 lives here",
    });
    const m = rowMatchInfo("cvv", { entry: e, visibility: "full", isSecret: true });
    expect(m.secretHit).toBe(true);
    expect(m.snippet).toBeNull();
  });

  it("THE RED LINE: a masked item's value hit keeps the neutral label (§139 A4: the spelled masked level ≠ an open read)", () => {
    const e = entry({
      name: "Bank card",
      content: "secret cvv code 987 lives here",
    });
    /* §139 A4: under the flip absent reads FULL (the A4 pin below), so
     * the masked path is the SPELLED level — the redaction fixture spells
     * it; the neutral label still answers it. */
    const m = rowMatchInfo("cvv", { entry: e, visibility: "masked", isSecret: false });
    expect(m.secretHit).toBe(true);
    expect(m.snippet).toBeNull();
    const mPartial = rowMatchInfo("cvv", { entry: e, visibility: "partial", isSecret: false });
    expect(mPartial.secretHit).toBe(true);
  });

  it("§139 A4 the flip: an ABSENT visibility item's value hit carries the snippet (absent reads full)", () => {
    const e = entry({
      name: "Postal default",
      content: "postal code 4656757 lives here",
    });
    const m = rowMatchInfo("4656757", { entry: e, visibility: "", isSecret: false });
    expect(m.secretHit).toBe(false);
    expect(m.snippet).not.toBeNull();
    expect(m.snippet).toContain("4656757");
  });

  it("a FULL-visibility non-secret item's value hit carries the snippet", () => {
    const e = entry({
      name: "Postal code",
      content: "the postal answer lives at 145678 and nowhere else in this long value",
    });
    const m = rowMatchInfo("postal", { entry: e, visibility: "full", isSecret: false });
    expect(m.secretHit).toBe(false);
    expect(m.snippet).toContain("postal");
    expect(m.snippetRanges.length).toBeGreaterThan(0);
  });

  it("a non-secret group document hit carries the snippet (documents display in the doc view)", () => {
    const e = entry({
      kind: "group",
      name: "Release checklist",
      content: "ship the build then tag the keyword release",
    } as Partial<SearchEntry> & { name: string });
    const m = rowMatchInfo("keyword", { entry: e, visibility: "", isSecret: false });
    expect(m.secretHit).toBe(false);
    expect(m.snippet).toContain("keyword");
  });

  it("a secret group's document hit keeps the neutral label", () => {
    const e = entry({
      kind: "group",
      name: "Release checklist",
      content: "ship the build then tag the keyword release",
    } as Partial<SearchEntry> & { name: string });
    const m = rowMatchInfo("keyword", { entry: e, visibility: "", isSecret: true });
    expect(m.secretHit).toBe(true);
    expect(m.snippet).toBeNull();
  });

  it("a name-only hit answers no second line (the accent is the story)", () => {
    const e = entry({ name: "Postal code", content: "unrelated words" });
    const m = rowMatchInfo("postal", { entry: e, visibility: "full", isSecret: false });
    expect(m.snippet).toBeNull();
    expect(m.secretHit).toBe(false);
    expect(m.nameRanges.length).toBe(1);
  });
});

/* ── A6 — the model seam (the redact gate + the map derivation) ────────── */

describe("A6 — matchInfoForRows (the model seam)", () => {
  const vault = contentVault();

  /** The redacted envelope of the same vault — the searchScope.test.ts
   * pattern (values "", documents undefined; the shape the model reads). */
  function envelopeOf(v: VaultData): StateEnvelope {
    return {
      data: {
        schemaVersion: v.schemaVersion,
        appVersion: v.appVersion,
        encryption: v.encryption,
        settings: v.settings,
        categories: v.categories,
        items: v.items.map((it) => ({
          ...it,
          value: "", // D12 §1: values never cross
        })),
        groups: v.groups.map((g) => ({ ...g, document: undefined })),
      },
      backups: [],
      readOnly: false,
      readOnlyReason: null,
      recoveredNotice: null,
      dataDir: "/tmp",
      appVersion: "test",
    } as unknown as StateEnvelope;
  }

  it("the content scope (redact OFF): a full item's value hit derives a snippet through the model", () => {
    const model = buildLibraryModel(envelopeOf(vault), vault, false);
    const rows = filterAndRank(model, { view: "all" }, "145678");
    expect(rows.map((r) => r.id)).toEqual(["val1"]);
    const map = matchInfoForRows(model, "145678", rows);
    const m = map.get("val1");
    expect(m).toBeDefined();
    expect(m!.secretHit).toBe(false);
    expect(m!.snippet).toContain("145678");
  });

  it("the redact gate (ON): the content index is null — the digits live only in the value, no row, no snippet", () => {
    const model = buildLibraryModel(envelopeOf(vault), undefined, true);
    const rows = filterAndRank(model, { view: "all" }, "145678");
    // No row matches under the metadata-only index (the name is "Postal
    // code" — the digits live only in the value).
    expect(rows.length).toBe(0);
  });

  it("the empty query answers an empty map (the tree/list render as before)", () => {
    const model = buildLibraryModel(envelopeOf(vault), vault, false);
    const rows = filterAndRank(model, { view: "all" }, "");
    const map = matchInfoForRows(model, "", rows);
    expect(map.size).toBe(0);
  });

  it("a secret item's row (the redacted row map) keeps the neutral label", () => {
    const model = buildLibraryModel(envelopeOf(vault), vault, false);
    const rows = filterAndRank(model, { view: "all" }, "987");
    expect(rows.map((r) => r.id)).toEqual(["sec1"]);
    const map = matchInfoForRows(model, "987", rows);
    expect(map.get("sec1")!.secretHit).toBe(true);
    expect(map.get("sec1")!.snippet).toBeNull();
  });

  it("a note hit derives the note's snippet through the model (the metadata is displayable)", () => {
    const model = buildLibraryModel(envelopeOf(vault), vault, false);
    // The S9 engine matches a NOTE as a field (prefix/subsequence — never a
    // token match): "tell" prefixes the note, so the engine returns the row
    // and the derivation answers the note's own snippet.
    const rows = filterAndRank(model, { view: "all" }, "tell");
    expect(rows.map((r) => r.id)).toEqual(["noted1"]);
    const map = matchInfoForRows(model, "tell", rows);
    expect(map.get("noted1")!.secretHit).toBe(false);
    // The ±32-rune window anchors at the hit ("tell") — the trailing
    // "fridge" sits outside the bound and the flank reads "…": the BOUND
    // is the point (the desktop's TestSnippetBoundedNeverTheWholeValue).
    const snippet = map.get("noted1")!.snippet;
    expect(snippet).not.toBeNull();
    expect(snippet!.includes("tell")).toBe(true);
    expect(snippet!.endsWith("…")).toBe(true);
  });
});

/* ── A6 — the render wiring (source scans) ──────────────────────────────── */

describe("A6 — the render wiring (both surfaces)", () => {
  it("EntryRow renders the name accent + the snippet second line + the neutral label", () => {
    const ui = src("../ui/EntryRow.tsx");
    expect(ui).toContain("match.secretHit");
    expect(ui).toContain("t.quick.matchedInSecret");
    expect(ui).toContain("HighlightText");
    // The accent voice is the brand pair (the AA gate's own tokens).
    expect(ui).toContain("font-semibold text-brand dark:text-brandNight");
  });

  /* UX16 A2 (§171): the QuickSheet retired with its summons — the two-line
   * anatomy's SURVIVING seat is EntryRow (the A6 pin above covers it); this
   * pin now records the retirement instead of the dead sheet's anatomy. */
  it("SheetRow (the QuickSheet) retired — the module is gone; the two-line anatomy's survivors are EntryRow + the model's own match map", () => {
    expect(existsSync(join(__dirname, "../ui/QuickSheet.tsx"))).toBe(false);
    const ui = src("../ui/EntryRow.tsx");
    expect(ui).toContain("t.quick.matchedInSecret");
    // rowMatchInfo lives in the model (libraryModel feeds every surface);
    // LibraryHome threads the map through matchInfoForRows.
    const model = src("libraryModel.ts");
    expect(model).toContain("rowMatchInfo(query, { entry, visibility: row.visibility, isSecret: row.isSecret })");
    const home = src("../ui/LibraryHome.tsx");
    /* §178 P1-F: the wiring rides the DEFERRED query (useDeferredValue —
     * the intent unchanged, the seam re-aimed at dq). */
    expect(home).toContain("matchInfoForRows(model, dq, rows)");
  });

  it("LibraryHome threads the map into the ranked rows", () => {
    const ui = src("../ui/LibraryHome.tsx");
    expect(ui).toContain("matchInfoForRows");
    expect(ui).toContain("match={matchMap.get(item.id)}");
  });

  it("the neutral label rides BOTH locales (the fa-seam pair rule)", () => {
    expect(src("../strings.ts")).toContain('matchedInSecret: "Matched in secret value"');
    expect(src("../strings-fa.ts")).toContain('matchedInSecret: "در مقدار راز تطبیق شد"');
  });
});

/* ── A1 — the collapse-all (wiring scans) ───────────────────────────────── */

describe("A1 — the collapse-all trigger (the desktop's U3)", () => {
  const home = src("../ui/LibraryHome.tsx");
  const tree = src("../ui/TreeList.tsx");

  it("the state is LIFTED: LibraryHome owns the set, TreeList consumes it via props", () => {
    expect(home).toContain("const [collapsed, setCollapsed] = useState<ReadonlySet<string>>(new Set())");
    expect(home).toContain("preCollapseRef");
    expect(tree).toContain("collapsed: ReadonlySet<string>");
    expect(tree).toContain("onToggleCollapsed: (id: string) => void");
    // The lift is real: TreeList no longer holds its own expand state.
    expect(tree.includes("useState<ReadonlySet<string>>(new Set())")).toBe(false);
  });

  it("the two-tap verb: tap 1 snapshots + flattens, tap 2 restores (the ref write outside the updater)", () => {
    expect(home).toContain("preCollapseRef.current = collapsed;");
    expect(home).toContain("setCollapsed(new Set(expandableIds))");
    expect(home).toContain("setCollapsed(preCollapseRef.current ?? new Set<string>())");
    expect(home).toContain("preCollapseRef.current = null;");
  });

  it("the visibility gate: hidden under a query, hidden when nothing can expand", () => {
    /* §178 P1-F: the gate rides the deferred query (the same seam,
     * re-aimed at dq).
     * The ui-scale round (SPEC §6, Fix C) re-aimed the pin BY NAME once
     * more: the conjunction the old pin matched verbatim
     * (`dq === "" && expandableIds.size > 0`) was the COLLAPSE button's
     * own gate; the toolbar restructure split it structurally — the pair
     * wrapper carries the query gate, the collapse carries the
     * expandable gate. The intent is UNCHANGED: under a live query the
     * pair (and the collapse with it) is not rendered; with nothing to
     * expand the collapse alone is not rendered. */
    expect(home).toContain('{dq === "" ? (');
    expect(home).toContain("className=\"flex-row items-center gap-2\"");
    expect(home).toContain("{expandableIds.size > 0 ? (");
  });

  it("the live-state a11y pair flips with the tree (the desktop's own words, en+fa)", () => {
    expect(home).toContain("allCollapsed ? t.collapseMenu.expandAll : t.collapseMenu.collapseAll");
    expect(src("../strings.ts")).toContain('collapseAll: "Collapse all"');
    expect(src("../strings.ts")).toContain('expandAll: "Expand all"');
    expect(src("../strings-fa.ts")).toContain('collapseAll: "جمع‌کردن همه"');
    expect(src("../strings-fa.ts")).toContain('expandAll: "بازکردن همه"');
  });

  it("session-only: the verb never speaks a vault dispatch (the desktop's rule)", () => {
    const verbBlock = home.slice(home.indexOf("const collapseAll"), home.indexOf("const collapseAll") + 500);
    expect(verbBlock.includes("dispatch")).toBe(false);
  });

  it("TreeList's row toggles speak the lifted verb (the chevron path survives)", () => {
    expect(tree).toContain("onToggleCollapsed(id)");
    expect(tree).toContain("toggle(folderId)");
  });
});

/* ── A2 — the scope retirement (the paired removal) ──────────────────────── */

describe("A2 — the scope sentence retires from both surfaces (paired)", () => {
  it("neither LibraryHome nor any surviving surface renders the scope sentence (the QuickSheet died with A2 — UX16 §171)", () => {
    expect(src("../ui/LibraryHome.tsx").includes("scopeFull")).toBe(false);
    expect(src("../ui/LibraryHome.tsx").includes("scopeMetadata")).toBe(false);
    expect(existsSync(join(__dirname, "../ui/QuickSheet.tsx"))).toBe(false);
  });

  it("the keys are gone from BOTH locales of the shared package", () => {
    const en = readFileSync(join(__dirname, "../../../strings/src/index.ts"), "utf8");
    const fa = readFileSync(join(__dirname, "../../../strings/src/locales/fa.ts"), "utf8");
    // The KEY LINES are gone (a "key:" spelling would fail) — the A2
    // comments may name the retired keys, the keys themselves may not.
    expect(/scopeFull\s*:/.test(en)).toBe(false);
    expect(/scopeMetadata\s*:/.test(en)).toBe(false);
    expect(/scopeFull\s*:\s*"/.test(fa)).toBe(false);
    expect(/scopeMetadata\s*:\s*"/.test(fa)).toBe(false);
  });

  it("the Settings copy keeps the scope visible beside its own toggle", () => {
    const settings = src("../ui/SettingsScreen.tsx");
    expect(settings).toContain("searchRedact");
    expect(settings).toContain("searchRedactNote");
  });
});
