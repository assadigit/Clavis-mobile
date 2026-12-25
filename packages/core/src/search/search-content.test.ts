/**
 * CLAVIS — the §126 W2 content-index tests (the §59 amendment,
 * search-only). These pin the full-content scope the owner asked for:
 * item VALUES, custom-field VALUES and group DOCUMENT text match at tier 1
 * — a value hit ranks like a note hit, a name hit always outranks it.
 *
 * The §59 parity pins that MUST stay green unchanged live in
 * search.test.ts / search-frontend.test.ts:
 *  - TestPlainWordMatching's "secret value must not match" — the DEFAULT
 *    BuildEntries (no opts) builds no content field at all, so the
 *    values-never-matched rule holds byte-identically on the default path;
 *  - the UIVaultData parity harness — the redacted input yields "" content
 *    (no field at all), index-identical to today's.
 *
 * This file pins the AMENDED behavior — the toggle OFF (the default the
 * OWNER chose: nothing redacted = the full content search):
 *  - content-hit cases: item value, custom-field value, group document;
 *  - a MASKED item is still found by its value (visibility never gates
 *    the index — the row reveals the name, never the matched text);
 *  - ranking: a name hit beats a content hit (tiers 3/2 vs 1);
 *  - fa-language content matches (Persian values, rune-wise subsequence);
 *  - the G3 proof: the content field exists only in MEMORY — a vault
 *    round-trip / export carries no trace of it (the vault bytes never
 *    change; the index is derived, never persisted);
 *  - the toggle-ON gate: opts.content absent/false → the content field is
 *    ABSENT on every entry — today's §59 index, byte-identical behavior.
 */
import { describe, expect, it } from "vitest";
import { StarterVault, type VaultData } from "../store/model";
import { NewUUID } from "../store/normalize";
import { BuildEntries, Search, buildSearchEntries } from "./search";
import type { UIVaultData } from "../service/service";

/** vault: StarterVault plus mutating closures (search.test.ts's shape). */
function vault(...entries: ((v: VaultData) => void)[]): VaultData {
  const v = StarterVault("test", NewUUID, new Date());
  for (const fn of entries) {
    fn(v);
  }
  return v;
}

/** item: the full store Item with the given value + optional fields. */
function itemWith(
  v: VaultData,
  id: string,
  name: string,
  value: string,
  fields?: Array<{ name: string; value: string }>,
): void {
  v.items.push({
    id,
    name,
    key: "",
    value,
    note: "",
    categoryId: null,
    tags: [],
    isSecret: true,
    ...(fields !== undefined ? { fields } : {}),
    pinned: false,
    useCount: 0,
    lastUsedAt: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    deletedAt: null,
  });
}

/** ids over Search's result. */
function ids(entries: Array<{ id: string }>): string[] {
  return entries.map((e) => e.id);
}

describe("content index (§126 W2 — the toggle OFF, the default)", () => {
  it("an item is found by its VALUE", () => {
    const v = vault((vd) => {
      itemWith(vd, "a", "Unrelated name", "postgres://prod-db-7.example.internal");
    });
    const e = BuildEntries(v, { content: true });
    expect(ids(Search("prod-db-7", e))).toEqual(["a"]);
    // S9 (2026-12-18, the S2 §134 mirror): the cross-token scatter is
    // CLOSED — "proddb" is not a token prefix, not a whole run inside one,
    // not a segment walk; the old unbounded subsequence (this suite's own
    // pre-S9 pin EXPECTED it) is gone.
    expect(ids(Search("proddb", e))).toEqual([]);
    expect(ids(Search("zzz", e))).toEqual([]); // no match, no hit
    expect(ids(Search("prod otherword", e))).toEqual([]); // two words, each must match
  });

  it("an item is found by a custom-field VALUE (field names still match too)", () => {
    const v = vault((vd) => {
      itemWith(vd, "p", "Postal", "4656757", [
        { name: "Expiry city", value: "Tehran" },
      ]);
    });
    const e = BuildEntries(v, { content: true });
    expect(ids(Search("tehran", e))).toEqual(["p"]); // the FIELD VALUE — §59's never-matched word, now matched
    expect(ids(Search("expiry", e))).toEqual(["p"]); // the field NAME still matches (§59, unchanged)
  });

  it("a document GROUP is found by its document text", () => {
    const v = vault((vd) => {
      vd.groups.push({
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
    });
    const e = BuildEntries(v, { content: true });
    expect(ids(Search("ninety", e))).toEqual(["doc1"]);
    expect(ids(Search("staging", e))).toEqual(["doc1"]);
  });

  it("a MASKED item (visibility absent) is still found by its value — visibility never gates the index", () => {
    const v = vault((vd) => {
      // No visibility key at all — the masked default; isSecret true.
      itemWith(vd, "m", "Server key", "ssh-rsa AAAAB3Nza-production-host");
    });
    const e = BuildEntries(v, { content: true });
    expect(ids(Search("ssh-rsa", e))).toEqual(["m"]);
    // The hit reveals the ROW (its name), never the matched text:
    // Search returns the entry; entry.name is the name, and the content
    // field is the only place the value lives (memory-only, never rendered).
    expect(e[0]!.name).toBe("Server key");
  });

  it("ranking: a name hit beats a content hit (tiers 3/2 vs 1)", () => {
    const v = vault((vd) => {
      itemWith(vd, "byvalue", "Unrelated", "the word gherkin appears here");
      itemWith(vd, "byname", "Gherkin guide", "nothing relevant");
      itemWith(vd, "byprefix", "Gherkin-style steps", "nothing here either");
    });
    const got = ids(Search("gherkin", BuildEntries(v, { content: true })));
    // exact name (tier 3) > name prefix (tier 2) > value hit (tier 1)
    expect(got).toEqual(["byname", "byprefix", "byvalue"]);
  });

  it("fa-language content matches (Persian values, code-point subsequence)", () => {
    const v = vault((vd) => {
      itemWith(vd, "fa1", "نام بی‌ربط", "رمز تولید‌شده در تهران");
    });
    const e = BuildEntries(v, { content: true });
    expect(ids(Search("تهران", e))).toEqual(["fa1"]); // a Persian word inside the value
    expect(ids(Search("رمز", e))).toEqual(["fa1"]); // value prefix
  });

  it("the content token rule (S9 §134 mirror): a token prefix / whole run / segment walk — never a scatter", () => {
    const v = vault((vd) => {
      itemWith(vd, "fz", "Unrelated", "kentucky-fried-chicken");
    });
    const e = BuildEntries(v, { content: true });
    /* S9 (2026-12-18): "kfc" is a cross-token scatter over [kentucky fried
     * chicken] — the pre-S9 fuzzy expectation is re-aimed to the token
     * rule's verdict: closed. A separator-bearing word whose segments
     * walk the tokens still matches. */
    expect(ids(Search("kfc", e))).toEqual([]);
    expect(ids(Search("kentucky-fried", e))).toEqual(["fz"]); // segments [kentucky, fried] walk the tokens
    expect(ids(Search("fried", e))).toEqual(["fz"]); // a whole token
  });

  it("AND across words holds with content: both words must match somewhere", () => {
    const v = vault((vd) => {
      itemWith(vd, "and1", "Unrelated", "alpha bravo charlie");
      itemWith(vd, "and2", "Unrelated", "alpha only");
    });
    const e = BuildEntries(v, { content: true });
    expect(ids(Search("alpha bravo", e))).toEqual(["and1"]);
  });
});

describe("the toggle ON gate (§59 restored — the content field is not built)", () => {
  it("opts.content absent → NO entry carries a content field (today's index, byte-identical)", () => {
    const v = vault((vd) => {
      itemWith(vd, "a", "Unrelated", "VALUE-secret-here", [{ name: "City", value: "Tehran" }]);
    });
    for (const e of [BuildEntries(v), BuildEntries(v, {}), BuildEntries(v, { content: false })]) {
      for (const entry of e) {
        expect(entry.content).toBeUndefined();
      }
      // And the behavior is today's: the value never matches.
      expect(ids(Search("value-secret", e))).toEqual([]);
      expect(ids(Search("tehran", e))).toEqual([]);
    }
  });

  it("content:true → the field is present; the same vault WITH the toggle ON loses the content hits (byte-identical to §59)", () => {
    const v = vault((vd) => {
      itemWith(vd, "a", "Unrelated", "VALUE-secret-here");
    });
    expect(BuildEntries(v, { content: true })[0]!.content).toBe("VALUE-secret-here");
    expect(ids(Search("value-secret", BuildEntries(v, { content: true })))).toEqual(["a"]);
    expect(ids(Search("value-secret", BuildEntries(v)))).toEqual([]);
  });
});

describe("the UIVaultData parity harness (the redacted input never yields content)", () => {
  it("a redacted UIVaultData input is index-identical with or without opts.content — the values are gone before the index", () => {
    // The redacted view of the same vault: value "", fields name-only.
    const ui: UIVaultData = {
      schemaVersion: 1,
      appVersion: "test",
      encryption: { enabled: false },
      settings: StarterVault("t", NewUUID, new Date()).settings,
      categories: [],
      items: [
        {
          id: "u1",
          name: "Unrelated",
          icon: undefined,
          key: "",
          value: "", // D12 §1: values never cross
          note: "",
          categoryId: null,
          tags: [],
          isSecret: true,
          pinned: false,
          useCount: 0,
          lastUsedAt: null,
          createdAt: "2026-01-01T00:00:00.000Z",
          updatedAt: "2026-01-01T00:00:00.000Z",
          deletedAt: null,
          fields: [{ name: "City" }], // name-only view
          fieldsCount: 1,
        },
      ],
      groups: [],
    };
    for (const e of [
      BuildEntries(ui),
      BuildEntries(ui, { content: true }),
      buildSearchEntries(ui, { content: true }),
    ]) {
      for (const entry of e) {
        expect(entry.content).toBeUndefined();
      }
      expect(ids(Search("anything-in-a-value", e))).toEqual([]);
    }
  });
});

describe("the G3 proof — the content index is memory-only, the vault bytes never change", () => {
  it("BuildEntries never mutates the vault it indexes (values read, not written)", () => {
    const v = vault((vd) => {
      itemWith(vd, "a", "Unrelated", "VALUE-secret-here", [{ name: "City", value: "Tehran" }]);
    });
    const before = JSON.stringify(v);
    BuildEntries(v, { content: true });
    buildSearchEntries(v, { content: true });
    Search("tehran", BuildEntries(v, { content: true }));
    expect(JSON.stringify(v)).toBe(before); // byte-identical — the round-trip proof
  });

  it("an export/import cycle carries no trace of the index (the index is derived, never persisted)", () => {
    // The exported vault is the SAME JSON the store holds — the content
    // field exists only on the SearchEntry objects in memory, and those
    // never enter a persisted shape (no schemaVersion change, G3).
    const v = vault((vd) => {
      itemWith(vd, "a", "Unrelated", "VALUE-secret-here");
    });
    const exported = JSON.parse(JSON.stringify(v)) as VaultData;
    expect(exported.schemaVersion).toBe(v.schemaVersion); // 1 — never bumped
    expect((exported as unknown as Record<string, unknown>)["content"]).toBeUndefined();
    expect((exported.items[0] as unknown as Record<string, unknown>)["content"]).toBeUndefined();
    // And re-indexing the round-tripped vault still finds the value.
    expect(ids(Search("value-secret", BuildEntries(exported, { content: true })))).toEqual(["a"]);
  });
});
