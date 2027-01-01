/**
 * The 2027-01-01 round's source pins (the owner's four UX asks + the
 * context-menu contract) — the settingsData/D36 precedent: the DEVICE is
 * the last mile for the native menu, so the JS side pins the CONTRACT at
 * the source (every editor input keeps the native long-press context
 * menu EXPLICITLY on; nothing suppresses it), the same way the lucide
 * swap pinned its seams by name. Pure source scans + the strings table —
 * no react-native imports (the §110 node-pure discipline).
 */

import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { appStringsFor } from "../strings";

/** Reads an app UI source file (the m3Mirrors src() shape). */
function src(rel: string): string {
  return readFileSync(join(__dirname, rel), "utf8");
}

/** Every UI source file in the app (the suppression scan walks them all). */
function uiSources(): string[] {
  return readdirSync(join(__dirname, "../ui"))
    .filter((f) => f.endsWith(".tsx"))
    .map((f) => `../ui/${f}`);
}

describe("the 2027-01-01 round — the native editor context menu (the owner's ask)", () => {
  it("every multiline editor input keeps the native menu EXPLICITLY on (contextMenuHidden={false})", () => {
    /* The seats: the document editor's plain draft, the rich composer's
     * focused block, and the item editor's five multiline fields (env
     * paste, doc text, value, note, custom-field values). The platform's
     * own selection toolbar (Paste / Select all / Copy) is the mechanism
     * the owner asked for; the pin guarantees no JS layer ever opts out. */
    expect((src("../ui/DocumentEditorSheet.tsx").match(/contextMenuHidden=\{false\}/g) ?? []).length).toBe(1);
    expect((src("../ui/RichDocEditor.tsx").match(/contextMenuHidden=\{false\}/g) ?? []).length).toBe(1);
    expect((src("../ui/EditorSheet.tsx").match(/contextMenuHidden=\{false\}/g) ?? []).length).toBe(5);
  });

  it("NOTHING in the app UI ever suppresses the menu (no contextMenuHidden={true})", () => {
    /* the whole ui/ directory — any future input seat joins the guarantee
     * without the test knowing its name */
    for (const rel of uiSources()) {
      expect(src(rel), rel).not.toContain("contextMenuHidden={true}");
    }
  });

  it("the rich composer's UNFOCUSED block answers a HOLD (onLongPress walks the spawn-focus)", () => {
    const rich = src("../ui/RichDocEditor.tsx");
    /* The owner's ask — "when you hold it must show options like
     * paste/select all" — lands on the focused TextInput's native menu;
     * the unfocused block rows are Pressables, so a hold on them must
     * first FOCUS the block (the same spawn path as the tap), never
     * dead-end. */
    expect(rich).toContain("onLongPress={() => {");
    expect(rich.indexOf("onLongPress")).toBeGreaterThan(rich.indexOf("onPress={() => {"));
    /* The controlled-selection caveat (react/react-native#33697): the
     * `selection` prop may swallow the FIRST native menu — this editor
     * passes it ONLY at toolbar-spawn time (the spawnTarget guard), never
     * as a live round-trip. */
    expect(rich).toContain("selection={spawnTarget && spawnSel !== null ?");
  });
});

describe("UX Round 17 §194 ask 9 — the first hold opens the native menu (the spawn-focus at every multiline seat)", () => {
  it("every multiline TextInput in the UI keeps the native menu EXPLICITLY on — the scan walks the DIRECTORY and reads each seat", () => {
    /* UX Round 17: the count pins above stay; this walk reads every
     * <TextInput …/> element of every UI file — a seat with `multiline`
     * and without `contextMenuHidden={false}` fails by its own name. (The
     * login's note joins the seats this round.) */
    for (const rel of uiSources()) {
      const text = src(rel);
      const seats = text.match(/<TextInput\b[\s\S]*?\/>/g) ?? [];
      for (const seat of seats) {
        if (/(^|\s)multiline(\s|\/|$)/.test(seat)) {
          expect(seat, `${rel}: ${seat.slice(0, 60)}…`).toContain("contextMenuHidden={false}");
        }
      }
    }
    expect((src("../ui/LoginSheet.tsx").match(/contextMenuHidden=\{false\}/g) ?? []).length).toBe(1);
  });

  it("every multiline editor seat carries the spawn-focus hook (one hook per seat; the field-value rows own theirs)", () => {
    expect((src("../ui/EditorSheet.tsx").match(/useSpawnFocus\(/g) ?? []).length).toBe(5); /* env, doc, value, note, the field-value component */
    expect((src("../ui/DocumentEditorSheet.tsx").match(/useSpawnFocus\(/g) ?? []).length).toBe(1);
    expect((src("../ui/LoginSheet.tsx").match(/useSpawnFocus\(/g) ?? []).length).toBe(1);
    /* every hook is spread onto its seat */
    for (const [rel, spread] of [
      ["../ui/EditorSheet.tsx", "{...spawnEnv}"],
      ["../ui/EditorSheet.tsx", "{...spawnDoc}"],
      ["../ui/EditorSheet.tsx", "{...spawnValue}"],
      ["../ui/EditorSheet.tsx", "{...spawnNote}"],
      ["../ui/EditorSheet.tsx", "{...spawn}"],
      ["../ui/DocumentEditorSheet.tsx", "{...spawnDraft}"],
      ["../ui/LoginSheet.tsx", "{...spawnNote}"],
    ] as const) {
      expect(src(rel), `${rel} ${spread}`).toContain(spread);
    }
  });

  it("the hook: a hold still down after SPAWN_HOLD_MS (ahead of the platform's 500 ms) focuses an UNFOCUSED field and selects {0, length}; a focused field never spawns; the selection is spawn-scoped", () => {
    const hook = src("../ui/useSpawnFocus.ts");
    expect(hook).toContain("export const SPAWN_HOLD_MS = 400;");
    expect(hook).toContain("if (input === null || input.isFocused()) {");
    expect(hook).toContain("input.focus();\n      setSelection({ start: 0, end: value.length });");
    // a quick tap cancels the timer
    expect(hook).toContain("const onPressOut = useCallback(() => {");
    // #33697: the native selection change releases the controlled selection
    expect(hook).toContain("setSelection((current) => (current === undefined ? current : undefined));");
  });

  it("the rich composer: a HOLD on an unfocused block selects the block's WHOLE text at spawn; a toolbar spawn keeps its caret", () => {
    const rich = src("../ui/RichDocEditor.tsx");
    expect(rich).toContain("setSpawnSel({ id: b.id, caret: text.length, full: true });");
    expect(rich).toContain("setCaret({ block: i, start: 0, end: text.length });");
    expect(rich).toContain(
      "selection={spawnTarget && spawnSel !== null ? (spawnSel.full === true ? { start: 0, end: text.length } : { start: spawnSel.caret, end: spawnSel.caret }) : undefined}",
    );
    /* the toolbar's own spawn stays a collapsed caret at the landing */
    expect(rich).toContain("setSpawnSel({ id: spawned[0].id, caret: spawnCaret });");
    expect(rich).toContain("if (spawnTarget) setSpawnSel(null);");
  });
});

describe("the 2027-01-01 round — the search field's clear ✕ (the owner's ask)", () => {
  it("the library's main search: the ✕ lane renders on a live query, clears it, keeps the D28 floor", () => {
    const home = src("../ui/LibraryHome.tsx");
    expect(home).toContain('{query !== "" ? (');
    expect(home).toContain('onPress={() => setQuery("")}');
    /* the 48dp lane at the END edge (logical — فارسی mirrors it) */
    expect(home).toContain('"absolute end-0 top-0 bottom-0 w-12 items-center justify-center active:opacity-80"');
    expect(home).toContain("t.strings.search.clear");
    /* the live-query padding swap (ps-10 stays; pe-10 replaces pe-screen
     * only while the ✕ is up — the field never jumps otherwise) */
    expect(home).toContain('query !== "" ? "pe-10" : "pe-screen"');
  });

  it("the icon picker's search box: the same ✕ lane, its own clearSearch label", () => {
    const picker = src("../ui/IconPickerSheet.tsx");
    expect(picker).toContain('onPress={() => setQuery("")}');
    expect(picker).toContain("t.iconPicker.clearSearch");
    expect(picker).toContain('query !== "" ? "pe-10" : "pe-4"');
  });

  it("the clear labels exist en+fa (the strings tables stay the truth)", () => {
    const en = appStringsFor("en");
    expect(en.strings.search.clear).toBe("Clear search");
    const fa = appStringsFor("fa");
    expect(fa.strings.search.clear).toBe("پاک‌کردن جستجو");
    expect(fa.iconPicker.clearSearch).toBe("پاک‌کردن جستجو");
  });
});

describe("the 2027-01-01 round — the share voice + the retired heading copy (the owner's asks)", () => {
  it("the Farsi share voice is «اشتراک‌گذاری» at every seat", () => {
    const fa = appStringsFor("fa");
    expect(fa.detail.share).toBe("اشتراک‌گذاری");
    expect(fa.detail.shareSheetTitleItem).toBe("اشتراک‌گذاری آیتم");
    expect(fa.detail.shareSheetTitleGroup).toBe("اشتراک‌گذاری گروه");
    expect(fa.detail.shareFailed).toBe("دوباره تلاش کنید — اشتراک‌گذاری ممکن نشد.");
    expect(fa.dataTools.shareBackup).toBe("اشتراک‌گذاری پشتیبان");
    /* the retired word is gone everywhere (the vault's OTHER shared-
     * credential voice — t.strings.shared.tab «مشترک» — is a different
     * word and untouched). */
    expect(fa.detail.share).not.toContain("هم‌رسانی");
  });

  it("the heading's name-copy is RETIRED (the owner's space order) but the field copies stay", () => {
    const en = appStringsFor("en");
    expect("copyNameAria" in en.detail).toBe(false);
    expect("copiedNameAria" in en.detail).toBe(false);
    /* the §137 M3 field-copy seats the order does NOT touch */
    expect(en.editorFields.copyFieldValueAria("City")).toBe("Copy City value");
  });
});
