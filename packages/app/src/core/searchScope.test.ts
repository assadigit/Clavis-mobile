/**
 * §126 W2 suite — the APP-side scope wiring (node-pure, the fa-seam/
 * libraryModel discipline): what the device would show is asserted at the
 * model seam — buildLibraryModel's content pair exists only when the
 * toggle is OFF (the default) and the store's full VaultData was handed
 * in; filterAndRank + buildQuickRows prefer the content index then; and
 * the G3 proof at the model level (the redacted snapshot never carries
 * the content, the vault bytes never change).
 *
 * The §110 rule holds: no RN imports in this graph (libraryModel.ts and
 * quickSheetModel.ts are pure; the SecureStore seam is mocked away — the
 * searchPref module is not imported here at all).
 */
import { describe, expect, it } from "vitest";
import {
  buildLibraryModel,
  filterAndRank,
} from "./libraryModel";
import { buildQuickRows } from "./quickSheetModel";
import { NewUUID, NormalizeVault } from "@clavis/core";
import { StarterVault, type VaultData } from "@clavis/core";
import type { StateEnvelope } from "./serviceClient";

/** The store's full VaultData with a value-bearing item + a doc group. */
function fullVault(): VaultData {
  const v = StarterVault("test", NewUUID, new Date());
  v.items.push({
    id: "i1",
    name: "Unrelated name",
    key: "",
    value: "postgres://prod-db-7.example.internal",
    note: "",
    categoryId: null,
    tags: [],
    isSecret: true,
    fields: [{ name: "Expiry city", value: "Tehran" }],
    pinned: false,
    useCount: 0,
    lastUsedAt: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    deletedAt: null,
  });
  v.groups.push({
    id: "doc1",
    name: "Release checklist",
    categoryId: null,
    tags: [],
    itemIds: [],
    mode: "document",
    document: "rotate the staging tokens every ninety days",
    pinned: false,
    useCount: 0,
    lastUsedAt: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    deletedAt: null,
  });
  return v;
}

/** The redacted envelope of the same vault — values "" and document absent
 * (the service's redactState shape, reproduced at the seam the model
 * reads). */
function envelopeOf(v: VaultData): StateEnvelope {
  return {
    data: {
      schemaVersion: v.schemaVersion,
      appVersion: v.appVersion,
      encryption: v.encryption,
      settings: v.settings,
      categories: v.categories,
      items: v.items.map((it) => ({
        ...it,
        value: "", // D12 §1: values never cross
        ...(it.visibility !== undefined ? {} : {}),
        ...(it.fields !== undefined
          ? { fields: it.fields.map((f) => ({ name: f.name })), fieldsCount: it.fields.length }
          : {}),
      })),
      groups: v.groups.map((g) => ({ ...g, document: undefined })),
    },
    backups: [],
    readOnly: false,
    readOnlyReason: null,
    recoveredNotice: null,
    dataDir: "/tmp",
    appVersion: "test",
  } as unknown as StateEnvelope;
}

describe("the model seam under the scope toggle (§126 W2)", () => {
  const v = fullVault();
  const env = envelopeOf(v);

  it("toggle OFF (the DEFAULT): the content pair is built; filterAndRank finds the item by its VALUE", () => {
    const model = buildLibraryModel(env, v, false);
    expect(model.searchRedact).toBe(false);
    expect(model.contentEntries).not.toBeNull();
    expect(model.contentSearchIndex).not.toBeNull();
    const rows = filterAndRank(model, { view: "all" }, "prod-db-7");
    expect(rows.map((r) => r.id)).toEqual(["i1"]);
    // The row reveals the NAME, never the matched text — rows carry no
    // value bytes (the redacted snapshot built them).
    expect(rows[0]!.name).toBe("Unrelated name");
  });

  it("the Quick sheet's pool finds the doc group by its DOCUMENT text when OFF", () => {
    const model = buildLibraryModel(env, v, false);
    const rows = buildQuickRows(model, "ninety");
    expect(rows.map((r) => r.id)).toContain("doc1");
  });

  it("toggle ON: the content pair is NULL and the same queries find nothing — today's §59 behavior", () => {
    const model = buildLibraryModel(env, v, true);
    expect(model.searchRedact).toBe(true);
    expect(model.contentEntries).toBeNull();
    expect(model.contentSearchIndex).toBeNull();
    expect(filterAndRank(model, { view: "all" }, "prod-db-7")).toEqual([]);
    expect(filterAndRank(model, { view: "all" }, "tehran")).toEqual([]);
    expect(buildQuickRows(model, "ninety").map((r) => r.id)).not.toContain("doc1");
  });

  it("a name query still finds the row under BOTH scopes (the §59 index is intact either way)", () => {
    for (const redact of [false, true]) {
      const model = buildLibraryModel(env, v, redact);
      expect(filterAndRank(model, { view: "all" }, "unrelated").map((r) => r.id)).toEqual(["i1"]);
    }
  });

  it("the G3 proof at the model level: the model carries no value bytes anywhere it renders", () => {
    const model = buildLibraryModel(env, v, false);
    // The ROWS (what renders) are built from the redacted snapshot — no
    // value, no document, no field values. (A doc group's docChars hint
    // crosses as a number, but this seam envelope doesn't compute it —
    // the row's rendered fields carry nothing textual.)
    for (const row of model.rows) {
      if (row.kind === "item" && row.visibility !== "full") {
        expect(row.value).toBe("");
        expect(row.valueLast4).toBe("");
      }
    }
    // The content-bearing INDEX exists in memory only — the vault object
    // itself is untouched (byte-identical), and the envelope has no
    // content fields to render.
    expect(JSON.stringify(v).includes("prod-db-7")).toBe(true); // the source still holds it
    expect(JSON.stringify(env.data).includes("prod-db-7")).toBe(false); // the envelope NEVER does
    expect(JSON.stringify(model.rows)).not.toContain("prod-db-7"); // rows never do
  });

  it("the null-fullData path (the node-pure default) yields NO content pair — the §59 default holds", () => {
    const model = buildLibraryModel(env); // no fullData, redact defaults true
    expect(model.contentEntries).toBeNull();
    expect(model.searchRedact).toBe(true);
  });
});

describe("NormalizeVault discipline (G3 — the vault format never changes)", () => {
  it("a full round-trip through the store's normalize carries no trace of any index field", () => {
    const v = fullVault();
    const json = JSON.stringify(v);
    const [data, ok] = NormalizeVault(JSON.parse(json), "test", "2026-01-01T00:00:00.000Z", NewUUID);
    expect(ok).toBe(true);
    const out = JSON.stringify(data);
    expect(out.includes('"content"')).toBe(false); // no index field ever persists
    expect(out.includes("prod-db-7")).toBe(true); // the VALUE persists — the vault is the vault
    expect(data.schemaVersion).toBe(v.schemaVersion); // never bumped
  });
});
