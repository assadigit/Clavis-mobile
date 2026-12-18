/**
 * CLAVIS — S9 (2026-12-18) regression pins: the search semantics repair
 * mirrored from the desktop's S2 §134 round. These mirror the desktop's
 * own pin files case-for-case:
 *  - internal/search/s2_test.go + frontend search-s2.test.ts: the
 *    short-word guard, the coverage floor, "ghtk" kept, the content token
 *    rule (token prefix / whole run / segment walk — the cross-token
 *    scatter closed);
 *  - internal/search/content_test.go: the fa scatter case, the AND rule,
 *    the name-only word never content-matching.
 *
 * The engine here folds content INTO the entry (the mobile's §126 W2
 * architecture, unchanged — no redesign); the guards ride the same
 * semantics: per-word metadata matching (prefix or guarded subsequence)
 * plus content via tokenMatch only.
 */
import { describe, expect, it } from "vitest";
import { StarterVault, type VaultData } from "../store/model";
import { NewUUID } from "../store/normalize";
import {
  BuildEntries,
  Search,
  SHORT_WORD_MAX,
  SUBSEQ_COVER_DIVISOR,
  buildSearchEntries,
  searchEntries,
  tokenMatch,
  type SearchEntry,
} from "./search";

function vault(...entries: ((v: VaultData) => void)[]): VaultData {
  const v = StarterVault("test", NewUUID, new Date());
  for (const fn of entries) {
    fn(v);
  }
  return v;
}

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

function ids(entries: SearchEntry[]): string[] {
  return entries.map((e) => e.id);
}

describe("S9 parity — the constants agree with the desktop's engine", () => {
  it("SHORT_WORD_MAX = 2 and SUBSEQ_COVER_DIVISOR = 4 (§134's pair, both mirrors)", () => {
    expect(SHORT_WORD_MAX).toBe(2);
    expect(SUBSEQ_COVER_DIVISOR).toBe(4);
  });
});

describe("S9 parity — the short-word guard (s2_test.go TestS2ShortWordGuard)", () => {
  it("a 1–2 rune word matches only as a name prefix/exact — never floods", () => {
    const v = vault((vd) => {
      itemWith(vd, "i1", "GitHub token", "");
      itemWith(vd, "i2", "Grafana token", "");
    });
    const e = buildSearchEntries(v);
    expect(ids(searchEntries("g", e))).toEqual(["i1", "i2"]); // "g" prefixes BOTH names
    expect(ids(searchEntries("f", e))).toEqual([]); // nobody's name prefix; subsequence closed
    expect(ids(searchEntries("to", e))).toEqual([]); // the old fuzzy tier would have matched both
  });
});

describe("S9 parity — the coverage floor (s2_test.go TestS2CoverageFloor)", () => {
  it("ghtk covers 4 of 12 runes of GitHub token — the spec example KEEPS working", () => {
    const v = vault((vd) => {
      itemWith(vd, "i1", "GitHub token", "");
      itemWith(vd, "i2", "Grafana token", "");
    });
    expect(ids(searchEntries("ghtk", buildSearchEntries(v)))).toEqual(["i1"]);
  });
});

describe("S9 parity — the content token rule (s2_test.go TestS2ContentTokenRule)", () => {
  const grafana = "FAKE-grafana-token-9988776655";
  const lighthouse =
    "fake prompt — a cinematic wide shot of a lighthouse at dawn,\nslow dolly forward, volumetric fog, warm rim light on the rocks,\nshot on 35mm film, muted teal-and-amber palette, gentle grain.\n\n(negative: text, watermark, oversaturated colors.)";

  it("tokenMatch mirrors the desktop Go engine's verdicts case-for-case", () => {
    expect(tokenMatch("graf", grafana)).toBe(true); // token prefix
    expect(tokenMatch("graf", lighthouse)).toBe(false); // the cross-token scatter is CLOSED
    expect(tokenMatch("proddb", "postgres://prod-db-7.example.internal")).toBe(false); // scatter
    expect(tokenMatch("postgres", "postgres://prod-db-7.internal")).toBe(true); // token prefix
    expect(tokenMatch("prod-db-7", "postgres://prod-db-7.example.internal")).toBe(true); // segment walk
  });

  it("the fa scatter is closed; the whole fa token still matches (content_test.go TestContentMatchesFarsiContent)", () => {
    const v = vault((vd) => {
      itemWith(vd, "fa", "کارت بانکی", "شمارهٔ کارت ۶۰۳۷-۹۹۱۲");
    });
    expect(ids(Search("۶۰۳۷", BuildEntries(v, { content: true })))).toEqual(["fa"]); // the whole fa token
    expect(ids(Search("شرت", BuildEntries(v, { content: true })))).toEqual([]); // the fa scatter — closed
  });

  it("AND across words on one entry's content holds; cross-entry words do not match (content_test.go TestContentMatchesAndWords)", () => {
    const v = vault((vd) => {
      itemWith(vd, "a", "A", "postgres://prod-db-7.internal");
      itemWith(vd, "b", "B", "mysql://staging-db-2.internal");
    });
    const e = BuildEntries(v, { content: true });
    expect(ids(Search("postgres prod", e))).toEqual(["a"]);
    expect(ids(Search("mysql staging", e))).toEqual(["b"]);
    expect(ids(Search("postgres mysql", e))).toEqual([]);
  });

  it("a name-only word never content-matches — the metadata index still finds it (content_test.go TestContentMatchesNameOnlyNeverMatches)", () => {
    const v = vault((vd) => {
      itemWith(vd, "a", "GitHub token", "postgres://prod-db-7");
    });
    const e = BuildEntries(v, { content: true });
    expect(ids(Search("github", e))).toEqual(["a"]); // the metadata surface
    expect(ids(Search("prod-db-7", BuildEntries(v)))).toEqual([]); // values never match the metadata index
  });

  it("the S1 audit's live case: graf finds the Grafana value and the Grafana name — never the lighthouse (the harness baseline's defect, now closed)", () => {
    const v = vault((vd) => {
      itemWith(vd, "graf", "FAKE Grafana token", "FAKE-grafana-token-9988776655");
      itemWith(vd, "light", "FAKE Lighthouse prompt", lighthouse);
      itemWith(vd, "doc", "FAKE Credentials file", "GITHUB_TOKEN=FAKE-ghp-0000000000000000");
    });
    const e = BuildEntries(v, { content: true });
    /* "graf": the Grafana name (prefix) + the Grafana value (token prefix)
     * only — the lighthouse prompt and the credentials file no longer ride
     * the scatter. (The GITHUB_TOKEN line does not contain "graf" as a
     * token — the pre-S9 baseline capture's extra rows are gone.) */
    expect(ids(Search("graf", e))).toEqual(["graf"]);
  });

  it("a short word still content-matches as a token prefix — the documented asymmetry (search.go:249-254)", () => {
    const v = vault((vd) => {
      itemWith(vd, "a", "Unrelated", "FAKE-ghp-0000000000000000");
    });
    const e = BuildEntries(v, { content: true });
    expect(ids(Search("fa", e))).toEqual(["a"]); // the 2-rune token prefix over the long content tokens
    expect(ids(Search("fz", e))).toEqual([]); // ...but no scatter, and no metadata fuzzy
  });
});
