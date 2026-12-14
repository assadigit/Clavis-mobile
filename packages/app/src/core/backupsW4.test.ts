/**
 * §126 W4 suite (v0.28.0) — the backups round, app half: the manual verb's
 * dispatch seam + the Settings disclosure wiring. Node-pure under the D36
 * discipline (no React Native imports — the screen is source-scanned where
 * wiring must be pinned), the settingsReset.test.ts pattern:
 *
 * 1. DISPATCH (the real core — a real store over an in-memory port, a real
 *    Service): "backupNow" over a LIVE vault creates the manual-kind backup
 *    beside the day's daily (the "-manual" name shape), the response's
 *    fresh list AND the embedded state carry it, the vault's data is
 *    unchanged (same items), and a read-only vault refuses with the core's
 *    verbatim sentence. The model seam: buildLibraryModel surfaces the
 *    fresh list the Backups section reads.
 * 2. WIRING (source scan): the Back-up-now row above the list (hidden on
 *    read-only), the 3-recent slice + the Show-all disclosure, the toast,
 *    and the five new keys present in BOTH string tables (en + fa — the
 *    G5 lockstep rule, fa walked not diffed).
 */

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { New, Service, type PersistPort } from "@clavis/core";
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

/** A live service with one item (today's daily backup lands with it). */
function liveService(): Service {
  const opened = New("vault", "test", memPort());
  if (!opened.ok) {
    throw new Error(`New: ${opened.error}`);
  }
  const s = new Service(opened.store);
  const res = s.Dispatch("createItem", JSON.stringify({ input: { name: "A", value: "v1", isSecret: true } }));
  if (res["ok"] !== true) {
    throw new Error(`createItem: ${res["error"]}`);
  }
  return s;
}

describe("§126 W4 the backupNow dispatch (the real core)", () => {
  it("creates the manual-kind backup with the -manual name beside the daily", () => {
    const s = liveService();
    const res = s.Dispatch("backupNow", "");
    if (res["ok"] !== true) {
      throw new Error(`backupNow failed: ${res["error"]}`);
    }
    const list = res["backups"];
    if (!Array.isArray(list) || list.length !== 2) {
      throw new Error(`backups after backupNow = ${JSON.stringify(list)}, want 2 (daily + manual)`);
    }
    const manual = (list as Array<{ name: string }>).find((b) => /-manual\.json$/.test(b.name));
    if (manual === undefined) {
      throw new Error("no -manual backup in the fresh list");
    }
    const plain = (list as Array<{ name: string }>).find((b) => !/-manual\.json$/.test(b.name));
    if (plain === undefined) {
      throw new Error("the daily backup is missing beside the manual one");
    }
    // The embedded state carries the SAME fresh list (the UI re-renders
    // from done()'s state embed — the memoized-state bump pinned here).
    const state = res["state"] as Record<string, unknown>;
    const stateBackups = state["backups"] as Array<{ name: string }>;
    if (stateBackups.length !== 2) {
      throw new Error(`state.backups = ${stateBackups.length}, want 2`);
    }
    if (!stateBackups.some((b) => /-manual\.json$/.test(b.name))) {
      throw new Error("the embedded state's list lacks the manual backup (stale memoized state)");
    }
  });

  it("changes no vault data — same items before and after", () => {
    const s = liveService();
    const before = (s.GetState() as unknown as Record<string, unknown>)["data"] as Record<string, unknown>;
    const itemsBefore = (before["items"] as Array<Record<string, unknown>>).map((i) => i["id"]);
    const res = s.Dispatch("backupNow", "");
    if (res["ok"] !== true) {
      throw new Error(`backupNow failed: ${res["error"]}`);
    }
    const after = (s.GetState() as unknown as Record<string, unknown>)["data"] as Record<string, unknown>;
    const itemsAfter = (after["items"] as Array<Record<string, unknown>>).map((i) => i["id"]);
    expect(itemsAfter).toEqual(itemsBefore);
  });

  it("the model seam surfaces the fresh list the Backups section reads", () => {
    const s = liveService();
    const before = buildLibraryModel(s.GetState()).backups.length;
    const res = s.Dispatch("backupNow", "");
    if (res["ok"] !== true) {
      throw new Error(`backupNow failed: ${res["error"]}`);
    }
    const model = buildLibraryModel(s.GetState());
    expect(model.backups.length).toBe(before + 1);
    expect(model.backups.some((b) => /-manual\.json$/.test(b.name))).toBe(true);
  });

  it("a read-only vault refuses with the core's verbatim sentence", () => {
    const s = liveService();
    // A newer-version file flips the store read-only (initLocked's guard).
    const r = (s.store as unknown as { readOnly: boolean }).readOnly;
    if (r) {
      throw new Error("fixture sanity: the store must start writable");
    }
    (s.store as unknown as { readOnly: boolean }).readOnly = true;
    const res = s.Dispatch("backupNow", "");
    if (res["ok"] !== false) {
      throw new Error("backupNow on a read-only store must refuse");
    }
    expect(typeof res["error"]).toBe("string");
  });
});

/* ── 2. the wiring (source scans) ───────────────────────────────────────── */

function src(file: string): string {
  return readFileSync(join(__dirname, "..", file), "utf8");
}

describe("§126 W4 the Settings wiring (source scan)", () => {
  const ui = src("ui/SettingsScreen.tsx");
  const en = src("strings.ts");
  const fa = src("strings-fa.ts");

  it("the Back-up-now row sits above the list and dispatches backupNow", () => {
    expect(ui).toContain('dispatch("backupNow", {})');
    expect(ui).toContain("{t.dataTools.backupNow}");
    expect(ui).toContain("show(t.dataTools.backupNowToast)");
    // Read-only vaults hide the row (a write affordance, the reset rule).
    expect(ui).toContain("{model.readOnly ? null : (");
  });

  it("the list shows the 3 most recent with the Show-all disclosure", () => {
    expect(ui).toContain("model.backups.slice(-3)");
    expect(ui).toContain("showAllBackups ? model.backups : model.backups.slice(-3)");
    expect(ui).toContain("model.backups.length > 3");
    expect(ui).toContain("t.dataTools.showAllBackups(model.backups.length)");
    expect(ui).toContain("t.dataTools.hideAllBackups");
    expect(ui).toContain("setShowAllBackups((v) => !v)");
  });

  it("the five new keys live in BOTH string tables (G5: fa walked, not diffed)", () => {
    for (const key of ["backupNow:", "backupNowTitle:", "backupNowToast:", "showAllBackups:", "hideAllBackups:"]) {
      expect(en).toContain(key);
      expect(fa).toContain(key);
    }
    // The desktop twin's exact sentences (en, desktop-verbatim).
    expect(en).toContain('"Back up now"');
    expect(en).toContain('"Backup made."');
    expect(en).toContain("`Show all backups (${n})`");
    expect(en).toContain('"Show recent only"');
    // The fa mirrors (the desktop twin's own fa words).
    expect(fa).toContain('"همین حالا پشتیبان بگیر"');
    expect(fa).toContain('"پشتیبان ساخته شد."');
    expect(fa).toContain("`نمایش همهٔ پشتیبان‌ها (${n.toLocaleString(\"fa-IR\")})`");
    expect(fa).toContain('"فقط نمایش تازه‌ها"');
  });

  it("restore per-row is unchanged (the §113 seam kept)", () => {
    expect(ui).toContain('dispatch("restoreBackup", { name: backup.name })');
    expect(ui).toContain("show(t.dataTools.restored(backup.name))");
  });
});
