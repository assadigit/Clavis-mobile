/**
 * CLAVIS — search tests (SPEC §10 / §5.1): matching, operators, fuzzy,
 * ranking, empty-query ordering. Secret values are never part of the index.
 *
 * One-to-one port of the desktop's internal/search/search_test.go (v1.16.0):
 * every Go test function is a Vitest case with the Go name verbatim (D§72),
 * fixtures and literals verbatim (synthetic parity pins, not secrets).
 * t.Fatalf → thrown Error (aborts the case); t.Errorf → expect(cond, msg)
 * with the Go message; %v of a []string renders as [a b], %q as "a".
 *
 * Harness translations (search_test.go:14-53), house style per
 * store/test-utils.ts: Go's *string pointer params map to plain values
 * ("" / null), Go's `last *string` param to `string | null`; Go's nil tag
 * slice maps to [] — range over nil iterates zero times, so every engine
 * path (wordTier's tag scan, the #tag filter) behaves identically, and a
 * vault loaded through NormalizeVault always holds arrays anyway.
 */
import { describe, expect, it } from "vitest";
import { StarterVault, type VaultData } from "../store/model";
import { NewUUID } from "../store/normalize";
import { BuildEntries, Search, type Entry } from "./search";

/** vault (search_test.go:14): StarterVault plus mutating closures. */
function vault(...entries: ((v: VaultData) => void)[]): VaultData {
  const v = StarterVault("test", NewUUID, new Date());
  for (const fn of entries) {
    fn(v);
  }
  return v;
}

/** item (search_test.go:22): a full store.Item; the VALUE is never indexed. */
function item(
  v: VaultData,
  id: string,
  name: string,
  key: string,
  note: string,
  catID: string,
  tags: string[] | null,
  pinned: boolean,
  use: number,
  last: string | null,
): void {
  v.items.push({
    id,
    name,
    key,
    value: "VALUE-" + id,
    note,
    categoryId: catID !== "" ? catID : null,
    tags: tags ?? [],
    isSecret: true,
    pinned,
    useCount: use,
    lastUsedAt: last,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    deletedAt: null,
  });
}

/** group (search_test.go:35): Go leaves LastUsedAt nil. */
function group(
  v: VaultData,
  id: string,
  name: string,
  catID: string,
  tags: string[],
  pinned: boolean,
  use: number,
): void {
  v.groups.push({
    id,
    name,
    categoryId: catID !== "" ? catID : null,
    tags,
    itemIds: [],
    pinned,
    useCount: use,
    lastUsedAt: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    deletedAt: null,
  });
}

/** ids (search_test.go:47). */
function ids(entries: Entry[]): string[] {
  return entries.map((e) => e.id);
}

describe("search", () => {
  it("TestPlainWordMatching", () => {
    const v = vault((vd) => {
      item(vd, "a", "GitHub token", "GITHUB_TOKEN", "note text", "", ["github"], false, 0, null);
      item(vd, "b", "Cloudflare token", "CF_TOKEN", "", "", null, false, 0, null);
      group(vd, "g", "Sedanama credentials", "", ["sedanama"], false, 0);
    });
    const e = BuildEntries(v);

    // Name match.
    let got = ids(Search("github", e));
    expect(got.length === 1 && got[0] === "a", `name match: [${got.join(" ")}]`).toBe(true);
    // Key match.
    got = ids(Search("cf_token", e));
    expect(got.length === 1 && got[0] === "b", `key match: [${got.join(" ")}]`).toBe(true);
    // Fuzzy subsequence: "ghtk" → "GitHub token".
    got = ids(Search("ghtk", e));
    expect(got.length === 1 && got[0] === "a", `fuzzy match: [${got.join(" ")}]`).toBe(true);
    // Secret VALUES are never matched ("VALUE-a" is the value of a).
    got = ids(Search("value-a", e));
    expect(got.length === 0, `secret value must not match: [${got.join(" ")}]`).toBe(true);
  });

  it("TestTagAndCategoryOperators", () => {
    const v = vault((vd) => {
      // two categories
      vd.categories.push(
        { id: "cat-cred", name: "Credentials", sortOrder: 0 },
        { id: "cat-prompts", name: "Prompts", sortOrder: 1 },
      );
      item(vd, "a", "Alpha one", "ALPHA", "", "cat-cred", ["alpha", "work"], false, 0, null);
      item(vd, "b", "Alpha two", "", "", "cat-prompts", ["alpha"], false, 0, null);
      item(vd, "c", "Beta", "", "", "cat-prompts", ["home"], false, 0, null);
    });
    const e = BuildEntries(v);

    let got = Search("#alpha", e).length;
    expect(got, `#alpha: ${got} results, want 2`).toBe(2);
    got = Search("#work", e).length;
    expect(got, `#work: ${got} results, want 1`).toBe(1);
    got = Search("@prompts", e).length;
    expect(got, `@prompts: ${got} results, want 2`).toBe(2);
    // Combined with AND.
    got = Search("#alpha @prompts", e).length;
    expect(got, `#alpha @prompts: ${got} results, want 1`).toBe(1);
  });

  it("TestRanking", () => {
    const v = vault((vd) => {
      item(vd, "exact", "deploy", "", "", "", null, false, 0, null);
      item(vd, "prefix", "deploy prod", "", "", "", null, false, 0, null);
      item(vd, "tagged", "Release notes", "", "", "", ["deploy"], false, 0, null);
    });
    const e = BuildEntries(v);
    const got = ids(Search("deploy", e));
    const want = ["exact", "prefix", "tagged"];
    if (got.length !== want.length) {
      throw new Error(`ranking: got ${got.length} results, want ${want.length} ([${got.join(" ")}])`);
    }
    for (let i = 0; i < want.length; i++) {
      if (got[i] !== want[i]) {
        throw new Error(`ranking[${i}] = "${got[i]}", want "${want[i]}" (all: [${got.join(" ")}])`);
      }
    }
  });

  it("TestEmptyQueryOrdering", () => {
    const older = "2026-01-01T00:00:00.000Z";
    const newer = "2026-06-01T00:00:00.000Z";
    const v = vault((vd) => {
      item(vd, "plain", "Plain", "", "", "", null, false, 3, older);
      item(vd, "used", "Used", "", "", "", null, false, 10, older);
      item(vd, "pinned", "Pinned", "", "", "", null, true, 1, older);
      item(vd, "recent", "Recent", "", "", "", null, false, 3, newer);
    });
    const e = BuildEntries(v);
    const got = ids(Search("", e));
    const want = ["pinned", "used", "recent", "plain"]; // pinned > useCount > lastUsedAt
    for (let i = 0; i < want.length; i++) {
      if (got[i] !== want[i]) {
        throw new Error(
          `empty query order[${i}] = "${got[i]}", want "${want[i]}" (all: [${got.join(" ")}])`,
        );
      }
    }
  });

  it("TestDeletedEntriesExcluded", () => {
    const deleted = "2026-01-02T00:00:00.000Z";
    const v = vault((vd) => {
      item(vd, "live", "Live", "", "", "", null, false, 0, null);
      item(vd, "dead", "Dead", "", "", "", null, false, 0, null);
      vd.items[1].deletedAt = deleted;
    });
    const e = BuildEntries(v);
    const got = ids(Search("dead", e));
    expect(got.length === 0, `deleted entries must not be searchable: [${got.join(" ")}]`).toBe(true);
  });

  it("TestSpecExampleGhtk", () => {
    // §5.1: for example "ghtk" finds "GitHub token".
    const v = vault((vd) => {
      item(vd, "x", "GitHub token", "GITHUB_TOKEN", "", "", ["github"], false, 0, null);
    });
    const got = ids(Search("ghtk", BuildEntries(v)));
    expect(got.length === 1, "spec example failed").toBe(true);
  });

  it("TestFieldNamesMatchNeverValues", () => {
    // v1.17.0 §59: custom-field NAMES join the index (prefix and fuzzy like
    // note); field VALUES are never matched.
    const v = vault((vd) => {
      vd.items.push({
        id: "i1",
        name: "Postal",
        key: "",
        value: "4656757",
        note: "",
        categoryId: null,
        tags: [],
        isSecret: true,
        fields: [{ name: "Expiry city", value: "xyzzy-plaintext" }],
        pinned: false,
        useCount: 0,
        lastUsedAt: null,
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
        deletedAt: null,
      });
    });
    const entries = BuildEntries(v);
    expect(ids(Search("expiry", entries)).length).toBe(1);
    /* S9 (2026-12-18, the S2 §134 mirror — the desktop's own re-aim):
     * "ec" is a 2-rune word — the short-word guard closes the subsequence
     * tier to it; it matches only as a name prefix/exact (it is neither
     * for "Postal"). A 3+ rune word still fuzzies when it clears the
     * coverage floor ("eiy" is a subsequence of "expiry city" and
     * 11 ≤ 3×4, so it matches). */
    expect(ids(Search("ec", entries)).length).toBe(0);
    expect(ids(Search("eiy", entries)).length).toBe(1);
    expect(ids(Search("xyzzy", entries)).length).toBe(0);
  });
});
