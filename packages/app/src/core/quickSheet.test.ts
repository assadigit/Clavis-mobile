/**
 * §16 suite — the Quick sheet (Roadmap Phase 1; DECISIONS §102–§103). Two
 * halves, both node-pure under the D36 discipline (quickSheetModel imports
 * nothing from React Native):
 *
 * 1. MODEL — the derivation's contract, pinned against a REAL core (the
 *    §85 fixture pattern: a real store over an in-memory port, a real
 *    ImportBackup, a real Service.GetState):
 *      - the root view is RECENT-FIRST — the core's buildTopEntries wired
 *        verbatim (M-03: the audit's "the most-recently-used credential is
 *        NOT first" is fixed by this), pinned folders riding, unpinned
 *        folders off the default list, a query finding every entry;
 *      - the folder drill lists SUBFOLDERS FIRST, then direct contents
 *        (desktop §3.3b v1.11.0);
 *      - the group drill is the member list with the dotenv keys as meta
 *        (AutoKey + DedupeKeys — desktop groupMemberKeys' rule);
 *      - the section headers, the path label, and T3/§0.5 (no value ever
 *        crosses into a sheet row; previews are the masked hint only).
 * 2. WIRING — UX Round 16 A2 (§171) reworked this half in place per
 *    §138: the Quick sheet RETIRES with its two summons (the owner's
 *    "totally redundant" ask) — ui/QuickSheet.tsx is deleted, its marks
 *    (quick-sheet-open/quick-first-frame) died with the only emitter, and
 *    the Diagnostics card lost the two rows. The wiring describe now
 *    pins the RETIREMENT itself; the model half above is untouched (the
 *    derivation still serves the surviving consumers).
 */

import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  ImportBackup,
  New,
  Service,
  type PersistPort,
  type StateEnvelope,
} from "@clavis/core";
import { buildLibraryModel } from "./libraryModel";
import {
  buildQuickDrillRows,
  buildQuickRows,
  maskFromLast4,
  quickPath,
  quickSectionHeaders,
  type QuickRow,
} from "./quickSheetModel";

/* ── fixtures: a real store over a real (in-memory) port ────────────────── */

function memPort(): PersistPort {
  const files = new Map<string, Uint8Array>();
  let seq = 0;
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
      seq++;
      return `${base}.tmp-${seq}`;
    },
  };
}

/**
 * The sheet's world, in the desktop's own JSON shape: a pinned folder with
 * a subfolder, an unpinned folder, three used items (a SECRET one first),
 * never-used fills (pinned + most-used), and a classic group whose members
 * exercise the key rules (explicit keys, an empty key, a duplicate key).
 */
function quickVaultJson(): string {
  const item = (id: string, name: string, categoryId: string | null, extra: Record<string, unknown> = {}) => ({
    id,
    name,
    key: "",
    value: `value-${id}`,
    note: "",
    categoryId,
    tags: [],
    isSecret: false,
    pinned: false,
    useCount: 0,
    lastUsedAt: null,
    createdAt: "2026-11-01T10:00:00Z",
    updatedAt: "2026-11-01T10:00:00Z",
    deletedAt: null,
    ...extra,
  });
  return JSON.stringify(
    {
      schemaVersion: 1,
      appVersion: "1.16.0",
      encryption: { enabled: false },
      settings: { shortcut: "", startWithWindows: false, solidMode: false, glassIntensity: 0, showLast4: true, managerBounds: null },
      categories: [
        { id: "cat-work", name: "Work", sortOrder: 0, parentId: null, pinned: true },
        { id: "cat-deploy", name: "Deploy", sortOrder: 1, parentId: "cat-work" },
        { id: "cat-plain", name: "Plain", sortOrder: 2 },
      ],
      items: [
        // Three used entries (recents): a SECRET item first (newest), then
        // two plain ones; the group below is the fourth used entry.
        // §139 A4: the secret fixture spells "masked" — under the flip an
        // absent key reads FULL, so redaction fixtures must spell it.
        item("i-recent1", "Bank token", "cat-work", {
          key: "TOKEN",
          value: "0123456789abXYZW",
          isSecret: true,
          visibility: "masked",
          useCount: 5,
          lastUsedAt: "2026-12-02T10:00:00Z",
        }),
        item("i-recent2", "Recent two", null, { useCount: 2, lastUsedAt: "2026-12-02T09:00:00Z" }),
        item("i-recent3", "Recent three", "cat-plain", { useCount: 1, lastUsedAt: "2026-12-01T09:00:00Z" }),
        // Never-used fills: pinned first, then most-used.
        item("i-fill1", "Pinned fill", "cat-plain", { pinned: true, useCount: 9 }),
        item("i-fill2", "Used fill", null, { useCount: 4 }),
        // The group's members: explicit key, empty key (AutoKey), duplicate.
        item("i-memberA", "Member A", null, { key: "ALPHA" }),
        item("i-memberB", "Member B", null, { key: "" }),
        item("i-memberC", "Member C", null, { key: "ALPHA" }),
        item("i-deep", "Deep item", "cat-deploy"),
      ],
      groups: [
        {
          id: "grp-main",
          name: "Main group",
          categoryId: null,
          tags: [],
          itemIds: ["i-memberA", "i-memberB", "i-memberC", "i-recent1"],
          pinned: false,
          useCount: 1,
          lastUsedAt: "2026-11-30T08:00:00Z",
          createdAt: "2026-11-01T10:00:00Z",
          updatedAt: "2026-11-01T10:00:00Z",
          deletedAt: null,
        },
        {
          id: "grp-doc",
          name: "Spec doc",
          categoryId: "cat-plain",
          tags: [],
          itemIds: [],
          mode: "document",
          document: "The whole spec document — ".repeat(200),
          pinned: false,
          useCount: 0,
          lastUsedAt: null,
          createdAt: "2026-11-01T10:00:00Z",
          updatedAt: "2026-11-01T10:00:00Z",
          deletedAt: null,
        },
      ],
    },
    null,
    2,
  );
}

/** The sheet's world, opened exactly like the app opens it. */
function sheetState(): StateEnvelope {
  const opened = New("/mem", "0.12.0", memPort());
  if (!opened.ok) throw new Error("store open failed");
  const applied = ImportBackup(opened.store, "replace", quickVaultJson());
  if (!applied.ok) throw new Error(applied.error);
  return new Service(opened.store).GetState();
}

const model = buildLibraryModel(sheetState());

describe("§16 the root view — Recent-first via buildTopEntries (M-03 wired)", () => {
  const rows = buildQuickRows(model, "");

  it("the most-recently-used credential IS first (the audit's M-03 gap, closed)", () => {
    expect(rows[0]).toMatchObject({ kind: "item", id: "i-recent1", name: "Bank token" });
  });

  it("the used block leads, most-recent first, groups counting as used (§5.1)", () => {
    const usedIds = rows.slice(0, 4).map((r) => r.id);
    expect(usedIds).toEqual(["i-recent1", "i-recent2", "i-recent3", "grp-main"]);
  });

  it("the list caps at RECENT_LIMIT (recent 4 + fill 6 = 10)", () => {
    expect(rows).toHaveLength(10);
  });

  it("the pinned folder rides the default list; the unpinned folder does not", () => {
    const ids = rows.map((r) => r.id);
    expect(ids).toContain("cat-work");
    expect(ids).not.toContain("cat-plain");
  });

  it("a query finds every entry, unpinned folders included", () => {
    const found = buildQuickRows(model, "plain").map((r) => r.id);
    expect(found).toContain("cat-plain");
    expect(found).toContain("grp-doc"); // filed directly in Plain
    expect(found).not.toContain("i-deep"); // in the SUBfolder, not Plain
  });
});

describe("§16 the drill views — folders first, members keyed (§3.3b)", () => {
  it("a folder lists SUBFOLDERS first, then its direct contents — never the subtree flat", () => {
    const rows = buildQuickDrillRows(model, { kind: "category", id: "cat-work" }, "");
    expect(rows.map((r) => r.id)).toEqual(["cat-deploy", "i-recent1"]);
  });

  it("the subfolder's own view lists its contents", () => {
    const rows = buildQuickDrillRows(model, { kind: "category", id: "cat-deploy" }, "");
    expect(rows.map((r) => r.id)).toEqual(["i-deep"]);
  });

  it("a group view is the member list with the dotenv keys as meta (AutoKey + dedupe)", () => {
    const rows = buildQuickDrillRows(model, { kind: "group", id: "grp-main" }, "");
    const byId = new Map(rows.map((r) => [r.id, r]));
    expect(byId.get("i-memberA")?.meta).toBe("ALPHA");
    expect(byId.get("i-memberB")?.meta).toBe("MEMBER_B"); // AutoKey from the name
    expect(byId.get("i-memberC")?.meta).toBe("ALPHA_2"); // deduped
  });

  it("a document group has no member list (§40 — documents are the file)", () => {
    expect(buildQuickDrillRows(model, { kind: "group", id: "grp-doc" }, "")).toEqual([]);
  });

  it("a dead/pruned location yields an empty list (never a crash)", () => {
    expect(buildQuickDrillRows(model, { kind: "group", id: "nope" }, "")).toEqual([]);
    expect(buildQuickDrillRows(model, { kind: "category", id: "nope" }, "")).toEqual([]);
  });
});

describe("§16 sections, path, masking, redaction", () => {
  it("the headers mark Recent at 0 and Favorites & frequent at the fill — none with a query", () => {
    const headers = quickSectionHeaders(model, "");
    expect(headers.get(0)).toBe("Recent");
    expect(headers.get(4)).toBe("Favorites & frequent");
    expect(headers.size).toBe(2);
    expect(quickSectionHeaders(model, "x").size).toBe(0);
  });

  it("the path label carries the WHOLE path and the level's row count", () => {
    const path = quickPath(model, [
      { kind: "category", id: "cat-work" },
      { kind: "category", id: "cat-deploy" },
    ]);
    expect(path).toEqual({ path: "Work › Deploy", count: 1 });
    expect(quickPath(model, [])).toBeNull();
  });

  it("maskFromLast4 formats the desktop rule (derive.ts:208)", () => {
    expect(maskFromLast4("XYZW")).toBe("••••••••XYZW");
    expect(maskFromLast4("")).toBe("••••••••");
    expect(maskFromLast4(undefined)).toBe("••••••••");
  });

  it("the secret member's preview is the masked hint — never a value (T3/§0.5)", () => {
    const rows = buildQuickDrillRows(model, { kind: "group", id: "grp-main" }, "");
    const secret = rows.find((r) => r.id === "i-recent1")!;
    expect(secret.isSecret).toBe(true);
    expect(secret.preview).toBe("••••••••XYZW");
    // And no row anywhere ever carries a value field.
    for (const row of [...rows, ...buildQuickRows(model, "")] as QuickRow[]) {
      expect((row as QuickRow & { value?: string }).value).toBeUndefined();
    }
  });
});

describe("§16 the wiring scan — UX16 A2: the RETIREMENT (the component's pins, reworked in place per §138)", () => {
  const src = (rel: string): string => readFileSync(join(__dirname, rel), "utf8");

  it("ui/QuickSheet.tsx is deleted (unreachable by design — both summons died the same round)", () => {
    expect(existsSync(join(__dirname, "../ui/QuickSheet.tsx"))).toBe(false);
  });

  it("no summon seat survives: the tab bar carries its five tabs and NO key affordance; the Library header carries no key", () => {
    /* the prose-proof shapes: the retirement NOTE may name the sheet —
     * the CODE must not mount or summon it. */
    const shell = src("../ui/TabShell.tsx");
    expect(shell).not.toContain("<QuickSheet");
    expect(shell).not.toContain('from "./QuickSheet"');
    expect(shell).not.toContain("onSummonQuick");
    expect(shell).not.toContain("t.quick.summon");
    expect(shell).toContain('icon={IcHome}');
    const home = src("../ui/LibraryHome.tsx");
    expect(home).not.toContain("setQuickOpen");
    expect(home).not.toContain("KeyGlyph");
    expect(home).not.toContain("t.quick.summon");
  });

  it("the sheet's marks died with the only emitter (the perf table lost the two rows)", () => {
    /* the prose-proof shapes: the names may appear in the retirement
     * NOTE; the MARKS (quoted names + the PERF_LIFECYCLE rows) are gone. */
    const perf = src("perf.ts");
    expect(perf).not.toContain('"quick-sheet-open"');
    expect(perf).not.toContain('"quick-first-frame"');
    expect(perf).toContain('export type PerfMarkName = "app-entry" | "boot-visible" | "list-interactive";');
    const settings = src("../ui/SettingsScreen.tsx");
    expect(settings).not.toContain('name: "quick-sheet-open"');
    expect(settings).not.toContain('name: "quick-first-frame"');
  });

  it("onTogglePin SURVIVES relocated (core/pinToggle.ts — the Library/Favorites/Recent cards' verb, byte-same)", () => {
    const helper = src("pinToggle.ts");
    expect(helper).toContain('dispatch("setCategoryPinned", { id: row.id, pinned: next })');
    expect(helper).toContain('const action = row.kind === "group" ? "updateGroup" : "updateItem";');
    for (const f of ["LibraryHome", "FavoritesView", "RecentView"]) {
      const ui = src(`../ui/${f}.tsx`);
      expect(ui).toContain('from "../core/pinToggle"');
    }
  });

  it("the sheet-only strings retired from BOTH dictionaries (the seam walk — scoped to the quick tables; iconPicker keeps its OWN searchPlaceholder)", () => {
    const quickTable = (text: string): string => {
      const a = text.indexOf("export const quick = {");
      const b = text.indexOf("} as const;", a);
      return text.slice(a, b);
    };
    const faQuickTable = (text: string): string => {
      const a = text.indexOf("export const faQuick: Widen<typeof quick> = {");
      const b = text.indexOf("};", a);
      return text.slice(a, b);
    };
    const en = quickTable(src("../strings.ts"));
    const fa = faQuickTable(src("../strings-fa.ts"));
    for (const key of [
      "summon:",
      "searchLabel:",
      "searchPlaceholder:",
      "recent:",
      "pinnedFrequent:",
      "openLibrary:",
      "hintTap:",
      "hintDrill:",
      "hintLongPress:",
      "actionsTitle:",
      "emptyNothingYet:",
      "emptyHint:",
      "emptyNotFound:",
      "back:",
    ]) {
      expect(en.includes(`  ${key}`), `en quick.${key}`).toBe(false);
      expect(fa.includes(`  ${key}`), `fa quick.${key}`).toBe(false);
    }
    // the SURVIVING quick.* keys still serve their consumers.
    expect(en).toContain('actionCopy: "Copy"');
    expect(en).toContain('close: "Close"');
    expect(fa).toContain('actionCopy: "کپی"');
    expect(fa).toContain('close: "بستن"');
  });
});

describe("§114 the read-only action card + the dead-strings tidy (the ledger decisions)", () => {
  const scan = (file: string): string => readFileSync(join(__dirname, "..", file), "utf8");

  /* UX16 A2: the sheet's card pin died with the sheet; the Library's own
   * card (§111.5) carries the family's shape alone now. */
  it("the Library's action card: the write actions inside the read-only guard, Copy outside", () => {
    const home = scan("ui/LibraryHome.tsx");
    const copyAt = home.indexOf("t.quick.actionCopy");
    // The LAST read-only guard in the file is the action card's own (the
    // + menu and the header affordances carry earlier ones).
    const guardAt = home.lastIndexOf("model.readOnly ? null : (");
    const deleteAt = home.indexOf("t.quick.actionDelete");
    expect(copyAt).toBeGreaterThan(-1);
    expect(guardAt).toBeGreaterThan(copyAt);
    expect(deleteAt).toBeGreaterThan(guardAt);
    expect(home).toContain("t.quick.actionDelete");
  });

  it("the dead §88 strings are retired — nothing references the removed share labels", () => {
    const strings = scan("strings.ts");
    expect(strings).not.toContain("shareItem:");
    expect(strings).not.toContain("shareGroup:");
    expect(strings).not.toContain("Share this item");
    expect(strings).not.toContain("Share this group");
    // The live share surface keeps its own strings (the OS-sheet title).
    expect(strings).toContain("shareSheetTitleItem:");
    expect(strings).toContain("shareSheetTitleGroup:");
  });
});

/* ── §59 (Phase 2.5): the previews honor the per-item visibility levels ── */

describe("§59 rowPreview — the three levels (desktop derive.ts rowPreview)", () => {
  /* A dedicated world: a masked secret (today's rule), a masked non-secret
     (nothing — no lying dots), a partial NON-secret (the gated hint
     regardless of the flag — the owner asked to see part of it), and a
     full item (the value itself, the one envelope exception). */
  function visibilityVaultJson(): string {
    const item = (id: string, name: string, extra: Record<string, unknown> = {}) => ({
      id,
      name,
      key: "",
      value: `value-${id}`,
      note: "",
      categoryId: null,
      tags: [],
      isSecret: false,
      pinned: false,
      useCount: 0,
      lastUsedAt: null,
      createdAt: "2026-11-01T10:00:00Z",
      updatedAt: "2026-11-01T10:00:00Z",
      deletedAt: null,
      ...extra,
    });
    return JSON.stringify(
      {
        schemaVersion: 1,
        appVersion: "0.14.0",
        encryption: { enabled: false },
        settings: { shortcut: "", startWithWindows: false, solidMode: false, glassIntensity: 0, showLast4: true, managerBounds: null },
        categories: [],
        items: [
          /* §139 A4: the masked fixtures SPELL the level — an absent key
           * reads FULL now (the flip's own pin is the absent test below);
           * masking is the explicit choice. */
          item("m1", "Masked secret", { isSecret: true, visibility: "masked", value: "0123456789abXYZW" }),
          item("m2", "Masked plain", { isSecret: false, visibility: "masked", value: "plain-value-1234567890" }),
          item("p1", "Partial plain", { isSecret: false, visibility: "partial", value: "value-partial-item01" }),
          item("f1", "Full token", { isSecret: true, visibility: "full", value: "show-me-in-the-open-1" }),
          // §139 A4: the ABSENT key — the flip reads it FULL (the default).
          item("a1", "Absent default", { isSecret: true, value: "the-absent-reads-full-77" }),
        ],
        groups: [],
      },
      null,
      2,
    );
  }

  const opened = New("/mem59", "0.14.0", memPort());
  if (!opened.ok) throw new Error("store open failed");
  const applied = ImportBackup(opened.store, "replace", visibilityVaultJson());
  if (!applied.ok) throw new Error(applied.error);
  const m = buildLibraryModel(new Service(opened.store).GetState());
  const previewOf = (name: string): string => buildQuickRows(m, "").find((r) => r.name === name)?.preview ?? "";

  it("masked keeps today's rule: the secret shows dots + the gated hint, the non-secret nothing", () => {
    expect(previewOf("Masked secret")).toBe("••••••••XYZW");
    expect(previewOf("Masked plain")).toBe(""); // no lying dots
  });

  it("partial shows the masked dots + the gated hint regardless of the secret flag", () => {
    // "value-partial-item01" is 19 units → the hint crosses ("em01").
    expect(previewOf("Partial plain")).toBe("••••••••em01");
  });

  it("full shows the value itself — the one §5.2 envelope exception", () => {
    expect(previewOf("Full token")).toBe("show-me-in-the-open-1");
  });

  it("§139 A4 the flip: an ABSENT visibility item's preview is its value — 'by default nothing is secret'", () => {
    expect(previewOf("Absent default")).toBe("the-absent-reads-full-77");
  });

  it("a full item still carries NO field values — the fields' names ride, values never (§59)", () => {
    // Belt and braces at the sheet level: no QuickRow ever gained a value
    // property; the preview STRING is the only carrier (full items only).
    for (const row of buildQuickRows(m, "") as QuickRow[]) {
      expect((row as QuickRow & { value?: string }).value).toBeUndefined();
    }
  });
});
