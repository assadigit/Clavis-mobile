/**
 * §176 P0-1 — the interaction-first write queue, pinned.
 *
 * The owner's v0.46.1 device report: "way way worse than an acceptable
 * level, there is visual/response/interactivity/sweeping between pages
 * LAG" — the audit's F1 root cause was the synchronous whole-vault
 * marshal+seal+write+rename INSIDE every tap handler. The fix splits the
 * persist: the verb's in-memory mutation + the version bump stay
 * synchronous (GetState/stateMap serve the mutation immediately); the
 * disk unit rides a coalescing queue drained after the interaction
 * (scheduler injected by the app; the DEFAULT is synchronous, so every
 * pre-existing behavior is unchanged by construction).
 *
 * Node-pure (D36): the mem port's own shape (perf-bench.mjs's), grown
 * with write counters for the coalescing pins.
 */

import { beforeEach, describe, expect, it, vi } from "vitest";
import { New, Service, type PersistPort } from "../index";
import type { Store } from "../index";

/* ── the counting mem port ─────────────────────────────────── */

function memPort(): PersistPort & {
  writes: Map<string, number>;
  renameCount: () => number;
  failWrites: (on: boolean) => void;
} {
  const files = new Map<string, Uint8Array>();
  /** The real port lists the folder's file names (initLocked's
   *  fresh-file probe rides it — a [] list means "no vault" and New
   *  would stamp a fresh starter over the written one). */
  const list = (dir: string): string[] => {
    const prefix = `${dir}/`;
    const names = new Set<string>();
    for (const key of files.keys()) {
      if (!key.startsWith(prefix)) {
        continue;
      }
      const rest = key.slice(prefix.length);
      const slash = rest.indexOf("/");
      if (slash !== -1) {
        continue; // a subfolder's file (backups/) — not this dir's own
      }
      names.add(rest);
    }
    return [...names].sort();
  };
  const writes = new Map<string, number>();
  let failing = false;
  let renames = 0;
  const port: PersistPort = {
    read: (p) => {
      const b = files.get(p);
      if (!b) {
        throw new Error("missing");
      }
      return b;
    },
    write: (p, bytes) => {
      if (failing) {
        throw new Error("ENOSPC (simulated)");
      }
      writes.set(p, (writes.get(p) ?? 0) + 1);
      files.set(p, bytes);
    },
    rename: (from, to) => {
      if (failing) {
        throw new Error("ENOSPC (simulated)");
      }
      if (to.endsWith("clavis-data.json")) {
        renames++;
      }
      files.set(to, files.get(from)!);
      files.delete(from);
    },
    remove: (p) => {
      files.delete(p);
    },
    listBackups: (dir) => list(dir),
    tmpPath: (base) => `${base}.tmp-${Math.random().toString(36).slice(2)}`,
  };
  return {
    ...port,
    writes,
    renameCount: () => renames,
    failWrites: (on) => {
      failing = on;
    },
  };
}

/* ── helpers ───────────────────────────────────────────────── */

interface Opened {
  store: Store;
  service: Service;
  port: ReturnType<typeof memPort>;
}

function open(): Opened {
  const port = memPort();
  const opened = New("vault", "0.46.1", port);
  if (!opened.ok) {
    throw new Error("open failed");
  }
  return { store: opened.store, service: new Service(opened.store, { clipboard: { write: () => true, clear: () => {} } }), port };
}

function createItem(s: Opened, name: string): void {
  const r = s.service.Dispatch(
    "createItem",
    JSON.stringify({ input: { name, value: `FAKE-${name}`, isSecret: false } }),
  );
  if (r.ok !== true) {
    throw new Error("createItem failed: " + JSON.stringify(r));
  }
}

/** A manual scheduler: tasks are captured, never auto-run. */
function captureScheduler(): { tasks: Array<() => void>; schedule: (fn: () => void) => void; runAll: () => void } {
  const tasks: Array<() => void> = [];
  return {
    tasks,
    schedule: (fn) => tasks.push(fn),
    runAll: () => {
      while (tasks.length > 0) {
        tasks.shift()!();
      }
    },
  };
}

/** Count the writes that belong to the data-file family (tmp + direct). */
function dataWriteCount(p: ReturnType<typeof memPort>): number {
  let n = 0;
  for (const [path, count] of p.writes) {
    if (path.includes("clavis-data.json")) {
      n += count;
    }
  }
  return n;
}

beforeEach(() => {
  vi.restoreAllMocks();
});

/* ── the default: byte-identical v0.46.1 behavior ─────────────── */

describe("§176 deferred writes — the default (no EnableDeferredWrites)", () => {
  it("a verb writes the data file SYNCHRONOUSLY (the file exists at dispatch return)", () => {
    const s = open();
    const base = s.port.renameCount(); // New() already wrote the starter vault
    createItem(s, "alpha");
    expect(s.port.renameCount() - base, "the tmp→data rename ran inside the dispatch").toBe(1);
    const st = s.service.GetState();
    expect(st.data.items).toHaveLength(1);
  });

  it("a write failure propagates to the verb's response (today's contract)", () => {
    const s = open();
    s.port.failWrites(true);
    const r = s.service.Dispatch(
      "createItem",
      JSON.stringify({ input: { name: "beta", value: "FAKE-beta", isSecret: false } }),
    );
    expect(r.ok).toBe(false);
    if (r.ok === false) {
      expect(r.error).toContain("cannot write temp file:");
    }
    // The store stays writable for the next verb (the pre-§176 posture —
    // no retry, no read-only transition, on the synchronous path).
    expect(s.store.ReadOnly()).toBe(false);
  });
});

/* ── deferred mode ──────────────────────────────────────────── */

describe("§176 deferred writes — the interaction-first queue", () => {
  it("the tap returns before the disk work; the scheduler's task lands it", () => {
    const s = open();
    const sched = captureScheduler();
    const base = s.port.renameCount(); // New() already wrote the starter vault
    s.store.EnableDeferredWrites(sched.schedule);
    createItem(s, "gamma");
    // The dispatch returned; the version bumped; the in-memory state sees
    // the mutation — but the disk file has NOT been written yet.
    expect(sched.tasks).toHaveLength(1);
    expect(s.port.renameCount() - base, "no data write before the flush").toBe(0);
    expect(s.service.GetState().data.items).toHaveLength(1);
    // The task runs (the app's idle callback) → the disk lands.
    sched.runAll();
    expect(s.port.renameCount() - base).toBe(1);
    const st = s.service.GetState();
    expect(st.data.items.map((i) => i.name)).toContain("gamma");
  });

  it("coalescing: three rapid mutations land as ONE data write with the LATEST bytes", () => {
    const s = open();
    const base = s.port.renameCount();
    const sched = captureScheduler();
    s.store.EnableDeferredWrites(sched.schedule);
    createItem(s, "one");
    createItem(s, "two");
    createItem(s, "three");
    expect(sched.tasks).toHaveLength(1);
    sched.runAll();
    expect(s.port.renameCount() - base, "one rename — the three saves coalesced").toBe(1);
    const names = s.service.GetState().data.items.map((i) => i.name);
    expect(names).toContain("one");
    expect(names).toContain("two");
    expect(names).toContain("three");
  });

  it("the version bumps synchronously (the model cache + stateMap key see the mutation)", () => {
    const s = open();
    const before = s.store.Version();
    const sched = captureScheduler();
    s.store.EnableDeferredWrites(sched.schedule);
    createItem(s, "delta");
    expect(s.store.Version(), "the version moved at the verb, before the flush").toBeGreaterThan(before);
  });

  it("FlushPendingWrites: the durability seam lands the queue synchronously; a later task run no-ops", () => {
    const s = open();
    const base = s.port.renameCount();
    const sched = captureScheduler();
    s.store.EnableDeferredWrites(sched.schedule);
    createItem(s, "eps");
    createItem(s, "zeta");
    s.store.FlushPendingWrites();
    expect(s.port.renameCount() - base, "the flush landed the data write").toBe(1);
    const writesAtFlush = dataWriteCount(s.port);
    // The scheduled task fires later (the app's idle callback) — the queue
    // is empty, so the invocation is a no-op (no second write).
    sched.runAll();
    expect(dataWriteCount(s.port)).toBe(writesAtFlush);
  });

  it("a double flush failure flips the store read-only with the write's error as the reason", () => {
    const s = open();
    const sched = captureScheduler();
    s.store.EnableDeferredWrites(sched.schedule);
    createItem(s, "eta");
    s.port.failWrites(true);
    sched.runAll(); // two attempts (the retry) then the read-only transition
    expect(s.store.ReadOnly()).toBe(true);
    expect(s.store.State().readOnlyReason).toContain("cannot write temp file:");
    // Further verbs refuse with the read-only message.
    const r = s.service.Dispatch(
      "createItem",
      JSON.stringify({ input: { name: "refused", value: "FAKE-x", isSecret: false } }),
    );
    expect(r.ok).toBe(false);
  });

  it("a transient failure retries once and lands (no read-only transition)", () => {
    const s = open();
    const sched = captureScheduler();
    const base = s.port.renameCount();
    s.store.EnableDeferredWrites(sched.schedule);
    createItem(s, "theta");
    // Fail exactly the first data write attempt, recover after.
    let attempts = 0;
    const realWrite = s.port.write;
    s.port.write = (p: string, bytes: Uint8Array) => {
      attempts++;
      if (attempts === 1) {
        throw new Error("transient (simulated)");
      }
      realWrite(p, bytes);
    };
    sched.runAll();
    expect(s.store.ReadOnly(), "the retry landed the write — not read-only").toBe(false);
    expect(s.port.renameCount() - base).toBe(1);
  });

  it("BackupNow flushes FIRST — the manual backup captures the post-mutation state", () => {
    const s = open();
    const base = s.port.renameCount();
    const sched = captureScheduler();
    s.store.EnableDeferredWrites(sched.schedule);
    createItem(s, "iota");
    // The data write is still queued; BackupNow's backupLocked must flush
    // it so the backup copies the CURRENT state, not the stale disk file.
    const r = s.service.Dispatch("backupNow", "{}");
    expect(r.ok).toBe(true);
    expect(s.port.renameCount() - base, "the backup's own flush landed the pending write").toBe(1);
  });

  it("the round-trip: after the flush, a NEW store over the same port opens the mutated vault (D3)", () => {
    const s = open();
    const sched = captureScheduler();
    s.store.EnableDeferredWrites(sched.schedule);
    createItem(s, "kappa");
    sched.runAll();
    const reopened = New("vault", "0.46.1", s.port);
    expect(reopened.ok).toBe(true);
    if (reopened.ok) {
      expect(reopened.store.State().data.items.map((i) => i.name)).toContain("kappa");
    }
  });

  it("dispose-ordering seam: FlushPendingWrites runs the queue even while a drain is in flight is a no-op (reentrancy)", () => {
    const s = open();
    const base = s.port.renameCount();
    const sched = captureScheduler();
    s.store.EnableDeferredWrites(sched.schedule);
    createItem(s, "lambda");
    s.store.FlushPendingWrites();
    s.store.FlushPendingWrites(); // idempotent — the queue is empty
    expect(s.port.renameCount() - base).toBe(1);
  });
});
