/**
 * CLAVIS — custom fields + per-item visibility (desktop v1.17.0 DECISIONS
 * §59 — Phase 2.5, the mobile port, §116). One-to-one mirror of the
 * desktop's `internal/store/customfields_test.go` at tag v1.17.0: round-trip
 * and CRUD tests for the additive Item fields — byte-identity for untouched
 * vaults, byte-exact round-trips for vaults that carry the new keys (the
 * phone-style canonical bytes), the pinned JSON key ORDER (the port's own
 * contract with the desktop's v1.17.0), patch semantics, and the deep-copy
 * guarantees on split/duplicate/undo. Failure messages carry labels and ids
 * only — never values.
 */
import { afterEach, describe, expect, it } from "vitest";
import { New } from "./store";
import type { ImportedFile, ItemPatch, NewItem, Store } from "./store";
import { marshalJSON } from "./json";
import { FieldKey } from "../exchange/dotenv";
import { ExportEntryMarkdown, ExportEntryText, ImportFilesApply } from "./import";
import { DefaultSettings, NormalizeVisibility, VisibilityFull, VisibilityPartial } from "./model";
import type { Category, CustomField, Group, Item, VaultData } from "./model";
import { cleanupFixtures, mustGroup, mustItem, newFixture, nodePersistPort, readDataFile, writeDataFile } from "./test-utils";

afterEach(cleanupFixtures);

function fieldsOf(id: string, s: Store): CustomField[] | undefined {
  const it = s.State().data.items.find((i) => i.id === id);
  return it?.fields;
}

function visibilityOf(id: string, s: Store): string | undefined {
  const it = s.State().data.items.find((i) => i.id === id);
  return it?.visibility;
}

/**
 * canonicalPhoneStyleVault builds the exact bytes a phone (or the desktop's
 * v1.17.0) writes for one item carrying icon + fields + visibility, so the
 * test can pin that a load→re-marshal cycle never rewrites or reorders them.
 * (Go's canonicalPhoneStyleVault — the desktop's own test text; this side
 * writes the same bytes through the same marshalJSON discipline.)
 */
function canonicalPhoneStyleVault(): string {
  const v: VaultData = {
    schemaVersion: 1,
    appVersion: "0.13.0",
    encryption: { enabled: false },
    settings: DefaultSettings(),
    categories: [{ id: "c1", name: "Credentials", sortOrder: 0 }] satisfies Category[],
    items: [
      {
        id: "i1",
        name: "Postal code",
        icon: "📮",
        key: "",
        value: "4656757",
        note: "",
        categoryId: "c1",
        tags: [],
        isSecret: false,
        fields: [
          { name: "City", value: "Tehran" },
          { name: "PIN", value: "1234" },
        ],
        visibility: VisibilityPartial,
        pinned: false,
        useCount: 0,
        lastUsedAt: null,
        createdAt: "2026-12-01T10:00:00.000Z",
        updatedAt: "2026-12-01T10:00:00.000Z",
        deletedAt: null,
      } satisfies Item,
    ],
    groups: [
      {
        id: "g1",
        name: "Phone group",
        icon: "🔑",
        categoryId: null,
        tags: [],
        itemIds: ["i1"],
        pinned: false,
        useCount: 0,
        lastUsedAt: null,
        createdAt: "2026-12-01T10:00:00.000Z",
        updatedAt: "2026-12-01T10:00:00.000Z",
        deletedAt: null,
      } satisfies Group,
    ],
  };
  return marshalJSON(v);
}

describe("customfields (store, §59)", () => {
  it("TestNewKeysRoundTripByteExact", () => {
    const want = canonicalPhoneStyleVault();
    const dir = newFixture().dir;
    writeDataFile(dir, want);
    const opened = New(dir, "0.14.0", nodePersistPort());
    if (!opened.ok) {
      throw new Error(`New: ${opened.error}`);
    }
    const s = opened.store;
    const got = s.ReadVaultBytes();
    expect(got).toBe(want);
    // And the in-memory state kept everything.
    const it = s.State().data.items[0]!;
    expect(it.icon).toBe("📮");
    expect(it.fields?.length).toBe(2);
    expect(it.fields?.[0]?.name).toBe("City");
    expect(it.fields?.[1]?.value).toBe("1234");
    expect(it.visibility).toBe(VisibilityPartial);
    expect(s.State().data.groups[0]?.icon).toBe("🔑");
  });

  it("TestNewKeyOrderPinned", () => {
    const f = newFixture();
    const s = f.s;
    const r = s.CreateItem({
      name: "Ordered",
      value: "v",
      isSecret: false,
      shared: true,
      fields: [{ name: "A", value: "1" }],
      visibility: VisibilityFull,
    } satisfies NewItem);
    if (!r.ok) {
      throw new Error(`CreateItem: ${r.error}`);
    }
    // The icon position is pinned on the phone-style canonical text (a
    // desktop-created item never writes an icon — the desktop only preserves
    // icons loaded from the phone's vaults). Slice the item's own block: the
    // category's "name" would otherwise match first.
    const phone = canonicalPhoneStyleVault();
    const pStart = phone.indexOf(`"id": "i1"`);
    const pBlock = phone.slice(pStart);
    const pIdx = (key: string): number => pBlock.indexOf(`"${key}"`);
    expect(pIdx("name")).toBeLessThan(pIdx("icon"));
    expect(pIdx("icon")).toBeLessThan(pIdx("key"));

    const raw = readDataFile(f.dir);
    const start = raw.indexOf(`"id": "${r.item.id}`);
    const block = raw.slice(start);
    const idx = (key: string): number => block.indexOf(`"${key}"`);
    expect(idx("shared")).toBeLessThan(idx("fields"));
    expect(idx("fields")).toBeLessThan(idx("visibility"));
    expect(idx("visibility")).toBeLessThan(idx("pinned"));
  });

  it("TestOldVaultStaysByteIdentical", () => {
    const f = newFixture();
    const s = f.s;
    s.CreateItem({ name: "Old item", value: "v", key: "OLD_KEY", isSecret: true, shared: true, pinned: true, tags: ["old"] });
    s.CreateGroup({ name: "Old group", itemIds: [] });
    const before = readDataFile(f.dir);
    expect(before).not.toContain("fields");
    expect(before).not.toContain("visibility");
    expect(before).not.toContain("icon");
    const opened2 = New(f.dir, "0.14.0", nodePersistPort());
    if (!opened2.ok) {
      throw new Error(`re-New: ${opened2.error}`);
    }
    const after = opened2.store.ReadVaultBytes();
    expect(after).toBe(before);
  });

  it("TestNormalizeNewKeysCoercion", () => {
    const dir = newFixture().dir;
    writeDataFile(dir, `{
  "schemaVersion": 1,
  "appVersion": "0.13.0",
  "encryption": {"enabled": false},
  "settings": {"shortcut": "Ctrl+Shift+Space", "startWithWindows": true, "solidMode": false, "glassIntensity": 100, "showLast4": true, "managerBounds": null},
  "categories": [],
  "items": [
    {"id": "a", "name": "A", "key": "", "value": "", "note": "", "categoryId": null, "tags": [], "isSecret": false, "visibility": "weird", "pinned": false, "useCount": 0, "lastUsedAt": null, "createdAt": "2026-12-01T10:00:00.000Z", "updatedAt": "2026-12-01T10:00:00.000Z", "deletedAt": null},
    {"id": "b", "name": "B", "key": "", "value": "", "note": "", "categoryId": null, "tags": [], "isSecret": false, "fields": [], "pinned": false, "useCount": 0, "lastUsedAt": null, "createdAt": "2026-12-01T10:00:00.000Z", "updatedAt": "2026-12-01T10:00:00.000Z", "deletedAt": null},
    {"id": "c", "name": "C", "key": "", "value": "", "note": "", "categoryId": null, "tags": [], "isSecret": false, "fields": [{"name": "keep", "value": "1"}, {"value": 9}, "junk"], "pinned": false, "useCount": 0, "lastUsedAt": null, "createdAt": "2026-12-01T10:00:00.000Z", "updatedAt": "2026-12-01T10:00:00.000Z", "deletedAt": null}
  ],
  "groups": []
}`);
    const opened = New(dir, "0.14.0", nodePersistPort());
    if (!opened.ok) {
      throw new Error(`New: ${opened.error}`);
    }
    const s = opened.store;
    expect(visibilityOf("a", s)).toBeUndefined();
    expect(fieldsOf("b", s)).toBeUndefined();
    const got = fieldsOf("c", s);
    expect(got?.length).toBe(2);
    expect(got?.[0]?.name).toBe("keep");
    expect(got?.[0]?.value).toBe("1");
    expect(got?.[1]?.name).toBe("");
    expect(got?.[1]?.value).toBe("");
  });

  it("TestFieldsAndVisibilityCRUD", () => {
    const f = newFixture();
    const s = f.s;
    const r = s.CreateItem({
      name: "Postal code",
      value: "4656757",
      isSecret: false,
      fields: [
        { name: "City", value: "Tehran" },
        { name: "", value: "" },
      ],
      visibility: VisibilityFull,
    } satisfies NewItem);
    if (!r.ok) {
      throw new Error(`CreateItem: ${r.error}`);
    }
    const id = r.item.id;
    expect(fieldsOf(id, s)?.length).toBe(1);
    expect(fieldsOf(id, s)?.[0]?.name).toBe("City");
    expect(visibilityOf(id, s)).toBe(VisibilityFull);
    // Replace the list.
    const ureplace = s.UpdateItem(id, { fields: [{ name: "City", value: "Shiraz" }, { name: "PIN", value: "99" }] } satisfies ItemPatch);
    if (!ureplace.ok) {
      throw new Error(`UpdateItem: ${ureplace.error}`);
    }
    const replaced = fieldsOf(id, s);
    expect(replaced?.length).toBe(2);
    expect(replaced?.[0]?.value).toBe("Shiraz");
    expect(replaced?.[1]?.name).toBe("PIN");
    // Absent patch key keeps them (name-only patch).
    const uname = s.UpdateItem(id, { name: "Postal code 2" } satisfies ItemPatch);
    if (!uname.ok) {
      throw new Error(`UpdateItem name: ${uname.error}`);
    }
    expect(fieldsOf(id, s)?.length).toBe(2);
    // [] clears.
    const uclear = s.UpdateItem(id, { fields: [] } satisfies ItemPatch);
    if (!uclear.ok) {
      throw new Error(`UpdateItem clear: ${uclear.error}`);
    }
    expect(fieldsOf(id, s)).toBeUndefined();
    // Visibility: set partial, then clear back to masked.
    const upartial = s.UpdateItem(id, { visibility: VisibilityPartial } satisfies ItemPatch);
    if (!upartial.ok) {
      throw new Error(`UpdateItem visibility: ${upartial.error}`);
    }
    expect(visibilityOf(id, s)).toBe(VisibilityPartial);
    const uclearVis = s.UpdateItem(id, { visibility: "" } satisfies ItemPatch);
    if (!uclearVis.ok) {
      throw new Error(`UpdateItem visibility clear: ${uclearVis.error}`);
    }
    expect(visibilityOf(id, s)).toBeUndefined();
    // Junk visibility through the patch coerces to masked.
    const ujunk = s.UpdateItem(id, { visibility: "nonsense" } satisfies ItemPatch);
    if (!ujunk.ok) {
      throw new Error(`UpdateItem visibility junk: ${ujunk.error}`);
    }
    expect(visibilityOf(id, s)).toBeUndefined();
  });

  it("TestSplitDuplicateUndoKeepFields", () => {
    const f = newFixture();
    const s = f.s;
    const it = mustItem(s, "Token", "v");
    const ufields = s.UpdateItem(it.id, { fields: [{ name: "Expiry", value: "2027" }] });
    if (!ufields.ok) {
      throw new Error(`UpdateItem: ${ufields.error}`);
    }
    const g = mustGroup(s, "Deploy", [it.id]);

    // Split for group without a fields patch: the copy keeps the fields.
    const split = s.SplitItemForGroup(it.id, g.id, { value: "v2" });
    if (!split.ok) {
      throw new Error(`SplitItemForGroup: ${split.error}`);
    }
    expect(fieldsOf(split.item.id, s)?.length).toBe(1);
    expect(fieldsOf(split.item.id, s)?.[0]?.name).toBe("Expiry");
    // The original keeps its own (no aliasing: patch the copy, original stays).
    const ucopy = s.UpdateItem(split.item.id, { fields: [{ name: "Rotated", value: "yes" }] });
    if (!ucopy.ok) {
      throw new Error(`UpdateItem copy: ${ucopy.error}`);
    }
    expect(fieldsOf(it.id, s)?.length).toBe(1);
    expect(fieldsOf(it.id, s)?.[0]?.name).toBe("Expiry");

    // Duplicate carries the fields.
    const dup = s.DuplicateItem(it.id);
    if (!dup.ok) {
      throw new Error(`DuplicateItem: ${dup.error}`);
    }
    expect(fieldsOf(dup.item.id, s)?.length).toBe(1);
    expect(fieldsOf(dup.item.id, s)?.[0]?.name).toBe("Expiry");

    // Delete + undo restores them.
    const del = s.DeleteEntry("item", it.id);
    if (!del.ok) {
      throw new Error(`DeleteEntry: ${del.error}`);
    }
    const undo = s.UndoDelete(del.token);
    if (!undo.ok) {
      throw new Error(`UndoDelete: ${undo.error}`);
    }
    expect(fieldsOf(it.id, s)?.length).toBe(1);
    expect(fieldsOf(it.id, s)?.[0]?.name).toBe("Expiry");
  });

  it("TestVisibilityNormalizeValues", () => {
    /* §139 A4: "masked" joins the spelled levels the phone's save writes
     * (the store keeps it; the SERVICE reads it as redacted). The desktop
     * coerces it away — the §139-recorded divergence. */
    const cases: Array<[string, string | undefined]> = [
      ["", undefined],
      ["partial", "partial"],
      ["full", "full"],
      ["FULL", undefined],
      ["masked", "masked"],
      ["junk", undefined],
    ];
    for (const [input, want] of cases) {
      expect(NormalizeVisibility(input)).toBe(want);
    }
  });

  /* ---------------- M3: the copy block + markdown (§59) ---------------- */

  it("TestGroupCopyWithFields", () => {
    const f = newFixture();
    const s = f.s;
    const a = s.CreateItem({
      name: "Deploy token",
      value: "tok",
      key: "DEPLOY_TOKEN",
      isSecret: true,
      fields: [
        { name: "City", value: "Tehran" },
        { name: "", value: "anon" },
      ],
    });
    if (!a.ok) {
      throw new Error(`CreateItem a: ${a.error}`);
    }
    // Second member: its key collides with a's City field's key — the FIRST
    // occurrence (a's field) keeps CITY, the later member gets CITY_2.
    const b = s.CreateItem({
      name: "City config",
      value: "cfg",
      key: "CITY",
      isSecret: false,
      fields: [{ name: "key", value: "K" }], // "key" maps to KEY, never FIELD
    });
    if (!b.ok) {
      throw new Error(`CreateItem b: ${b.error}`);
    }
    const g = mustGroup(s, "Project", [a.item.id, b.item.id]);

    const missing = s.Copy("group", "g-does-not-exist");
    expect(missing.ok).toBe(false);

    const res = s.Copy("group", g.id);
    if (!res.ok) {
      throw new Error(`Copy group: ${res.error}`);
    }
    expect(res.copy.text).toBe("DEPLOY_TOKEN=tok\nCITY=Tehran\nFIELD=anon\nCITY_2=cfg\nKEY=K");
    expect(res.copy.lineCount).toBe(5);
    // The manual-copy fallback returns exactly the same bytes.
    const text = s.GroupCopyText(g.id);
    if (!text.ok) {
      throw new Error(`GroupCopyText: ${text.error}`);
    }
    expect(text.text).toBe("DEPLOY_TOKEN=tok\nCITY=Tehran\nFIELD=anon\nCITY_2=cfg\nKEY=K");
    expect(text.containsSecret).toBe(true);
  });

  it("TestFieldKeyRule", () => {
    const cases: Array<[string, string]> = [
      ["City", "CITY"],
      ["Postal code", "POSTAL_CODE"],
      ["key", "KEY"],
      ["", "FIELD"],
      ["شهر", "FIELD"],
      ["API key (prod)", "API_KEY_PROD"],
      ["  spaced  name ", "SPACED_NAME"],
    ];
    for (const [input, want] of cases) {
      expect(FieldKey(input)).toBe(want);
    }
  });

  it("TestMarkdownFieldsRoundTrip", () => {
    const f = newFixture();
    const s = f.s;
    const r = s.CreateItem({
      name: "Postal code",
      value: "4656757",
      isSecret: false,
      fields: [
        { name: "City", value: "Tehran" },
        { name: "Notes", value: `line1\nline2 "q" \\` },
        { name: "City", value: "second" }, // duplicate name, allowed
      ],
    });
    if (!r.ok) {
      throw new Error(`CreateItem: ${r.error}`);
    }
    const target = ExportEntryMarkdown(s, "item", r.item.id);
    if (!target.ok) {
      throw new Error(`ExportEntryMarkdown: ${target.error}`);
    }
    expect(target.target.body).toContain("field.City: Tehran\n");
    expect(target.target.body).toContain(`field.Notes: "line1\\nline2 \\"q\\" \\\\"`);
    expect(target.target.body).toContain("field.City: second\n");
    // The lines sit between secret: and the closing fence.
    expect(target.target.body.indexOf("secret:")).toBeLessThan(target.target.body.indexOf("field.City:"));
    expect(target.target.body.indexOf("field.City: second")).toBeLessThan(target.target.body.indexOf("\n---\n"));

    // Import back: fields restored in order, names' case kept.
    const f2 = newFixture();
    const imp = ImportFilesApply(f2.s, [{ name: "x.md", content: target.target.body } satisfies ImportedFile], {
      choice: "keepBoth",
      applyAll: false,
      perFile: [],
    });
    if (!imp.ok || imp.summary.added !== 1) {
      throw new Error(`ImportFilesApply: ${imp.ok ? JSON.stringify(imp.summary) : imp.error}`);
    }
    const got = f2.s.State().data.items[0]?.fields;
    expect(got?.length).toBe(3);
    expect(got?.[0]?.name).toBe("City");
    expect(got?.[0]?.value).toBe("Tehran");
    expect(got?.[1]?.name).toBe("Notes");
    expect(got?.[1]?.value).toBe(`line1\nline2 "q" \\`);
    expect(got?.[2]?.name).toBe("City");
    expect(got?.[2]?.value).toBe("second");

    // Old export without field lines still imports (tolerated absence).
    const f3 = newFixture();
    const old = "---\ntype: item\nname: Old\nkey: OLD\nsecret: true\n---\nplain body";
    const impOld = ImportFilesApply(f3.s, [{ name: "old.md", content: old } satisfies ImportedFile], {
      choice: "keepBoth",
      applyAll: false,
      perFile: [],
    });
    if (!impOld.ok) {
      throw new Error(`old .md import failed: ${impOld.error}`);
    }
    expect(f3.s.State().data.items[0]?.fields).toBeUndefined();
  });

  it("TestGroupExportsStayFieldFree", () => {
    const f = newFixture();
    const s = f.s;
    const a = s.CreateItem({
      name: "Item",
      value: "v",
      key: "ITEM",
      isSecret: false,
      fields: [{ name: "Extra", value: "x" }],
    });
    if (!a.ok) {
      throw new Error(`CreateItem: ${a.error}`);
    }
    const g = mustGroup(s, "G", [a.item.id]);

    const md = ExportEntryMarkdown(s, "group", g.id);
    if (!md.ok) {
      throw new Error(`ExportEntryMarkdown: ${md.error}`);
    }
    expect(md.target.body).toBe("---\ntype: group\nname: G\ncategory:\ntags: []\n---\nITEM=v");
    const txt = ExportEntryText(s, "group", g.id);
    if (!txt.ok) {
      throw new Error(`ExportEntryText: ${txt.error}`);
    }
    expect(txt.target.body).toBe("ITEM=v");
    // While the COPY block carries the field line…
    const res = s.Copy("group", g.id);
    if (!res.ok || res.copy.text !== "ITEM=v\nEXTRA=x") {
      throw new Error(`copy block should carry the field line, got ${res.ok ? res.copy.text : res.error}`);
    }
  });
});
