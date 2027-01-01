/**
 * UX Round 17 (§194 ask 4) — the folder icon pair, store + service pins.
 *
 * Category gains `icon` / `iconName` (the Item/Group pair, additive): these
 * pins hold the SCHEMA round-trip (create-with-icon → save → reload), the
 * omitempty rule (a cleared pair keeps a pre-Round-17 vault byte-identical),
 * the canonical key order, and the service's two verbs. The vitest sibling of
 * store.test.ts's Go-named cases — new names, the same house style (FAKE
 * values only).
 */

import { afterEach, describe, expect, it } from "vitest";
import {
  New,
  type PersistPort,
} from "../index";
import { cleanupFixtures, Fixture, mustItem, newFixture, nodePersistPort, readDataFile } from "./test-utils";
import { Service } from "../service/service";

const cleanups: Fixture[] = [];
afterEach(() => {
  cleanupFixtures();
  for (const f of cleanups.splice(0)) f.s.Close();
});

function fixture(): Fixture {
  const f = newFixture();
  cleanups.push(f);
  return f;
}

/** The data file's category objects, in file order (the JSON text, not the
 *  parsed shape — the key order is what the byte-compat pins read). */
function categoryTexts(dir: string): string[] {
  const raw = JSON.parse(readDataFile(dir)) as { categories: Array<Record<string, unknown>> };
  return raw.categories.map((c) => JSON.stringify(c));
}

function reopen(dir: string, port: PersistPort = nodePersistPort()): ReturnType<typeof New> {
  return New(dir, "1.0.0", port);
}

describe("UX Round 17 §194 ask 4 — the folder icon pair (store)", () => {
  it("CreateCategory carries the optional icon pair; it survives save → reload", () => {
    const f = fixture();
    const r = f.s.CreateCategory("Banks", null, "🏦", "iran:bank-melli");
    if (!r.ok) throw new Error(`CreateCategory: ${r.error}`);
    expect(r.category.icon).toBe("🏦");
    expect(r.category.iconName).toBe("iran:bank-melli");
    /* the file carries both keys after parentId (the Go struct order + the
     * Round 17 pair) */
    const text = readDataFile(f.dir);
    const at = text.indexOf(`"name": "Banks"`);
    expect(at).toBeGreaterThan(-1);
    const slice = text.slice(at, at + 220);
    expect(slice.indexOf('"icon": "🏦"')).toBeGreaterThan(slice.indexOf('"parentId"'));
    expect(slice.indexOf('"iconName": "iran:bank-melli"')).toBeGreaterThan(slice.indexOf('"icon": "🏦"'));
    /* reload: normalize.ts carries the pair through */
    f.s.Close();
    const reopened = reopen(f.dir);
    if (!reopened.ok) throw new Error(`reopen: ${reopened.error}`);
    cleanups.push(new Fixture(reopened.store, f.dir));
    const cat = reopened.store.State().data.categories.find((c) => c.id === r.category.id);
    expect(cat?.icon).toBe("🏦");
    expect(cat?.iconName).toBe("iran:bank-melli");
  });

  it("a category created WITHOUT the pair never emits the keys (omitempty — old vaults re-save byte-exact)", () => {
    const f = fixture();
    const r = f.s.CreateCategory("Plain", null);
    if (!r.ok) throw new Error(`CreateCategory: ${r.error}`);
    expect("icon" in r.category).toBe(false);
    expect("iconName" in r.category).toBe(false);
    const before = readDataFile(f.dir);
    /* clearing an absent pair is a no-op on the bytes */
    const clear = f.s.SetCategoryIcon(r.category.id, "", "");
    if (!clear.ok) throw new Error(`SetCategoryIcon: ${clear.error}`);
    expect(readDataFile(f.dir)).toBe(before);
  });

  it("SetCategoryIcon patches and clears both keys; an unknown id refuses", () => {
    const f = fixture();
    const r = f.s.CreateCategory("Wallet", null);
    if (!r.ok) throw new Error(`CreateCategory: ${r.error}`);
    const set = f.s.SetCategoryIcon(r.category.id, "💳", "");
    if (!set.ok) throw new Error(`SetCategoryIcon: ${set.error}`);
    expect(f.s.State().data.categories[0]!.icon).toBe("💳");
    expect(f.s.State().data.categories[0]!.iconName).toBeUndefined();
    const text = categoryTexts(f.dir)[0]!;
    expect(text).toContain('"icon":"💳"');
    expect(text).not.toContain('"iconName"');
    const clear = f.s.SetCategoryIcon(r.category.id, "", "");
    if (!clear.ok) throw new Error(`SetCategoryIcon: ${clear.error}`);
    expect(f.s.State().data.categories[0]!.icon).toBeUndefined();
    expect(categoryTexts(f.dir)[0]).not.toContain('"icon"');
    const missing = f.s.SetCategoryIcon("cat-gone", "🏦", "");
    expect(missing.ok).toBe(false);
    if (!missing.ok) expect(missing.error).toMatch(/Category/);
  });

  it("the canonical key order holds after an in-session pin patch (id, name, sortOrder, parentId, pinned, icon, iconName)", () => {
    const f = fixture();
    const r = f.s.CreateCategory("Pinned bank", null, "🏦", "iran:bank-melli");
    if (!r.ok) throw new Error(`CreateCategory: ${r.error}`);
    const pin = f.s.SetCategoryPinned(r.category.id, true);
    if (!pin.ok) throw new Error(`SetCategoryPinned: ${pin.error}`);
    /* a top-level category carries no parentId key (omitempty) — the rest
     * stands in the canonical order, the pin landing BEFORE the pair */
    const keys = Object.keys(JSON.parse(categoryTexts(f.dir)[0]!) as Record<string, unknown>);
    expect(keys).toEqual(["id", "name", "sortOrder", "pinned", "icon", "iconName"]);
    /* …and a reload re-saves the same bytes */
    const before = readDataFile(f.dir);
    f.s.Close();
    const reopened = reopen(f.dir);
    if (!reopened.ok) throw new Error(`reopen: ${reopened.error}`);
    cleanups.push(new Fixture(reopened.store, f.dir));
    reopened.store.RenameCategory(r.category.id, "Pinned bank");
    expect(readDataFile(f.dir)).toBe(before);
  });
});

describe("UX Round 17 §194 ask 4 — the folder icon pair (service)", () => {
  function service(): { svc: Service; f: Fixture } {
    const f = fixture();
    mustItem(f.s, "SSH host", "v");
    return { svc: new Service(f.s), f };
  }

  it("createCategory takes the optional pair and answers the created id; setCategoryIcon patches it", () => {
    const { svc } = service();
    const created = svc.Dispatch("createCategory", JSON.stringify({ name: "Banks", icon: "🏦", iconName: "iran:bank-melli" }));
    expect(created["ok"]).toBe(true);
    const id = String(created["id"]);
    expect(created["id"]).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
    const patched = svc.Dispatch("setCategoryIcon", JSON.stringify({ id, icon: "", iconName: "iran:bank-sepah" }));
    expect(patched["ok"]).toBe(true);
    const cat = svc.GetState().data.categories.find((c) => c.id === id);
    expect(cat?.icon).toBeUndefined();
    expect(cat?.iconName).toBe("iran:bank-sepah");
  });

  it("setCategoryIcon refuses a payload missing either key (400) and an unknown id", () => {
    const { svc } = service();
    const missing = svc.Dispatch("setCategoryIcon", JSON.stringify({ id: "x", icon: "🏦" }));
    expect(missing["ok"]).toBe(false);
    expect(missing["error"]).toContain("setCategoryIcon needs 'icon' and 'iconName'");
    const unknown = svc.Dispatch("setCategoryIcon", JSON.stringify({ id: "x", icon: "🏦", iconName: "" }));
    expect(unknown["ok"]).toBe(false);
  });
});
