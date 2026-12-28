/**
 * The v0.46.0 device report's performance benchmark — the owner's ask 2
 * ("everything has delay... did we do something fundamentally wrong?").
 *
 * Measures the REAL costs of the paths the report names, on synthetic vaults
 * of graded sizes, using the app's own production code (the store, the
 * service, the sealed envelope, the model builder, the search engine):
 *
 *   1. the WRITE path a star tap / copy / save rides today:
 *      marshal → seal (AES-256-GCM) → base64 loop → the store's own
 *      in-memory port (disk excluded — the floor, not the ceiling);
 *   2. the dispatch RESPONSE's stateMap cost (a full redacted JSON
 *      round-trip every mutation);
 *   3. the model re-read every dispatch triggers (redactState +
 *      buildLibraryModel with the content index pair);
 *   4. the per-keystroke search pipeline (filterAndRank's inner join +
 *      Search) over the graded sizes;
 *   5. sealEnvelope's base64 loop isolated (the suspected Hermes sink).
 *
 * Node is faster than the owner's phone; the NUMBERS ARE RATIOS AND SCALING
 * CURVES, not device times. Run: node scripts/perf-bench.mjs
 */

import { New, sealEnvelope, Service } from "../packages/core/src/index.ts";
import { gcm } from "../packages/core/node_modules/@noble/ciphers/aes.js";
import { buildLibraryModel, filterAndRank } from "../packages/app/src/core/libraryModel.ts";
import { Search } from "../packages/core/src/search/search.ts";

/* ── the in-memory PersistPort (the store's own test fake shape) ────────── */
function memPort() {
  const files = new Map();
  return {
    read: (p) => { const b = files.get(p); if (!b) throw new Error("missing"); return b; },
    write: (p, bytes) => { files.set(p, bytes); },
    rename: (from, to) => { files.set(to, files.get(from)); files.delete(from); },
    remove: (p) => { files.delete(p); },
    listBackups: () => [],
    tmpPath: (base) => `${base}.tmp-${Math.random().toString(36).slice(2)}`,
  };
}

/* A synthetic vault of N items with the owner-shaped content: names, values,
 * a few custom fields, notes, tags — everything the marshals and indexes
 * actually walk. */
function seed(n) {
  const store = New("vault", "0.46.0", memPort());
  if (!store.ok) throw new Error("open failed");
  const service = new Service(store.store, { write: () => true, clear: () => {} });
  for (let i = 0; i < n; i++) {
    const r = service.Dispatch("createItem", JSON.stringify({
      input: {
        name: `Item ${i} — the ${i % 7 === 0 ? "prod" : "stage"} credential`,
        value: `FAKE-ghp-${i}-${"x".repeat(24)}`,
        note: `Note ${i}`,
        tags: ["svc", `t${i % 5}`],
        isSecret: i % 3 === 0,
        fields: [{ name: "url", value: `https://svc-${i}.example.com/login` }, { name: "user", value: `user${i}@example.com` }],
      },
    }));
    if (r.ok !== true) throw new Error("seed failed " + JSON.stringify(r).slice(0, 200));
  }
  return { store, service };
}

function ms(fn) {
  const t0 = process.hrtime.bigint();
  fn();
  return Number(process.hrtime.bigint() - t0) / 1e6;
}

const SIZES = [200, 500, 1000, 2000];

console.log("=== the star-tap write path (store saveLocked, mem port — the floor) ===");
console.log("size | marshal | seal(gcm) | base64 | write total | dispatch total (incl. stateMap)");
for (const n of SIZES) {
  const { service } = seed(n);
  const vault = service.GetState();
  const fullData = service["store"] ? undefined : undefined;
  // one mutation = one star tap (updateItem pinned)
  const payload = JSON.stringify({ id: vault.data.items[0].id, patch: { pinned: true } });
  // isolate the marshal: peek the store's own bytes
  const marshal = ms(() => { service.GetState(); });
  // one full dispatch, timed
  const t0 = process.hrtime.bigint();
  const r = service.Dispatch("updateItem", payload);
  const dispatchMs = Number(process.hrtime.bigint() - t0) / 1e6;
  if (r.ok !== true) throw new Error("dispatch failed");
  console.log(`${String(n).padStart(4)} | ${marshal.toFixed(1)}ms (state) | — | — | (inside dispatch) | ${dispatchMs.toFixed(1)}ms`);
}

console.log("\n=== sealEnvelope + its base64 loop, isolated (1 MB payload) ===");
{
  const key = new Uint8Array(32).fill(7);
  const payload = new Uint8Array(1024 * 1024).fill(65);
  const t0 = process.hrtime.bigint();
  const sealed = sealEnvelope(payload, key, "0.46.0", 1);
  const sealMs = Number(process.hrtime.bigint() - t0) / 1e6;
  console.log(`sealEnvelope(1MB): ${sealMs.toFixed(1)}ms → sealed file ${sealed.length} bytes`);
  const t1 = process.hrtime.bigint();
  gcm(key, new Uint8Array(12), new Uint8Array(30)).encrypt(payload);
  const gcmMs = Number(process.hrtime.bigint() - t1) / 1e6;
  console.log(`raw AES-GCM only(1MB): ${gcmMs.toFixed(1)}ms  → the base64+header remainder: ${(sealMs - gcmMs).toFixed(1)}ms`);
}

console.log("\n=== the model re-read (GetState + buildLibraryModel, content ON) ===");
for (const n of SIZES) {
  const { store, service } = seed(n);
  const data = store.store.data;
  const redact = ms(() => service.GetState());
  const build = ms(() => buildLibraryModel(service.GetState(), data, false));
  console.log(`${String(n).padStart(4)} | redactState: ${redact.toFixed(1)}ms | +buildLibraryModel(content): ${build.toFixed(1)}ms`);
}

console.log("\n=== the per-keystroke search pipeline (filterAndRank over 'all' + a 2-letter query) ===");
for (const n of SIZES) {
  const { store, service } = seed(n);
  const model = buildLibraryModel(service.GetState(), store.store.data, false);
  const t0 = process.hrtime.bigint();
  const rows = filterAndRank(model, { view: "all" }, "gh");
  const rankMs = Number(process.hrtime.bigint() - t0) / 1e6;
  const t1 = process.hrtime.bigint();
  const entries = model.contentEntries.filter((e) => rows.some((r) => r.id === e.id));
  const joinMs = Number(process.hrtime.bigint() - t1) / 1e6;
  console.log(`${String(n).padStart(4)} | filterAndRank: ${rankMs.toFixed(1)}ms (${rows.length} hits) | inner join alone: ${joinMs.toFixed(1)}ms`);
}

console.log("\n=== Search engine alone (content entries, 2-letter word) ===");
for (const n of SIZES) {
  const { store, service } = seed(n);
  const model = buildLibraryModel(service.GetState(), store.store.data, false);
  const pool = model.contentEntries ?? model.entries;
  const t0 = process.hrtime.bigint();
  Search("gh", pool);
  console.log(`${String(n).padStart(4)} | Search('gh'): ${(Number(process.hrtime.bigint() - t0) / 1e6).toFixed(1)}ms over ${pool.length} entries`);
}

console.log("\n=== §174 POST-FIX: seal(1MB) + the keystroke join, re-measured ===");
{
  const key = new Uint8Array(32).fill(7);
  const payload = new Uint8Array(1024 * 1024).fill(65);
  const t0 = process.hrtime.bigint();
  sealEnvelope(payload, key, "0.46.0", 1);
  console.log(`sealEnvelope(1MB): ${(Number(process.hrtime.bigint() - t0) / 1e6).toFixed(1)}ms (was 104.4ms)`);
}
for (const n of [2000]) {
  const { store, service } = seed(n);
  const model = buildLibraryModel(service.GetState(), store.store.data, false);
  const t0 = process.hrtime.bigint();
  filterAndRank(model, { view: "all" }, "gh");
  console.log(`filterAndRank@${n}: ${(Number(process.hrtime.bigint() - t0) / 1e6).toFixed(1)}ms (was 22.1ms)`);
}

console.log("\n=== §176 the per-mutation pipeline: the tap's JS-thread block, v0.46.1 vs the interaction-first queue ===");
console.log("size  | BEFORE (v0.46.1: the whole chain inside the tap) | AFTER §176 (the tap's sync part) + the deferred flush");
for (const n of [500, 2000]) {
  // BEFORE: the synchronous pipeline — marshal + seal + write + rename +
  // stateMap, all inside the tap handler (the v0.46.1 architecture).
  const before = seed(n);
  const idB = before.service.GetState().data.items[0].id;
  const tSync = ms(() =>
    before.service.Dispatch("updateItem", JSON.stringify({ id: idB, patch: { pinned: true } })),
  );
  // AFTER: the app-shaped scheduler (the idle callback captured, never
  // auto-run) — the tap returns after the verb + the version bump; the
  // queued unit carries the marshal + seal + write.
  const after = seed(n);
  const idA = after.service.GetState().data.items[0].id;
  const tasks = [];
  after.store.store.EnableDeferredWrites((fn) => tasks.push(fn));
  const tTap = ms(() =>
    after.service.Dispatch("updateItem", JSON.stringify({ id: idA, patch: { pinned: true } })),
  );
  const tFlush = ms(() => {
    while (tasks.length > 0) {
      tasks.shift()();
    }
  });
  console.log(
    `${String(n).padStart(4)}  | ${tSync.toFixed(1).padStart(8)}ms in the tap            | tap ${tTap.toFixed(2)}ms + flush ${tFlush.toFixed(1)}ms (off the tap's frame)`,
  );
}

console.log("\n=== §176 the first-of-day mutation (the daily backup's read + second seal), v0.46.1 vs deferred ===");
for (const n of [2000]) {
  // Seed with YESTERDAY's clock so the day's first real mutation carries
  // the daily backup (readBackupIndex + read the data file + a second seal).
  const before = seed(n);
  before.store.store.SetClock(() => new Date(Date.now() - 36 * 3600 * 1000));
  const idB = before.service.GetState().data.items[0].id;
  before.store.store.SetClock(() => new Date());
  const tSync = ms(() =>
    before.service.Dispatch("updateItem", JSON.stringify({ id: idB, patch: { pinned: true } })),
  );
  const after = seed(n);
  after.store.store.SetClock(() => new Date(Date.now() - 36 * 3600 * 1000));
  const idA = after.service.GetState().data.items[0].id;
  after.store.store.SetClock(() => new Date());
  const tasks = [];
  after.store.store.EnableDeferredWrites((fn) => tasks.push(fn));
  const tTap = ms(() =>
    after.service.Dispatch("updateItem", JSON.stringify({ id: idA, patch: { pinned: true } })),
  );
  const tFlush = ms(() => {
    while (tasks.length > 0) {
      tasks.shift()();
    }
  });
  console.log(
    `${String(n).padStart(4)}  | ${tSync.toFixed(1).padStart(8)}ms in the tap            | tap ${tTap.toFixed(2)}ms + flush ${tFlush.toFixed(1)}ms (the backup rides the flush)`,
  );
}

console.log("\n=== §176 coalescing: N rapid mutations → ONE deferred write ===");
for (const n of [2000]) {
  const { store, service } = seed(n);
  const tasks = [];
  store.store.EnableDeferredWrites((fn) => tasks.push(fn));
  const t0 = process.hrtime.bigint();
  for (let i = 0; i < 10; i += 1) {
    const id = service.GetState().data.items[i].id;
    service.Dispatch("updateItem", JSON.stringify({ id, patch: { pinned: true } }));
  }
  const tTaps = Number(process.hrtime.bigint() - t0) / 1e6;
  const t1 = process.hrtime.bigint();
  while (tasks.length > 0) {
    tasks.shift()();
  }
  const tFlush = Number(process.hrtime.bigint() - t1) / 1e6;
  console.log(
    `${n} entries | 10 star taps: ${tTaps.toFixed(2)}ms of tap-block total (all 10) + ONE flush ${tFlush.toFixed(1)}ms — the 10 saves coalesced`,
  );
}

console.log("\n=== §178 F9: the backups listing — the backup-file READS per star tap (each read = one full AES-GCM envelope open on the device port) ===");
{
  /* a counting port: backup-file reads counted, the mem shape otherwise */
  function countingPort() {
    const files = new Map();
    let reads = 0;
    return {
      port: {
        read: (p) => { const b = files.get(p); if (!b) throw new Error("missing"); if (p.includes("/backups/")) reads++; return b; },
        write: (p, bytes) => { files.set(p, bytes); },
        rename: (from, to) => { files.set(to, files.get(from)); files.delete(from); },
        remove: (p) => { files.delete(p); },
        listBackups: (dir) => { const pre = `${dir}/`; return [...files.keys()].filter((k) => k.startsWith(pre)).map((k) => k.slice(pre.length)); },
        tmpPath: (base) => `${base}.tmp-${Math.random().toString(36).slice(2)}`,
      },
      backupReads: () => reads,
    };
  }
  for (const n of [2000]) {
    const { port, backupReads } = countingPort();
    const store = New("vault", "0.46.0", port);
    if (!store.ok) throw new Error("open failed");
    const service = new Service(store.store, { write: () => true, clear: () => {} });
    for (let i = 0; i < n; i++) {
      const r = service.Dispatch("createItem", JSON.stringify({ input: { name: `Item ${i}`, value: `FAKE-${i}`, isSecret: false } }));
      if (r.ok !== true) throw new Error("seed failed");
    }
    /* land a realistic backups set: 1 daily (the first mutation of the day
     * already took one) + 3 manuals — 4 files on disk */
    for (let k = 0; k < 3; k++) store.store.BackupNow();
    const listCount = backupReads();
    console.log(`${n} entries, 4 backups on disk | the listing probe cost ${listCount} backup-file reads (each a full envelope open on the device)`);
    const id = store.store.State().data.items[0].id;
    const backupsOnDisk = store.store.State().backups.length;
    /* An EVERYDAY tap (not the first of the day): no backup lands inside
     * it. THE PRE-§178 WORLD: every State() re-probed the folder —
     * nulling the cache before each read is exactly what the uncached
     * listBackups did on every call. */
    const before = backupReads();
    store.store["backupsListCache"] = null;
    service.DispatchLight("updateItem", JSON.stringify({ id, patch: { pinned: true } }));
    store.store["backupsListCache"] = null;
    service.GetState();
    const pre = backupReads() - before;
    console.log(`THE PRE-§178 TAP (every State re-probed): ${pre} backup-file reads (${backupsOnDisk} backups × the dispatch response's walk + the model read's walk)`);
    /* THE §178 REGIME: the cached listing serves both walks. */
    const warm = backupReads();
    service.DispatchLight("updateItem", JSON.stringify({ id, patch: { pinned: false } }));
    service.GetState();
    const fixed = backupReads() - warm;
    console.log(`THE §178 TAP (the cached listing): ${fixed} backup-file read (the save's own daily-index check — the tiny sealed index, NOT a vault copy; the listing walks read NOTHING)`);
  }
}

console.log("\n=== §178 P0-C: the tap's dispatch — the full response vs the light form (2,000 entries) ===");
{
  const { store, service } = seed(2000);
  const id = store.store.State().data.items[0].id;
  const payload = JSON.stringify({ id, patch: { pinned: true } });
  let t0 = process.hrtime.bigint();
  for (let i = 0; i < 10; i++) {
    service.Dispatch("updateItem", JSON.stringify({ id, patch: { pinned: i % 2 === 0 } }));
  }
  const fullMs = Number(process.hrtime.bigint() - t0) / 1e6 / 10;
  t0 = process.hrtime.bigint();
  for (let i = 0; i < 10; i++) {
    service.DispatchLight("updateItem", JSON.stringify({ id, patch: { pinned: i % 2 === 0 } }));
  }
  const lightMs = Number(process.hrtime.bigint() - t0) / 1e6 / 10;
  console.log(`the DEFAULT (Go-parity, state embedded): ${fullMs.toFixed(2)}ms per dispatch`);
  console.log(`the LIGHT form (the app's seam, no state): ${lightMs.toFixed(2)}ms per dispatch → the per-tap full-envelope JSON round-trip dies`);
}
