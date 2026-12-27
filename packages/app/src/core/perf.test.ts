/**
 * §100 suite — the D53 measurement tool's guard (SPEC §11.2; Roadmap Phase
 * 0's exit gate: "the measurement tool has its own unit test"). Two halves,
 * both node-pure under the D36 discipline (perf.ts imports nothing from
 * React Native):
 *
 * 1. UNIT — the module's contract: flag gating (un-instrumented builds are
 *    silent no-ops), first-wins semantics (the §11.2 cold-start protocol:
 *    a background→active re-entry is not a budget event), deltas against
 *    app-entry, the report's table shape, and the clock being injectable.
 * 2. WIRING (source scan, the §89/carrierLayout pattern) — the marks exist
 *    at the right seams and the Diagnostics surface is flag-gated:
 *      app-entry        App.tsx module scope (first app-code execution)
 *      boot-visible     App.tsx, on the first non-mask phase commit
 *      list-interactive LibraryHome.tsx, inside the entry FlatList's
 *                       onLayout (the list's first layout commit)
 *      the card         SettingsScreen renders Diagnostics ONLY behind
 *                       perfEnabled(), its strings from the strings seam
 *    A mark deleted (or silently un-gated) fails this suite at the gate.
 *
 * §0.5 is pinned here too: the tool's source may not touch any vault field
 * (values, names, keys, notes) — the scan asserts the module never imports
 * the model/service seam at all.
 */

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  PERF_LIFECYCLE,
  __resetPerfForTests,
  perfDelta,
  perfEnabled,
  perfLine,
  perfMark,
  perfMarks,
  perfReport,
} from "./perf";

const APP_FLAG = "EXPO_PUBLIC_CLAVIS_PERF";
const NODE_FLAG = "CLAVIS_PERF";

describe("perf — the D53 unit contract (§100)", () => {
  const savedApp = process.env[APP_FLAG];
  const savedNode = process.env[NODE_FLAG];

  beforeEach(() => {
    __resetPerfForTests();
    delete process.env[APP_FLAG];
    delete process.env[NODE_FLAG];
  });

  afterEach(() => {
    __resetPerfForTests();
    if (savedApp === undefined) delete process.env[APP_FLAG];
    else process.env[APP_FLAG] = savedApp;
    if (savedNode === undefined) delete process.env[NODE_FLAG];
    else process.env[NODE_FLAG] = savedNode;
  });

  it("is silent in un-instrumented builds (no flag → no marks, no deltas)", () => {
    expect(perfEnabled()).toBe(false);
    expect(perfMark("app-entry", 1_000)).toBe(false);
    expect(perfMark("boot-visible", 1_400)).toBe(false);
    expect(perfMarks()).toEqual([]);
    expect(perfDelta("boot-visible")).toBeNull();
    // The report still renders — every lifecycle line reads "—" so the
    // Diagnostics card can never crash on a missing mark.
    for (const name of PERF_LIFECYCLE) {
      expect(perfLine(name)).toBe(`${name.padEnd(18)} —`);
    }
  });

  it("records marks when the Expo public channel is set (the §78 builds)", () => {
    process.env[APP_FLAG] = "1";
    expect(perfEnabled()).toBe(true);
    expect(perfMark("app-entry", 1_000)).toBe(true);
    expect(perfMark("boot-visible", 1_412)).toBe(true);
    expect(perfMark("list-interactive", 1_587)).toBe(true);
    // Deltas are judged against app-entry — the §3.5 gate numbers.
    expect(perfDelta("boot-visible")).toBe(412);
    expect(perfDelta("list-interactive")).toBe(587);
    expect(perfDelta("app-entry")).toBe(0);
  });

  it("accepts the plain Node channel too (vitest/CLI runners)", () => {
    process.env[NODE_FLAG] = "1";
    expect(perfEnabled()).toBe(true);
    expect(perfMark("app-entry", 5)).toBe(true);
    expect(perfDelta("app-entry")).toBe(0);
  });

  it("first occurrence wins — re-entries never rewrite a budget mark (§11.2)", () => {
    process.env[APP_FLAG] = "1";
    expect(perfMark("app-entry", 1_000)).toBe(true);
    expect(perfMark("app-entry", 9_999)).toBe(false); // later re-entry ignored
    expect(perfMark("app-entry", 500)).toBe(false); // even an earlier one —
    // a mark is a lifecycle event, not a minimum; the first record stands.
    expect(perfDelta("app-entry")).toBe(0);
    expect(perfMarks().length).toBe(1);
  });

  it("orders perfMarks by time, not by name", () => {
    process.env[APP_FLAG] = "1";
    perfMark("list-interactive", 3_000);
    perfMark("app-entry", 1_000);
    perfMark("boot-visible", 2_000);
    expect(perfMarks().map((mark) => mark.name)).toEqual([
      "app-entry",
      "boot-visible",
      "list-interactive",
    ]);
  });

  it("renders the §11.2 table with +ms lines and — for never-fired marks", () => {
    process.env[APP_FLAG] = "1";
    perfMark("app-entry", 10_000);
    perfMark("boot-visible", 10_612);
    const report = perfReport();
    // The exact table geometry (§11.2): name padEnd(18), one space, then
    // the +ms delta — or an em dash when the mark never fired.
    const line = (name: string, tail: string) => `${name.padEnd(18)} ${tail}`;
    expect(report).toContain(line("app-entry", "+0 ms"));
    expect(report).toContain(line("boot-visible", "+612 ms"));
    expect(report).toContain(line("list-interactive", "—"));
    /* UX16 A2 (§171): quick-sheet-open / quick-first-frame died with the
     * Quick sheet (the marks' only emitter) — the table's rows follow the
     * perf module's shrunken PERF_LIFECYCLE (reworked per §138). */
    // One line per lifecycle mark, in canonical order.
    expect(report.split("\n").length).toBe(PERF_LIFECYCLE.length);
    expect(report.indexOf("boot-visible")).toBeLessThan(report.indexOf("list-interactive"));
  });

  it("reports null deltas until BOTH ends exist (boot-visible before entry)", () => {
    process.env[APP_FLAG] = "1";
    perfMark("boot-visible", 1_400);
    // A stray mark without app-entry cannot produce a misleading number.
    expect(perfDelta("boot-visible")).toBeNull();
  });
});

describe("perf — the wiring scan (§100, D36 source discipline)", () => {
  const src = (rel: string): string =>
    readFileSync(join(__dirname, rel), "utf8");

  it("App.tsx marks app-entry at module scope (the earliest app-code point)", () => {
    const app = src("../App.tsx");
    expect(app).toContain('perfMark("app-entry")');
  });

  it("App.tsx marks boot-visible on the first non-mask phase commit", () => {
    const app = src("../App.tsx");
    expect(app).toContain('perfMark("boot-visible")');
    // The guard must actually gate on the phase kinds that mean content —
    // boot and mask are the placeholder screens, never the budget's end.
    // §137 M2 nuance: a mask phase may carry the live tree BENEATH the
    // overlay (the keep-my-edit identity rule) — the phase is still not
    // the budget's end (the user sees the mask, not content), and
    // first-wins marks keep the order intact across the quick switch.
    expect(app).toContain('phase.kind === "boot" || phase.kind === "mask"');
  });

  it("LibraryHome wires list-interactive into the entry FlatList's onLayout", () => {
    const home = src("../ui/LibraryHome.tsx");
    expect(home).toContain('perfMark("list-interactive")');
    // It must ride the SAME onLayout as the §89 top-pin (the frame measure),
    // not some other element's — the mark is the list's first layout commit.
    expect(home).toMatch(
      /onLayout=\{\(event[^}]*\{\s*top\.onLayout\(event\);\s*perfMark\("list-interactive"\);/,
    );
  });

  it("Settings gates the Diagnostics card behind perfEnabled() and the strings seam", () => {
    const settings = src("../ui/SettingsScreen.tsx");
    // The card renders ONLY in instrumented builds (the bundle-time flag).
    expect(settings).toContain("perfEnabled()");
    // Its copy comes from the strings seam (D47 discipline), never literals.
    expect(settings).toContain("t.perf.diagnostics");
    expect(settings).toContain("t.perf.protocolHint");
    expect(settings).toContain('name: "app-entry"');
    expect(settings).toContain('name: "boot-visible"');
    expect(settings).toContain('name: "list-interactive"');
    // The labels themselves must exist in strings.ts (the §100 candidate).
    const strings = src("../strings.ts");
    expect(strings).toContain("export const perf = {");
    expect(strings).toMatch(/diagnostics:/);
    expect(strings).toMatch(/protocolHint:/);
  });

  it("the tool carries no vault data (§0.5 — names and timestamps only)", () => {
    const perf = src("perf.ts");
    // It must not import the model/service seam at all — nothing that could
    // carry vault data can even reach this module.
    expect(perf).not.toMatch(/from "\.\.?\/(libraryModel|serviceClient|session)/);
    // And no member access on vault-field shapes anywhere in the source
    // (the mark payload is name+timestamp only — see the §0.5 header note).
    expect(perf).not.toMatch(/\.(value|note|document|apiKey)\b/);
  });
});
