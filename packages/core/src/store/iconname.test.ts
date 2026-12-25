/**
 * CLAVIS — the §135 iconName field's own suite (the icon.test.ts twin).
 * The desktop's v1.32.0 additive field (its UX Round 2 §3.16/U21), caught up
 * on the phone per DECISIONS §135: a curated lucide name per item/group,
 * stored VERBATIM ("" stays absent, omitempty), declared at the Go struct's
 * own position (after `icon` — Item before `key`, Group before `categoryId`)
 * so a vault re-saved on either client stays byte-identical (D3). The store
 * NEVER validates a name — a stray hand-edited value rides verbatim and the
 * presentation seam decides renderability (the spec's own rule).
 *
 * FAKE values only; failure messages carry labels and ids — never values.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { NormalizeVault } from "./normalize";
import { New, type Store } from "./store";
import { cleanupFixtures, newFixture, nodePersistPort } from "./test-utils";

const DATA_FILE = "clavis-data.json";

function readData(store: Store, dir: string): string {
  void store;
  return fs.readFileSync(path.join(dir, DATA_FILE), "utf8");
}

/** Narrowing helper — throw on the error arm like mustItem does. */
function mustOk<T extends { ok: boolean; error?: string }>(r: T): asserts r is T & { ok: true } {
  if (!r.ok) {
    throw new Error(`store call failed: ${r.error}`);
  }
}

afterEach(() => {
  cleanupFixtures();
});

describe("§135 iconName field", () => {
  it("NormalizeVault keeps a stored name (items and groups) — stray names ride too", () => {
    const [data, ok] = NormalizeVault(
      {
        schemaVersion: 1,
        appVersion: "t",
        items: [{ id: "i1", name: "GitHub", icon: "🐙", iconName: "Github", value: "", key: "", note: "", tags: [], isSecret: true, pinned: false, useCount: 0, lastUsedAt: null, createdAt: "2024-01-01T00:00:00Z", updatedAt: "2024-01-01T00:00:00Z", deletedAt: null }],
        groups: [{ id: "g1", name: "Servers", icon: "🖥️", iconName: "Server", tags: [], itemIds: [], pinned: false, useCount: 0, lastUsedAt: null, createdAt: "2024-01-01T00:00:00Z", updatedAt: "2024-01-01T00:00:00Z", deletedAt: null }],
        categories: [],
      },
      "t",
      "2024-01-01T00:00:00Z",
      () => "new",
    );
    expect(ok).toBe(true);
    expect(data.items[0]?.iconName).toBe("Github");
    expect(data.groups[0]?.iconName).toBe("Server");

    // A name the pack does not know rides VERBATIM — the load never
    // breaks and the vault never launders it (the storage rule).
    const [stray, ok2] = NormalizeVault(
      {
        schemaVersion: 1,
        appVersion: "t",
        items: [{ id: "i2", name: "Hand-edited", iconName: "NotALucideName", value: "", key: "", note: "", tags: [], isSecret: false, pinned: false, useCount: 0, lastUsedAt: null, createdAt: "2024-01-01T00:00:00Z", updatedAt: "2024-01-01T00:00:00Z", deletedAt: null }],
        groups: [],
        categories: [],
      },
      "t",
      "2024-01-01T00:00:00Z",
      () => "new",
    );
    expect(ok2).toBe(true);
    expect(stray.items[0]?.iconName).toBe("NotALucideName");
  });

  it("NormalizeVault drops a non-string iconName to absent", () => {
    const [data, ok] = NormalizeVault(
      {
        schemaVersion: 1,
        appVersion: "t",
        items: [{ id: "i1", name: "X", iconName: 7, value: "", key: "", note: "", tags: [], isSecret: true, pinned: false, useCount: 0, lastUsedAt: null, createdAt: "2024-01-01T00:00:00Z", updatedAt: "2024-01-01T00:00:00Z", deletedAt: null }],
        groups: [],
        categories: [],
      },
      "t",
      "2024-01-01T00:00:00Z",
      () => "new",
    );
    expect(ok).toBe(true);
    expect(data.items[0]?.iconName).toBeUndefined();
  });

  it("create → save → file bytes: no key when unset, the byte-compatible position when set", () => {
    const f = newFixture();
    const plain = f.s.CreateItem({ name: "Plain", value: "v" });
    mustOk(plain);
    expect("iconName" in (JSON.parse(readData(f.s, f.dir)).items as Array<Record<string, unknown>>)[0]).toBe(false);

    // The set name lands at the Go struct's own position in the FILE
    // bytes: icon → iconName → key (D3 — a desktop re-save of the same
    // vault emits the same order).
    const r = f.s.CreateItem({ name: "Desktop-picked", value: "v", icon: "🐙", iconName: "Utensils" });
    mustOk(r);
    const raw = readData(f.s, f.dir);
    expect(raw).toMatch(/"icon": "🐙",\n\s+"iconName": "Utensils",\n\s+"key":/);
    const g = f.s.CreateGroup({ name: "G", icon: "🗂️", iconName: "Rocket" });
    mustOk(g);
    const rawGroups = readData(f.s, f.dir);
    expect(rawGroups).toMatch(/"icon": "🗂️",\n\s+"iconName": "Rocket",\n\s+"categoryId":/);
  });

  it("updateItem sets, then clears (the key drops from the file)", () => {
    const f = newFixture();
    const item = f.s.CreateItem({ name: "A", value: "v" });
    mustOk(item);
    const id = item.item.id;

    const set = f.s.UpdateItem(id, { iconName: "Key" });
    mustOk(set);
    const withName = JSON.parse(readData(f.s, f.dir)).items as Array<Record<string, unknown>>;
    expect(withName[0]?.["iconName"]).toBe("Key");

    const clear = f.s.UpdateItem(id, { iconName: "" });
    mustOk(clear);
    const cleared = JSON.parse(readData(f.s, f.dir)).items as Array<Record<string, unknown>>;
    expect("iconName" in (cleared[0] as object)).toBe(false);
  });

  it("groups: create with a name, update clears; every group-create verb carries it", () => {
    const f = newFixture();
    const g = f.s.CreateGroup({ name: "G", iconName: "Rocket" });
    mustOk(g);
    expect(g.group.iconName).toBe("Rocket");

    const cleared = f.s.UpdateGroup(g.group.id, { iconName: "" });
    mustOk(cleared);
    expect(g.group.iconName).toBeUndefined();

    const env = f.s.CreateGroupFromEnv({ name: "E", iconName: "Wrench" }, "TOKEN=abc");
    mustOk(env);
    expect(env.group.iconName).toBe("Wrench");

    const doc = f.s.CreateGroupFromDoc({ name: "D", iconName: "FileText" }, "PASTED\n");
    mustOk(doc);
    expect(doc.group.iconName).toBe("FileText");
  });

  it("the name survives a full close → reopen cycle (a stray name too)", () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "clavis-iconname-"));
    try {
      const opened = New(tmp, "1.0.0", nodePersistPort());
      if (!opened.ok) {
        throw new Error(`New: ${opened.error}`);
      }
      const r = opened.store.CreateItem({ name: "K", value: "v", iconName: "Vault" });
      mustOk(r);
      const id = r.item.id;
      const stray = opened.store.CreateItem({ name: "S", value: "v", iconName: "NotALucideName" });
      mustOk(stray);

      const reopened = New(tmp, "1.0.0", nodePersistPort());
      if (!reopened.ok) {
        throw new Error(`New: ${reopened.error}`);
      }
      const again = reopened.store.UpdateItem(id, { name: "K2" });
      mustOk(again);
      const items = JSON.parse(fs.readFileSync(path.join(tmp, DATA_FILE), "utf8")).items as Array<Record<string, unknown>>;
      expect(items[0]?.["iconName"]).toBe("Vault");
      expect(items[1]?.["iconName"]).toBe("NotALucideName");
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it("DuplicateItem carries the name by struct copy", () => {
    const f = newFixture();
    const item = f.s.CreateItem({ name: "Original", value: "v", iconName: "Star" });
    mustOk(item);
    const dup = f.s.DuplicateItem(item.item.id);
    mustOk(dup);
    expect(dup.item.iconName).toBe("Star");
  });
});
