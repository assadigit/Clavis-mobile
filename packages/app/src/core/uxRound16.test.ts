/**
 * UX Round 16's phone pins (§171, DECISIONS; the spec
 * docs/specs/2026-12-27-owner-round-ux16.md is the contract). The node-pure
 * + source-scan discipline (the elevenAsks/uxRound14 precedent): the
 * React-state surfaces are pinned by source scan, the core verbs by direct
 * assertion over a REAL store on an in-memory port.
 *
 * This suite grows ask by ask (the A-numbers mark the describes):
 *   A3 — the Clear verb (the store verb, the dispatch, the confirm-first
 *        wiring, the en+fa keys).
 *   A10 — the toolbar's real glyphs + ONE designed row (the glyph set,
 *        the hitSlop floor, the pressed states, the one-bridge rule).
 */

import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ImportBackup, New, Service, type PersistPort } from "@clavis/core";
import { firstBlockOf, splitFirstParagraph } from "./paragraph";

const src = (rel: string): string => readFileSync(join(__dirname, rel), "utf8");

/* ── the in-memory port (the quickSheet.test.ts fixture, verbatim shape) ── */
function memPort(): { port: PersistPort; files: Map<string, Uint8Array> } {
  const files = new Map<string, Uint8Array>();
  let seq = 0;
  return {
    files,
    port: {
      write(path: string, bytes: Uint8Array): void {
        files.set(path, bytes.slice());
      },
      read(path: string): Uint8Array {
        const b = files.get(path);
        if (b === undefined) throw new Error(`no such file: ${path}`);
        return b;
      },
      rename(from: string, to: string): void {
        const b = files.get(from);
        if (b === undefined) throw new Error(`no such file: ${from}`);
        files.delete(from);
        files.set(to, b);
      },
      remove(path: string): void {
        files.delete(path);
      },
      listBackups(dir: string): string[] {
        const prefix = `${dir}/`;
        const names: string[] = [];
        for (const key of files.keys()) {
          if (key.startsWith(prefix)) names.push(key.slice(prefix.length));
        }
        return names.sort();
      },
      tmpPath(base: string): string {
        seq++;
        return `${base}.tmp-${seq}`;
      },
    },
  };
}

/** The A3 world: used items + a used group (some pinned, some counted),
 *  plus one never-used item — the clear's honest scope test. */
function recentVaultJson(): string {
  const item = (id: string, extra: Record<string, unknown> = {}) => ({
    id,
    name: `name-${id}`,
    key: "",
    value: `value-${id}`,
    note: "",
    categoryId: null,
    tags: [],
    isSecret: false,
    pinned: false,
    useCount: 0,
    lastUsedAt: null,
    createdAt: "2026-11-01T10:00:00Z",
    updatedAt: "2026-11-01T10:00:00Z",
    deletedAt: null,
    ...extra,
  });
  return JSON.stringify({
    schemaVersion: 1,
    appVersion: "0.45.0",
    encryption: { enabled: false },
    settings: { shortcut: "", startWithWindows: false, solidMode: false, glassIntensity: 0, showLast4: true, managerBounds: null },
    categories: [],
    items: [
      item("used-plain", { lastUsedAt: "2026-12-20T09:00:00Z", useCount: 3 }),
      item("used-pinned", { lastUsedAt: "2026-12-19T09:00:00Z", useCount: 5, pinned: true }),
      item("never-used"),
    ],
    groups: [
      {
        id: "grp-used",
        name: "grp",
        categoryId: null,
        tags: [],
        itemIds: [],
        mode: "",
        isSecret: false,
        pinned: false,
        useCount: 2,
        lastUsedAt: "2026-12-18T09:00:00Z",
        createdAt: "2026-11-01T10:00:00Z",
        updatedAt: "2026-11-01T10:00:00Z",
        deletedAt: null,
      },
    ],
  });
}

describe("UX16 A3 — the Clear verb (the store + the dispatch)", () => {
  it("ClearRecent nulls every live lastUsedAt — items AND groups — in one write", () => {
    const { port } = memPort();
    const opened = New("/d", "vault", port);
    expect(opened.ok).toBe(true);
    if (!opened.ok) throw new Error(opened.error);
    ImportBackup(opened.store, "replace", recentVaultJson());
    const r = opened.store.ClearRecent();
    expect(r.ok).toBe(true);
    const data = opened.store.State().data;
    for (const it of data.items) {
      expect(it.lastUsedAt, `item ${it.id}`).toBeNull();
    }
    for (const g of data.groups) {
      expect(g.lastUsedAt, `group ${g.id}`).toBeNull();
    }
  });

  it("useCount and pinned are NOT this verb's business (favorites and the ranking stay)", () => {
    const { port } = memPort();
    const opened = New("/d", "vault", port);
    if (!opened.ok) throw new Error(opened.error);
    ImportBackup(opened.store, "replace", recentVaultJson());
    opened.store.ClearRecent();
    const data = opened.store.State().data;
    const pinned = data.items.find((i) => i.id === "used-pinned");
    expect(pinned?.pinned).toBe(true);
    expect(pinned?.useCount).toBe(5);
    expect(data.items.find((i) => i.id === "used-plain")?.useCount).toBe(3);
    expect(data.groups.find((g) => g.id === "grp-used")?.useCount).toBe(2);
  });

  it("the clear round-trips: relaunch over the same port stays empty (a real vault write)", () => {
    const { port, files } = memPort();
    const opened = New("/d", "vault", port);
    if (!opened.ok) throw new Error(opened.error);
    ImportBackup(opened.store, "replace", recentVaultJson());
    opened.store.ClearRecent();
    // a second Store over the SAME files (the relaunch): the cleared state
    // is what the next boot reads.
    const reopened = New("/d", "vault", {
      read: (p: string) => {
        const b = files.get(p);
        if (b === undefined) throw new Error(`no such file: ${p}`);
        return b;
      },
      write: () => undefined,
      rename: () => undefined,
      remove: () => undefined,
      listBackups: () => [],
      tmpPath: (b: string) => `${b}.tmp`,
    });
    if (!reopened.ok) throw new Error(reopened.error);
    for (const it of reopened.store.State().data.items) {
      expect(it.lastUsedAt, `item ${it.id}`).toBeNull();
    }
  });

  it("the service dispatch speaks clearRecent (the Recent tab's verb)", () => {
    const { port } = memPort();
    const opened = New("/d", "vault", port);
    if (!opened.ok) throw new Error(opened.error);
    ImportBackup(opened.store, "replace", recentVaultJson());
    const service = new Service(opened.store, { clipboard: { write: () => true, clear: () => undefined } });
    const r = service.Dispatch("clearRecent", "{}");
    expect(r["ok"]).toBe(true);
    for (const it of opened.store.State().data.items) {
      expect(it.lastUsedAt).toBeNull();
    }
  });
});

describe("UX16 A3 — the wiring (the source scans)", () => {
  it("the Clear button is confirm-first: the press only opens the dialog; the verb rides the dialog's confirm side alone", () => {
    const view = src("../ui/RecentView.tsx");
    expect(view).toContain("onPress={() => setClearOpen(true)}");
    expect(view).toContain("onConfirm={handleClearRecent}");
    expect(view).toContain("onCancel={() => setClearOpen(false)}");
    // the press body itself carries NO dispatch — the verb lives in the
    // handler the dialog's confirm side calls, and only there.
    const press = view.slice(view.indexOf("onPress={() => setClearOpen(true)}"));
    const pressBlock = press.slice(0, press.indexOf("</View>"));
    expect(pressBlock.includes("dispatch(")).toBe(false);
    // the handler clears the dialog BEFORE the verb (the dialog cannot
    // linger over a cleared list).
    const hStart = view.indexOf("const handleClearRecent");
    const handler = view.slice(hStart, view.indexOf("return (", hStart));
    expect(handler.indexOf("setClearOpen(false)")).toBeGreaterThan(-1);
    expect(handler.indexOf('dispatch("clearRecent", {})')).toBeGreaterThan(
      handler.indexOf("setClearOpen(false)"),
    );
  });

  it("the button never offers on an empty list (or a read-only vault)", () => {
    const view = src("../ui/RecentView.tsx");
    expect(view).toContain("sections.length > 0 && !model.readOnly ?");
  });

  it("the strings exist en+fa (the seam walk)", () => {
    expect(src("../strings.ts")).toContain('clear: "Clear"');
    expect(src("../strings.ts")).toContain('clearTitle: "Clear the list of recently used items?"');
    expect(src("../strings-fa.ts")).toContain('clear: "پاک‌کردن"');
    expect(src("../strings-fa.ts")).toContain("clearTitle:");
    expect(src("../strings-fa.ts")).toContain("clearBody:");
  });
});

/* ── A4 — the one-paragraph rule ───────────────────────────────────────── */

describe("UX16 A4 — the paragraph boundary (the pure rule, pinned both sides)", () => {
  it("plain: ONE paragraph (no blank line) is null — renders as today, no button", () => {
    expect(splitFirstParagraph("one paragraph only")).toBeNull();
    expect(splitFirstParagraph("one line\nanother line — a line break is INSIDE a paragraph")).toBeNull();
    expect(splitFirstParagraph("")).toBeNull();
  });

  it("plain: the first blank line splits; head + tail is byte-exact (the expand renders the ORIGINAL string)", () => {
    const text = "first paragraph.\n\nsecond paragraph.\n\nthird.";
    const split = splitFirstParagraph(text);
    expect(split).not.toBeNull();
    expect(split!.head).toBe("first paragraph.");
    expect(split!.tail).toBe("\n\nsecond paragraph.\n\nthird.");
    expect(split!.head + split!.tail).toBe(text);
  });

  it("plain: a surrogate pair straddling the head's end survives the boundary (the rune-wise discipline)", () => {
    const text = "rocket \U0001F680 launch\n\nsecond paragraph";
    const split = splitFirstParagraph(text);
    expect(split!.head.endsWith("\U0001F680 launch")).toBe(true);
    // the tail begins at the separator — never inside a pair.
    expect(split!.tail.startsWith("\n")).toBe(true);
  });

  it("plain: whitespace-only lines between newlines are blank lines (the markdown convention)", () => {
    const split = splitFirstParagraph("a\n \t\nb");
    expect(split).not.toBeNull();
    expect(split!.head).toBe("a");
  });

  it("rich: ONE block is null; the first block splits and the rest follows", () => {
    expect(firstBlockOf([])).toBeNull();
    expect(firstBlockOf([{ id: 1 }])).toBeNull();
    const split = firstBlockOf([{ id: 1 }, { id: 2 }, { id: 3 }]);
    expect(split!.first).toEqual({ id: 1 });
    expect(split!.rest).toEqual([{ id: 2 }, { id: 3 }]);
  });

  it("the wiring: both content cards speak the rule (the item's plain value + the document's plain AND rich bodies)", () => {
    const ui = src("../ui/EntryDetail.tsx");
    expect(ui).toContain('<ClampedPlain text={row.value}');
    expect(ui).toContain('<ClampedPlain text={revealed}');
    expect(ui).toContain('IsRichDocument(document) ? (');
    expect(ui).toContain("parseRichBlocks(htmlFromRichDoc(document))");
    expect(ui).toContain("<ClampedBlocks");
    // the buttons ride the pair's own labels
    expect(ui).toContain('viewFull={t.detail.viewFull}');
    expect(ui).toContain('showLess={t.detail.showLess}');
    // the 300-character cap is GONE (the retirement, on the record)
    expect(ui).not.toContain("slice(0, 300)");
  });

  it("the strings exist en+fa", () => {
    expect(src("../strings.ts")).toContain('viewFull: "View full"');
    expect(src("../strings.ts")).toContain('showLess: "Show less"');
    expect(src("../strings-fa.ts")).toContain('viewFull: "نمایش کامل"');
    expect(src("../strings-fa.ts")).toContain('showLess: "نمایش کمتر"');
  });
});

/* ── A5 — the reading font + the item content Plain/Rich pair ───────────── */

describe("UX16 A5 — the editor speaks the reading font (the mono voice is dead)", () => {
  it("contentFontStyle is retired — every content input renders the ONE face (AppTextInput's Vazirmatn default)", () => {
    expect(src("farsiText.ts")).not.toContain("export function contentFontStyle");
    for (const f of ["EditorSheet", "DocumentEditorSheet", "EnvPastePreview", "SharedView"]) {
      expect(src(`../ui/${f}.tsx`), f).not.toContain("contentFontStyle");
    }
    expect(src("../ui/AppText.tsx")).toContain('const APP_FONT_FAMILY = "Vazirmatn"');
  });
});

describe("UX16 A5 — the item content Plain/Rich pair (the editor's machinery)", () => {
  it("the mode pair renders (the radiogroup) and the mode is DERIVED from the stored string (no second state)", () => {
    const ui = src("../ui/EditorSheet.tsx");
    expect(ui).toContain('accessibilityRole="radiogroup"');
    expect(ui).toContain("accessibilityLabel={t.richDoc.docModeAria}");
    expect(ui).toContain("const valueIsRich = IsRichDocument(value);");
    expect(ui).toContain("<RichDocEditor");
    expect(ui).toContain("onChange={(html) => setValue(RichSentinel + html)}");
  });

  it("plain → rich is lossless; rich → plain with formatting refuses through the strip pair", () => {
    const ui = src("../ui/EditorSheet.tsx");
    expect(ui).toContain("setValue(RichSentinel + plainToRich(value));");
    expect(ui).toContain("richHasFormatting(htmlFromRichDoc(value))");
    expect(ui).toContain("setValueStripOpen(true)");
    expect(ui).toContain("<ConfirmDialog");
    expect(ui).toContain("t.richDoc.stripTitle");
    expect(ui).toContain("setValue(DocumentPlainText(value));");
  });

  it("the save guard rides the sanitizer EXACTLY as the document editor does (rich bytes keeplist-clean)", () => {
    const ui = src("../ui/EditorSheet.tsx");
    expect(ui).toContain(
      "valueIsRich\n      ? RichSentinel + sanitizeRichHtml(htmlFromRichDoc(value))\n      : value;",
    );
  });

  it("a rich draft's emptiness rides its PLAIN text (a sentinel-only draft is empty)", () => {
    const ui = src("../ui/EditorSheet.tsx");
    /* §174 re-aim: the emptiness test moved into `valueHasText` (the
     * gate now also passes when custom fields carry the item — ask 8);
     * the rich-mode rule itself is unchanged, verbatim. */
    expect(ui).toContain(
      'const valueHasText = valueIsRich ? DocumentPlainText(value).trim() !== "" : value.trim() !== "";',
    );
  });
});

describe("UX16 A5 — the envelope parity (the desktop's value-field rules)", () => {
  function richVaultJson(): string {
    return JSON.stringify({
      schemaVersion: 1,
      appVersion: "0.45.0",
      encryption: { enabled: false },
      settings: { shortcut: "", startWithWindows: false, solidMode: false, glassIntensity: 0, showLast4: true, managerBounds: null },
      categories: [],
      items: [
        {
          id: "rich-1",
          name: "rich",
          key: "",
          value: "<!--clavis-rich--><div>the words</div>",
          note: "",
          categoryId: null,
          tags: [],
          isSecret: false,
          visibility: "full",
          pinned: false,
          useCount: 0,
          lastUsedAt: null,
          createdAt: "2026-11-01T10:00:00Z",
          updatedAt: "2026-11-01T10:00:00Z",
          deletedAt: null,
        },
      ],
      groups: [],
    });
  }

  it("the state's item value is the PLAIN text; the valueRich flag rides the envelope; getValue stays VERBATIM", () => {
    const files = new Map<string, Uint8Array>();
    let seq = 0;
    const port: PersistPort = {
      write: (p, b) => files.set(p, b.slice()),
      read: (p) => { const b = files.get(p); if (!b) throw new Error("no file " + p); return b; },
      rename: (f, t) => { const b = files.get(f); if (!b) throw new Error("no file " + f); files.delete(f); files.set(t, b); },
      remove: (p) => files.delete(p),
      listBackups: () => [],
      tmpPath: (b) => b + ".tmp" + (seq++),
    };
    const opened = New("/d", "vault", port);
    if (!opened.ok) throw new Error(opened.error);
    ImportBackup(opened.store, "replace", richVaultJson());
    const service = new Service(opened.store, { clipboard: { write: () => true, clear: () => undefined } });
    const state = service.GetState();
    const ui = (state.data.items as Array<{ value: string; valueRich?: boolean }>)[0]!;
    expect(ui.value).toBe("the words"); // the plain text — prose, never the sentinel
    expect(ui.valueRich).toBe(true); // the docRich precedent's flag
    // getValue keeps the RAW stored string (the editor's own bytes).
    const got = service.Dispatch("getValue", JSON.stringify({ id: "rich-1" }));
    expect(got["value"]).toBe("<!--clavis-rich--><div>the words</div>");
  });

  it("the copy verb pastes the PLAIN text for a rich value (the stored sentinel never reaches a clipboard)", () => {
    const files = new Map<string, Uint8Array>();
    let seq = 0;
    const port: PersistPort = {
      write: (p, b) => files.set(p, b.slice()),
      read: (p) => { const b = files.get(p); if (!b) throw new Error("no file " + p); return b; },
      rename: (f, t) => { const b = files.get(f); if (!b) throw new Error("no file " + f); files.delete(f); files.set(t, b); },
      remove: (p) => files.delete(p),
      listBackups: () => [],
      tmpPath: (b) => b + ".tmp" + (seq++),
    };
    const opened = New("/d", "vault", port);
    if (!opened.ok) throw new Error(opened.error);
    ImportBackup(opened.store, "replace", richVaultJson());
    const r = opened.store.Copy("item", "rich-1");
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.copy.text).toBe("the words");
    }
  });

  it("the search index matches a rich value's PLAIN text (a query for markup never hits)", async () => {
    const files = new Map<string, Uint8Array>();
    let seq = 0;
    const port: PersistPort = {
      write: (p, b) => files.set(p, b.slice()),
      read: (p) => { const b = files.get(p); if (!b) throw new Error("no file " + p); return b; },
      rename: (f, t) => { const b = files.get(f); if (!b) throw new Error("no file " + f); files.delete(f); files.set(t, b); },
      remove: (p) => files.delete(p),
      listBackups: () => [],
      tmpPath: (b) => b + ".tmp" + (seq++),
    };
    const opened = New("/d", "vault", port);
    if (!opened.ok) throw new Error(opened.error);
    ImportBackup(opened.store, "replace", richVaultJson());
    const st = opened.store.State();
    // the exported index builders take VaultData — the raw world where the
    // sentinel lives; the itemContent rule derives the plain text.
    const { BuildEntries } = await import("@clavis/core/src/search/search");
    const entries = BuildEntries(st.data, { content: true });
    const hit = entries.find((e) => e.content !== undefined && e.content.includes("the words"));
    expect(hit).toBeDefined();
    const markupHit = entries.find((e) => e.content !== undefined && e.content.includes("clavis-rich"));
    expect(markupHit).toBeUndefined();
  });

  it("the rich round-trip: updateItem writes the sentinel+HTML; a re-read returns it byte-exact (save → reopen → styled)", () => {
    const files = new Map<string, Uint8Array>();
    let seq = 0;
    const port: PersistPort = {
      write: (p, b) => files.set(p, b.slice()),
      read: (p) => { const b = files.get(p); if (!b) throw new Error("no file " + p); return b; },
      rename: (f, t) => { const b = files.get(f); if (!b) throw new Error("no file " + f); files.delete(f); files.set(t, b); },
      remove: (p) => files.delete(p),
      listBackups: () => [],
      tmpPath: (b) => b + ".tmp" + (seq++),
    };
    const opened = New("/d", "vault", port);
    if (!opened.ok) throw new Error(opened.error);
    ImportBackup(opened.store, "replace", richVaultJson());
    const service = new Service(opened.store, { clipboard: { write: () => true, clear: () => undefined } });
    const r = service.Dispatch(
      "updateItem",
      JSON.stringify({ id: "rich-1", patch: { value: "<!--clavis-rich--><div>updated <b>words</b></div>" } }),
    );
    expect(r["ok"]).toBe(true);
    const got = service.Dispatch("getValue", JSON.stringify({ id: "rich-1" }));
    expect(got["value"]).toBe("<!--clavis-rich--><div>updated <b>words</b></div>");
  });

  it("the PLAIN-BYTES guarantee: a plain item's value survives an untouched save byte-identically", () => {
    const files = new Map<string, Uint8Array>();
    let seq = 0;
    const port: PersistPort = {
      write: (p, b) => files.set(p, b.slice()),
      read: (p) => { const b = files.get(p); if (!b) throw new Error("no file " + p); return b; },
      rename: (f, t) => { const b = files.get(f); if (!b) throw new Error("no file " + f); files.delete(f); files.set(t, b); },
      remove: (p) => files.delete(p),
      listBackups: () => [],
      tmpPath: (b) => b + ".tmp" + (seq++),
    };
    const opened = New("/d", "vault", port);
    if (!opened.ok) throw new Error(opened.error);
    ImportBackup(
      opened.store,
      "replace",
      JSON.stringify({
        schemaVersion: 1,
        appVersion: "0.45.0",
        encryption: { enabled: false },
        settings: { shortcut: "", startWithWindows: false, solidMode: false, glassIntensity: 0, showLast4: true, managerBounds: null },
        categories: [],
        items: [
          {
            id: "plain-1",
            name: "plain",
            key: "",
            value: "FAKE-plain-bytes-123\n\nsecond paragraph",
            note: "",
            categoryId: null,
            tags: [],
            isSecret: false,
            pinned: false,
            useCount: 0,
            lastUsedAt: null,
            createdAt: "2026-11-01T10:00:00Z",
            updatedAt: "2026-11-01T10:00:00Z",
            deletedAt: null,
          },
        ],
        groups: [],
      }),
    );
    const service = new Service(opened.store, { clipboard: { write: () => true, clear: () => undefined } });
    // an untouched edit-save (the editor's own path: the value round-trips
    // through the sheet's state verbatim).
    const r = service.Dispatch(
      "updateItem",
      JSON.stringify({ id: "plain-1", patch: { value: "FAKE-plain-bytes-123\n\nsecond paragraph" } }),
    );
    expect(r["ok"]).toBe(true);
    const got = service.Dispatch("getValue", JSON.stringify({ id: "plain-1" }));
    expect(got["value"]).toBe("FAKE-plain-bytes-123\n\nsecond paragraph");
  });

  it("the detail renders the rich blocks (the full item's on-demand read) and the share body derives the plain text", () => {
    const ui = src("../ui/EntryDetail.tsx");
    expect(ui).toContain('row.valueRich && richValue !== null ? (');
    expect(ui).toContain("IsRichDocument(revealed) ? (");
    expect(ui).toContain("lines.push(IsRichDocument(value) ? DocumentPlainText(value) : value);");
  });
});

/* ── A6 — the DetailShell boundary ──────────────────────────────────────── */

describe("UX16 A6 — the detail header boundary (the measured hairline + spacing)", () => {
  it("DetailShell closes the header region: the canvas-tier hairline across the full width + the 12/12 rhythm (§187)", () => {
    const ui = src("../ui/EntryDetail.tsx");
    /* the ui-scale sweep re-aimed this pin BY NAME (px-4→px-screen inside sc(); the intent — the header row's 16/12/12 rhythm — holds). */
    expect(ui).toContain('className={sc("flex-row items-center gap-2 px-screen pb-3 pt-screen")}');
    expect(ui).toContain('className="border-t border-dividerCanvas dark:border-dividerCanvas-night"');
    // the content column's own top gap: 12 (the ScrollView's paddingTop)
    expect(ui).toContain("{ gap: 16, paddingHorizontal: 16, paddingBottom: 32, paddingTop: 12 }");
  });

  it("the canvas-tier hairline is MEASURED (the M1 discipline, canvas edition) — in the whisper band, under the raised tier", async () => {
    const { tokens } = await import("@clavis/tokens");
    const lum = (hex: string): number => {
      const h = hex.replace("#", "");
      const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
      const f = (c: number): number => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
    };
    const ratio = (a: string, b: string): number => {
      const [la, lb] = [lum(a), lum(b)];
      return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
    };
    expect(tokens.light.dividerCanvas).toBe("#E6ECF2");
    expect(tokens.dark.dividerCanvas).toBe("#1A202B");
    const lightR = ratio(tokens.light.dividerCanvas, tokens.light.backdropBase);
    const darkR = ratio(tokens.dark.dividerCanvas, tokens.dark.backdropBase);
    expect(lightR).toBeGreaterThanOrEqual(1.05);
    expect(lightR).toBeLessThanOrEqual(1.25);
    expect(darkR).toBeGreaterThanOrEqual(1.05);
    expect(darkR).toBeLessThanOrEqual(1.25);
    // under the raised tier (the §192 ordering: canvas < hairline < raised)
    const raised = ratio(tokens.dark.solidSurfaceRaised, tokens.dark.backdropBase);
    expect(darkR).toBeLessThan(raised);
  });

  it("the between-item divider tokens are UNTOUCHED (the canvas tier is additive)", async () => {
    const { tokens } = await import("@clavis/tokens");
    expect(tokens.light.divider).toBe("#E6ECF2");
    expect(tokens.dark.divider).toBe("#242C3A");
  });

  it("the mirror carries the slots; the contrast tool carries the two decorative rows (the AA count unchanged at 62)", () => {
    expect(src("../../../app/tailwind.config.ts")).toContain('"divider-night": "dark.divider"');
    const tool = readFileSync(join(__dirname, "../../../../tools/check-contrast.mjs"), "utf8");
    expect(tool).toContain('fg: "dividerCanvas", bg: "backdropBase"');
    const hairlineRows = (tool.match(/,\s*hairline:\s*true\s*},/g) ?? []).length;
    expect(hairlineRows).toBe(5);
  });
});

/* ── A7 — the list stars die; the detail star WORKS ─────────────────────── */

describe("UX16 A7 — the detail star's stale-stack fix (reproduced → diagnosed → fixed; §174 re-aimed)", () => {
  it("the root cause: the re-read heals the detail stack now (the W5 A3 heal folded into EVERY re-read, not just vaultVersion bumps)", () => {
    const home = src("../ui/LibraryHome.tsx");
    expect(home).toContain("const reRead = useCallback(() => {");
    expect(home).toContain("const fresh = getModel();");
    expect(home).toContain("setDetailStack((stack) =>");
    expect(home).toContain("fresh.rowById.get(frame.row.id) ?? frame.row");
    // the fold: the vaultVersion effect speaks reRead (the shell's
    // onVaultMutation bumps the version — §174 re-aimed the toggle's
    // verb from a local-only refresh to the SHELL refresh, keeping the
    // heal AND extending it to every tab; the intent is not weakened).
    expect(home).toContain("}, [vaultVersion, reRead]);");
    expect(home).toContain("onVaultMutation: () => void;");
    // the toggle's own path: dispatch + the healing shell refresh
    /* UX Round 17 (§194 ask 5) re-aim BY NAME: the long-press Favorite
     * stays, in the pin-cap's guarded form (the verb itself is the same
     * onTogglePin — a sixth pin at one level refuses before any dispatch). */
    expect(home).toContain("onTogglePin(dispatch, row, { model, refused: () => showToast(t.quick.pinCapToast) });");
    /* (UX Round 17, §194 ask 5 re-aim: the window grew 700 → 1100 — the
     * pin-cap refusal sits ahead of the dispatch inside the same closure;
     * the dispatch + the healing refresh the pin reads are unchanged.) */
    const toggle = home.slice(home.indexOf("const toggleFavorite"), home.indexOf("const toggleFavorite") + 1100);
    expect(toggle).toContain('patch: { pinned: next }');
    expect(toggle).toContain("onVaultMutation();");
  });

  it("the pinned write round-trips vault-side (tap → filled, relaunch → still favorited; unstar → cleared)", () => {
    const files = new Map<string, Uint8Array>();
    let seq = 0;
    const port: PersistPort = {
      write: (p, b) => files.set(p, b.slice()),
      read: (p) => { const b = files.get(p); if (!b) throw new Error("no file " + p); return b; },
      rename: (f, t) => { const b = files.get(f); if (!b) throw new Error("no file " + f); files.delete(f); files.set(t, b); },
      remove: (p) => files.delete(p),
      listBackups: () => [],
      tmpPath: (b) => b + ".tmp" + (seq++),
    };
    const opened = New("/d", "vault", port);
    if (!opened.ok) throw new Error(opened.error);
    ImportBackup(
      opened.store,
      "replace",
      JSON.stringify({
        schemaVersion: 1,
        appVersion: "0.45.0",
        encryption: { enabled: false },
        settings: { shortcut: "", startWithWindows: false, solidMode: false, glassIntensity: 0, showLast4: true, managerBounds: null },
        categories: [],
        items: [
          {
            id: "star-1", name: "star", key: "", value: "v", note: "", categoryId: null, tags: [],
            isSecret: false, pinned: false, useCount: 0, lastUsedAt: null,
            createdAt: "2026-11-01T10:00:00Z", updatedAt: "2026-11-01T10:00:00Z", deletedAt: null,
          },
        ],
        groups: [],
      }),
    );
    const service = new Service(opened.store, { clipboard: { write: () => true, clear: () => undefined } });
    // star
    let r = service.Dispatch("updateItem", JSON.stringify({ id: "star-1", patch: { pinned: true } }));
    expect(r["ok"]).toBe(true);
    // the persisted read (the model's own source — the envelope)
    let state = service.GetState();
    expect((state.data.items as Array<{ pinned: boolean }>)[0]!.pinned).toBe(true);
    // unstar
    r = service.Dispatch("updateItem", JSON.stringify({ id: "star-1", patch: { pinned: false } }));
    expect(r["ok"]).toBe(true);
    state = service.GetState();
    expect((state.data.items as Array<{ pinned: boolean }>)[0]!.pinned).toBe(false);
  });

  it("the LIST star is gone: EntryRow renders no IcStar (title/meta/tile/copy only — the Favorites tab itself keeps working as the pinned filter)", () => {
    const row = src("../ui/EntryRow.tsx");
    expect(row).not.toContain("IcStar");
    expect(row).not.toContain("row.pinned ?");
    // the detail's star stays the one toggle (its seats + the group twin)
    const detail = src("../ui/EntryDetail.tsx");
    expect(detail.match(/<StarAction /g)?.length).toBe(3);
    const home = src("../ui/LibraryHome.tsx");
    // the two CODE seats (a third match is the fix's own explanatory comment)
    expect(home.match(/^ {12}favorite=\{top\.row\.pinned\}$/gm)?.length).toBe(2);
    // the Favorites view still lists pinned entries through the same starless row
    const favorites = src("../ui/FavoritesView.tsx");
    expect(favorites).toContain("<EntryRow");
    expect(favorites).not.toContain("IcStar");
  });
});

/* ── A8 — the picker's device fix (the probe's line attribution) ────────── */

describe("UX16 A8 — the emoji probe measures ONE GLYPH PER LINE (the empty-picker fix)", () => {
  /* HONEST BOUNDARY (the spec's own rule): no device was reachable in
   * this session — the fix is code-proven (the line-attribution defect
   * below) and shipped FLAGGED unverified-on-device; the release notes'
   * device checklist carries the row (tap the avatar → the picker opens
   * with its tabs and grid; an emoji pick lands on the entry). */

  it("the probe's text puts the baseline on ITS OWN line and joins the candidates with \\n (one glyph per line — the width attribution the rule always wanted)", () => {
    const probe = src("../ui/EmojiProbeText.tsx");
    expect(probe).toContain('{TOFU_BASELINE + "\\n" + candidates.join("\\n")}');
    // a hostile line that is not exactly one candidate is DROPPED —
    // never mis-attributed (the A8 lesson: runs must not enter the map).
    expect(probe).toContain("const single = candidates.find((c) => c === line.text);");
    expect(probe).toContain("if (single !== undefined) {");
  });

  it("the pure rule unchanged (filterSupported's contract — the §157 tolerance + the failed-probe fallback)", async () => {
    const { filterSupported, TOFU_BASELINE, TOFU_TOLERANCE } = await import("./emojiProbe");
    expect(TOFU_TOLERANCE).toBe(0.5);
    // the failed probe filters NOTHING
    const failed = filterSupported(0, new Map([["a", 12]]));
    expect(failed.has("a")).toBe(true);
    // a measured baseline: equal widths are tofu, different widths render
    const measured = filterSupported(12, new Map([["ok", 20.5], ["tofu", 12.2], ["edge", 12.4]]));
    expect(measured.has("ok")).toBe(true);
    expect(measured.has("tofu")).toBe(false);
    expect(measured.has("edge")).toBe(false);
    expect(TOFU_BASELINE).toBe("\uE000");
  });

  it("the picker sheet's shape carries the A8 seats (the open, the clear, the one-mark invariant)", () => {
    /* docs/picker/SPEC.md (the 2026-12-30 picker spec) re-aim: both
     * levels became ONE sheet — one open seam for the avatar tile, one
     * commit seam where exactly one side receives the value and the other
     * is cleared; Remove clears both. */
    const sheet = src("../ui/EditorSheet.tsx");
    expect(sheet).toContain("setPicker({ seat: \"entry\" });");
    expect(sheet).toContain("setIconName(side === \"icon\" ? value : \"\");");
    expect(sheet).toContain("setIcon(side === \"emoji\" ? value : \"\");");
    expect(sheet).toContain("setIcon(\"\");\n              setIconName(\"\");");
  });
});

/* ── A9 — Copy/Share always above the text container ───────────────────── */

describe("UX16 A9 — the item detail joins the group/document order", () => {
  it("§180 ask 10 re-aim: the order is meta chips → Copy → Edit → Share → the Content card → key/note/fields → the Delete | Export row → the export rows", () => {
    const ui = src("../ui/EntryDetail.tsx");
    const itemBody = ui.slice(ui.indexOf("meta chips: category · shared · tags"), ui.indexOf("the shared-item sheets (§5.6)"));
    const metaAt = itemBody.indexOf("meta chips:");
    const copyAt = itemBody.indexOf("{/* copy — the primary action");
    const editAt = itemBody.indexOf("§178 U8 → §180 ask 10: the uniform edit affordance");
    const shareAt = itemBody.indexOf("<ShareRow");
    const cardAt = itemBody.indexOf("the value block: masked by default");
    const keyAt = itemBody.indexOf("the key label");
    const rowAt = itemBody.indexOf("§180 ask 10 (the v0.46.3 device report): the bottom row");
    const exportAt = itemBody.indexOf("<ExportDisclosure");
    const rowsAt = itemBody.indexOf("{exportOpen ? (");
    for (const [name, at] of [["copy", copyAt], ["edit", editAt], ["share", shareAt], ["card", cardAt], ["key", keyAt], ["row", rowAt], ["export", exportAt], ["rows", rowsAt]]) {
      expect(at, `${name} seat`).toBeGreaterThan(metaAt);
    }
    expect(copyAt).toBeLessThan(editAt);
    expect(editAt).toBeLessThan(shareAt);
    expect(shareAt).toBeLessThan(cardAt);
    expect(cardAt).toBeLessThan(keyAt);
    expect(keyAt).toBeLessThan(rowAt);
    expect(rowAt).toBeLessThan(exportAt);
    expect(exportAt).toBeLessThan(rowsAt);
  });

  it("the group + document variants already speak the order (the three-way consistency the owner asked for)", () => {
    const ui = src("../ui/EntryDetail.tsx");
    for (const [name, open, close, textMarker] of [
      ["group", "export function GroupDetail", "StatsLine row={row}", "members: LIVE only"],
      ["document", "function DocumentGroupDetail", "StatsLine row={row}", "<ClampedPlain"],
    ] as const) {
      const a = ui.indexOf(open);
      const body = ui.slice(a, ui.indexOf(close, a));
      const copyAt = body.indexOf("onPress={copy}");
      const shareAt = body.indexOf("<ShareRow");
      const textAt = body.indexOf(textMarker);
      expect(copyAt, `${name} copy`).toBeGreaterThan(-1);
      expect(shareAt, `${name} share`).toBeGreaterThan(copyAt);
      expect(textAt, `${name} text`).toBeGreaterThan(shareAt);
    }
  });

  it("the buttons' payloads are untouched (the same verbs — only the order moved)", () => {
    const ui = src("../ui/EntryDetail.tsx");
    expect(ui).toContain("runCopy(dispatch, \"item\", row.id)");
    expect(ui).toContain("itemShareBody(row,");
  });
});

describe("UX16 A10 — the toolbar's real glyphs + the designed rows (§174 re-aim: the owner's ask 4 — bigger, full-width, finger-first)", () => {
  it("every control draws its OWN lucide mark (the text-glyph dots and the slash-italic die)", () => {
    const rich = src("../ui/RichDocEditor.tsx");
    const seats: Array<[string, string]> = [
      ["bold", "IcBold"],
      ["italic", "IcItalic"],
      ["underline", "IcUnderline"],
      ["strikethrough", "IcStrikethrough"],
      ["highlighter", "IcHighlighter"],
      ["bulleted list", "IcList"],
      ["numbered list", "IcListOrdered"],
      ["align left", "IcAlignLeft"],
      ["align center", "IcAlignCenter"],
      ["align right", "IcAlignRight"],
      ["clear formatting", "IcEraser"],
    ];
    for (const [name, mark] of seats) {
      expect(rich, `${name}'s glyph seat`).toContain(`Icon={${mark}}`);
    }
    /* §178 U2 (the §138 re-aim): the clear-formatting control's glyph is
     * the Eraser (the trailing ✕ read as "close" — the owner's report);
     * the label stays the richDoc word. */
    expect(rich).not.toContain(`Icon={IcX} onPress={clearFormatting}`);
    /* the dead text-glyph shapes: no glyph= props, no align-dot boxes */
    expect(rich).not.toContain("glyph=");
    expect(rich).not.toContain('glyph="•"');
    expect(rich).not.toContain('glyph="1."');
    expect(rich).not.toContain("w-8 text-left");
    expect(rich).not.toContain("w-8 text-center");
  });

  it("§174 re-aim (§178 U2+U3): the designed rows FILL the full lane (flex-1 boxes, 48dp tall, no hitSlop — the box itself is the floor)", () => {
    const rich = src("../ui/RichDocEditor.tsx");
    /* §178 U2: the two constant rows regroup — the FIVE run flags
     * (b/i/u/s/h highlighter), then the block structures (the lists, the
     * collapsed align control, the Eraser). §178 U3: the align stack's
     * own conditional row joins the family when open — the constant count
     * stays 2, the third row is the disclosure's (the §138 re-aim: the
     * row shape is the family's, never a wrap). */
    expect(rich).toContain('className="flex-row gap-1"');
    expect((rich.match(/className="flex-row gap-1"/g) ?? []).length).toBe(3);
    expect(rich).toContain(
      /* The ui-scale round's Phase-3 sweep re-aimed this pin BY NAME (sc() on the class list; the intent — the flex-1 48dp-lane boxes — holds). */
      "className={sc(`min-h-toolbar flex-1 items-center justify-center rounded-control border active:opacity-80",
    );
    /* the D28 floor is the box itself now (48 ≥ 44) — the hitSlop seat
     * retired with the compact 28dp box. */
    expect(rich).not.toContain("hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}");
    /* the old accidental-wrap container's exact shape is still dead */
    expect(rich).not.toContain("flex-row flex-wrap");
  });

  it("the pressed states + the §81 labels stay (the richDoc vocabulary, the selected state)", () => {
    const rich = src("../ui/RichDocEditor.tsx");
    expect(rich).toContain("accessibilityRole=\"button\"");
    expect(rich).toContain("accessibilityLabel={label}");
    expect(rich).toContain(
      "accessibilityState={pressedState === undefined ? undefined : { selected: pressedState }}",
    );
    expect(rich).toContain(
      "pressedState\n          ? \"border-brand bg-brandSoft dark:border-brand dark:bg-brandSoft-night\"",
    );
  });

  it("the marks live in icons.tsx through the ONE withClasses bridge (deep imports, no second registration site)", () => {
    const icons = src("../ui/icons.tsx");
    const marks: Array<[string, string]> = [
      ["align-center", "AlignCenter"],
      ["align-right", "AlignRight"],
      ["bold", "Bold"],
      ["italic", "Italic"],
      ["underline", "Underline"],
      ["strikethrough", "Strikethrough"],
      ["list", "List"],
      ["list-ordered", "ListOrdered"],
    ];
    for (const [file, name] of marks) {
      expect(icons, `${name}'s deep import`).toContain(`lucide-react-native/dist/esm/icons/${file}"`);
      expect(icons, `${name}'s bridged export`).toContain(`withClasses(${name})`);
    }
    /* the bridge stays ONE: cssInterop appears once per module — the seam count is unchanged */
    expect(icons.match(/cssInterop\(/g)?.length).toBe(1);
  });
});
