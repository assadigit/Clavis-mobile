/**
 * docs/picker/SPEC.md — the picker sheet's own pins (Phase 1: §3 the
 * sheet, §4 the callers, §9 the status bar).
 *
 * The 2026-12-30 picker spec replaced the two in-sheet picker levels
 * (§88's EmojiPickerLevel, §135's IconPickerLevel) with ONE
 * `IconPickerSheet` — an absolute overlay inside the editor's Modal.
 * The older suites' picker pins were re-pointed BY NAME to the new seat
 * (each supersession is recorded where it landed); this suite pins the
 * spec's own rules so a later change cannot quietly undo them.
 *
 * Source pins (the repo's discipline): the suites run in Node against the
 * source text, so every claim below is a literal the shipped tree carries.
 */

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { appStringsFor } from "../strings";

function src(...parts: string[]): string {
  return readFileSync(join(...parts), "utf8");
}

const SHEET = "packages/app/src/ui/IconPickerSheet.tsx";
const EDITOR = "packages/app/src/ui/EditorSheet.tsx";
const LOGIN = "packages/app/src/ui/LoginSheet.tsx";
const DOC_EDITOR = "packages/app/src/ui/DocumentEditorSheet.tsx";

describe("picker sheet — the ONE component (SPEC §3)", () => {
  it("the two picker levels are gone; the one sheet exists", () => {
    expect(existsSync(SHEET)).toBe(true);
    expect(existsSync("packages/app/src/ui/EmojiPicker.tsx")).toBe(false);
    expect(existsSync("packages/app/src/ui/IconPickerLevel.tsx")).toBe(false);
  });

  it("the sheet is an absolute overlay, never a nested Modal (the editor's own Modal carries it)", () => {
    const sheet = src(SHEET);
    expect(sheet).not.toContain("<Modal");
    expect(sheet).toContain('className="absolute inset-0"');
    expect(sheet).toContain("accessibilityViewIsModal");
    // the ActionCard recipe: the scrim + the rounded-t-sheet bottom card
    expect(sheet).toContain("bg-scrim dark:bg-scrim-night");
    expect(sheet).toContain("rounded-t-sheet");
    expect(sheet).toContain("absolute bottom-0 left-0 right-0");
  });

  it("size: 75% of the frame at rest; the keyboard switches it to fill down from the top safe area", () => {
    const sheet = src(SHEET);
    expect(sheet).toContain("const SHEET_SHARE = 0.75;");
    expect(sheet).toContain(
      "keyboardOpen ? Math.max(0, frameH - insets.top) : Math.round(frameH * SHEET_SHARE)",
    );
    // the frame is MEASURED (the Modal window resizes with the keyboard)
    expect(sheet).toContain("onLayout={(event) => setFrameH(event.nativeEvent.layout.height)}");
    expect(sheet).toContain('Keyboard.addListener(Platform.OS === "android" ? "keyboardDidShow"');
    expect(sheet).toContain('Keyboard.addListener(Platform.OS === "android" ? "keyboardDidHide"');
    // the bottom padding carries the bottom safe-area inset
    expect(sheet).toContain("paddingBottom: insets.bottom");
  });

  it("the layout: 16dp side padding on every fixed block, 12dp between blocks, tokens only", () => {
    const sheet = src(SHEET);
    /* the ui-scale sweep re-aimed this pin BY NAME: the 16dp side padding rides the scaled screen family (px-screen inside sc()); the intent — 16dp sides, 12dp between, tokens only — holds. */
    expect(sheet).toContain('className={sc("flex-row items-center gap-2 px-screen pt-3")}');
    expect(sheet).toContain("mx-4 mt-3 flex-row gap-1 rounded-control");
    expect(sheet).toContain('className="mx-4 mt-3 justify-center"');
    expect(sheet).toContain("contentContainerStyle={[{ paddingHorizontal: 16, paddingBottom: 16 }, top.contentContainerStyle]}");
    // no hex colour and no px/ms literal (the lint:tokens rule, pinned here for the new file)
    expect(sheet).not.toMatch(/#[0-9A-Fa-f]{6}\b/);
    expect(sheet).not.toMatch(/\b\d+(?:\.\d+)?(px|ms)\b/);
  });

  it("the header: the title, Remove ONLY when a mark is set, and the ✕ with the shared Close word", () => {
    const sheet = src(SHEET);
    expect(sheet).toContain("{icon !== \"\" || iconName !== \"\" ? (");
    expect(sheet).toContain("onPress={onRemove}");
    expect(sheet).toContain("t.iconPicker.clear");
    expect(sheet).toContain("IcX");
    expect(sheet).toContain("accessibilityLabel={t.quick.close}");
    expect(sheet).toContain("onPress={onClose}");
  });

  it("the header, the tabs and the search stay fixed — the chips ride the list header (they scroll away)", () => {
    const sheet = src(SHEET);
    const listAt = sheet.indexOf("<FlatList");
    expect(listAt).toBeGreaterThan(sheet.indexOf("{t.iconPicker.title}"));
    expect(listAt).toBeGreaterThan(sheet.indexOf("accessibilityRole=\"radiogroup\""));
    expect(listAt).toBeGreaterThan(sheet.indexOf("returnKeyType=\"search\""));
    const headerAt = sheet.indexOf("ListHeaderComponent={");
    const scrollAt = sheet.indexOf("<ScrollView\n                horizontal", headerAt);
    expect(headerAt).toBeGreaterThan(listAt);
    expect(sheet.indexOf("{recentShown.length > 0 ? (")).toBeGreaterThan(headerAt);
    expect(scrollAt).toBeGreaterThan(headerAt);
    expect(scrollAt).toBeLessThan(sheet.indexOf("renderItem={({ item }) => markCell(item)}"));
    // the chip row's scroll CARRIES the 16dp side padding (SPEC §3)
    expect(sheet).toContain("contentContainerStyle={{ gap: 8, height: 48, paddingHorizontal: 16 }}");
  });

  it("the grid: 7 columns, every cell one fixed width (list width ÷ 7), never under 44dp", () => {
    const sheet = src(SHEET);
    expect(sheet).toContain("const COLUMNS = 7;");
    expect(sheet).toContain("const CELL_MIN = 44;");
    expect(sheet).toContain("Math.max(CELL_MIN, Math.floor((listW - 32) / COLUMNS))");
    expect(sheet).toContain("numColumns={COLUMNS}");
    expect(sheet).toContain("const cellStyle = { width: cellW, minHeight: Math.max(CELL_MIN, cellW) };");
    // the retired levels stretched cells with flex-1 — never again
    expect(sheet).not.toMatch(/className="h-11 flex-1/);
  });

  it("the selected mark: brandSoft fill PLUS a brand border (never colour alone) and the selected state", () => {
    const sheet = src(SHEET);
    expect(sheet).toContain(
      'const SELECTED = "border border-brand bg-brandSoft dark:border-brand dark:bg-brandSoft-night";',
    );
    expect(sheet).toContain("accessibilityState={{ selected: active }}");
    expect(sheet).toContain('active ? "text-tab font-medium text-brand"');
  });

  it("ONE segmented control: radios with selected state; switching tabs clears the search", () => {
    const sheet = src(SHEET);
    expect(sheet).toContain('accessibilityRole="radiogroup"');
    expect(sheet).toContain('accessibilityRole="radio"');
    expect(sheet).toContain("onPress={() => switchTab(kind)}");
    expect(sheet).toContain("setTab(next);\n    setQuery(\"\");\n    setChip(0);");
    expect(sheet).toContain("t.iconPicker.tabIcons");
    expect(sheet).toContain("t.iconPicker.tabEmoji");
  });

  it("the search box sits on BOTH tabs, each with its own dictionary voice", () => {
    const sheet = src(SHEET);
    expect(sheet).toContain('tab === "icon" ? t.iconPicker.searchAria : t.iconPicker.searchEmojiAria');
    expect(sheet).toContain('tab === "icon" ? t.iconPicker.searchPlaceholder : t.iconPicker.searchEmojiPlaceholder');
    expect(sheet).toContain("keyboardShouldPersistTaps=\"handled\"");
  });

  it("the empty search result names the query and offers Clear search (SPEC §5)", () => {
    const sheet = src(SHEET);
    expect(sheet).toContain("t.iconPicker.noMatch(query.trim())");
    expect(sheet).toContain("t.iconPicker.clearSearch");
    expect(sheet).toContain("onPress={() => setQuery(\"\")}");
  });

  it("the §89 top-pin is wired on the sheet's grid (the measured minHeight)", () => {
    const sheet = src(SHEET);
    expect(sheet).toContain("top.onLayout(event);\n            setListW(event.nativeEvent.layout.width);");
    expect(sheet).toContain("top.contentContainerStyle");
  });

  it("the sheet never writes the caller's draft — a pick records the recent list, then hands the mark back", () => {
    const sheet = src(SHEET);
    expect(sheet).toContain("onPick: (tab: PickerTab, value: string) => void;");
    expect(sheet).toContain('pick("emoji", item.emoji)');
    expect(sheet).toContain('pick("icon", item)');
    expect(sheet).toContain("onPick(kind, value);");
  });
});

describe("picker sheet — search and Recently used (SPEC §5, §6)", () => {
  it("the emoji search is the pure core function (every word must match, Farsi through the alias table)", () => {
    const sheet = src(SHEET);
    expect(sheet).toContain("return searchEmoji(query);");
    expect(sheet).toContain('import { searchEmoji, EMOJI_CATEGORIES, EMOJI_BY_GLYPH, isKnownEmoji, type EmojiEntry } from "../core/emojiSearch";');
    // the dataset lives in core now — the sheet carries no second copy of it
    expect(sheet).not.toContain("data-by-group.json");
    expect(sheet).toContain("const CATEGORIES = EMOJI_CATEGORIES;");
  });

  it("while searching, the Recent row AND the chips hide (the results own the body)", () => {
    const sheet = src(SHEET);
    expect(sheet).toContain("const recentShown = searching ? [] : recent.filter((value) => tabs || isKnownEmoji(value));");
    expect(sheet).toContain("ListHeaderComponent={\n            searching ? undefined : (");
    expect(sheet.indexOf("{recentShown.length > 0 ? (")).toBeGreaterThan(sheet.indexOf("ListHeaderComponent={"));
    expect(sheet.indexOf("t.iconPicker.categoriesAria")).toBeGreaterThan(sheet.indexOf("ListHeaderComponent={"));
  });

  it("the Recent row: the last picks newest first, from core/recentMarks (the secure store, never the vault); hidden when empty", () => {
    const sheet = src(SHEET);
    expect(sheet).toContain('import { loadRecentMarks, pushRecent, saveRecentMarks } from "../core/recentMarks";');
    expect(sheet).toContain("void loadRecentMarks(isKnownMark).then((marks) => {");
    expect(sheet).toContain("const next = pushRecent(recent, value);");
    expect(sheet).toContain("void saveRecentMarks(next);");
    expect(sheet).toContain("{recentShown.length > 0 ? (");
    expect(sheet).toContain("t.iconPicker.recent");
    // the emoji-only seat shows emoji only (SPEC §4's third row)
    expect(sheet).toContain("recent.filter((value) => tabs || isKnownEmoji(value))");
  });

  it("every Recent cell draws its mark — a bare emoji glyph (the list stores strings) resolves to the emoji branch, never the icon one", () => {
    /* The 2026-12-30 find: the Recent row hands the shared renderer plain
     * strings, so an emoji took the icon branch and drew nothing (its a11y
     * label still read the glyph — only the drawn mark was missing). */
    const sheet = src(SHEET);
    expect(sheet).toContain('const emoji = typeof cell === "string" ? EMOJI_BY_GLYPH.get(cell) : cell;');
    expect(sheet.indexOf("if (emoji !== undefined) {")).toBeLessThan(sheet.indexOf("const brandSlug = resolveBrandIcon(item);"));
    expect(sheet).toContain("const item = cell as string;");
  });

  it("unknown stored values are dropped by the one predicate over all three packs", () => {
    const sheet = src(SHEET);
    expect(sheet).toContain("BRAND_NAME_SET.has(value.slice(BRAND_PREFIX.length))");
    expect(sheet).toContain("ICON_NAME_SET.has(value) || isKnownEmoji(value)");
  });

  it("Remove is not a pick — it never records to the recent list", () => {
    const sheet = src(SHEET);
    const removeAt = sheet.indexOf("onPress={onRemove}");
    const pickAt = sheet.indexOf("const pick = (kind: PickerTab, value: string) => {");
    expect(removeAt).toBeGreaterThan(-1);
    expect(pickAt).toBeGreaterThan(-1);
    // the only writer of the list is pick() (pushRecent appears once, inside it)
    expect(sheet.match(/pushRecent\(/g)?.length).toBe(1); // the one call (the import carries no paren)
  });
});

describe("picker sheet — suggestions from the name (SPEC §7)", () => {
  it("the Suggested row reads the NAME the caller passes, through the pure core function and an injected catalog", () => {
    const sheet = src(SHEET);
    expect(sheet).toContain("name?: string;");
    expect(sheet).toContain('import { suggestMarks, type SuggestCatalog } from "../core/suggestMarks";');
    expect(sheet).toContain("const suggestions = useMemo(() => suggestMarks(name, tabs ? \"both\" : \"emoji\", CATALOG), [name, tabs]);");
    // the catalog is the packs the sheet already renders — core never imports the components
    expect(sheet).toContain("brands: [...BRAND_LOOKUP.values()].map((b) => ({ slug: b.slug, words: [b.label, ...b.aliases] })),");
    expect(sheet).toContain("lucide: ICON_NAME_SET,");
    expect(sheet).toContain("emoji: EMOJI_BY_GLYPH,");
    // the emoji-only seat gets emoji alone
    expect(sheet).toContain("tabs ? \"both\" : \"emoji\""); 
  });

  it("the row hides when nothing matches and while searching; it rides the list header above Recent", () => {
    const sheet = src(SHEET);
    expect(sheet).toContain("const suggestedShown = searching ? [] : suggestions;");
    expect(sheet).toContain("{suggestedShown.length > 0 ? (");
    expect(sheet).toContain("t.iconPicker.suggested");
    const headerAt = sheet.indexOf("ListHeaderComponent={");
    expect(sheet.indexOf("{suggestedShown.length > 0 ? (")).toBeGreaterThan(headerAt);
    expect(sheet.indexOf("{suggestedShown.length > 0 ? (")).toBeLessThan(sheet.indexOf("{recentShown.length > 0 ? ("));
  });

  it("a suggestion is never applied on its own — its cells are the shared renderer, whose only commit is a tap", () => {
    const sheet = src(SHEET);
    expect(sheet).toContain("{suggestedShown.map((value) => (\n                        <View key={value}>{markCell(value)}</View>\n                      ))}");
    // no effect writes the caller's state from the suggestions
    expect(sheet).not.toMatch(/useEffect\(\(\) => \{[^}]*onPick/);
  });

  it("every caller hands the sheet a NAME alone — the entry's name, the field's name, the login's name", () => {
    const editor = src(EDITOR);
    expect(editor).toContain("initialTab={iconMode}\n            name={name}");
    expect(editor).toContain("initialTab=\"emoji\"\n            name={fields[picker.index]?.name ?? \"\"}");
    expect(src(LOGIN)).toContain("name={name}\n            icon={icon}");
    // never a value, a password or a note
    expect(editor).not.toContain("name={value}");
    expect(src(LOGIN)).not.toContain("name={password}");
  });
});

describe("picker sheet — the callers (SPEC §4)", () => {
  it("EditorSheet: the form stays mounted — the sheet mounts AFTER the body, never in its branch chain", () => {
    const editor = src(EDITOR);
    const bodyAt = editor.indexOf("{pickerOpen ? (");
    const scrollAt = editor.indexOf("<ScrollView\n            className=\"flex-1\"", bodyAt);
    const sheetAt = editor.indexOf("<IconPickerSheet");
    // the editor body's own closing tag (the file's helper components
    // carry their own scrollers below it)
    const bodyCloseAt = editor.indexOf("</ScrollView>", scrollAt);
    expect(bodyAt).toBeGreaterThan(-1);
    expect(scrollAt).toBeGreaterThan(bodyAt);
    expect(bodyCloseAt).toBeGreaterThan(scrollAt);
    expect(sheetAt).toBeGreaterThan(bodyCloseAt);
    // the three retired in-sheet seats are gone
    expect(editor).not.toContain("fieldIconTarget");
    expect(editor).not.toContain("iconNamePickerOpen");
    expect(editor).not.toContain("EmojiPickerLevel");
    expect(editor).not.toContain("IconPickerLevel");
  });

  it("EditorSheet: the entry seat opens on the ACTIVE side (initialTab={iconMode}), the spec's opening rule seeds it", () => {
    const editor = src(EDITOR);
    expect(editor).toContain("setPicker({ seat: \"entry\" });");
    expect(editor).toContain("initialTab={iconMode}");
    // Icons if iconName is set, Emoji if only icon is set, Icons if neither
    expect(editor).toContain(
      '(restoreDraft?.iconName ?? initial.iconName) !== "" || (restoreDraft?.icon ?? initial.icon) === "" ? "icon" : "emoji"',
    );
    expect(editor).toContain("mode=\"both\"");
  });

  it("EditorSheet: the one-mark rule rides the commit (a pick fills ONE side and clears the other); Remove clears both", () => {
    const editor = src(EDITOR);
    expect(editor).toContain("setIconName(side === \"icon\" ? value : \"\");");
    expect(editor).toContain("setIcon(side === \"emoji\" ? value : \"\");");
    expect(editor).toContain("onRemove={() => {\n              setIcon(\"\");\n              setIconName(\"\");\n              setPicker(null);");
  });

  it("EditorSheet: the custom-field seat is EMOJI ONLY — no segmented control (SPEC §4's third caller)", () => {
    const editor = src(EDITOR);
    expect(editor).toContain("setPicker({ seat: \"field\", index: i })");
    expect(editor).toContain("mode=\"emoji\"");
    expect(editor).toContain("initialTab=\"emoji\"");
    expect(editor).toContain("j === picker.index ? { ...row, icon: emoji } : row");
  });

  it("EditorSheet + LoginSheet: Android Back closes the SHEET first (the Modal's onRequestClose is the only seam that sees it)", () => {
    const editor = src(EDITOR);
    expect(editor).toContain(
      "if (picker !== null) {\n          setPicker(null);\n          return;\n        }\n        requestClose();",
    );
    const login = src(LOGIN);
    expect(login).toContain("if (pickerOpen) {\n          setPickerOpen(false);\n          return;\n        }\n        onClose();");
    // never a JS BackHandler LISTENER inside the sheet: while a Modal is up
    // it cannot fire (the file's doc comment names the reason in prose)
    expect(src(SHEET)).not.toMatch(/BackHandler\.(addEventListener|removeEventListener)/);
  });

  it("LoginSheet: the avatar tile opens the sheet on the spec's opening tab; the one-mark commit; the form stays mounted", () => {
    const login = src(LOGIN);
    expect(login).toContain("onPress={() => setPickerOpen(true)}");
    expect(login).toContain("initialTab={iconName !== \"\" || icon === \"\" ? \"icon\" : \"emoji\"}");
    expect(login).toContain("setIconName(side === \"icon\" ? value : \"\");");
    expect(login).toContain("setIcon(side === \"emoji\" ? value : \"\");");
    const scrollAt = login.indexOf("<ScrollView\n        className=\"flex-1\"");
    expect(login.indexOf("<IconPickerSheet")).toBeGreaterThan(login.indexOf("</ScrollView>", scrollAt));
    expect(login).not.toContain("EmojiPickerLevel");
    expect(login).not.toContain("IconPickerLevel");
  });

  it("the small pencil badge marks the avatar tile as tappable — on folders too since UX Round 17 (SPEC §4; §194 ask 4 re-aim)", () => {
    const editor = src(EDITOR);
    /* UX Round 17 (§194 asks 4 + 8) re-aim BY NAME: folders carry their icon pair now, (the {isFolder ? null : …} arm that gated the BADGE retired — the Advanced disclosure's own folder arm below the fold is a different seat and stays) and the tile column deepened one level (the hint line). */
    expect(editor).not.toContain("{isFolder ? null : (\n                <View\n                  className=\"absolute bottom-1");
    expect(editor).toContain("<View\n                  className=\"absolute bottom-1 end-1 h-5 w-5 items-center justify-center rounded-full bg-brand\"");
    expect(editor).toContain("<IcPencil className=\"h-3 w-3 text-onBrand\" />");
    // The tile is pressable on every kind: the no-op return for folders is gone.
    expect(editor).not.toContain("if (isFolder) {\n                  return;\n                }");
    const login = src(LOGIN);
    expect(login).toContain("absolute bottom-1 end-1 h-5 w-5 items-center justify-center rounded-full bg-brand");
    expect(login).toContain("<IcPencil className=\"h-3 w-3 text-onBrand\" />");
  });

  it("the document editor has no picker and keeps none (folders and documents have no avatar seat to pick)", () => {
    expect(src(DOC_EDITOR)).not.toContain("IconPickerSheet");
  });
});

describe("picker sheet — the status bar inside every full-screen editor (SPEC §9)", () => {
  it("each editor Modal mounts its own StatusBar (dark icons in light theme, light icons in dark theme)", () => {
    for (const file of [EDITOR, LOGIN, DOC_EDITOR]) {
      const ui = src(file);
      expect(ui).toContain('<StatusBar style={dark ? "light" : "dark"} />');
      expect(ui).toContain('import { StatusBar } from "expo-status-bar";');
      // the StatusBar sits INSIDE the Modal (after its opening tag, before its close)
      expect(ui.indexOf("<StatusBar style=")).toBeGreaterThan(ui.indexOf("<Modal"));
      expect(ui.indexOf("<StatusBar style=")).toBeLessThan(ui.lastIndexOf("</Modal>"));
    }
  });

  it("all three editor Modals are status-bar translucent (one carrier recipe)", () => {
    for (const file of [EDITOR, LOGIN, DOC_EDITOR]) {
      // the editor's own Modal is the file's first; its opening tag ends
      // with the translucent prop
      expect(src(file)).toMatch(/<Modal[\s\S]*?statusBarTranslucent\s*>/);
    }
  });

  it("the root keeps its one StatusBar (the activity window's own)", () => {
    expect(src("packages/app/src/App.tsx")).toContain('<StatusBar style={dark ? "light" : "dark"} />');
  });
});

describe("picker sheet — the strings land en + fa (SPEC §8)", () => {
  it("the sheet's voice: the title, the tabs, the Remove, the search pair, the empty result", () => {
    const en = appStringsFor("en").iconPicker;
    const fa = appStringsFor("fa").iconPicker;
    expect(en.title).toBe("Choose icon");
    expect(fa.title).toBe("انتخاب نماد");
    expect(en.tabIcons).toBe("Icons");
    expect(en.tabEmoji).toBe("Emoji");
    expect(fa.tabIcons).toBe("نمادها");
    expect(fa.tabEmoji).toBe("شکلک");
    expect(en.clear).toBe("Remove");
    expect(fa.clear).toBe("برداشتن");
    expect(en.searchEmojiPlaceholder).toBe("Search emoji…");
    expect(fa.searchEmojiPlaceholder).toBe("جستجوی شکلک‌ها…");
    expect(en.clearSearch).toBe("Clear search");
    expect(en.recent).toBe("Recent");
    expect(fa.recent).toBe("اخیراً استفاده‌شده");
    expect(en.suggested).toBe("Suggested");
    expect(fa.suggested).toBe("پیشنهاد");
    expect(fa.clearSearch).toBe("پاک‌کردن جستجو");
    // SPEC §5's empty-result copy names the query
    expect(en.noMatch("zap")).toBe("No match for “zap”.");
    expect(fa.noMatch("zap")).toContain("zap");
  });

  it("the retired emojiPicker block is gone from both dictionaries", () => {
    expect((appStringsFor("en") as Record<string, unknown>).emojiPicker).toBeUndefined();
    expect((appStringsFor("fa") as Record<string, unknown>).emojiPicker).toBeUndefined();
    expect(src("packages/app/src/strings.ts")).not.toContain("emojiPicker");
    expect(src("packages/app/src/strings-fa.ts")).not.toContain("emojiPicker");
  });

  it("the avatar tile's a11y pair survives (the labels never collide)", () => {
    expect(appStringsFor("en").iconPicker.pickTitle).toBe("Pick an icon");
    expect(appStringsFor("en").editorFields.iconTriggerEmoji).toBe("Pick an emoji");
    expect(appStringsFor("fa").iconPicker.pickTitle).not.toBe(appStringsFor("fa").editorFields.iconTriggerEmoji);
  });
});
