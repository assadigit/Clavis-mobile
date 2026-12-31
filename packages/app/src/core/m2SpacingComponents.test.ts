/**
 * The M2 pins (the spacing/component round — DECISIONS §166; the
 * m1SemanticTokens.test.ts pattern): the section-start rule (the desktop
 * D2 §187's 12px section margin, mobile-voiced) pinned as a PURE function
 * over the real tree derivation, and the round's consumer seats pinned by
 * source scan (the §114 discipline) — the QuickSheet's on-scale gap, the
 * tree's section-start margins, the floors that never move (56dp rows,
 * 44dp targets), and the scale itself.
 *
 * Node-pure: every pin reads packages/* source or runs the pure helpers.
 */

import { describe, expect, it } from "vitest";
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { ImportBackup, New, Service, type PersistPort } from "@clavis/core";
import { tokens } from "@clavis/tokens";
import { buildLibraryModel } from "./libraryModel";
import { buildTreeRows, isSectionStartRow } from "./libraryTree";

/* ── the fixture (libraryTree.test.ts's own boot pattern, inlined minimal) ─ */

const T = "2026-12-17T10:00:00.000Z";
function item(id: string, name: string, categoryId: string | null, extra: Record<string, unknown> = {}) {
  return {
    id,
    name,
    key: "K",
    value: "V",
    note: "",
    categoryId,
    tags: [],
    isSecret: true,
    useCount: 0,
    lastUsedAt: null,
    createdAt: T,
    updatedAt: T,
    deletedAt: null,
    ...extra,
  };
}
function group(id: string, name: string, categoryId: string | null, itemIds: string[], extra: Record<string, unknown> = {}) {
  return { id, name, categoryId, tags: [], itemIds, mode: "", isSecret: false, useCount: 0, lastUsedAt: null, createdAt: T, updatedAt: T, deletedAt: null, ...extra };
}
function sectionVaultJson(): string {
  return JSON.stringify(
    {
      schemaVersion: 1,
      appVersion: "harness",
      encryption: { enabled: false },
      settings: { shortcut: "", startWithWindows: false, solidMode: false, glassIntensity: 0, showLast4: true, managerBounds: null },
      categories: [
        { id: "c1", name: "Credentials", sortOrder: 0 },
        { id: "w", name: "Work", sortOrder: 1 },
      ],
      items: [
        item("i1", "GitHub token", "c1", { useCount: 3, lastUsedAt: T }),
        item("i2", "Backup codes", "c1"),
        item("i3", "Grafana token", "c1"),
        item("i4", "Postal code", "c1"),
        item("i5", "Prod SSH key", "w"),
        item("u1", "Quick note", null, { isSecret: false }),
      ],
      groups: [
        group("g1", "Deploy set", "c1", ["i1", "i3"]),
        group("g2", "Side project", null, ["i2"]),
      ],
    },
    null,
    2,
  );
}
function memPort(): PersistPort {
  const files = new Map<string, Uint8Array>();
  return {
    write(path: string, bytes: Uint8Array): void {
      files.set(path, bytes.slice());
    },
    read(path: string): Uint8Array {
      const b = files.get(path);
      if (b === undefined) throw new Error(`no such file: ${path}`);
      return b;
    },
    rename(from: string, to: string): void {
      const b = files.get(from);
      if (b === undefined) throw new Error(`no such file: ${from}`);
      files.delete(from);
      files.set(to, b);
    },
    remove(path: string): void {
      files.delete(path);
    },
    listBackups(dir: string): string[] {
      const prefix = `${dir}/`;
      const names: string[] = [];
      for (const key of files.keys()) {
        if (key.startsWith(prefix)) names.push(key.slice(prefix.length));
      }
      return names.sort();
    },
    tmpPath(base: string): string {
      return `${base}.tmp-${++seq}`;
    },
  };
}
let seq = 0;
function modelOf(): ReturnType<typeof buildLibraryModel> {
  const opened = New("/mem", "harness", memPort());
  if (!opened.ok) throw new Error("store open failed");
  const json = sectionVaultJson();
  const applied = ImportBackup(opened.store, "replace", json);
  if (!applied.ok) throw new Error(applied.error);
  return buildLibraryModel(new Service(opened.store).GetState());
}
/* ── 1. the section-start rule (the pure function) ──────────────────────── */

describe("M2.3 — the section-start rule (the D2 §187 rule, mobile-voiced)", () => {
  const model = modelOf();
  const collapsed = new Set<string>();
  const rows = buildTreeRows(model, collapsed);
  const starts = rows.map((r, i) => isSectionStartRow(rows[i - 1], r));
  const label = (i: number) => {
    const r = rows[i]!;
    return r.rowKind === "folder" ? `folder:${r.name}` : `${r.rowKind}:${r.row.name}${r.rowKind === "item" && r.memberOf !== null ? "@member" : ""}`;
  };

  it("folders and top-level group headers carry the margin; members and plain items stay flush", () => {
    // The tree: c1(folder) g1(group) i1@member i3@member i1 i2 i3 i4  w(folder) i5  g2(root group) i2@member u1
    // every folder row EXCEPT the list's first starts a section (the
    // first-row exemption — there is nothing above to separate from)
    for (let i = 1; i < rows.length; i++) {
      if (rows[i]!.rowKind === "folder") expect(starts[i], `folder row ${label(i)} must carry the margin`).toBe(true);
    }
    // the FIRST row of this fixture is a folder (c1) — exempt
    expect(rows[0]!.rowKind).toBe("folder");
    expect(starts[0]).toBe(false);
    // the root group headers start a section
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i]!;
      if (r.rowKind === "group" && r.depth === 0) expect(starts[i], `root group ${label(i)}`).toBe(true);
    }
    // member rows NEVER carry it (their section began at their group's header)
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i]!;
      if (r.rowKind === "item" && r.memberOf !== null) expect(starts[i], `member row ${label(i)} must stay flush`).toBe(false);
    }
  });

  it("the first row of the list never carries it", () => {
    expect(isSectionStartRow(undefined, rows[0]!)).toBe(false);
  });

  it("the first plain item after a member run re-opens the section (the boundary the D2 rule names)", () => {
    // g1's members run i1@member i3@member, then c1's own items resume
    // with i1 — that row re-opens the folder's item section.
    const boundary = rows.findIndex((r, i) => r.rowKind === "item" && r.memberOf === null && i > 0 && rows[i - 1]!.rowKind === "item" && (rows[i - 1]! as { memberOf?: string | null }).memberOf !== null);
    expect(boundary, "the fixture must contain the member→plain boundary").toBeGreaterThan(0);
    expect(starts[boundary]).toBe(true);
    // and the SECOND plain item after it stays flush
    const next = rows[boundary + 1];
    if (next !== undefined && next.rowKind === "item" && next.memberOf === null) {
      expect(starts[boundary + 1]).toBe(false);
    }
  });

  it("collapsed groups remove their members — the rule reads the live row list, never the model", () => {
    const collapsedG1 = new Set<string>(["g1"]);
    const rows2 = buildTreeRows(model, collapsedG1);
    const starts2 = rows2.map((r, i) => isSectionStartRow(rows2[i - 1], r));
    // g1's members are gone; g2 (root, still open) keeps its member — flush
    expect(rows2.some((r) => r.rowKind === "item" && r.memberOf === "g1")).toBe(false);
    for (let i = 0; i < rows2.length; i++) {
      const r = rows2[i]!;
      if (r.rowKind === "item" && r.memberOf !== null) expect(starts2[i]).toBe(false);
    }
    // with g1's members gone, c1's first loose item now follows the group
    // header directly — still flush (its section began at the header)
    const g1Idx = rows2.findIndex((r) => r.key === "group:g1@f:c1");
    expect(g1Idx).toBeGreaterThan(0);
    expect(starts2[g1Idx + 1]).toBe(false);
  });
});

/* ── 2. the consumer seats (source scans — the §114 discipline) ─────────── */

describe("M2 — the spacing seats (source scans)", () => {
  const src = (rel: string): string => readFileSync(join(__dirname, rel), "utf8");

  /* UX16 A2 (§171): the QuickSheet retired with its summons — the
   * off-scale {gap: 2} it once carried died with the component (fixed at
   * M2 before the retirement); the pin now guards the retirement. */
  it("the QuickSheet's off-scale gap died with the sheet (the module is gone; no UI source carries {gap: 2})", () => {
    expect(existsSync(join(__dirname, "../ui/QuickSheet.tsx"))).toBe(false);
    const uiDir = join(__dirname, "../ui");
    for (const f of readdirSync(uiDir).filter((f) => f.endsWith(".tsx"))) {
      expect(src(`../ui/${f}`), f).not.toContain("{ gap: 2,");
    }
  });

  it("the tree's rows carry the section-start margin (§174 ask 6: mt-1.5, the 6dp step — was mt-1.5/12, the owner's 'a little too much space between items') — both the folder and the entry arms", () => {
    const tree = src("../ui/TreeList.tsx");
    // the prop threads through
    expect(tree).toContain("sectionStart={isSectionStartRow(rows[index - 1], item)}");
    expect(tree).toContain('className={sectionStart ? "mt-1.5" : undefined}');
    // both render arms carry it (the folder arm + the entry arm)
    expect(tree.match(/className=\{sectionStart \? "mt-1.5" : undefined\}/g)?.length).toBe(2);
  });

  it("the floors never move: the redesign's 72dp rows (min-h-row) + the 48 copy square (h-touch), the scale untouched", () => {
    const entry = src("../ui/EntryRow.tsx");
    /* Redesign "Comfortable" (SPEC §3/§4.2) — the supersession, recorded:
     * the 56dp min-h-14 rows grew to the 72dp min-h-row; the row Copy
     * became the 48dp soft-fill square (rounded-control, brandSoft). */
    /* the ui-scale round's Phase-3 sweep re-aimed this pin BY NAME: the row's class list rides sc() and the 16dp horizontal padding moved to the scaled screen family (px-screen); the intent — the 72dp row + the card family — holds. */
    expect(entry).toContain("min-h-row flex-row items-center gap-3 rounded-card border px-screen");
    expect(entry).toContain("h-touch w-touch items-center justify-center rounded-control bg-brandSoft");
    const tree = src("../ui/TreeList.tsx");
    expect(tree).toContain("min-h-row flex-row items-center gap-2 rounded-card border px-3");
    // the indent rule unchanged (§120 RTL mirror)
    expect(tree).toContain("paddingStart: 12 + item.depth * INDENT_PER_LEVEL");
  });

  it("the spacing scale itself: 4/8/12/16/24/32 — no parallel system, no new step", () => {
    const tokens = readFileSync(join(__dirname, "../../../tokens/src/tokens.ts"), "utf8");
    expect(tokens).toContain("space1: 4");
    expect(tokens).toContain("space2: 8");
    expect(tokens).toContain("space3: 12");
    expect(tokens).toContain("space4: 16");
    expect(tokens).toContain("space5: 24");
    expect(tokens).toContain("space6: 32");
  });

  it("the library/flat-list gaps stay the house 8 (no indiscriminate raises — the D2 exit criterion)", () => {
    for (const file of ["../ui/LibraryHome.tsx", "../ui/RecentView.tsx", "../ui/FavoritesView.tsx", "../ui/TreeList.tsx"]) {
      const text = src(file);
      expect(text, file).toContain("{ gap: 8, paddingBottom: 16 }");
    }
  });
});

/* ── 3. the success-fill CTA family (M2.c — the §164 deferral's seats) ─── */

describe("M2.c — the success-fill CTA family (the desktop's §161 Save idiom)", () => {
  const src = (rel: string): string => readFileSync(join(__dirname, rel), "utf8");

  it("the tokens: green-600 fill + green-700 pressed + white on-text, BOTH themes (the fills never lighten for dark)", () => {
    expect(tokens.light.colorSuccessFill).toBe("#00873C");
    expect(tokens.light.colorSuccessFillStrong).toBe("#00732F");
    expect(tokens.light.textOnSuccess).toBe("#FFFFFF");
    expect(tokens.dark.colorSuccessFill).toBe("#00873C");
    expect(tokens.dark.colorSuccessFillStrong).toBe("#00732F");
    expect(tokens.dark.textOnSuccess).toBe("#FFFFFF");
  });

  it("the slots: successFill/successFillStrong/onSuccess + their -night twins ride TOKEN_SLOTS", () => {
    const cfg = src("../../tailwind.config.ts");
    expect(cfg).toContain('successFill: "light.colorSuccessFill"');
    expect(cfg).toContain('"successFill-night": "dark.colorSuccessFill"');
    expect(cfg).toContain('successFillStrong: "light.colorSuccessFillStrong"');
    expect(cfg).toContain('"successFillStrong-night": "dark.colorSuccessFillStrong"');
    expect(cfg).toContain('onSuccess: "light.textOnSuccess"');
    expect(cfg).toContain('"onSuccess-night": "dark.textOnSuccess"');
  });

  it("the Save seats: the editors' Save CTAs ride the success fill (create AND edit); New/import/copy CTAs stay brand", () => {
    const editor = src("../ui/EditorSheet.tsx");
    expect(editor).toContain("bg-successFill px-screen active:bg-successFillStrong active:opacity-90 dark:border-line-night dark:bg-successFill-night dark:active:bg-successFillStrong-night"); /* the ui-scale sweep: the 16dp family → px-screen */
    expect(editor).toContain("text-onSuccess dark:text-onSuccess-night");
    // the editor's own New-folder CTA and the library's New buttons stay brand
    expect(editor).toContain("border border-line bg-brand px-screen"); /* ui-scale sweep */
    const doc = src("../ui/DocumentEditorSheet.tsx");
    expect(doc).toContain("bg-successFill px-screen active:bg-successFillStrong"); /* ui-scale sweep */
    // the detail's Copy CTAs stay brand (a copy is not a save)
    const detail = src("../ui/EntryDetail.tsx");
    expect(detail).toContain("bg-brand");
    expect(detail).not.toContain("bg-successFill");
  });

  it("the contrast pairs: white on both fills, both themes (the pair list only grows)", () => {
    const gate = readFileSync(join(__dirname, "../../../../tools/check-contrast.mjs"), "utf8");
    expect(gate).toContain('bg: "colorSuccessFill"');
    expect(gate).toContain('bg: "colorSuccessFillStrong"');
    expect(gate.match(/textOnSuccess/g)?.length).toBeGreaterThanOrEqual(4);
  });

  it("the harness mirror carries the family (the regeneration rule)", () => {
    const mirror = readFileSync(join(__dirname, "../../../../harness/tailwind.config.cjs"), "utf8");
    expect(mirror).toContain('successFill: "#00873C"');
    expect(mirror).toContain('"successFill-night": "#00873C"');
    expect(mirror).toContain('onSuccess: "#FFFFFF"');
  });
});
