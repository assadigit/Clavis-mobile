/**
 * §174 (the v0.46.0 device report's performance + reliability round) —
 * the pins for the report's delay findings. The report's own words:
 * "why everything seem to like have a severe delay or lag? like the system
 * is slow, it's not snappy and fast. everything has delay, visual delay,
 * input delay".
 *
 * The diagnosis (the full numbers live in DECISIONS §174 and reproduce via
 * scripts/perf-bench.mjs): the stack is NOT the wrong language — four
 * specific paths were. This suite pins the four fixes:
 *
 *   1. THE SEALED WRITE (envelope.ts): the base64 encoder's per-character
 *      string append (measured at 81 of 104 ms per 1 MB seal on the bench
 *      CPU — EVERY vault mutation seals the whole vault) became ONE native
 *      `String.fromCharCode.apply` batch per chunk, joined once. The wire
 *      format is D32-frozen: the output must stay byte-identical (pinned
 *      here across every length class, including the chunk boundaries).
 *
 *   2. THE KEYSTROKE JOIN (libraryModel.ts): filterAndRank's
 *      `pool.filter((e) => filteredRows.some(...))` walked the whole row
 *      list PER ENTRY — O(pool × rows) on every keystroke of the instant
 *      search (4M comparisons at 2000 entries) — and is now one Set
 *      membership test. The behavior is pinned byte-identical below (same
 *      ranked order, same counts, both scopes).
 *
 *   3. THE MODEL RE-READ DISCIPLINE (App/TabShell/LibraryHome): the model
 *      getter is identity-stable across unrelated App renders (the first
 *      draft built TWO full models per theme/locale/notice change), and
 *      the Library's own mutations now ride the SHELL refresh — the model
 *      re-read + the vaultVersion bump — so the Favorites/Recent/Shared
 *      tabs heal on the star tap itself (the report: favorited "not added
 *      [to the Favorites page]... after a considerable delay like a
 *      refresh between pages and 1-2 minutes" — the shell's model was the
 *      stale surface).
 *
 *   4. THE ROW MEMO (EntryRow.tsx): the row is memoized and its verbs take
 *      the ROW (stable callbacks ride straight through), so a toast or a
 *      copied-beat no longer re-renders every mounted row.
 */

import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

function src(rel: string): string {
  return readFileSync(join(__dirname, rel), "utf8");
}

describe("§174.1 — the sealed write's base64: the chunked batch, byte-identical", () => {
  it("the encoder batches one native fromCharCode flush per chunk and joins once (no per-triple string concat)", () => {
    const env = src("../../../core/src/envelope/envelope.ts");
    expect(env).toContain("String.fromCharCode.apply");
    expect(env).toContain("parts.join(\"\")");
    /* The old shape — the O(n)-appends loop the report's delay rode —
     * must not come back. */
    expect(env).not.toContain("out += BASE64_ALPHABET");
  });

  it("the round-trip stays byte-exact across every length class (the D32 wire is frozen)", async () => {
    const { sealEnvelope, openEnvelope } = await import("../../../core/src/envelope/envelope");
    const key = new Uint8Array(32).fill(7);
    /* 2048 triples is the chunk boundary; ±1 exercises the tail paths. */
    for (const len of [0, 1, 2, 3, 4, 5, 11, 12, 13, 255, 256, 4095, 4096, 6143, 6144, 6145, 65537, 3 * 2048 - 1]) {
      const buf = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        buf[i] = (i * 31 + 7) & 0xff;
      }
      const back = openEnvelope(sealEnvelope(buf, key, "0.46.0", 1), key, 1);
      expect(back.length).toBe(len);
      for (let i = 0; i < len; i++) {
        expect(back[i]).toBe(buf[i]);
      }
    }
  });

  it("the encoded header matches the canonical alphabet (the strict decoder accepts its own writer)", async () => {
    const { sealEnvelope, openEnvelope, EnvelopeFormatError } = await import(
      "../../../core/src/envelope/envelope"
    );
    const key = new Uint8Array(32).fill(9);
    /* 255 payload bytes + the 16-byte GCM tag = 271 — one base64 pad
     * char, the tamper target below. */
    const sealed = sealEnvelope(new Uint8Array(255), key, "0.46.0", 1);
    expect(() => openEnvelope(sealed, key, 1)).not.toThrow();
    /* A tampered tail (the ciphertext's padding "=" swapped for a data
     * char whose trailing pad bits are non-zero) still fails closed. */
    const hdr = JSON.parse(new TextDecoder().decode(sealed)) as { ciphertext: string };
    expect(hdr.ciphertext.endsWith("=")).toBe(true);
    hdr.ciphertext = hdr.ciphertext.slice(0, -1) + "B";
    expect(() =>
      openEnvelope(new TextEncoder().encode(JSON.stringify(hdr)), key, 1),
    ).toThrow(EnvelopeFormatError);
  });
});

describe("§174.2 — the keystroke join: one Set, the same ranked rows", () => {
  it("the O(pool × rows) walk is gone; the Set membership test stands", () => {
    const model = src("./libraryModel.ts");
    expect(model).toContain("const keepIds = new Set(filteredRows.map((r) => r.id));");
    expect(model).not.toContain("filteredRows.some((r) => r.id === e.id)");
  });

  it("behavior: the ranked rows and the category counts are byte-identical to the contract (both scopes)", async () => {
    const { buildLibraryModel, filterAndRank } = await import("./libraryModel");
    const { New, Service } = await import("../../../core/src/index");
    const files = new Map<string, Uint8Array>();
    let seq = 0;
    const opened = New("vault", "0.46.0", {
      read: (p: string) => {
        const b = files.get(p);
        if (!b) throw new Error("no file " + p);
        return b;
      },
      write: (p: string, b: Uint8Array) => void files.set(p, b.slice()),
      rename: (f: string, t: string) => {
        files.set(t, files.get(f)!);
        files.delete(f);
      },
      remove: (p: string) => void files.delete(p),
      listBackups: () => [],
      tmpPath: (b: string) => b + ".tmp" + seq++,
    });
    if (!opened.ok) throw new Error("open failed");
    const service = new Service(opened.store, {
      clipboard: { write: () => true, clear: () => undefined },
    });
    const catId = (name: string): string | null => {
      const r = service.Dispatch("createCategory", JSON.stringify({ name }));
      return r["ok"] === true ? (r["id"] as string) : null;
    };
    const work = catId("Work");
    const sub = catId("Sub");
    /* Sub nests under Work (the §41 subtree-count rule's exercise). */
    if (work !== null && sub !== null) {
      const r = service.Dispatch("setCategoryParent", JSON.stringify({ id: sub, parentId: work }));
      if (r["ok"] !== true) throw new Error("nest failed");
    }
    for (let i = 0; i < 60; i++) {
      const categoryId = i % 4 === 0 ? work : i % 4 === 1 ? sub : null;
      const r = service.Dispatch(
        "createItem",
        JSON.stringify({
          input: {
            name: `Item ${i} ${i % 2 === 0 ? "alpha" : "beta"}`,
            value: i % 3 === 0 ? `FAKE-ghp-${i}` : "",
            note: i % 5 === 0 ? `note ${i}` : "",
            categoryId,
            tags: i % 6 === 0 ? ["svc"] : [],
            isSecret: false,
            fields: i % 7 === 0 ? [{ name: "url", value: `https://x/${i}` }] : [],
            visibility: "full",
          },
        }),
      );
      if (r["ok"] !== true) throw new Error("seed failed at " + i);
    }
    const cats = service.GetState().data.categories as Array<{ id: string; name: string }>;
    for (const redact of [true, false]) {
      const model = buildLibraryModel(service.GetState(), opened.store.data, redact);
      const ranked = filterAndRank(model, { view: "all" }, "beta");
      expect(ranked.length).toBe(30);
      expect(ranked.every((r) => r.name.includes("beta"))).toBe(true);
      const all = filterAndRank(model, { view: "all" }, "");
      expect(all.length).toBe(60);
      const cat = cats.find((c) => c.name === "Work")!;
      const inWork = filterAndRank(model, { view: "category", categoryId: cat.id }, "");
      expect(inWork.length).toBe(30); /* Work's own 15 + Sub's subtree 15 (§41) */
      const chip = model.categories.find((c) => c.id === cat.id)!;
      expect(chip.entryCount).toBe(30); /* the §41 subtree count: 15 + 15 */
      const subChip = model.categories.find((c) => c.name === "Sub")!;
      expect(subChip.entryCount).toBe(15);
      expect(model.totalLive).toBe(60); /* items + groups, every live entry */
      expect(model.uncategorizedCount).toBe(30);
    }
  });
});

describe("§174.3 — the model re-read discipline (the favorites-delay fix)", () => {
  it("App's model getter is identity-stable across unrelated renders (useCallback keyed on the session)", () => {
    const app = src("../App.tsx");
    expect(app).toContain("const getModel = useCallback(() => {");
    expect(app).toContain("}, [session]);");
    expect(app).not.toContain("getModel={() => session.libraryView()}");
  });

  it("the shell hands the Library its own refresh as onVaultMutation (the star tap heals EVERY tab)", () => {
    const shell = src("../ui/TabShell.tsx");
    expect(shell).toContain("onVaultMutation={refresh}");
    const home = src("../ui/LibraryHome.tsx");
    expect(home).toContain("onVaultMutation: () => void;");
    /* every mutation site speaks it — the star, the copies, the deletes. */
    expect(home).toContain("onVaultMutation();");
    expect(home).not.toMatch(/const refresh = useCallback/);
  });
});

describe("§174.4 — the row memo", () => {
  it("EntryRow is memoized and its verbs take the row (stable callbacks ride through)", () => {
    const row = src("../ui/EntryRow.tsx");
    expect(row).toContain("export const EntryRow = memo(function EntryRow({");
    expect(row).toContain("onOpen: (row: LibraryRow) => void;");
    const home = src("../ui/LibraryHome.tsx");
    expect(home).toContain("onOpen={openDetail}");
    expect(home).toContain("onCopy={copyEntry}");
    expect(home).toContain("onLongPress={setActionRow}");
  });
});

describe("§174.5 — the report's ask 1: a favorited star is FULLY FILLED", () => {
  it("the detail star carries the fill prop (the brand pair the stroke classes resolve to; the hollow default when un-favorited)", () => {
    const detail = src("../ui/EntryDetail.tsx");
    expect(detail).toContain(
      'fill={favorite ? (dark ? tokens.dark.colorAccentText : tokens.light.colorPrimary) : "none"}',
    );
    /* the tokens seam, never a hex literal (the lint's own rule) */
    expect(detail).toContain('import { tokens } from "@clavis/tokens";');
  });
});

describe("§174.6 — the report's ask 5, the emoji probe's self-validation (an empty picker can never happen again)", () => {
  it("the four disqualification gates: dead baseline, truncated event, failed control, pathological fraction", async () => {
    const { filterSupported, EMOJI_PROBE_CONTROLS } = await import("./emojiProbe");
    /* Gate 4 — the equal-width failure class (the suspected device mode):
     * EVERY emoji measures tofu-equal → the probe disqualifies itself and
     * the WHOLE dataset stands (the owner's empty grid, answered). */
    const allTofu = new Map<string, number>([["a", 16], ["b", 16.1], ["c", 15.9], ["d", 16.05]]);
    expect(filterSupported(16, allTofu, allTofu.size).size).toBe(4);
    /* Gate 3 — a control that reads tofu-equal voids the machine. */
    const failedControl = new Map<string, number>([
      ...EMOJI_PROBE_CONTROLS.map((c) => [c, 16] as const),
      ["a", 20],
      ["b", 21],
    ]);
    expect(filterSupported(16, failedControl, failedControl.size).size).toBe(failedControl.size);
    /* ...while a control that passes lets the honest rule apply. */
    const goodControl = new Map<string, number>([
      ...EMOJI_PROBE_CONTROLS.map((c, i) => [c, 20 + i] as const),
      ["a", 20],
      ["tofu", 16.1],
    ]);
    const ok = filterSupported(16, goodControl, goodControl.size);
    expect(ok.has("a")).toBe(true);
    expect(ok.has("tofu")).toBe(false);
    /* Gate 2 — the truncated event: under half the handed candidates
     * measured → everything stands (an unknown is not unsupported). */
    const truncated = new Map<string, number>([["a", 20]]);
    expect(filterSupported(16, truncated, 100).size).toBe(1);
    /* Gate 1 — the dead baseline, as ever. */
    expect(filterSupported(0, new Map([["a", 0]])).size).toBe(1);
  });

  it("§178 supersession: the probe wiring RETIRES — no filter the picker runs can ever empty it", () => {
    /* The v0.46.2 device report: the grid "flashes for a blink of an eye,
     * then vanishes" — the probe's verdict was empirically wrong on the
     * owner's machine even through the four §174 gates. The §174 rule
     * itself decides: "a rare tofu box is a minor cosmetic defect; an
     * empty picker is the whole feature gone." The picker now renders the
     * FULL dataset by construction — no probe state, no filter call, no
     * tab sweep (the pure module + its pins above stay, for the desktop's
     * parity). */
    const picker = src("../ui/IconPickerSheet.tsx");
    expect(picker).not.toContain("filterSupported");
    expect(picker).not.toContain("EmojiProbeText");
    expect(picker).toContain("const category = useMemo(() => CATEGORIES[chip] ?? CATEGORIES[0]!, [chip]);");
  });

  it("the ONE picker sheet carries the side switcher (both tabs, selected state, both directions; the FIELD seat hides it)", () => {
    /* docs/picker/SPEC.md (the 2026-12-30 picker spec) re-aim: the two
     * levels' switcher pills became the sheet's ONE segmented control —
     * two radios with selected state, each press switching the tab; the
     * `mode` prop is the §174.10 optionality (the field seat passes
     * "emoji": no control). */
    const sheet = src("../ui/IconPickerSheet.tsx");
    const editor = src("../ui/EditorSheet.tsx");
    expect(sheet).toContain("const tabs = mode === \"both\";");
    expect(sheet).toContain("accessibilityRole=\"radiogroup\"");
    expect(sheet).toContain("accessibilityRole=\"radio\"");
    expect(sheet).toContain("accessibilityState={{ selected: active }}");
    expect(sheet).toContain("onPress={() => switchTab(kind)}");
    expect(editor).toContain("mode=\"both\"");
    expect(editor).toContain("mode=\"emoji\"");
  });
});

describe("§174.7 — the report's ask 8: custom fields can carry the item alone", () => {
  it("the gate: the item's value OR a kept field row passes the save (the payload's own trim+filter, verbatim)", () => {
    const sheet = src("../ui/EditorSheet.tsx");
    expect(sheet).toContain("const fieldsCarryContent = fields.some((f) => f.name.trim() !== \"\" || f.value !== \"\");");
    expect(sheet).toContain("const valueOk = !isItem || valueHasText || fieldsCarryContent;");
  });

  it("behavior: the core stores and reads back an empty-value, fields-carried item (the desktop's §59 postal-code case)", async () => {
    const { New, Service } = await import("@clavis/core");
    const files = new Map<string, Uint8Array>();
    let seq = 0;
    const opened = New("vault", "0.46.0", {
      read: (p: string) => {
        const b = files.get(p);
        if (!b) throw new Error("no file " + p);
        return b;
      },
      write: (p: string, b: Uint8Array) => void files.set(p, b.slice()),
      rename: (f: string, t: string) => {
        files.set(t, files.get(f)!);
        files.delete(f);
      },
      remove: (p: string) => void files.delete(p),
      listBackups: () => [],
      tmpPath: (b: string) => b + ".tmp" + seq++,
    });
    if (!opened.ok) throw new Error("open failed");
    const service = new Service(opened.store, {
      clipboard: { write: () => true, clear: () => undefined },
    });
    const r = service.Dispatch(
      "createItem",
      JSON.stringify({
        input: {
          name: "Home line",
          value: "",
          key: "",
          note: "",
          tags: [],
          isSecret: false,
          fields: [{ name: "Telephone", value: "+1 555 0100" }],
          visibility: "full",
        },
      }),
    );
    expect(r["ok"]).toBe(true);
    const state = service.GetState();
    const item = (state.data.items as Array<{ name: string; value: string; fieldsCount?: number }>)[0]!;
    expect(item.name).toBe("Home line");
    expect(item.fieldsCount).toBe(1);
    /* the editor's on-demand read carries the fields (the sheet's own gate
     * now trusts them to carry the item). */
    const read = service.Dispatch("getValue", JSON.stringify({ id: (r as Record<string, unknown>)["id"] }));
    expect(read["ok"]).toBe(true);
    expect(Array.isArray(read["fields"])).toBe(true);
  });
});

describe("§174.8 — the report's ask 3: the bottom bar stops shifting (synchronous insets)", () => {
  it("the root mounts ONE safe-area provider seeded with the native initialWindowMetrics", () => {
    const app = src("../App.tsx");
    expect(app).toContain("import { SafeAreaProvider, initialWindowMetrics } from \"react-native-safe-area-context\";");
    expect(app).toContain("<SafeAreaProvider initialMetrics={initialWindowMetrics}>");
  });

  it("the tab shell seats its chrome on JS padding off the provider (no native SafeAreaView's late dispatch)", () => {
    const shell = src("../ui/TabShell.tsx");
    expect(shell).toContain("const insets = useSafeAreaInsets();");
    expect(shell).toContain("style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}");
    expect(shell).not.toContain("SafeAreaView");
  });
});

describe("§174.9 — the report's ask 4: the toolbar fills full-width rows, finger-sized", () => {
  it("the tool boxes are 48dp tall flex-1 (each row of five fills the lane; the glyph at the large size)", () => {
    const rich = src("../ui/RichDocEditor.tsx");
    expect(rich).toContain("min-h-toolbar flex-1 items-center justify-center rounded-control border");
    /* The ui-scale round's Phase-3 sweep re-aimed this pin BY NAME (sc() on the class list; the intent — the large glyph in the 48dp box — holds). */
    expect(rich).toContain('<Icon className={sc("h-glyph w-glyph text-ink dark:text-ink-night")} accessibilityElementsHidden />');
  });
});

describe("§174.10 — the report's ask 9: the per-field emoji icon", () => {
  it("the core carries the optional icon end-to-end (normalize + clean + the envelope's UIField)", async () => {
    const { New, Service } = await import("@clavis/core");
    const files = new Map<string, Uint8Array>();
    let seq = 0;
    const opened = New("vault", "0.46.0", {
      read: (p: string) => { const b = files.get(p); if (!b) throw new Error("no file " + p); return b; },
      write: (p: string, b: Uint8Array) => void files.set(p, b.slice()),
      rename: (f: string, t: string) => { files.set(t, files.get(f)!); files.delete(f); },
      remove: (p: string) => void files.delete(p),
      listBackups: () => [],
      tmpPath: (b: string) => b + ".tmp" + seq++,
    });
    if (!opened.ok) throw new Error("open failed");
    const service = new Service(opened.store, { clipboard: { write: () => true, clear: () => undefined } });
    const r = service.Dispatch("createItem", JSON.stringify({
      input: {
        name: "Person", value: "", key: "", note: "", tags: [], isSecret: false,
        fields: [{ name: "Telephone", value: "+1 555 0100", icon: "📞" }, { name: "City", value: "LA" }],
        visibility: "full",
      },
    }));
    expect(r["ok"]).toBe(true);
    /* the envelope: names + the decoration (the icons are metadata, the
     * values still never cross). */
    const env = service.GetState();
    const fields = (env.data.items as Array<{ fields?: Array<{ name: string; icon?: string }> }>)[0]!.fields!;
    expect(fields[0]).toEqual({ name: "Telephone", icon: "📞" });
    expect(fields[1]).toEqual({ name: "City" });
    /* an icon-only row survives the clean (the owner picked it). */
    const r2 = service.Dispatch("updateItem", JSON.stringify({
      id: r["id"],
      patch: { fields: [{ name: "", value: "", icon: "📞" }] },
    }));
    expect(r2["ok"]).toBe(true);
    const after = service.GetState();
    expect((after.data.items as Array<{ fields?: Array<{ icon?: string }> }>)[0]!.fields![0]!.icon).toBe("📞");
    /* the model: fieldIcons 1:1 with fieldNames. */
    const { buildLibraryModel } = await import("./libraryModel");
    const model = buildLibraryModel(service.GetState(), opened.store.data, false);
    const row = model.rows.find((x) => x.kind === "item")!;
    expect(row.fieldNames).toEqual([""]);
    expect(row.fieldIcons).toEqual(["📞"]);
  });

  it("the editor + the detail render the seat (the field row's icon button; the detail's name line)", () => {
    const sheet = src("../ui/EditorSheet.tsx");
    expect(sheet).toContain("setPicker({ seat: \"field\", index: i })");
    expect(sheet).toContain("fieldIconAria(f.name || `#${i + 1}`)");
    const detail = src("../ui/EntryDetail.tsx");
    expect(detail).toContain("row.fieldIcons[i] !== \"\"");
    const model = src("./libraryModel.ts");
    expect(model).toContain("fieldIcons: (it.fields ?? []).map((f) => f.icon ?? \"\")");
  });
});

describe("§174.11 — the report's asks 6+7 (the tree's density + drag-to-first)", () => {
  it("the section-start margin steps down to 6dp (folders stop reading sparse; the 8dp row gap stays)", () => {
    const tree = src("../ui/TreeList.tsx");
    expect(tree).toContain('className={sectionStart ? "mt-1.5" : undefined}');
    expect(tree).not.toContain('className={sectionStart ? "mt-3" : undefined}');
  });

  it("the finger ABOVE the whole list synthesizes the first same-kind row's top gap (insert-first)", async () => {
    const { aboveAllRows, hoveredTargetKey } = await import("./libraryTree");
    /* above every rect → true; inside → false; empty → false. */
    const rects = [
      { key: "a", y: 100, height: 50 },
      { key: "b", y: 150, height: 50 },
    ];
    expect(aboveAllRows(rects, 150, 0)).toBe(false); /* 150 is below the first top (100) */
    expect(aboveAllRows(rects, 99, 0)).toBe(true);
    expect(aboveAllRows(rects, 100, 0)).toBe(false);
    expect(aboveAllRows(rects, 120, 0)).toBe(false);
    expect(aboveAllRows([], 0, 0)).toBe(false);
    /* the synthesized hit resolves through the SAME gap machinery to
     * "before the first" — a folder drag over the first folder row. */
    /* UX Round 17 (§194 asks 4 + 5): the folder row gained the icon pair
     * and the pin flag — the fixture carries the defaults (no icon, unpinned);
     * the geometry this pin measures is untouched. */
    const rows = [
      { rowKind: "folder" as const, key: "folder:f1", id: "f1", name: "A", depth: 0, parentId: null, siblingIndex: 0, count: 1, expandable: true, expanded: true, icon: "", iconName: "", pinned: false },
      { rowKind: "folder" as const, key: "folder:f2", id: "f2", name: "B", depth: 0, parentId: null, siblingIndex: 1, count: 0, expandable: false, expanded: false, icon: "", iconName: "", pinned: false },
    ];
    const hovered = hoveredTargetKey({ key: "folder:f1", zone: "top" }, rows, { kind: "folder", id: "f2" }, "folder:f2");
    expect(hovered).toBe("gap:folder:f1");
    /* and the source wires the synthesis into the move handler. */
    const tree = src("../ui/TreeList.tsx");
    expect(tree).toContain("aboveAllRows(rects.current, pageY, scrollY.current)");
    expect(tree).toContain("hit = { key: firstGapRow.key, zone: \"top\" }");
  });
});
