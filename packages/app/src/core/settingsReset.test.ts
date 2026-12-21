/**
 * §114 suite — the Start-from-scratch reset (Roadmap Phase 2 session 3: the
 * desktop D§47 reset card, mobile-shaped). Node-pure under the D36
 * discipline (no React Native imports — the screen is source-scanned where
 * wiring must be pinned), the settingsData.test.ts pattern:
 *
 * 1. DISPATCH (the real core, the §85 fixture pattern — a real store over
 *    an in-memory port, a real Service): resetAllData keepSettings over a
 *    LIVE vault — the world empties (items, groups, the Trash), every
 *    automatic backup is gone (erased FIRST per D§47), and the vault-carried
 *    setting rides the flag exactly (kept when true; the first-run default
 *    when false — the checklist's item 5); a read-only vault (a
 *    newer-version file) refuses with the core's verbatim sentence and the
 *    world survives untouched.
 * 2. WIRING (source scan): the Settings section (the §8.2 title, the
 *    danger button, the confirmation with the §8.2 warning + the three
 *    bullets + the settings switch), the dispatch payload, the read-only
 *    hide, the section order (Backups → Start from scratch → About), and
 *    the small centered ConfirmDialog (scrim + system back = Cancel).
 *
 * (Fixture dates are far-future-safe by construction: nothing here relies
 * on the 30-day trash purge — the entries are all live.)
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

/** One vault item in the desktop's own JSON shape. */
function itemJson(id: string, name: string): Record<string, unknown> {
  return {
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
  };
}

/** One vault group in the desktop's own JSON shape. */
function groupJson(id: string, name: string, itemIds: string[]): Record<string, unknown> {
  return {
    id,
    name,
    categoryId: null,
    tags: [],
    itemIds,
    pinned: false,
    useCount: 0,
    lastUsedAt: null,
    createdAt: "2026-11-01T10:00:00Z",
    updatedAt: "2026-11-01T10:00:00Z",
    deletedAt: null,
  };
}

function vaultJson(
  items: Record<string, unknown>[],
  groups: Record<string, unknown>[],
  extra: Record<string, unknown> = {},
): string {
  return JSON.stringify(
    {
      schemaVersion: 1,
      appVersion: "1.16.0",
      encryption: { enabled: false },
      settings: {
        shortcut: "",
        startWithWindows: false,
        solidMode: false,
        glassIntensity: 0,
        showLast4: true,
        managerBounds: null,
      },
      categories: [],
      items,
      groups,
      ...extra,
    },
    null,
    2,
  );
}

/** The LIVE phone vault: two items + a group + a member link. */
function liveVaultJson(): string {
  return vaultJson(
    [itemJson("mine", "Phone-only item"), itemJson("keep", "Kept item")],
    [groupJson("g-live", "Live group", ["keep"])],
  );
}

/** The live world, opened exactly like the app opens it. open() takes its
 * own pre-import backup of the starter, and the setup REPLACE import takes
 * another — the reset must erase BOTH (D§47: every automatic backup). */
function open() {
  const opened = New("/mem", "0.13.0", memPort());
  if (!opened.ok) throw new Error("store open failed");
  const applied = ImportBackup(opened.store, "replace", liveVaultJson());
  if (!applied.ok) throw new Error(applied.error);
  const service = new Service(opened.store);
  const dispatch = (action: string, payload: Record<string, unknown>) =>
    service.Dispatch(action, JSON.stringify(payload));
  const state = (): StateEnvelope => service.GetState();
  return { store: opened.store, dispatch, state };
}

/* ── 1. the reset, through the real service ─────────────────────────────── */

describe("§114 resetAllData over a live vault (the checklist's item 5)", () => {
  it("empties the world: items, groups, the Trash — and every automatic backup", () => {
    const { dispatch, state } = open();
    // The live vault has two rows and one setup snapshot; a second import
    // lands a second backup — the reset must erase EVERY one (D§47).
    const seeded = buildLibraryModel(state());
    if (seeded.rows.length < 3) throw new Error("fixture: the live vault must have rows");
    if (seeded.backups.length < 1) throw new Error("fixture: the setup must leave a backup");
    expect(dispatch("importBackup", { mode: "replace", json: liveVaultJson() })["ok"]).toBe(true);
    const before = buildLibraryModel(state());
    expect(before.backups.length).toBeGreaterThanOrEqual(2);

    const r = dispatch("resetAllData", { keepSettings: true });
    expect(r["ok"]).toBe(true);
    const model = buildLibraryModel(r["state"] as StateEnvelope);
    expect(model.rows.length).toBe(0); // every item, group — gone
    expect(model.backups.length).toBe(0); // erased FIRST (D§47)
    expect(model.trashCount).toBe(0); // nothing left to resurrect
    expect(model.categories.length).toBe(0); // §137 the clean slate — no first-run folders
  });

  it("keeps the vault-carried setting when keepSettings is true", () => {
    const { dispatch } = open();
    // Turn Show-last-4 OFF first, so the flag has a visible job.
    expect(dispatch("updateSettings", { patch: { showLast4: false } })["ok"]).toBe(true);
    const r = dispatch("resetAllData", { keepSettings: true });
    expect(r["ok"]).toBe(true);
    const model = buildLibraryModel(r["state"] as StateEnvelope);
    expect(model.showLast4).toBe(false); // kept — the checklist's item 5
  });

  it("restores the first-run default when keepSettings is absent (the literal reset)", () => {
    const { dispatch } = open();
    expect(dispatch("updateSettings", { patch: { showLast4: false } })["ok"]).toBe(true);
    const r = dispatch("resetAllData", {});
    expect(r["ok"]).toBe(true);
    const model = buildLibraryModel(r["state"] as StateEnvelope);
    expect(model.showLast4).toBe(true); // DefaultSettings() — showLast4: true
  });

  it("refuses in a read-only vault with the core's sentence, the world untouched", () => {
    // A newer-version file (schemaVersion 99) opens read-only — the §4.4
    // guard; the reset must refuse like every other write.
    const port = memPort();
    port.write("/mem/clavis-data.json", new TextEncoder().encode(vaultJson([itemJson("mine", "Phone-only item")], [], { schemaVersion: 99 })));
    const opened = New("/mem", "0.13.0", port);
    if (!opened.ok) throw new Error("store open failed");
    const service = new Service(opened.store);
    const dispatch = (action: string, payload: Record<string, unknown>) =>
      service.Dispatch(action, JSON.stringify(payload));

    const r = dispatch("resetAllData", { keepSettings: true });
    expect(r["ok"]).toBe(false);
    expect(r["error"]).toBe(
      "This data was created by a newer version of Clavis. Please update the app.",
    );
    // The refusals leave the world standing.
    const model = buildLibraryModel(service.GetState());
    expect(model.rows.length).toBe(1);
    expect(model.readOnly).toBe(true);
  });
});

/* ── 2. the wiring (source scans) ───────────────────────────────────────── */

function src(file: string): string {
  return readFileSync(join(__dirname, "..", file), "utf8");
}

describe("§114 the Settings wiring (source scan)", () => {
  const ui = src("ui/SettingsScreen.tsx");

  it("the danger section carries the §8.2 title and the desktop-voiced strings", () => {
    expect(ui).toContain('t.strings.settings.reset.title');
    expect(ui).toContain("{t.resetData.description}");
    expect(ui).toContain("{t.resetData.eraseButton}");
    expect(ui).toContain("{t.resetData.modalTitle}");
    expect(ui).toContain("{t.resetData.erasesTitle}");
    expect(ui).toContain("t.resetData.bulletEntries");
    expect(ui).toContain("t.resetData.bulletDeletionMemory");
    expect(ui).toContain("t.resetData.bulletBackups(model.backups.length)");
    expect(ui).toContain("{t.resetData.keepLine}");
    expect(ui).toContain("{t.resetData.alsoResetSettings}");
    expect(ui).toContain("{t.resetData.confirmButton}");
    expect(ui).toContain("show(t.resetData.erasedToast)");
    // §8.2's exact warning sentence, from the pinned strings module.
    expect(ui).toContain("t.strings.settings.reset.confirm");
  });

  it("dispatches the core's resetAllData with keepSettings = NOT also-reset", () => {
    expect(ui).toContain('dispatch("resetAllData", { keepSettings: !alsoResetSettings })');
    // The switch defaults OFF (the settings stay — desktop parity).
    expect(ui).toContain("setAlsoResetSettings(false)");
  });

  it("hides the section in read-only vaults (the write-affordance rule)", () => {
    const resetAt = ui.indexOf("Start from scratch (§114");
    // The LAST read-only guard in the file is the reset section's own
    // (the Data-tools Import row carries an earlier one).
    const guardAt = ui.lastIndexOf("model.readOnly ? null : (");
    const aboutAt = ui.indexOf('title={t.settingsContent.about}');
    const backupsAt = ui.indexOf("t.dataTools.backupsCount(model.backups.length)");
    expect(guardAt).toBeGreaterThan(-1);
    expect(resetAt).toBeGreaterThan(-1);
    // The §114 guard wraps the reset section (after Backups, before About).
    expect(backupsAt).toBeGreaterThan(-1);
    expect(guardAt).toBeGreaterThan(backupsAt);
    expect(aboutAt).toBeGreaterThan(guardAt);
    expect(resetAt).toBeLessThan(guardAt);
  });

  it("the section sits between Backups and About (the desktop's own order)", () => {
    const resetSection = ui.indexOf('title={t.strings.settings.reset.title}');
    const backupsSection = ui.indexOf('t.dataTools.backupsCount(model.backups.length)');
    const aboutSection = ui.indexOf('title={t.settingsContent.about}');
    expect(resetSection).toBeGreaterThan(backupsSection);
    expect(aboutSection).toBeGreaterThan(resetSection);
  });

  it("the confirmation rides the shared ConfirmDialog", () => {
    expect(ui).toContain("<ConfirmDialog");
    expect(ui).toContain("onConfirm={runReset}");
  });
});

describe("§114 the ConfirmDialog itself (source scan)", () => {
  const dialog = src("ui/ConfirmDialog.tsx");

  it("scrim + system back are the cancel side, never the destructive side", () => {
    expect(dialog).toContain("onRequestClose={onCancel}");
    expect(dialog).toContain("className=\"absolute inset-0 bg-scrim dark:bg-scrim-night\"");
    expect(dialog).toContain("onPress={onCancel}");
  });

  it("the confirm button carries the danger fill; the §87 carrier fills the root", () => {
    expect(dialog).toContain("bg-danger");
    expect(dialog).toContain('className={dark ? "dark flex-1" : "flex-1"}');
  });

  it("adds no scroller (the §89 census stays 10)", () => {
    expect(dialog).not.toContain("<ScrollView");
    expect(dialog).not.toContain("<FlatList");
  });
});
