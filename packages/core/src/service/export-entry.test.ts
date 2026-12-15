/**
 * CLAVIS — the exportEntry dispatcher characterization test (W5 round,
 * v0.29.0 — A5). The service.test.ts house pattern (its own harness, the
 * real store fixture, dispatch through the real Service — SPEC §10):
 * every case dispatches `exportEntry` over a fresh Service on a temp store
 * and pins the body against the engines called DIRECTLY over the same
 * store — byte-exact parity, not a re-derivation. The read-only proofs:
 * NO clipboard port wired (the case must succeed anyway — it never writes
 * one), and lastUsedAt/useCount unchanged (no MarkUsed). FAKE values only.
 */
import { afterEach, describe, it } from "vitest";
import { expect } from "vitest";
import { New } from "../store/store";
import { cleanupFixtures, nodePersistPort, tempDir } from "../store/test-utils";
import { Service } from "./service";
import { ExportEntryFragment } from "../store/fragment";
import { ExportEntryMarkdown } from "../store/import";

/* newTestService (service.test.ts:30) — deliberately WITHOUT the clipboard
   port: exportEntry must not need one (the read-only proof below). */
function newTestService(): Service {
  const opened = New(tempDir(), "test", nodePersistPort());
  if (!opened.ok) {
    throw new Error(`New: ${opened.error}`);
  }
  return new Service(opened.store);
}

function dispatchJSON(s: Service, action: string, payload: string): Record<string, unknown> {
  const res = s.Dispatch(action, payload);
  if (res === null || res === undefined) {
    throw new Error(`dispatch "${action}" returned nil`);
  }
  return res;
}

function mustCreateItem(s: Service, name: string, value: string, isSecret: boolean): string {
  const payload = JSON.stringify({ input: { name, value, isSecret } });
  const res = dispatchJSON(s, "createItem", payload);
  const id = typeof res["id"] === "string" ? res["id"] : "";
  if (res["ok"] !== true || id === "") {
    throw new Error(`createItem "${name}" failed: ${res["error"]}`);
  }
  return id;
}

function mustCreateGroup(s: Service, name: string, ...itemIDs: string[]): string {
  const ids = itemIDs.join('","');
  const payload = `{"input":{"name":${JSON.stringify(name)},"itemIds":["${ids}"]}}`;
  const res = dispatchJSON(s, "createGroup", payload);
  const id = typeof res["id"] === "string" ? res["id"] : "";
  if (res["ok"] !== true || id === "") {
    throw new Error(`createGroup "${name}" failed: ${res["error"]}`);
  }
  return id;
}

/** The item's lastUsedAt straight from a GetState snapshot. */
function lastUsedOf(s: Service, id: string): string | null {
  const st = s.GetState();
  const it = st.data.items.find((x) => x.id === id);
  return it?.lastUsedAt ?? null;
}

function useCountOf(s: Service, id: string): number {
  const st = s.GetState();
  const it = st.data.items.find((x) => x.id === id);
  return it?.useCount ?? 0;
}

const ITEM_FIXTURE = { name: "GitHub token", value: "ghp_fake_synthetic_token_12345", secret: true };

afterEach(cleanupFixtures);

describe("exportEntry (W5 A5 — the per-entry export verb)", () => {
  it("exports an item's markdown byte-exact vs the engine called directly", () => {
    const s = newTestService();
    const id = mustCreateItem(s, ITEM_FIXTURE.name, ITEM_FIXTURE.value, true);
    const res = dispatchJSON(s, "exportEntry", JSON.stringify({ kind: "item", id, what: "md" }));
    expect(res["ok"]).toBe(true);
    const engine = ExportEntryMarkdown(s.store, "item", id);
    if (!engine.ok) throw new Error("engine failed");
    expect(res["body"]).toBe(engine.target.body);
    expect(res["filename"]).toBe(engine.target.filename);
  });

  it("exports an item's text byte-exact (the value only) and a group's md parity with copyGroupMarkdown's engine", () => {
    const s = newTestService();
    const id = mustCreateItem(s, ITEM_FIXTURE.name, ITEM_FIXTURE.value, true);
    const txt = dispatchJSON(s, "exportEntry", JSON.stringify({ kind: "item", id, what: "txt" }));
    expect(txt["ok"]).toBe(true);
    expect(txt["body"]).toBe(ITEM_FIXTURE.value); // ExportItemText: the value only
    expect(txt["filename"]).toBe("GitHub token.txt");

    // The group md parity: the same engine body copyGroupMarkdown dispatches.
    const member = mustCreateItem(s, "STRIPE_KEY", "sk-live-fake", true);
    const gid = mustCreateGroup(s, "Acme API keys", member);
    const gmd = dispatchJSON(s, "exportEntry", JSON.stringify({ kind: "group", id: gid, what: "md" }));
    expect(gmd["ok"]).toBe(true);
    const engine = ExportEntryMarkdown(s.store, "group", gid);
    if (!engine.ok) throw new Error("engine failed");
    expect(gmd["body"]).toBe(engine.target.body);
  });

  it("exports the backup-safe JSON fragment byte-exact", () => {
    const s = newTestService();
    const id = mustCreateItem(s, ITEM_FIXTURE.name, ITEM_FIXTURE.value, true);
    // The fragment stamps exportedAt from the store's clock — freeze it so
    // the verb's body and the engine's expected body agree byte-exact even
    // when a millisecond ticks between the two calls (the original race).
    const frozen = new Date("2026-12-15T00:00:00.000Z");
    s.store.SetClock(() => frozen);
    const res = dispatchJSON(s, "exportEntry", JSON.stringify({ kind: "item", id, what: "json" }));
    expect(res["ok"]).toBe(true);
    const frag = ExportEntryFragment(s.store, "item", id);
    if (!frag.ok) throw new Error("fragment engine failed");
    expect(res["body"]).toBe(frag.target.body);
    // The fragment's own filename carries the clavis- prefix + timestamp;
    // the mobile's Share-sheet title is the minimal safe name + .json.
    expect(res["filename"]).toBe("GitHub token.json");
  });

  it("makes the filename filesystem-safe (safe.go's unsafe characters become _)", () => {
    const s = newTestService();
    const id = mustCreateItem(s, 'a/b: "c"?', "fake", true);
    const res = dispatchJSON(s, "exportEntry", JSON.stringify({ kind: "item", id, what: "txt" }));
    expect(res["ok"]).toBe(true);
    // safe.go: \ / : * ? " < > | → _, underscore runs collapse, so
    // 'a/b: "c"?' → "a_b_ _c_" (each run of adjacent _ collapses to one,
    // the space between stays — the desktop's exact rule).
    expect(res["filename"]).toBe("a_b_ _c_.txt");
  });

  it("fails with the store's not-found error for an unknown id", () => {
    const s = newTestService();
    const res = dispatchJSON(s, "exportEntry", JSON.stringify({ kind: "item", id: "no-such-id", what: "md" }));
    expect(res["ok"]).toBe(false);
    expect(typeof res["error"]).toBe("string");
    expect(res["error"]).toContain("not found");
    expect(res["status"]).toBe(400);
  });

  it("succeeds with NO clipboard port wired (read-only: nothing is written)", () => {
    // newTestService injects no clipboard — a copy verb would fail-closed
    // (writeToClipboard returns false without a port); exportEntry must
    // succeed regardless, proving it never touches the seam.
    const s = newTestService();
    const id = mustCreateItem(s, ITEM_FIXTURE.name, ITEM_FIXTURE.value, true);
    const before = useCountOf(s, id);
    const res = dispatchJSON(s, "exportEntry", JSON.stringify({ kind: "item", id, what: "md" }));
    expect(res["ok"]).toBe(true);
    expect(res["state"]).toBeUndefined(); // read-only: no state embed (done() never called)
    expect(useCountOf(s, id)).toBe(before); // no MarkUsed
  });

  it("leaves lastUsedAt unchanged (an export is not a use)", () => {
    const s = newTestService();
    const id = mustCreateItem(s, ITEM_FIXTURE.name, ITEM_FIXTURE.value, true);
    const before = lastUsedOf(s, id);
    expect(before).toBe(null); // never used at creation
    for (const what of ["md", "txt", "json"] as const) {
      const res = dispatchJSON(s, "exportEntry", JSON.stringify({ kind: "item", id, what }));
      expect(res["ok"]).toBe(true);
    }
    expect(lastUsedOf(s, id)).toBe(before);
    expect(useCountOf(s, id)).toBe(0);
  });
});
