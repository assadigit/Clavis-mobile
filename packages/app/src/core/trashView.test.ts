/**
 * §112 suite — the Trash view (Roadmap Phase 2 session 1; DECISIONS §110–§112).
 * Three halves, node-pure under the D36 discipline (no React Native
 * imports — the view is source-scanned where wiring must be pinned):
 *
 * 1. MODEL — buildLibraryModel().trashRows: the soft-deleted entries only
 *    (items AND groups), most-recently-deleted first, and no value ever
 *    crossing (T3 — the row is name/kind/date, nothing to leak).
 * 2. DISPATCH (the real core, the §85 fixture pattern — a real store over
 *    an in-memory port, a real ImportBackup, a real Service): deleteEntry
 *    lands a live entry in trashRows; restoreEntry brings it back LIVE and
 *    out of the trash list; purgeEntry removes it everywhere — and a later
 *    restore is refused (gone stays gone, the tombstone's letter);
 *    emptyTrash clears the list without touching the live world. The exact
 *    four actions the view and the shell wire.
 * 3. WIRING (source scan, the §89/§100 pattern): the view dispatches the
 *    three trash actions and shows §8.2's exact toasts; the trash list
 *    wires the §89 measured top-pin; the tab shell carries the bar (four
 *    tabs), the §99 key affordance, the hoisted sheets, and the tab-shaped
 *    back rule.
 *
 * (The fixture's deletedAt dates are far-future on purpose: the store's
 * 30-day purge runs at load, and a 2026-dated fixture would be eaten once
 * the real clock passes it — the §85 suite's latent bomb, defused in the
 * same session.)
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
import { buildLibraryModel, type TrashRow } from "./libraryModel";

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
 * The trash's world, in the desktop's own JSON shape: one live item, one
 * live group, and three trashed entries — an item (earliest), a group
 * (middle), and a secret item (freshest) — the sort must surface the
 * freshest deletion first.
 */
function trashVaultJson(): string {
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
      appVersion: "1.16.0",
      encryption: { enabled: false },
      settings: { shortcut: "", startWithWindows: false, solidMode: false, glassIntensity: 0, showLast4: true, managerBounds: null },
      categories: [],
      items: [
        item("live-item", "Live item"),
        item("t-item1", "Trashed first", { deletedAt: "2999-01-01T09:00:00Z" }),
        item("t-item2", "Trashed last", { deletedAt: "2999-01-03T12:00:00Z", isSecret: true }),
      ],
      groups: [
        {
          id: "live-group",
          name: "Live group",
          categoryId: null,
          tags: [],
          itemIds: ["live-item"],
          pinned: false,
          useCount: 0,
          lastUsedAt: null,
          createdAt: "2026-11-01T10:00:00Z",
          updatedAt: "2026-11-01T10:00:00Z",
          deletedAt: null,
        },
        {
          id: "t-group",
          name: "Trashed group",
          categoryId: null,
          tags: [],
          itemIds: [],
          pinned: false,
          useCount: 0,
          lastUsedAt: null,
          createdAt: "2026-11-01T10:00:00Z",
          updatedAt: "2026-11-01T10:00:00Z",
          deletedAt: "2999-01-02T08:00:00Z",
        },
      ],
    },
    null,
    2,
  );
}

/** The trash's world, opened exactly like the app opens it. */
function trashState(): StateEnvelope {
  const opened = New("/mem", "0.12.0", memPort());
  if (!opened.ok) throw new Error("store open failed");
  const applied = ImportBackup(opened.store, "replace", trashVaultJson());
  if (!applied.ok) throw new Error(applied.error);
  return new Service(opened.store).GetState();
}

describe("§112 trashRows — the derivation", () => {
  const model = buildLibraryModel(trashState());

  it("lists the soft-deleted entries only — items AND groups, live entries absent", () => {
    const ids = model.trashRows.map((r) => r.id);
    expect(ids).toContain("t-item1");
    expect(ids).toContain("t-item2");
    expect(ids).toContain("t-group");
    expect(ids).not.toContain("live-item");
    expect(ids).not.toContain("live-group");
    expect(model.trashRows).toHaveLength(3);
    expect(model.trashCount).toBe(3);
  });

  it("sorts most-recently-deleted first (the freshest trash on top)", () => {
    expect(model.trashRows.map((r) => r.id)).toEqual(["t-item2", "t-group", "t-item1"]);
  });

  it("carries kind/name/icon/isSecret/deletedAt — and never a value (T3)", () => {
    const secret = model.trashRows.find((r) => r.id === "t-item2")!;
    expect(secret.kind).toBe("item");
    expect(secret.isSecret).toBe(true);
    expect(secret.deletedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    const group = model.trashRows.find((r) => r.id === "t-group")!;
    expect(group.kind).toBe("group");
    for (const row of model.trashRows) {
      expect((row as TrashRow & { value?: string }).value).toBeUndefined();
      expect((row as TrashRow & { valueLast4?: string }).valueLast4).toBeUndefined();
    }
  });
});

describe("§112 the trash lifecycle through the real service (the view's dispatches)", () => {
  function open() {
    const opened = New("/mem", "0.12.0", memPort());
    if (!opened.ok) throw new Error("store open failed");
    const applied = ImportBackup(opened.store, "replace", trashVaultJson());
    if (!applied.ok) throw new Error(applied.error);
    const service = new Service(opened.store);
    const dispatch = (action: string, payload: Record<string, unknown>) =>
      service.Dispatch(action, JSON.stringify(payload));
    return { dispatch };
  }

  it("deleteEntry (the Library's soft delete) lands the entry in trashRows", () => {
    const { dispatch } = open();
    const r = dispatch("deleteEntry", { kind: "item", id: "live-item" });
    expect(r["ok"]).toBe(true);
    const model = buildLibraryModel(r["state"] as StateEnvelope);
    expect(model.trashRows.map((row) => row.id)).toContain("live-item");
    expect(model.rows.map((row) => row.id)).not.toContain("live-item");
  });

  it("restoreEntry brings a trashed item back live and out of the trash list", () => {
    const { dispatch } = open();
    const r = dispatch("restoreEntry", { kind: "item", id: "t-item2" });
    expect(r["ok"]).toBe(true);
    const model = buildLibraryModel(r["state"] as StateEnvelope);
    expect(model.trashRows.map((row) => row.id)).not.toContain("t-item2");
    expect(model.rows.map((row) => row.id)).toContain("t-item2");
  });

  it("purgeEntry removes the entry everywhere — and a later restore is refused (gone stays gone)", () => {
    const { dispatch } = open();
    const purged = dispatch("purgeEntry", { kind: "item", id: "t-item1" });
    expect(purged["ok"]).toBe(true);
    const model = buildLibraryModel(purged["state"] as StateEnvelope);
    expect(model.trashRows.map((row) => row.id)).not.toContain("t-item1");
    expect(model.rows.map((row) => row.id)).not.toContain("t-item1");
    const again = dispatch("restoreEntry", { kind: "item", id: "t-item1" });
    expect(again["ok"]).toBe(false); // the tombstone's letter: final
  });

  it("emptyTrash clears every soft-deleted entry without touching the live world", () => {
    const { dispatch } = open();
    const r = dispatch("emptyTrash", {});
    expect(r["ok"]).toBe(true);
    const model = buildLibraryModel(r["state"] as StateEnvelope);
    expect(model.trashRows).toEqual([]);
    expect(model.trashCount).toBe(0);
    expect(model.rows.map((row) => row.id)).toContain("live-item");
    expect(model.rows.map((row) => row.id)).toContain("live-group");
  });
});

describe("§112 the wiring scan (D36 source discipline)", () => {
  const src = (rel: string): string => readFileSync(join(__dirname, rel), "utf8");

  it("TrashView dispatches the three actions and shows §8.2's exact toasts", () => {
    const view = src("../ui/TrashView.tsx");
    expect(view).toContain('run("restoreEntry"');
    expect(view).toContain('run("purgeEntry"');
    expect(view).toContain('run("emptyTrash"');
    expect(view).toContain("t.strings.trash.restored");
    expect(view).toContain("t.strings.trash.purged");
    expect(view).toContain("t.strings.trash.emptied");
  });

  it("the trash list wires the §89 measured top-pin (both halves, same element)", () => {
    const view = src("../ui/TrashView.tsx");
    expect(view).toContain("onLayout={top.onLayout}");
    expect(view).toContain("top.contentContainerStyle");
  });

  /* UX16 A2 (§171) rework: the §99 key affordance + the QuickSheet
   * retired (the owner's "totally redundant"); the bar carries its FIVE
   * tabs (Home / Favorites / Shared / Settings / Recent) — the reworked
   * pin keeps the bar's shape honest. */
  it("the tab shell carries the bar (FOUR tabs in the owner's order — Home · Recent · Favorites · Settings; §180 ask 8 re-aim — NO key affordance) and the hoisted surfaces", () => {
    const shell = src("../ui/TabShell.tsx");
    expect(shell).not.toContain("<QuickSheet");
    expect(shell).not.toContain("t.quick.summon");
    expect(shell).not.toContain("onSummonQuick");
    expect(shell).toContain("<EditorSheet");
    expect(shell).toContain("<TrashView");
    expect(shell).toContain("<SharedView"); // the retired tab's new home: the Settings sub-view
    expect(shell).toContain("t.tabs.home");
    expect(shell).toContain("t.tabs.favorites");
    expect(shell).toContain("t.tabs.settings");
    expect(shell).toContain("t.tabs.recent");
    /* §180 ask 8: the Shared tab left the bar — its label is no longer a
     * bar label (the Settings row speaks t.settingsContent.sharedPageRow). */
    expect(shell).not.toContain("label={t.sharedTabs.shared}");
    /* the owner's order, pinned by position: Home < Recent < Favorites < Settings. */
    const home = shell.indexOf("label={t.tabs.home}");
    const recent = shell.indexOf("label={t.tabs.recent}");
    const favorites = shell.indexOf("label={t.tabs.favorites}");
    const settings = shell.indexOf("label={t.tabs.settings}");
    expect(home).toBeGreaterThan(-1);
    expect(home).toBeLessThan(recent);
    expect(recent).toBeLessThan(favorites);
    expect(favorites).toBeLessThan(settings);
  });

  it("§180 ask 4: the Shared-credentials module switch — a persisted per-device pref, the Settings section, the sub-view gate, the item surfaces behind the flag", () => {
    const pref = src("../core/sharedModulePref.ts");
    expect(pref).toContain('const ITEM = "clavis.mobile.sharedModule";');
    expect(pref).toContain('export const DEFAULT_SHARED_MODULE: SharedModulePref = "on";');
    const app = src("../App.tsx");
    expect(app).toContain("void loadSharedModule().then(setSharedModulePref);");
    expect(app).toContain("<SharedModuleProvider on={sharedModuleOn(sharedModulePref)}>");
    expect(app).toContain("onSharedModuleChange={handleSharedModuleChange}");
    const shell = src("../ui/TabShell.tsx");
    expect(shell).toContain("{sharedOpen && sharedModule ? (");
    expect(shell).toContain('restored?.tab === "shared" ? "home"'); // the snapshot fallback
    const settings = src("../ui/SettingsScreen.tsx");
    expect(settings).toContain("t.settingsContent.sharedModuleTitle");
    expect(settings).toContain("onPress={onOpenShared}");
    const detail = src("../ui/EntryDetail.tsx");
    expect(detail).toContain("const isShared = sharedOn && sharedGroups.length >= 2;");
    expect(detail).toContain("{row.shared && sharedOn ? <MetaChip label={t.strings.shared.tab} /> : null}");
  });

  it("back returns to Home from the other tabs, and to Settings from its trash sub-view (§3.2, tab-shaped)", () => {
    const shell = src("../ui/TabShell.tsx");
    expect(shell).toContain("hardwareBackPress");
    expect(shell).toContain('setActiveTab("home")');
    expect(shell).toContain("setTrashOpen(false)");
  });
});
