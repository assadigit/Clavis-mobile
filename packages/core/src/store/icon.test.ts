/**
 * CLAVIS — the §88 icon field's own suite (mobile v0.11.0). The store/
 * service parity tests stay Go-verbatim; this file pins the MOBILE-ONLY
 * addition exactly like carrierLayout.test.ts guards the app's §87
 * invariant: an optional emoji per item/group that older builds (desktop
 * included) ignore on load (§4.2 lenient loading — the §44 `shared`
 * precedent), byte-identical files when unused, and the full create →
 * redact → patch → clear → reload round trip.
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

describe("§88 icon field", () => {
  it("NormalizeVault keeps a stored icon (items and groups)", () => {
    const [data, ok] = NormalizeVault(
      {
        schemaVersion: 1,
        appVersion: "t",
        items: [{ id: "i1", name: "GitHub", icon: "🐙", value: "", key: "", note: "", tags: [], isSecret: true, pinned: false, useCount: 0, lastUsedAt: null, createdAt: "2024-01-01T00:00:00Z", updatedAt: "2024-01-01T00:00:00Z", deletedAt: null }],
        groups: [{ id: "g1", name: "Servers", icon: "🖥️", tags: [], itemIds: [], pinned: false, useCount: 0, lastUsedAt: null, createdAt: "2024-01-01T00:00:00Z", updatedAt: "2024-01-01T00:00:00Z", deletedAt: null }],
        categories: [],
      },
      "t",
      "2024-01-01T00:00:00Z",
      () => "new",
    );
    expect(ok).toBe(true);
    expect(data.items[0]?.icon).toBe("🐙");
    expect(data.groups[0]?.icon).toBe("🖥️");
  });

  it("NormalizeVault drops a non-string icon to absent", () => {
    const [data, ok] = NormalizeVault(
      {
        schemaVersion: 1,
        appVersion: "t",
        items: [{ id: "i1", name: "X", icon: 7, value: "", key: "", note: "", tags: [], isSecret: true, pinned: false, useCount: 0, lastUsedAt: null, createdAt: "2024-01-01T00:00:00Z", updatedAt: "2024-01-01T00:00:00Z", deletedAt: null }],
        groups: [],
        categories: [],
      },
      "t",
      "2024-01-01T00:00:00Z",
      () => "new",
    );
    expect(ok).toBe(true);
    expect(data.items[0]?.icon).toBeUndefined();
  });

  it("create → save → file bytes: no icon key when unset, icon key when set", () => {
    const f = newFixture();
    const plain = f.s.CreateItem({ name: "Plain", value: "v" });
    mustOk(plain);
    expect("icon" in (JSON.parse(readData(f.s, f.dir)).items as Array<Record<string, unknown>>)[0]).toBe(false);

    const r = f.s.CreateItem({ name: "Octo", value: "v", icon: "🐙" });
    mustOk(r);
    const items = JSON.parse(readData(f.s, f.dir)).items as Array<Record<string, unknown>>;
    expect(items[1]?.["icon"]).toBe("🐙");
  });

  it("updateItem sets, then clears (the key drops from the file)", () => {
    const f = newFixture();
    const item = f.s.CreateItem({ name: "A", value: "v" });
    mustOk(item);
    const id = item.item.id;

    const set = f.s.UpdateItem(id, { icon: "🔑" });
    mustOk(set);
    const withIcon = JSON.parse(readData(f.s, f.dir)).items as Array<Record<string, unknown>>;
    expect(withIcon[0]?.["icon"]).toBe("🔑");

    const clear = f.s.UpdateItem(id, { icon: "" });
    mustOk(clear);
    const cleared = JSON.parse(readData(f.s, f.dir)).items as Array<Record<string, unknown>>;
    expect("icon" in (cleared[0] as object)).toBe(false);
  });

  it("groups: create with icon, update clears; createGroupFromDoc carries it", () => {
    const f = newFixture();
    const g = f.s.CreateGroup({ name: "G", icon: "🗂️" });
    mustOk(g);
    expect(g.group.icon).toBe("🗂️");

    const cleared = f.s.UpdateGroup(g.group.id, { icon: "" });
    mustOk(cleared);
    expect(g.group.icon).toBeUndefined();

    const doc = f.s.CreateGroupFromDoc({ name: "D", icon: "📄" }, "PASTED\n");
    mustOk(doc);
    expect(doc.group.icon).toBe("📄");
  });

  it("the icon survives a full close → reopen cycle", () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "clavis-icon-"));
    try {
      const opened = New(tmp, "1.0.0", nodePersistPort());
      if (!opened.ok) {
        throw new Error(`New: ${opened.error}`);
      }
      const r = opened.store.CreateItem({ name: "K", value: "v", icon: "🧰" });
      mustOk(r);
      const id = r.item.id;

      const reopened = New(tmp, "1.0.0", nodePersistPort());
      if (!reopened.ok) {
        throw new Error(`New: ${reopened.error}`);
      }
      const again = reopened.store.UpdateItem(id, { name: "K2" });
      mustOk(again);
      const items = JSON.parse(fs.readFileSync(path.join(tmp, DATA_FILE), "utf8")).items as Array<Record<string, unknown>>;
      expect(items[0]?.["icon"]).toBe("🧰");
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});
