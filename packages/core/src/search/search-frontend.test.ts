/**
 * CLAVIS — search & ranking tests, the frontend half (SPEC §5.1 / §11.1).
 *
 * Mirrors the desktop's frontend/src/lib/clavis/search.test.ts (v1.16.0):
 * describe/it names verbatim, the fixture vault transcribed unchanged (only
 * the VaultData import moves — from the webview's types.ts to the core
 * store model, whose shapes are identical by D3). The desktop's Go core and
 * its webview copy of the algorithm became ONE module (search.ts), so these
 * cases run against the same reconciled engine as the Go mirror in
 * search.test.ts.
 *
 * Layout note: a SIBLING FILE rather than a second describe block inside
 * search.test.ts — D§72 keeps the Go-mirror surface auditable by itself,
 * and the desktop's two test files stay two files here (SPEC §11.1's
 * one-file sketch is satisfied by the pair; see the report of Task 6-b).
 *
 * The trailing describe block is a MOBILE ADDITION, not a desktop mirror:
 * SPEC §11.1 requires the merged suite to pin the empty-query Recent list
 * ("Recent limit 10", D14) — the desktop's search.test.ts never exercised
 * rows.tsx's buildTopRows, so buildTopEntries (its pure core, ported into
 * search.ts) gets its parity pins here.
 */
import { describe, expect, it } from "vitest";
import {
  buildSearchEntries,
  buildTopEntries,
  compareEntries,
  compareRecent,
  homeEntries,
  parseQuery,
  RECENT_LIMIT,
  searchEntries,
} from "./search";
import { StarterVault, type VaultData } from "../store/model";
import { NewUUID } from "../store/normalize";

function vault(): VaultData {
  return {
    schemaVersion: 1,
    appVersion: "test",
    encryption: { enabled: false },
    settings: {
      shortcut: "Ctrl+Shift+Space",
      startWithWindows: false,
      solidMode: false,
      glassIntensity: 100,
      showLast4: true,
      managerBounds: null,
    },
    categories: [
      { id: "c1", name: "Credentials", sortOrder: 0 },
      { id: "c2", name: "Prompts", sortOrder: 1 },
    ],
    items: [
      {
        id: "i1", name: "GitHub token", key: "GITHUB_TOKEN", value: "", note: "",
        categoryId: "c1", tags: ["github", "ci"], isSecret: true, pinned: false,
        useCount: 3, lastUsedAt: "2025-01-02T00:00:00.000Z",
        createdAt: "2025-01-01T00:00:00.000Z", updatedAt: "2025-01-01T00:00:00.000Z", deletedAt: null,
      },
      {
        id: "i2", name: "Grafana token", key: "", value: "", note: "graf",
        categoryId: "c1", tags: [], isSecret: true, pinned: true,
        useCount: 1, lastUsedAt: null,
        createdAt: "2025-01-01T00:00:00.000Z", updatedAt: "2025-01-01T00:00:00.000Z", deletedAt: null,
      },
      {
        id: "i3", name: "Standup prompt", key: "", value: "", note: "",
        categoryId: "c2", tags: ["work"], isSecret: false, pinned: false,
        useCount: 9, lastUsedAt: "2025-01-05T00:00:00.000Z",
        createdAt: "2025-01-01T00:00:00.000Z", updatedAt: "2025-01-01T00:00:00.000Z", deletedAt: null,
      },
      {
        id: "i4", name: "Deleted thing", key: "", value: "", note: "",
        categoryId: null, tags: [], isSecret: false, pinned: false,
        useCount: 0, lastUsedAt: null,
        createdAt: "2025-01-01T00:00:00.000Z", updatedAt: "2025-01-01T00:00:00.000Z",
        deletedAt: "2025-01-03T00:00:00.000Z", // soft-deleted: never searchable
      },
    ],
    groups: [
      {
        id: "g1", name: "Acme API credentials", categoryId: "c1", tags: ["acme"],
        itemIds: ["i1"], pinned: false, useCount: 2, lastUsedAt: "2025-01-04T00:00:00.000Z",
        createdAt: "2025-01-01T00:00:00.000Z", updatedAt: "2025-01-01T00:00:00.000Z", deletedAt: null,
      },
    ],
  };
}

const entries = () => buildSearchEntries(vault());

describe("parseQuery", () => {
  it("splits words, #tags and @categories", () => {
    expect(parseQuery("ghtk #prod @cred")).toEqual({
      words: ["ghtk"],
      tags: ["prod"],
      cats: ["cred"],
    });
  });

  it("treats bare # and @ as words", () => {
    expect(parseQuery("# @ x")).toEqual({ words: ["#", "@", "x"], tags: [], cats: [] });
  });
});

describe("searchEntries", () => {
  it("finds the spec example: ghtk → GitHub token", () => {
    const got = searchEntries("ghtk", entries());
    expect(got[0]?.name).toBe("GitHub token");
  });

  it("ranks exact name above everything else", () => {
    const got = searchEntries("GitHub token", entries());
    expect(got[0]?.id).toBe("i1"); // exact name = top tier
  });

  it("same tier: pinned first, then useCount", () => {
    // "token" is a fuzzy match on both names (tier 1); Grafana is pinned.
    const got = searchEntries("token", entries());
    expect(got.map((e) => e.id)).toEqual(["i2", "i1"]);
  });

  it("matches name, key, note, category and tags (AND across words)", () => {
    /* S9 (2026-12-18, the S2 §134 mirror — the desktop's own re-aim): 1–2
     * rune words match only as name prefixes — "ci" no longer matches the
     * tag; the AND therefore fails for "github ci". */
    expect(searchEntries("github ci", entries())).toHaveLength(0);
    expect(searchEntries("GITHUB_TOKEN", entries())[0]?.id).toBe("i1"); // key
    expect(searchEntries("graf", entries()).map((e) => e.id)).toContain("i2"); // note
    expect(searchEntries("@prompts", entries()).map((e) => e.id)).toEqual(["i3"]);
    expect(searchEntries("#acme", entries()).map((e) => e.id)).toEqual(["g1"]);
  });

  it("never returns soft-deleted entries", () => {
    expect(searchEntries("deleted", entries())).toHaveLength(0);
    expect(entries().map((e) => e.id)).not.toContain("i4");
  });

  it("empty query: pinned first, then most-used", () => {
    const got = searchEntries("", entries());
    expect(got[0]?.id).toBe("i2"); // pinned beats useCount
    expect(got[1]?.id).toBe("i3"); // useCount 9
  });

  it("never matches values — they are not part of the index", () => {
    // (values are redacted to "" in state anyway; the index never sees them)
    const all = searchEntries("", entries());
    for (const e of all) {
      expect((e as unknown as { value?: string }).value).toBeUndefined();
    }
  });

  it("unicode: subsequence over Farsi names", () => {
    const v = vault();
    v.items.push({
      ...v.items[0], id: "i5", name: "توکن گیت‌هاب", key: "", note: "", tags: [],
      pinned: false, useCount: 0, lastUsedAt: null,
    });
    const got = searchEntries("توگ", buildSearchEntries(v));
    expect(got.map((e) => e.id)).toEqual(["i5"]);
  });
});

describe("compareRecent", () => {
  it("orders by most recent use first", () => {
    const es = entries();
    const recent = es.filter((e) => e.lastUsedAt > 0).sort(compareRecent);
    expect(recent.map((e) => e.id)).toEqual(["i3", "g1", "i1"]); // Jan 5 > Jan 4 > Jan 2
  });
});

/* -------- v1.11.0 (DECISIONS.md §51): folders in the search index -------- */

describe("folders in the search index", () => {
  it("buildSearchEntries includes every folder with its parent and pin", () => {
    const got = buildSearchEntries(vault());
    const folder = got.find((e) => e.kind === "category" && e.name === "Prompts");
    expect(folder).toBeTruthy();
    expect(folder?.parentId).toBe(""); // top level
    expect(folder?.pinned).toBe(false);
    expect(folder?.useCount).toBe(0);
    /* Items and groups carry parentId "" — only folders have one. */
    expect(got.find((e) => e.id === "i1")?.parentId).toBe("");
    expect(got.find((e) => e.id === "g1")?.parentId).toBe("");
  });

  it("typing finds folders by name", () => {
    const got = searchEntries("prom", buildSearchEntries(vault()));
    expect(got.map((e) => e.id)).toContain("c2"); // the Prompts folder, by name prefix
  });

  it("@category filters exclude the folder rows themselves", () => {
    // "@prompts" filters to the entries IN the Prompts category — the
    // folder's own row (categoryName "") must never match.
    const got = searchEntries("@prompts", buildSearchEntries(vault()));
    expect(got.map((e) => e.id)).toEqual(["i3"]);
  });

  it("homeEntries keeps unpinned folders out; pinned folders and entries ride", () => {
    const home = homeEntries(buildSearchEntries(vault())).map((e) => e.id);
    expect(home).not.toContain("c1");
    expect(home).not.toContain("c2");
    expect(home).toContain("i1");
    expect(home).toContain("g1");

    const v = vault();
    v.categories[1].pinned = true; // pin the Prompts folder
    const home2 = homeEntries(buildSearchEntries(v)).map((e) => e.id);
    expect(home2).toContain("c2"); // the pinned folder rides
    expect(home2).not.toContain("c1"); // the unpinned one still doesn't
  });
});

describe("compareEntries", () => {
  it("pinned beats useCount beats recency, name as final tiebreak", () => {
    const a = { ...entries()[0], pinned: false, useCount: 5, lastUsedAt: 100 };
    const b = { ...entries()[0], pinned: true, useCount: 0, lastUsedAt: 0 };
    expect(compareEntries(a, b)).toBeGreaterThan(0); // b first
  });
});

/* ---- mobile addition (SPEC §11.1's "Recent limit 10" row; D14): the
 * desktop's search.test.ts never pinned rows.tsx's empty-query builder —
 * buildTopEntries (the pure core of buildTopRows, rows.tsx:52-81) gets its
 * parity pins here. ---- */

describe("buildTopEntries (mobile addition: Recent limit 10, D14)", () => {
  it("RECENT_LIMIT is 10", () => {
    expect(RECENT_LIMIT).toBe(10);
  });

  it("empty query: the 10 most recently used, most-recent-first, capped at RECENT_LIMIT", () => {
    const v = StarterVault("test", NewUUID, new Date());
    for (let i = 1; i <= 12; i++) {
      const n = String(i).padStart(2, "0");
      v.items.push({
        id: `u${n}`, name: `Used ${n}`, key: "", value: "", note: "",
        categoryId: null, tags: [], isSecret: false, pinned: false, useCount: 1,
        lastUsedAt: `2025-01-${n}T00:00:00.000Z`,
        createdAt: "2025-01-01T00:00:00.000Z", updatedAt: "2025-01-01T00:00:00.000Z",
        deletedAt: null,
      });
    }
    const list = buildTopEntries("", buildSearchEntries(v));
    expect(list).toHaveLength(RECENT_LIMIT);
    // Most-recent-first; the two oldest recents fell off the end (and the
    // unpinned starter folders never made the home pool at all).
    expect(list.map((e) => e.id)).toEqual([
      "u12", "u11", "u10", "u09", "u08", "u07", "u06", "u05", "u04", "u03",
    ]);
  });

  it("fewer than 10 ever used: topped up with pinned/most-used fill", () => {
    // Base vault: 3 used entries (i3 Jan 5, g1 Jan 4, i1 Jan 2) and the
    // pinned never-used i2. Recent = the 3 used, fill = i2 — never sparse.
    const list = buildTopEntries("", buildSearchEntries(vault()));
    expect(list.map((e) => e.id)).toEqual(["i3", "g1", "i1", "i2"]);
  });

  it("a pinned folder rides the fill (homeEntries pool, desktop §51)", () => {
    const v = vault();
    v.categories[1].pinned = true; // pin the Prompts folder
    const list = buildTopEntries("", buildSearchEntries(v));
    // Recent (3 used) + fill: pinned rows first — i2 (useCount 1) before
    // the pinned folder (never-used).
    expect(list.map((e) => e.id)).toEqual(["i3", "g1", "i1", "i2", "c2"]);
  });

  it("a non-empty query searches every entry — unpinned folders included", () => {
    const got = buildTopEntries("prom", buildSearchEntries(vault()));
    expect(got.map((e) => e.id)).toContain("c2");
  });
});
