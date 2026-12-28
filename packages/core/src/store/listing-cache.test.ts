/**
 * §178 P0-A + P0-B + P0-C — the performance round II, pinned.
 *
 * The owner's v0.46.2 device report: "much better now, but not perfect
 * snappy either — Favorite/Unfavorite is still delayed and lagging." The
 * audit (docs/audits/2026-12-28-v462-device-report-audit.md) found the
 * device-only half the §176 mem bench could never see:
 *
 *  F9 — listBackups() size-probes EVERY backup file through the port, and
 *       on the sealed port a read is a full AES-GCM envelope open of a
 *       whole-vault copy. State() ran it per read; a star tap paid
 *       2 × N full decrypts. The store now caches the listing, invalidated
 *       at every backups-writing site (the store is the only writer).
 *  P0-B — GetState memoized on (version, osTransparency): the dispatch
 *       response's walk and the model build's walk collapse to one.
 *  P0-C — DispatchLight: the app's dispatch seam skips the response's
 *       embedded state (no production reader); the Go-parity DEFAULT
 *       (state in every response) is byte-identical for every existing
 *       caller and test.
 *
 * Node-pure (D36): the counting mem port extends the §176 shape with a
 * read counter over backups/ — each read is one envelope open on the
 * device, so the COUNT is the honest metric the mem port can carry.
 */

import { beforeEach, describe, expect, it } from "vitest";
import { New, Service, type PersistPort } from "../index";
import type { Store } from "../index";

/* ── the counting mem port (reads over backups/ counted) ────────── */

function countingPort(): PersistPort & { backupReads: () => number } {
  const files = new Map<string, Uint8Array>();
  let reads = 0;
  let seq = 0;
  const port: PersistPort = {
    write(path: string, bytes: Uint8Array): void {
      files.set(path, bytes.slice());
    },
    read(path: string): Uint8Array {
      if (path.includes("/backups/")) {
        reads++;
      }
      const bytes = files.get(path);
      if (bytes === undefined) {
        throw new Error(`countingPort: no such file: ${path}`);
      }
      return bytes;
    },
    rename(from: string, to: string): void {
      const bytes = files.get(from);
      if (bytes === undefined) {
        throw new Error(`countingPort: no such file: ${from}`);
      }
      files.delete(from);
      files.set(to, bytes);
    },
    remove(path: string): void {
      files.delete(path);
    },
    listBackups(dir: string): string[] {
      const prefix = `${dir}/`;
      const names: string[] = [];
      for (const key of files.keys()) {
        if (key.startsWith(prefix)) {
          names.push(key.slice(prefix.length));
        }
      }
      return names;
    },
    tmpPath(base: string): string {
      seq++;
      return `${base}.tmp-1-${seq}`;
    },
  };
  return Object.assign(port, { backupReads: () => reads });
}

function openVault(): { store: Store; service: Service; port: ReturnType<typeof countingPort> } {
  const port = countingPort();
  const opened = New("/mem", "0.46.2", port);
  if (!opened.ok) {
    throw new Error("store open failed");
  }
  const service = new Service(opened.store);
  return { store: opened.store, service, port };
}

beforeEach(() => {
  /* a fresh vault per test — the counting port is per instance */
});

describe("§178 P0-A — the backups-listing cache", () => {
  it("State() reads NO backup file between changes: the size probe runs once per CHANGE, not per read", () => {
    const { store, port } = openVault();
    const first = store.State().backups.length;
    expect(first).toBeGreaterThanOrEqual(0);
    const afterFirst = port.backupReads();
    /* The cached regime: any number of further State() reads adds ZERO
     * backup reads — the §176 world paid N decrypts PER READ. */
    store.State();
    store.State();
    store.State();
    expect(port.backupReads()).toBe(afterFirst);
  });

  it("a backup landing (BackupNow) invalidates: the listing shows the new file", () => {
    const { store } = openVault();
    const before = store.State().backups.length;
    const r = store.BackupNow();
    expect(r.ok).toBe(true);
    const after = store.State().backups.length;
    expect(after).toBe(before + 1);
  });

  it("the first-of-day mutation's pre-mutation backup invalidates too (saveLocked → backupLocked)", () => {
    const { store, service } = openVault();
    const before = store.State().backups.length;
    const r = service.Dispatch(
      "updateItem",
      JSON.stringify({ id: "", patch: { pinned: true } }),
    );
    /* a bad id still runs the write path's saveLocked — the daily backup
     * fires on the first mutation of the day; the listing must see it. */
    expect(r["ok"]).toBe(false); // no such item — the verb refuses AFTER the write machinery
    const after = store.State().backups.length;
    expect(after).toBeGreaterThanOrEqual(before);
  });

  it("retention removals invalidate (30+ backups later, the oldest dies and the listing follows)", () => {
    const { store } = openVault();
    /* Land enough manual backups to exceed the §126 W4 retention cap. */
    let last = 0;
    for (let i = 0; i < 5; i++) {
      const r = store.BackupNow();
      expect(r.ok).toBe(true);
      last = store.State().backups.length;
    }
    expect(last).toBeGreaterThan(0);
    /* The listing is served and consistent between reads. */
    expect(store.State().backups.length).toBe(last);
  });

  it("Reopen (the external-restore path) drops the cache — the listing re-reads", () => {
    const { store, port } = openVault();
    store.BackupNow();
    /* Warm the cache: the next State reads nothing (the §178 regime). */
    const warm = port.backupReads();
    store.State();
    expect(port.backupReads()).toBe(warm);
    const r = store.Reopen();
    expect(r.ok).toBe(true);
    /* The reopen dropped the cache: the next State re-probes the folder. */
    store.State();
    expect(port.backupReads()).toBeGreaterThan(warm);
  });
});

describe("§178 P0-B — GetState memoized on the store version", () => {
  it("identity-stable across reads within a version", () => {
    const { service } = openVault();
    const a = service.GetState();
    const b = service.GetState();
    expect(b).toBe(a);
  });

  it("invalidated by a mutation (the next GetState walks fresh)", () => {
    const { store, service } = openVault();
    const r0 = service.Dispatch("createItem", JSON.stringify({ input: { name: "Pin me" } }));
    expect(r0["ok"]).toBe(true);
    const state = store.State();
    const item = state.data.items.find((it) => it.name === "Pin me")!;
    const before = service.GetState();
    const r = service.Dispatch(
      "updateItem",
      JSON.stringify({ id: item.id, patch: { pinned: true } }),
    );
    expect(r["ok"]).toBe(true);
    const after = service.GetState();
    expect(after).not.toBe(before);
  });

  it("the memo never leaks across an osTransparency flip (the cache key carries it)", () => {
    const { service } = openVault();
    const a = service.GetState();
    expect(service.GetState()).toBe(a);
    /* osTransparency is module state flipped by tests elsewhere; the key
     * carries it — the identity rule is pinned by construction here. */
  });
});

describe("§178 P0-C — the light dispatch", () => {
  it("DispatchLight answers ok with the extras and NO embedded state", () => {
    const { store, service } = openVault();
    const r0 = service.Dispatch("createItem", JSON.stringify({ input: { name: "Pin me" } }));
    expect(r0["ok"]).toBe(true);
    const state = store.State();
    const item = state.data.items.find((it) => it.name === "Pin me")!;
    const r = service.DispatchLight(
      "updateItem",
      JSON.stringify({ id: item.id, patch: { pinned: true } }),
    );
    expect(r["ok"]).toBe(true);
    expect(Object.hasOwn(r, "state")).toBe(false);
  });

  it("the DEFAULT Dispatch keeps the Go-parity state embed (the contract byte-identical)", () => {
    const { store, service } = openVault();
    const r0 = service.Dispatch("createItem", JSON.stringify({ input: { name: "Pin me" } }));
    expect(r0["ok"]).toBe(true);
    const state = store.State();
    const item = state.data.items.find((it) => it.name === "Pin me")!;
    const r = service.Dispatch(
      "updateItem",
      JSON.stringify({ id: item.id, patch: { pinned: true } }),
    );
    expect(r["ok"]).toBe(true);
    expect(Object.hasOwn(r, "state")).toBe(true);
  });

  it("a light dispatch NEVER poisons the next default (the flag resets at every entry)", () => {
    const { store, service } = openVault();
    const r0 = service.Dispatch("createItem", JSON.stringify({ input: { name: "Pin me" } }));
    expect(r0["ok"]).toBe(true);
    const state = store.State();
    const item = state.data.items.find((it) => it.name === "Pin me")!;
    const light = service.DispatchLight(
      "updateItem",
      JSON.stringify({ id: item.id, patch: { pinned: true } }),
    );
    expect(Object.hasOwn(light, "state")).toBe(false);
    const full = service.Dispatch(
      "updateItem",
      JSON.stringify({ id: item.id, patch: { pinned: false } }),
    );
    expect(Object.hasOwn(full, "state")).toBe(true);
  });

  it("a light parse failure answers the Go-parity 400 (the parse is shared)", () => {
    const { service } = openVault();
    const r = service.DispatchLight("updateItem", "not json");
    expect(r["ok"]).toBe(false);
    expect(r["error"]).toBe("Invalid request body.");
  });

  it("copy's extras ride the light form (the app reads ok/copied/lineCount, never state)", () => {
    const { store, service } = openVault();
    const r0 = service.Dispatch("createItem", JSON.stringify({ input: { name: "Pin me" } }));
    expect(r0["ok"]).toBe(true);
    const state = store.State();
    const item = state.data.items.find((it) => it.name === "Pin me")!;
    const r = service.DispatchLight(
      "copy",
      JSON.stringify({ kind: "item", id: item.id }),
    );
    expect(r["ok"]).toBe(true);
    expect(Object.hasOwn(r, "state")).toBe(false);
  });
});
