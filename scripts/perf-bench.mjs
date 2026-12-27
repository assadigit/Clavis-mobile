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
