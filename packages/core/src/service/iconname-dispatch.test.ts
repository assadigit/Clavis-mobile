/**
 * CLAVIS — the curated lucide iconName through the SERVICE dispatch verbs
 * (the mobile catch-up round, DECISIONS §135 — the twin of the desktop's
 * `internal/service/iconname_dispatch_test.go`, its UX Round 2 §3.16/U21,
 * v1.32.0): the same wire coverage as the §88 icon — create carries it
 * end-to-end (including a stray name the pack does not know), the update
 * patch's nil-vs-empty distinction holds at the dispatch layer, and
 * omitempty keeps unset names out of the state blob (old-build
 * byte-identity). Failure messages carry labels only — never values.
 */
import { afterEach, describe, expect, it } from "vitest";
import { New } from "../store/store";
import { cleanupFixtures, nodePersistPort, tempDir } from "../store/test-utils";
import { Service } from "./service";

afterEach(cleanupFixtures);

/* newTestService (the envelope-fields harness): a Service over a fresh store. */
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

/** iconNameOfEnvItem — the state envelope lookup (labels/ids only). */
function iconNameOfEnvItem(s: Service, id: string): string {
  const it = s.GetState().data.items.find((x) => x.id === id);
  if (it === undefined) {
    throw new Error(`item ${id} not in state`);
  }
  return it.iconName ?? "";
}

/** iconNameOfEnvGroup — the state envelope lookup (labels/ids only). */
function iconNameOfEnvGroup(s: Service, id: string): string {
  const g = s.GetState().data.groups.find((x) => x.id === id);
  if (g === undefined) {
    throw new Error(`group ${id} not in state`);
  }
  return g.iconName ?? "";
}

/** mustCreateItemWithIconName creates an item with an iconName, returns its id. */
function mustCreateItemWithIconName(s: Service, name: string, iconName: string): string {
  const res = dispatchJSON(s, "createItem", `{"input":{"name":${JSON.stringify(name)},"iconName":${JSON.stringify(iconName)},"value":"v"}}`);
  const id = typeof res["id"] === "string" ? res["id"] : "";
  if (res["ok"] !== true || id === "") {
    throw new Error(`createItem "${name}" failed: ${res["error"]}`);
  }
  return id;
}

function stateJSON(s: Service): string {
  return JSON.stringify(s.GetState());
}

describe("iconName dispatch (§135 — the desktop's twin)", () => {
  it("createItem carries it verbatim end-to-end — stray names ride too", () => {
    const s = newTestService();
    const id = mustCreateItemWithIconName(s, "With icon name", "Utensils");
    expect(iconNameOfEnvItem(s, id)).toBe("Utensils");
    // A name NOT in the curated pack rides verbatim: the vault never
    // launders it away; the UI renders the fallback chain.
    const stray = mustCreateItemWithIconName(s, "Stray name", "NotALucideName");
    expect(iconNameOfEnvItem(s, stray)).toBe("NotALucideName");
  });

  it("all three group-create verbs carry it end-to-end", () => {
    const s = newTestService();
    const plain = dispatchJSON(s, "createGroup", `{"input":{"name":"Plain","iconName":"Rocket"}}`);
    if (plain["ok"] !== true) {
      throw new Error(`createGroup failed: ${plain["error"]}`);
    }
    expect(iconNameOfEnvGroup(s, String(plain["id"]))).toBe("Rocket");

    const env = dispatchJSON(s, "createGroupFromEnv", `{"input":{"name":"Env","iconName":"Wrench","text":"TOKEN=abc"}}`);
    if (env["ok"] !== true) {
      throw new Error(`createGroupFromEnv failed: ${env["error"]}`);
    }
    expect(iconNameOfEnvGroup(s, String(env["id"]))).toBe("Wrench");

    const doc = dispatchJSON(s, "createGroupFromDoc", `{"input":{"name":"Doc","iconName":"FileText","text":"# notes"}}`);
    if (doc["ok"] !== true) {
      throw new Error(`createGroupFromDoc failed: ${doc["error"]}`);
    }
    expect(iconNameOfEnvGroup(s, String(doc["id"]))).toBe("FileText");
  });

  it("the update patch's nil-vs-empty distinction holds at the dispatch layer", () => {
    const s = newTestService();
    const it = mustCreateItemWithIconName(s, "Pinned item", "Key");
    const g = dispatchJSON(s, "createGroup", `{"input":{"name":"G","iconName":"Tag"}}`);
    if (g["ok"] !== true) {
      throw new Error(`createGroup failed: ${g["error"]}`);
    }
    const gid = String(g["id"]);

    // Absent key: keep.
    const keepItem = dispatchJSON(s, "updateItem", `{"id":"${it}","patch":{"pinned":true}}`);
    const keepGroup = dispatchJSON(s, "updateGroup", `{"id":"${gid}","patch":{"pinned":true}}`);
    if (keepItem["ok"] !== true || keepGroup["ok"] !== true) {
      throw new Error(`absent-key patch failed: ${keepItem["error"]} / ${keepGroup["error"]}`);
    }
    expect(iconNameOfEnvItem(s, it)).toBe("Key");
    expect(iconNameOfEnvGroup(s, gid)).toBe("Tag");

    // JSON null: keep.
    const nullPatch = dispatchJSON(s, "updateItem", `{"id":"${it}","patch":{"iconName":null}}`);
    if (nullPatch["ok"] !== true) {
      throw new Error(`null patch failed: ${nullPatch["error"]}`);
    }
    expect(iconNameOfEnvItem(s, it)).toBe("Key");

    // Explicit "": clear.
    const clearItem = dispatchJSON(s, "updateItem", `{"id":"${it}","patch":{"iconName":""}}`);
    const clearGroup = dispatchJSON(s, "updateGroup", `{"id":"${gid}","patch":{"iconName":""}}`);
    if (clearItem["ok"] !== true || clearGroup["ok"] !== true) {
      throw new Error(`clear patch failed: ${clearItem["error"]} / ${clearGroup["error"]}`);
    }
    expect(iconNameOfEnvItem(s, it)).toBe("");
    expect(iconNameOfEnvGroup(s, gid)).toBe("");

    // A value: replace.
    const setItem = dispatchJSON(s, "updateItem", `{"id":"${it}","patch":{"iconName":"Star"}}`);
    const setGroup = dispatchJSON(s, "updateGroup", `{"id":"${gid}","patch":{"iconName":"Sparkles"}}`);
    if (setItem["ok"] !== true || setGroup["ok"] !== true) {
      throw new Error(`set patch failed: ${setItem["error"]} / ${setGroup["error"]}`);
    }
    expect(iconNameOfEnvItem(s, it)).toBe("Star");
    expect(iconNameOfEnvGroup(s, gid)).toBe("Sparkles");
  });

  it("createItemInGroup carries it too", () => {
    const s = newTestService();
    const g = dispatchJSON(s, "createGroup", `{"input":{"name":"Holder"}}`);
    if (g["ok"] !== true) {
      throw new Error(`createGroup failed: ${g["error"]}`);
    }
    const res = dispatchJSON(s, "createItemInGroup", `{"groupId":"${String(g["id"])}","input":{"name":"Quick","iconName":"Carrot","value":"v"}}`);
    if (res["ok"] !== true) {
      throw new Error(`createItemInGroup failed: ${res["error"]}`);
    }
    expect(iconNameOfEnvItem(s, String(res["id"]))).toBe("Carrot");
  });

  it("unset iconNames stay absent from the dispatched state blob", () => {
    const s = newTestService();
    mustCreateItemWithIconName(s, "Plain", "");
    const g = dispatchJSON(s, "createGroup", `{"input":{"name":"Plain group"}}`);
    if (g["ok"] !== true) {
      throw new Error(`createGroup failed: ${g["error"]}`);
    }
    expect(stateJSON(s)).not.toContain('"iconName"');
  });

  it("the envelope emits iconName at the icon position (the wire key order)", () => {
    const s = newTestService();
    const res = dispatchJSON(s, "createItem", `{"input":{"name":"Positioned","icon":"🐙","iconName":"Utensils","value":"v"}}`);
    if (res["ok"] !== true) {
      throw new Error(`createItem failed: ${res["error"]}`);
    }
    const id = String(res["id"]);
    const it = s.GetState().data.items.find((x) => x.id === id);
    if (it === undefined) {
      throw new Error("item not in state");
    }
    expect(Object.keys(it).slice(0, 5).join(",")).toBe("id,name,icon,iconName,key");
    // The marshaled blob carries the same order (the desktop's embedded-
    // struct position — icon, then iconName, then key).
    expect(stateJSON(s)).toContain(`"icon":"🐙","iconName":"Utensils","key"`);
  });
});
