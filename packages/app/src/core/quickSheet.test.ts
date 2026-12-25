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
 * 2. WIRING (source scan, the §89/§100 pattern) — the marks exist at the
 *    right seams (quick-sheet-open on the open reset, quick-first-frame
 *    layered on the list's §89 onLayout), the success haptic is called in
 *    the copy-success path (the roadmap's "haptic call verified"), the
 *    summon button renders in the Library header, the Diagnostics card
 *    carries the sheet rows, and the sheet never calls getValue (full
 *    values appear only in editors — 5.4-D1's letter).
 */

import { readFileSync } from "node:fs";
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

describe("§16 the wiring scan (D36 source discipline)", () => {
  const src = (rel: string): string => readFileSync(join(__dirname, rel), "utf8");

  it("QuickSheet marks quick-sheet-open on the open reset", () => {
    const sheet = src("../ui/QuickSheet.tsx");
    expect(sheet).toContain('perfMark("quick-sheet-open")');
  });

  it("QuickSheet marks quick-first-frame on the list's onLayout (the §100 layering)", () => {
    const sheet = src("../ui/QuickSheet.tsx");
    expect(sheet).toContain('perfMark("quick-first-frame")');
    // The mark rides the §89 top-pin's own onLayout (the LibraryHome
    // list-interactive pattern — the §89 guard pins the wiring itself).
    const seam = sheet.indexOf("perfMark(\"quick-first-frame\")");
    const onLayout = sheet.indexOf("top.onLayout(event);");
    expect(onLayout).toBeGreaterThan(-1);
    expect(seam).toBeGreaterThan(onLayout);
    expect(sheet.indexOf("top.contentContainerStyle")).toBeGreaterThan(-1);
  });

  it("the success haptic fires in the copy-success path (the roadmap's 'haptic call verified')", () => {
    const sheet = src("../ui/QuickSheet.tsx");
    const guard = sheet.indexOf("if (!outcome.ok)");
    const haptic = sheet.indexOf("hapticSuccess();");
    expect(guard).toBeGreaterThan(-1);
    expect(haptic).toBeGreaterThan(guard);
  });

  it("the sheet never fetches a full value (5.4-D1: full values appear only in editors)", () => {
    const sheet = src("../ui/QuickSheet.tsx");
    // The three on-demand reads are DISPATCHES — the redacted model is the
    // sheet's only source (T3); a value read from here would break 5.4-D1's
    // letter and §0.5's envelope.
    expect(sheet).not.toContain('dispatch("getValue"');
    expect(sheet).not.toContain('dispatch("getGroupDocument"');
    expect(sheet).not.toContain('dispatch("getGroupCopyText"');
  });

  it("the summon buttons render — the Library header's (§103.8) and the tab bar's (§99/§112); the sheet mounts at the tab shell", () => {
    const home = src("../ui/LibraryHome.tsx");
    expect(home).toContain("accessibilityLabel={t.quick.summon}");
    expect(home).toContain("setQuickOpen(true)");
    // §112: the sheet + its state hoisted to the tab shell (any tab can
    // summon); the header button stays and sets the shell's state.
    const shell = src("../ui/TabShell.tsx");
    expect(shell).toContain("<QuickSheet");
    expect(shell).toContain("accessibilityLabel={t.quick.summon}");
    expect(shell).toContain("setQuickOpen(true)");
  });

  it("the Diagnostics card carries the sheet rows (§100 — the owner reads the budget)", () => {
    const settings = src("../ui/SettingsScreen.tsx");
    expect(settings).toContain('name: "quick-sheet-open"');
    expect(settings).toContain('name: "quick-first-frame"');
  });
});

/* ── §114: the ledger decisions (the read-only action card; the dead §88 strings) ── */

describe("§114 the read-only action card + the dead-strings tidy (the ledger decisions)", () => {
  const scan = (file: string): string => readFileSync(join(__dirname, "..", file), "utf8");

  it("the sheet's card: Pin/Edit/Delete hide in read-only vaults; Copy (a read) stays", () => {
    const sheet = scan("ui/QuickSheet.tsx");
    // The card's opening: a read-only FOLDER never opens it (its only
    // action is the pin write — the card would be empty).
    expect(sheet).toContain("!(model.readOnly && actionRow.kind === \"category\")");
    // The write rows ride inside the read-only guard, after Copy.
    const copyAt = sheet.indexOf("t.quick.actionCopy");
    const guardAt = sheet.indexOf("model.readOnly ? null : (");
    const deleteAt = sheet.indexOf("t.quick.actionDelete");
    expect(copyAt).toBeGreaterThan(-1);
    expect(guardAt).toBeGreaterThan(copyAt);
    expect(deleteAt).toBeGreaterThan(guardAt);
  });

  it("the Library's card mirrors the sheet's: the write actions inside the guard, Copy outside", () => {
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
