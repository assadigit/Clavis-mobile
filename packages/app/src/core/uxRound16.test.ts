/**
 * UX Round 16's phone pins (§171, DECISIONS; the spec
 * docs/specs/2026-12-27-owner-round-ux16.md is the contract). The node-pure
 * + source-scan discipline (the elevenAsks/uxRound14 precedent): the
 * React-state surfaces are pinned by source scan, the core verbs by direct
 * assertion over a REAL store on an in-memory port.
 *
 * This suite grows ask by ask (the A-numbers mark the describes):
 *   A3 — the Clear verb (the store verb, the dispatch, the confirm-first
 *        wiring, the en+fa keys).
 */

import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ImportBackup, New, Service, type PersistPort } from "@clavis/core";

const src = (rel: string): string => readFileSync(join(__dirname, rel), "utf8");

/* ── the in-memory port (the quickSheet.test.ts fixture, verbatim shape) ── */
function memPort(): { port: PersistPort; files: Map<string, Uint8Array> } {
  const files = new Map<string, Uint8Array>();
  let seq = 0;
  return {
    files,
    port: {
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
    },
  };
}

/** The A3 world: used items + a used group (some pinned, some counted),
 *  plus one never-used item — the clear's honest scope test. */
function recentVaultJson(): string {
  const item = (id: string, extra: Record<string, unknown> = {}) => ({
    id,
    name: `name-${id}`,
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
  return JSON.stringify({
    schemaVersion: 1,
    appVersion: "0.45.0",
    encryption: { enabled: false },
    settings: { shortcut: "", startWithWindows: false, solidMode: false, glassIntensity: 0, showLast4: true, managerBounds: null },
    categories: [],
    items: [
      item("used-plain", { lastUsedAt: "2026-12-20T09:00:00Z", useCount: 3 }),
      item("used-pinned", { lastUsedAt: "2026-12-19T09:00:00Z", useCount: 5, pinned: true }),
      item("never-used"),
    ],
    groups: [
      {
        id: "grp-used",
        name: "grp",
        categoryId: null,
        tags: [],
        itemIds: [],
        mode: "",
        isSecret: false,
        pinned: false,
        useCount: 2,
        lastUsedAt: "2026-12-18T09:00:00Z",
        createdAt: "2026-11-01T10:00:00Z",
        updatedAt: "2026-11-01T10:00:00Z",
        deletedAt: null,
      },
    ],
  });
}

describe("UX16 A3 — the Clear verb (the store + the dispatch)", () => {
  it("ClearRecent nulls every live lastUsedAt — items AND groups — in one write", () => {
    const { port } = memPort();
    const opened = New("/d", "vault", port);
    expect(opened.ok).toBe(true);
    if (!opened.ok) throw new Error(opened.error);
    ImportBackup(opened.store, "replace", recentVaultJson());
    const r = opened.store.ClearRecent();
    expect(r.ok).toBe(true);
    const data = opened.store.State().data;
    for (const it of data.items) {
      expect(it.lastUsedAt, `item ${it.id}`).toBeNull();
    }
    for (const g of data.groups) {
      expect(g.lastUsedAt, `group ${g.id}`).toBeNull();
    }
  });

  it("useCount and pinned are NOT this verb's business (favorites and the ranking stay)", () => {
    const { port } = memPort();
    const opened = New("/d", "vault", port);
    if (!opened.ok) throw new Error(opened.error);
    ImportBackup(opened.store, "replace", recentVaultJson());
    opened.store.ClearRecent();
    const data = opened.store.State().data;
    const pinned = data.items.find((i) => i.id === "used-pinned");
    expect(pinned?.pinned).toBe(true);
    expect(pinned?.useCount).toBe(5);
    expect(data.items.find((i) => i.id === "used-plain")?.useCount).toBe(3);
    expect(data.groups.find((g) => g.id === "grp-used")?.useCount).toBe(2);
  });

  it("the clear round-trips: relaunch over the same port stays empty (a real vault write)", () => {
    const { port, files } = memPort();
    const opened = New("/d", "vault", port);
    if (!opened.ok) throw new Error(opened.error);
    ImportBackup(opened.store, "replace", recentVaultJson());
    opened.store.ClearRecent();
    // a second Store over the SAME files (the relaunch): the cleared state
    // is what the next boot reads.
    const reopened = New("/d", "vault", {
      read: (p: string) => {
        const b = files.get(p);
        if (b === undefined) throw new Error(`no such file: ${p}`);
        return b;
      },
      write: () => undefined,
      rename: () => undefined,
      remove: () => undefined,
      listBackups: () => [],
      tmpPath: (b: string) => `${b}.tmp`,
    });
    if (!reopened.ok) throw new Error(reopened.error);
    for (const it of reopened.store.State().data.items) {
      expect(it.lastUsedAt, `item ${it.id}`).toBeNull();
    }
  });

  it("the service dispatch speaks clearRecent (the Recent tab's verb)", () => {
    const { port } = memPort();
    const opened = New("/d", "vault", port);
    if (!opened.ok) throw new Error(opened.error);
    ImportBackup(opened.store, "replace", recentVaultJson());
    const service = new Service(opened.store, { clipboard: { write: () => true, clear: () => undefined } });
    const r = service.Dispatch("clearRecent", "{}");
    expect(r["ok"]).toBe(true);
    for (const it of opened.store.State().data.items) {
      expect(it.lastUsedAt).toBeNull();
    }
  });
});

describe("UX16 A3 — the wiring (the source scans)", () => {
  it("the Clear button is confirm-first: the press only opens the dialog; the verb rides the dialog's confirm side alone", () => {
    const view = src("../ui/RecentView.tsx");
    expect(view).toContain("onPress={() => setClearOpen(true)}");
    expect(view).toContain("onConfirm={handleClearRecent}");
    expect(view).toContain("onCancel={() => setClearOpen(false)}");
    // the press body itself carries NO dispatch — the verb lives in the
    // handler the dialog's confirm side calls, and only there.
    const press = view.slice(view.indexOf("onPress={() => setClearOpen(true)}"));
    const pressBlock = press.slice(0, press.indexOf("</View>"));
    expect(pressBlock.includes("dispatch(")).toBe(false);
    // the handler clears the dialog BEFORE the verb (the dialog cannot
    // linger over a cleared list).
    const hStart = view.indexOf("const handleClearRecent");
    const handler = view.slice(hStart, view.indexOf("return (", hStart));
    expect(handler.indexOf("setClearOpen(false)")).toBeGreaterThan(-1);
    expect(handler.indexOf('dispatch("clearRecent", {})')).toBeGreaterThan(
      handler.indexOf("setClearOpen(false)"),
    );
  });

  it("the button never offers on an empty list (or a read-only vault)", () => {
    const view = src("../ui/RecentView.tsx");
    expect(view).toContain("sections.length > 0 && !model.readOnly ?");
  });

  it("the strings exist en+fa (the seam walk)", () => {
    expect(src("../strings.ts")).toContain('clear: "Clear"');
    expect(src("../strings.ts")).toContain('clearTitle: "Clear the list of recently used items?"');
    expect(src("../strings-fa.ts")).toContain('clear: "پاک‌کردن"');
    expect(src("../strings-fa.ts")).toContain("clearTitle:");
    expect(src("../strings-fa.ts")).toContain("clearBody:");
  });
});
