/**
 * UX Round 17's phone pins (§194, DECISIONS; the contract is
 * clavis-ux-round-17-spec.md at the repo root). The node-pure + source-scan
 * discipline (the elevenAsks / uxRound14-16 precedent): the React-state
 * surfaces are pinned by source scan, the pure halves by direct assertion.
 * The model's own pins live in core (categoryicon.test.ts), the generator's
 * in iranPack.test.ts, the tree's pin comparator in libraryTree.test.ts.
 *
 * This suite grows ask by ask (the numbers mark the describes):
 *   ask 1 — the toolbar row [Search][sort][collapse][New], the FAB retired.
 *   ask 2 — every create lands on the created thing's page.
 *   ask 4 — folders carry icons (the row, the card, the sheet, the editor).
 *   ask 5 — the cap at every seat; the PinGlyph on the main view.
 *   ask 6 — the lucide cells at 24.
 *   ask 8 — the xl trigger tile + its hint.
 *   ask 3 / ask 9 — M3's feel (drag + spawn-focus) join the same file.
 */

import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ImportBackup, New, Service, type PersistPort } from "@clavis/core";
import { buildLibraryModel } from "./libraryModel";
import {
  buildTreeRows,
  hoveredTargetKey,
  PIN_CAP,
  pinnedCountAt,
  pinRefused,
  relativeRowPosition,
  type RowRect,
  type TreeRow,
} from "./libraryTree";
import { createdFrom, createdKindOf } from "./created";
import { onTogglePin } from "./pinToggle";
import { appStringsFor } from "../strings";

const en = appStringsFor("en");
const fa = appStringsFor("fa");

const src = (rel: string): string => readFileSync(join(__dirname, rel), "utf8");
const HOME = "../ui/LibraryHome.tsx";
const TREE = "../ui/TreeList.tsx";
const SHELL = "../ui/TabShell.tsx";
const EDITOR = "../ui/EditorSheet.tsx";
const LOGIN = "../ui/LoginSheet.tsx";

/* ── the in-memory port (the quickSheet.test.ts fixture, verbatim shape) ── */
function memPort(): PersistPort {
  const files = new Map<string, Uint8Array>();
  let seq = 0;
  return {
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
  };
}

function openEmpty(): Service {
  const opened = New(`/mem-r17-${Math.random()}`, "0.15.0", memPort());
  if (!opened.ok) throw new Error("store open failed");
  return new Service(opened.store);
}

/** A vault with five pinned items in one folder, one loose item there. */
function capModel(): ReturnType<typeof buildLibraryModel> {
  const T = "2027-01-01T10:00:00Z";
  const item = (id: string, pinned: boolean, sortOrder: number) => ({
    id, name: `Item ${id}`, key: "", value: `value-${id}`, note: "", categoryId: "f1", tags: [], isSecret: true,
    pinned, useCount: 1, lastUsedAt: null, createdAt: T, updatedAt: T, deletedAt: null, sortOrder,
  });
  const json = JSON.stringify({
    schemaVersion: 1,
    appVersion: "0.51.0",
    encryption: { enabled: false },
    settings: { shortcut: "", startWithWindows: false, solidMode: false, glassIntensity: 0, showLast4: true, managerBounds: null },
    categories: [{ id: "f1", name: "Wallet", sortOrder: 0 }],
    items: [item("p1", true, 1), item("p2", true, 2), item("p3", true, 3), item("p4", true, 4), item("p5", true, 5), item("loose", false, 6)],
    groups: [],
  });
  const opened = New(`/mem-r17cap-${Math.random()}`, "0.15.0", memPort());
  if (!opened.ok) throw new Error("store open failed");
  const applied = ImportBackup(opened.store, "replace", json);
  if (!applied.ok) throw new Error(applied.error);
  return buildLibraryModel(new Service(opened.store).GetState());
}

/* ── ask 1 — the toolbar row ──────────────────────────────────────────── */

describe("UX Round 17 §194 ask 1 — the toolbar row [Search][sort][collapse][New]", () => {
  /* The one toolbar-square class list (52dp, the hairline border, the
   * surface fill, the pressed dim) — shared by sort, collapse and New. */
  const SQUARE =
    "className={sc(\"h-toolbar w-toolbar items-center justify-center rounded-control border border-line bg-surface active:opacity-80 dark:border-line-night dark:bg-surface-night\")}";

  it("the New square: a toolbar square with the brand plus, opening the same NewSheet the retired FAB opened", () => {
    const home = src(HOME);
    expect(home).toContain(
      `accessibilityLabel={t.newMenu.title}\n                      onPress={() => setNewSheetOpen(true)}\n                      ${SQUARE}`,
    );
    expect(home).toContain(
      "<IcPlus className={sc(\"h-glyph w-glyph text-brand dark:text-brandNight\")} accessibilityElementsHidden />",
    );
    // One square family: every square on the row shares the one class list.
    expect(home.split(SQUARE).length - 1).toBe(3); /* sort + collapse + New */
  });

  it("the four controls are contiguous: one flex row with ONE gap-2 — the searchMax cap retires on the library row", () => {
    const home = src(HOME);
    expect(home).not.toContain("max-w-searchMax");
    expect(home).toContain(
      'className="flex-row items-center gap-2">\n              <View className={sc("relative min-h-toolbar flex-1 justify-center")}>',
    );
    expect(home).not.toContain("justify-between gap-2");
    // the order on the row: the field, then the squares' group — sort,
    // collapse, New (the source order IS the render order).
    const row = home.indexOf("{dq === \"\" ? (");
    const sort = home.indexOf("accessibilityLabel={t.sortMenu.title}");
    const collapse = home.indexOf("accessibilityLabel={allCollapsed ? t.collapseMenu.expandAll : t.collapseMenu.collapseAll}");
    const newSquare = home.indexOf("accessibilityLabel={t.newMenu.title}");
    expect(row).toBeGreaterThan(-1);
    expect(row < sort && sort < collapse && collapse < newSquare).toBe(true);
  });

  it("a live query unmounts all the squares; the ✕ lane still works", () => {
    const home = src(HOME);
    // the New square sits INSIDE the dq === "" group (the three squares die
    // together with a live query): the group opens before the sort square
    // and its null-arm closes AFTER the New square (the collapse square's
    // own inner conditional is the first `) : null}` in the group).
    const groupStart = home.indexOf("{dq === \"\" ? (");
    const newSquare = home.indexOf("accessibilityLabel={t.newMenu.title}");
    const groupEnd = home.indexOf(") : null}", newSquare);
    expect(groupEnd).toBeGreaterThan(-1);
    expect(groupStart < newSquare && newSquare < groupEnd).toBe(true);
    // nothing but the squares' group's close sits between (the group's
    // own wrapper View closes right before it).
    expect(home.slice(newSquare, groupEnd)).not.toContain("<View className=\"flex-row items-center gap-2\">");
    expect(home).toContain("{query !== \"\" ? (");
    expect(home).toContain("accessibilityLabel={t.strings.search.clear}");
    expect(home).toContain("onPress={() => setQuery(\"\")}");
  });

  it("the FAB retires (decision D-1): no floating button on the home root, one creation entry point", () => {
    const home = src(HOME);
    expect(home).not.toContain("absolute bottom-6 end-4");
    expect(home).not.toContain("h-14 w-14 rounded-full bg-brand");
    expect(home).toContain("decision D-1");
  });

  it("the searchMax token itself stays in the layout record (other seats keep the cap)", () => {
    expect(readFileSync(join(__dirname, "../../../tokens/src/tokens.ts"), "utf8")).toContain("searchMax: 208,");
  });
});

/* ── ask 2 — every create lands ────────────────────────────────────────── */

describe("UX Round 17 §194 ask 2 — every create lands on the created thing's page", () => {
  it("createdFrom / createdKindOf: the create verb's { id } becomes the hand-back; an edit makes nothing", () => {
    expect(createdFrom({ ok: true, id: "i-1" }, "item")).toEqual({ kind: "item", id: "i-1" });
    expect(createdFrom({ ok: true, id: "i-2" }, "item", "g-9")).toEqual({ kind: "item", id: "i-2", groupId: "g-9" });
    expect(createdFrom({ ok: true, id: "g-1" }, "group")).toEqual({ kind: "group", id: "g-1" });
    expect(createdFrom({ ok: true, id: "c-1" }, "category")).toEqual({ kind: "category", id: "c-1" });
    expect(createdFrom({ ok: true }, "item")).toBeNull();
    expect(createdFrom({ ok: true, id: "" }, "item")).toBeNull();
    expect(createdFrom({ ok: true, id: 7 }, "item")).toBeNull();
    expect(createdKindOf("newItem")).toBe("item");
    expect(createdKindOf("newMember")).toBe("item");
    expect(createdKindOf("newLogin")).toBe("item");
    expect(createdKindOf("newGroup")).toBe("group");
    expect(createdKindOf("newFolder")).toBe("category");
    for (const mode of ["editItem", "editGroup", "editCategory", "nope"]) {
      expect(createdKindOf(mode)).toBeNull();
    }
  });

  it("every create verb answers { ok, id } — the hand-back the editor reads (a REAL store on an in-memory port)", () => {
    const svc = openEmpty();
    const input = { name: "X", key: "", value: "v", note: "", categoryId: null, tags: [], isSecret: false, pinned: false, fields: [], visibility: "full", icon: "", iconName: "" };
    const item = svc.Dispatch("createItem", JSON.stringify({ input }));
    expect(item["ok"]).toBe(true);
    expect(typeof item["id"]).toBe("string");
    const group = svc.Dispatch("createGroup", JSON.stringify({ input: { ...input, itemIds: [] } }));
    expect(group["ok"]).toBe(true);
    expect(typeof group["id"]).toBe("string");
    const member = svc.Dispatch("createItemInGroup", JSON.stringify({ groupId: group["id"], input }));
    expect(member["ok"]).toBe(true);
    expect(typeof member["id"]).toBe("string");
    const fromEnv = svc.Dispatch("createGroupFromEnv", JSON.stringify({ input: { name: "Env", text: "A=1\nB=2", categoryId: null, tags: [], pinned: false, icon: "", iconName: "" } }));
    expect(fromEnv["ok"]).toBe(true);
    expect(typeof fromEnv["id"]).toBe("string");
    const folder = svc.Dispatch("createCategory", JSON.stringify({ name: "Folder" }));
    expect(folder["ok"]).toBe(true);
    expect(typeof folder["id"]).toBe("string");
  });

  it("the editor hands back what it made: a member carries its group, an edit hands back nothing, the toast rides first", () => {
    const editor = src(EDITOR);
    expect(editor).toContain("onSaved: (message: string, created?: Created) => void;");
    expect(editor).toContain("const kind = createdKindOf(target.mode);");
    expect(editor).toContain(
      ": (createdFrom(r, kind, target.mode === \"newMember\" ? target.groupId : null) ?? undefined),",
    );
    // the toast's own sentences stay (folderAdded / saved / added)
    expect(editor).toContain("t.editorToasts.folderAdded(name.trim())");
    expect(editor).toContain("t.editorToasts.added(name.trim())");
    const login = src(LOGIN);
    expect(login).toContain("createdFrom(r, \"item\") ?? undefined");
    expect(login).toContain("onSaved: (message: string, created?: Created) => void;");
  });

  it("the shell routes the hand-back: home tab; an entry/group → the pending hand-off (a member's with its group), a folder → the reveal request", () => {
    const shell = src(SHELL);
    expect(shell).toContain("const landCreated = useCallback((created?: Created) => {");
    expect(shell).toContain("setActiveTab(\"home\");");
    expect(shell).toContain("setRevealRequest({ id: created.id, nonce: Date.now() });");
    expect(shell).toContain(
      "setPendingCreated({ id: created.id, groupId: created.kind === \"item\" ? (created.groupId ?? null) : null });",
    );
    // the save path: close → refresh → toast → land (the toast still shows)
    expect(shell).toContain("setEditor(null);\n      refresh();\n      show(message);\n      landCreated(created);");
    expect(shell).toContain("onSaved={handleEditorSaved}");
    expect(shell).toContain("pendingCreated={pendingCreated}");
    expect(shell).toContain("revealRequest={revealRequest}");
  });

  it("Home opens the created thing's page: a member's detail INSIDE its group (two frames), an entry's own (one)", () => {
    const home = src(HOME);
    expect(home).toContain("pendingCreated?: { readonly id: string; readonly groupId: string | null } | null;");
    expect(home).toContain("const row = model.rowById.get(pendingCreated.id);");
    expect(home).toContain(
      "[{ row: groupRow, groupId: null, groupName: null }, { row, groupId, groupName }]",
    );
    expect(home).toContain("onPendingCreatedHandled();");
  });

  it("a created folder stays on the tree: its ancestors expand and the row scrolls into view (both create paths)", () => {
    const tree = src(TREE);
    expect(tree).toContain("const reveal = revealRequest ?? ownReveal;");
    expect(tree).toContain("if (collapsed.has(p)) {\n        onToggleCollapsed(p);");
    expect(tree).toContain("listRef.current?.scrollToIndex({ index, viewPosition: 0.5, animated: false });");
    expect(tree).toContain("onRevealHandled?.();");
    // the sheet's own create joins the reveal (the editor's path rides the prop)
    expect(tree).toContain("setOwnReveal({ id: r[\"id\"] as string, nonce: Date.now() });");
    const home = src(HOME);
    expect(home).toContain("revealRequest={revealRequest ?? null}");
    expect(home).toContain("onRevealHandled={onRevealHandled}");
  });

  it("the reveal can land on an UNMEASURED row: scrollToIndex past the rendered window fails over to the hop-and-retry (never the invariant violation)", () => {
    /* The harness walk's own find: RN's scrollToIndex only lands on a
     * MEASURED cell — an index past the rendered window calls
     * onScrollToIndexFailed instead of scrolling, and WITHOUT the handler
     * the same call is an invariant violation inside a passive effect (a
     * crash on the device for every folder created beyond the first
     * screen). The handler hops to the estimated offset, the cells around
     * it render and measure, one retry lands the exact row; at most
     * REVEAL_RETRIES, the timer dies with the tree. */
    const tree = src(TREE);
    expect(tree).toContain("onScrollToIndexFailed={onRevealScrollFailed}");
    expect(tree).toContain("const revealRetries = useRef(0);");
    expect(tree).toContain("if (revealRetries.current >= REVEAL_RETRIES) return;");
    expect(tree).toContain("listRef.current?.scrollToOffset({ offset: hop, animated: false });");
    expect(tree).toContain("revealRetryTimer.current = setTimeout(() => {");
    expect(tree).toContain("listRef.current?.scrollToIndex({ index: info.index, viewPosition: 0.5, animated: false });");
    expect(tree).toContain("const REVEAL_RETRIES = 2;");
    expect(tree).toContain("const REVEAL_RETRY_MS = 160;");
    // the cleanup clears the pending retry on unmount
    expect(tree).toContain("clearTimeout(revealRetryTimer.current);");
  });

  it("the entry points: NewSheet rows, the first-run empty state, the group's Add member — every one opens the editor whose save hands back", () => {
    const home = src(HOME);
    expect(home).toContain("onOpenEditor({ mode: \"newItem\" })");
    expect(home).toContain("onOpenEditor({ mode: \"newGroup\" })");
    expect(home).toContain("onAddMember={() => onOpenEditor({ mode: \"newMember\", groupId: top.row.id })}");
    const sheet = src("../ui/NewSheet.tsx");
    for (const mode of ["newItem", "newGroup", "newFolder", "newLogin"]) {
      expect(sheet).toContain(`{ mode: \"${mode}\" }`);
    }
    expect(home).toContain("onPick={(target) => {\n          setNewSheetOpen(false);\n          onOpenEditor(target);\n        }}");
  });
});

/* ── ask 4 — folders carry icons ───────────────────────────────────────── */

describe("UX Round 17 §194 ask 4 — folders carry icons (the seats)", () => {
  it("the folder row renders its own mark; the card's header tile too", () => {
    const tree = src(TREE);
    expect(tree).toContain("<EntryTile kind=\"category\" isSecret={false} icon={item.icon} iconName={item.iconName} />");
    expect(tree).toContain("iconName: item.iconName }");
    expect(tree).toContain("<ActionCardHeader kind=\"category\" isSecret={false} icon={folderCard.icon} iconName={folderCard.iconName} name={folderCard.name} />");
  });

  it("the folder card lists five actions with Edit first (the pencil); Rename stays", () => {
    const tree = src(TREE);
    const edit = tree.indexOf("label={t.quick.actionEdit}");
    const imp = tree.indexOf("label={t.folderImport.contextImportFiles}");
    const sub = tree.indexOf("label={t.folders.newSubfolder}");
    const rename = tree.indexOf("label={t.folders.rename}");
    const del = tree.indexOf("label={t.folders.delete}");
    expect([edit, imp, sub, rename, del].every((i) => i > -1)).toBe(true);
    expect(edit < imp && imp < sub && sub < rename && rename < del).toBe(true);
    expect(tree).toContain("leading={<IcPencil className={sc(\"h-glyph w-glyph text-brand dark:text-brandNight\")} accessibilityElementsHidden />}");
    expect(tree).toContain("onEditCategory({ id: target.id, name: target.name });");
    expect(tree).toContain("dispatch(\"renameCategory\", { id: renaming.id, name });");
    expect(tree).toContain("onEditCategory?: (folder: { id: string; name: string }) => void;");
    const home = src(HOME);
    expect(home).toContain("onOpenEditor({ mode: \"editCategory\", categoryId: folder.id })");
    expect(home).toContain("onEditCategory={editCategory}");
  });

  it("the subfolder sheet carries the pressable tile + the ONE picker; the pick rides createCategory", () => {
    const tree = src(TREE);
    expect(tree).toContain("accessibilityLabel={t.iconPicker.pickTitle}\n                onPress={() => setSubfolderPickerOpen(true)}");
    expect(tree).toContain("<EntryTile kind=\"category\" isSecret={false} icon={subfolderIcon} iconName={subfolderIconName} xl />");
    expect(tree).toContain("<IconPickerSheet\n            mode=\"both\"");
    expect(tree).toContain("{ icon: subfolderIcon, iconName: subfolderIconName }");
    expect(tree).toContain("setSubfolderIconName(side === \"icon\" ? value : \"\");");
    expect(tree).toContain("setSubfolderIcon(side === \"emoji\" ? value : \"\");");
    // Back closes the picker first (the SPEC §9 rule, every sheet)
    expect(tree).toContain("if (subfolderPickerOpen) {\n            setSubfolderPickerOpen(false);\n            return;\n          }");
  });

  it("the editor's editCategory mode: the folder's seed, the folder title, rename + setCategoryIcon on one Save", () => {
    const editor = src(EDITOR);
    expect(editor).toContain("| { readonly mode: \"editCategory\"; readonly categoryId: string }");
    expect(editor).toContain("const isFolder = target.mode === \"newFolder\" || target.mode === \"editCategory\";");
    expect(editor).toContain("icon: editingCategory.iconName !== \"\" ? \"\" : editingCategory.icon,");
    expect(editor).toContain("? t.editorFields.editFolder\n");
    expect(editor).toContain("case \"editCategory\": {");
    expect(editor).toContain("? dispatch(\"renameCategory\", { id: target.categoryId, name: trimmed })");
    expect(editor).toContain("return dispatch(\"setCategoryIcon\", { id: target.categoryId, icon, iconName });");
    // a refused rename never reaches the icon write
    const refused = editor.indexOf("if (renamed[\"ok\"] !== true) {\n          return renamed;\n        }");
    const iconWrite = editor.indexOf("return dispatch(\"setCategoryIcon\", { id: target.categoryId, icon, iconName });");
    expect(refused > -1 && refused < iconWrite).toBe(true);
    // newFolder carries the picked pair
    expect(editor).toContain("...(icon !== \"\" || iconName !== \"\" ? { icon, iconName } : {}),");
  });

  it("the tile opens the picker on every kind — the no-op for folders retired; the badge draws on every kind", () => {
    const editor = src(EDITOR);
    expect(editor).not.toContain("if (isFolder) {\n                  return;\n                }");
    expect(editor).toContain("onPress={() => {\n                  setPicker({ seat: \"entry\" });\n                }}");
    expect(editor).not.toContain("{isFolder ? null : (\n                <View\n                  className=\"absolute bottom-1");
    expect(editor).toContain("<IcPencil className=\"h-3 w-3 text-onBrand\" />");
  });

  it("the cold-boot snapshot carries the folder edit (its id) and resolves it back", () => {
    const ui = src("./uiState.ts");
    expect(ui).toContain("| \"editCategory\";");
    expect(ui).toContain("readonly categoryId?: string;");
    expect(ui).toContain("\"editCategory\",");
    expect(ui).toContain("case \"editCategory\":");
    expect(ui).toContain("return editor.categoryId === undefined ? null : { mode: \"editCategory\", categoryId: editor.categoryId };");
    const shell = src(SHELL);    expect(shell).toContain("? { mode: editor.mode, categoryId: editor.categoryId }");
  });

  it("the strings: the folder edit title + the tap hint, en and fa", () => {
    expect(en.editorFields.editFolder).toBe("Edit folder");
    expect(fa.editorFields.editFolder).toBe("ویرایش پوشه");
    expect(en.editorFields.iconTapHint).toBe("Tap the picture to pick an icon or emoji");
    expect(fa.editorFields.iconTapHint).toBe("برای انتخاب آیکون یا ایموجی روی تصویر بزنید");
  });
});

/* ── ask 5 — the cap's seats + the PinGlyph ───────────────────────────── */

describe("UX Round 17 §194 ask 5 — the cap at every seat; the pin mark on the main view", () => {
  function dispatchLog(): { dispatch: (a: string, p: Record<string, unknown>) => Record<string, unknown>; calls: Array<[string, Record<string, unknown>]> } {
    const calls: Array<[string, Record<string, unknown>]> = [];
    return {
      calls,
      dispatch: (a, p) => {
        calls.push([a, p]);
        return { ok: true };
      },
    };
  }

  it("onTogglePin with the guard: a sixth pin at a full level refuses before any dispatch; the un-pin and the re-pin pass; no guard = the bare verb", () => {
    const model = capModel();
    expect(pinnedCountAt(model, "item", "f1")).toBe(PIN_CAP);
    const loose = model.rowById.get("loose");
    if (loose === undefined) throw new Error("fixture");
    const p1 = model.rowById.get("p1");
    if (p1 === undefined) throw new Error("fixture");
    const refusedLog = dispatchLog();
    let refused = 0;
    onTogglePin(refusedLog.dispatch, loose, { model, refused: () => { refused++; } });
    expect(refused).toBe(1);
    expect(refusedLog.calls).toEqual([]);
    const unpinLog = dispatchLog();
    onTogglePin(unpinLog.dispatch, p1, { model, refused: () => { throw new Error("an un-pin never refuses"); } });
    expect(unpinLog.calls).toEqual([["updateItem", { id: "p1", patch: { pinned: false } }]]);
    const bare = dispatchLog();
    onTogglePin(bare.dispatch, loose);
    expect(bare.calls).toEqual([["updateItem", { id: "loose", patch: { pinned: true } }]]);
    // with one un-pinned, the level has room again
    const svcModel = capModel();
    const room = pinRefused({ ...svcModel, rows: svcModel.rows.map((r) => (r.id === "p5" ? { ...r, pinned: false } : r)) }, { kind: "item", id: "loose" });
    expect(room).toBe(false);
    // folders count at their own level; groups at theirs
    expect(pinRefused(svcModel, { kind: "group", id: "loose" })).toBe(false);
  });

  it("the seats: the action cards (Library, Favorites, Recent) and the detail star refuse through the house sentence", () => {
    const home = src(HOME);
    expect(home).toContain("onTogglePin(dispatch, row, { model, refused: () => showToast(t.quick.pinCapToast) });");
    expect(home).toContain("if (next && pinRefused(model, row)) {\n        showToast(t.quick.pinCapToast);\n        return;\n      }");
    for (const file of ["../ui/FavoritesView.tsx", "../ui/RecentView.tsx"]) {
      expect(src(file)).toContain("onTogglePin(dispatch, row, { model, refused: () => show(t.quick.pinCapToast) });");
    }
    expect(en.quick.pinCapToast).toBe("Up to 5 favorites in one folder — unpin one first.");
    expect(fa.quick.pinCapToast).toBe("در هر پوشه حداکثر ۵ علاقه‌مندی — ابتدا یکی را حذف کنید.");
  });

  it("the editor's pinned switch and its save refuse a sixth pin; the shell hands the live probe down", () => {
    const editor = src(EDITOR);
    expect(editor).toContain("pinCapReached?: (kind: \"item\" | \"group\", parentId: string | null) => boolean;");
    expect(editor).toContain("if (next && !initial.pinned && pinCapReached !== undefined && pinCapReached(isItem ? \"item\" : \"group\", categoryId)) {\n                      setError(t.quick.pinCapToast);");
    expect(editor).toContain("pinned &&\n        !initial.pinned &&\n        pinCapReached !== undefined &&");
    const shell = src(SHELL);
    expect(shell).toContain("pinnedCountAt(getModel(), kind, parentId) >= PIN_CAP");
    expect(shell).toContain("pinCapReached={pinCapReached}");
  });

  it("the label wording stays \"favorites\" (the cap is a limit, not a rename)", () => {
    expect(en.quick.actionPin).toBe("Favorite");
    expect(en.quick.actionUnpin).toBe("Unfavorite");
    expect(en.favorites.title).toBe("Favorites");
  });

  it("the PinGlyph returns on the pinned rows of the main view — the tree rows, the folder rows, the query list; never on Favorites/Recent", () => {
    const row = src("../ui/EntryRow.tsx");
    expect(row).toContain("pinnedMark?: boolean;");
    expect(row).toContain("{pinnedMark === true ? <PinGlyph active /> : null}");
    expect(row).not.toContain("IcStar");
    const tree = src(TREE);
    expect(tree).toContain("pinnedMark={row.pinned}");
    expect(tree).toContain("{item.pinned ? <PinGlyph active /> : null}");
    const home = src(HOME);
    expect(home).toContain("pinnedMark={item.pinned}");
    expect(src("../ui/TypeGlyph.tsx")).toContain("className=\"h-3.5 w-3.5 text-brand dark:text-brandNight\"");
    expect(src("../ui/FavoritesView.tsx")).not.toContain("pinnedMark");
    expect(src("../ui/RecentView.tsx")).not.toContain("pinnedMark");
  });
});

/* ── ask 6 — the lucide cells at 24 ────────────────────────────────────── */

describe("UX Round 17 §194 ask 6 — the lucide picker cells grow to the emoji lane's 24", () => {
  it("the lucide mark draws h-6 w-6; the cell geometry (size / COLUMNS / the selected recipe) is untouched", () => {
    const picker = src("../ui/IconPickerSheet.tsx");
    expect(picker).toContain("<Mark className=\"h-6 w-6 text-ink dark:text-ink-night\" accessibilityElementsHidden />");
    expect(picker).not.toContain("<Mark className=\"h-5 w-5 text-ink dark:text-ink-night\"");
    expect(picker).toContain("const COLUMNS = 7;");
    expect(picker).toContain("const CELL_MIN = 44;");
    expect(picker).toContain("const SELECTED = \"border border-brand bg-brandSoft dark:border-brand dark:bg-brandSoft-night\";");
    expect(picker).toContain("const CELL_STYLE = \"items-center justify-center rounded-control active:opacity-80\";");
  });
});

/* ── ask 8 — the xl trigger tile + its hint ────────────────────────────── */

describe("UX Round 17 §194 ask 8 — the editor trigger tile: the xl tier in a bordered frame, the hint below", () => {
  const frame = "relative min-h-16 min-w-16 shrink-0 items-center justify-center rounded-control border border-line bg-surface active:opacity-80 dark:border-line-night dark:bg-surface-night";
  it("EditorSheet: the frame, the xl tile, the badge on every kind, the hint line", () => {
    const editor = src(EDITOR);
    expect(editor).toContain(frame);
    expect(editor).toContain("xl\n                  icon={icon}\n                  iconName={iconName}");
    expect(editor).toContain("{t.editorFields.iconTapHint}");
  });
  it("LoginSheet: the same frame + tile + hint", () => {
    const login = src(LOGIN);
    expect(login).toContain("relative min-h-16 min-w-16 items-center justify-center rounded-control border border-line bg-surface active:opacity-80 dark:border-line-night dark:bg-surface-night");
    expect(login).toContain("<EntryTile kind=\"item\" isSecret icon={icon} iconName={iconName} xl />");
    expect(login).toContain("{t.editorFields.iconTapHint}");
  });
  it("the frame is the detail header's xl ladder (56dp) and the LoginSheet trigger's own border recipe", () => {
    const glyph = src("../ui/TypeGlyph.tsx");
    expect(glyph).toContain("xl ? \"h-14 w-14\"");
    expect(glyph).toContain("large ? \"h-10 w-10\"");
  });
  it("the old 40dp trigger row is gone from both sheets", () => {
    expect(src(EDITOR)).not.toContain("relative min-h-touch min-w-touch items-center justify-center");
    expect(src(LOGIN)).not.toContain("relative min-h-touch min-w-touch items-center justify-center rounded-control border border-line bg-surface active:opacity-80 dark:border-line-night dark:bg-surface-night");
    expect(src(EDITOR)).not.toContain("large\n                icon={icon}");
  });
});

/* ── ask 3 — the drag overhaul ─────────────────────────────────────────── */

describe("UX Round 17 §194 ask 3 — the drag: the offset fixed, the halves rule, the springs, the ticks", () => {
  /** 72dp rects for the loose rows of one model, top to bottom. */
  function rectsOf(rows: ReadonlyArray<{ key: string }>): RowRect[] {
    return rows.map((r, i) => ({ key: r.key, y: i * 72, height: 72 }));
  }
  const H = 72;

  it("relativeRowPosition: 0 at the row's top edge, 1 at its bottom, null over nothing", () => {
    const rows = buildTreeRows(capModel(), new Set(), "manual");
    const rects = rectsOf(rows);
    const first = rects[0]!;
    expect(relativeRowPosition(rects, first.y + 0, 0)).toBe(0);
    expect(relativeRowPosition(rects, first.y + H / 2, 0)).toBeCloseTo(0.5);
    expect(relativeRowPosition(rects, first.y + H - 1, 0)).toBeCloseTo((H - 1) / H);
    /* scroll-invariant like the hit test itself */
    expect(relativeRowPosition(rects, first.y + 24 + 300, 300)).toBeCloseTo(24 / H);
    expect(relativeRowPosition(rects, 10_000, 0)).toBeNull();
    /* the empty rects */
    expect(relativeRowPosition([], 10, 0)).toBeNull();
  });

  it("the HALVES rule: a same-kind row maps the finger's half to before / after — the dead middle third dies; the drop math keeps its keys", () => {
    const rows = buildTreeRows(capModel(), new Set(), "manual");
    /* The loose ITEM rows of f1 (the union's entry member spans item|group —
     * a structural narrowing keeps the row handle readable). */
    const loose = rows.filter(
      (r): r is TreeRow & { rowKind: "item"; memberOf: null } =>
        r.rowKind === "item" && r.memberOf === null && r.parentId === "f1",
    );
    expect(loose.length).toBe(6); /* the five pinned (sticky first) + the loose one, last */
    const [a, b, last] = [loose[0]!, loose[1]!, loose[loose.length - 1]!];
    const drag = { kind: "item" as const, id: last.row.id };
    /* above mid-row → the top gap, from a BODY hit too (the thirds answered the row itself = no target) */
    expect(hoveredTargetKey({ key: b.key, zone: "body" }, rows, drag, last.key, 0.1)).toBe(`gap:${b.key}`);
    /* below mid-row → the bottom gap (the next sibling's top, or the append key on the last) */
    expect(hoveredTargetKey({ key: a.key, zone: "body" }, rows, drag, last.key, 0.6)).toBe(`gap:${b.key}`);
    expect(hoveredTargetKey({ key: b.key, zone: "body" }, rows, drag, last.key, 0.9)).toBe(`gap:${loose[2]!.key}`);
    /* the boundary: exactly mid-row reads as the bottom half; a hair above as the top */
    expect(hoveredTargetKey({ key: a.key, zone: "body" }, rows, drag, last.key, 0.5)).toBe(`gap:${b.key}`);
    expect(hoveredTargetKey({ key: a.key, zone: "body" }, rows, drag, last.key, 0.4999)).toBe(`gap:${a.key}`);
    /* the halves override the tri-zone both ways (a "top"-zone hit low in the top third is still the top gap) */
    expect(hoveredTargetKey({ key: a.key, zone: "top" }, rows, drag, last.key, 0.49)).toBe(`gap:${a.key}`);
    /* without rel the tri-zone answers exactly as before the round */
    expect(hoveredTargetKey({ key: b.key, zone: "body" }, rows, drag, last.key)).toBe(b.key);
    expect(hoveredTargetKey({ key: b.key, zone: "body" }, rows, drag, last.key, null)).toBe(b.key);
    /* the dragged row's own zones never become gaps */
    expect(hoveredTargetKey({ key: last.key, zone: "body" }, rows, drag, last.key, 0.2)).toBe(last.key);
  });

  it("the drop targets keep the tri-zone whole: a folder's middle third still reads into (a folder drag over a folder row); an entry drag over a folder drops into it at every half", () => {
    const json = JSON.stringify({
      schemaVersion: 1,
      appVersion: "0.51.0",
      encryption: { enabled: false },
      settings: { shortcut: "", startWithWindows: false, solidMode: false, glassIntensity: 0, showLast4: true, managerBounds: null },
      categories: [{ id: "a", name: "A", sortOrder: 0 }, { id: "b", name: "B", sortOrder: 1 }],
      items: [],
      groups: [],
    });
    const opened = New(`/mem-r17folders-${Math.random()}`, "0.15.0", memPort());
    if (!opened.ok) throw new Error("store open failed");
    if (!ImportBackup(opened.store, "replace", json).ok) throw new Error("import failed");
    const model = buildLibraryModel(new Service(opened.store).GetState());
    const rows = buildTreeRows(model, new Set(), "manual");
    const folderRow = rows.find((r) => r.rowKind === "folder" && r.id === "a");
    if (folderRow === undefined) throw new Error("fixture");
    const folderDrag = { kind: "folder" as const, id: "b" };
    /* folder over folder: thirds kept — the middle third (rel .5) is "into" */
    expect(hoveredTargetKey({ key: folderRow.key, zone: "body" }, rows, folderDrag, "folder:b", 0.5)).toBe(folderRow.key);
    expect(hoveredTargetKey({ key: folderRow.key, zone: "top" }, rows, folderDrag, "folder:b", 0.2)).toBe(`gap:${folderRow.key}`);
    expect(hoveredTargetKey({ key: folderRow.key, zone: "bottom" }, rows, folderDrag, "folder:b", 0.9)).toBe(`after:${folderRow.key}`);
    /* an entry drag over a folder: into it, whatever the half (gaps exist only where they resolve) */
    const itemDrag = { kind: "item" as const, id: "none" };
    for (const [zone, rel] of [["top", 0.1], ["body", 0.5], ["bottom", 0.9]] as const) {
      expect(hoveredTargetKey({ key: folderRow.key, zone }, rows, itemDrag, null, rel)).toBe(folderRow.key);
    }
  });

  it("TreeList: the grab point is captured at grant, the chip lifts from it centered and 28dp above, the springs replace the hard sets, the tick fires at arm and on every zone change", () => {
    const tree = src(TREE);
    expect(tree).toContain("const CHIP_LIFT = 28;");
    expect(tree).toContain("const SPRING = { stiffness: 400, damping: 35, mass: 1 } as const;");
    expect(tree).toContain("const TICK_MS = 10;");
    // the grab: captured at grant, handed to the engine at arm time
    expect(tree).toContain("grabRef.current = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY };");
    expect(tree).toContain("onDragStart(drag, rowKey, grabRef.current ?? undefined);");
    expect(tree).toContain("chipX.setValue(grab.x - chipWRef.current / 2);\n        chipY.setValue(grab.y - CHIP_LIFT);");
    // the moves: short springs toward the centered, lifted offsets — never a hard set
    expect(tree).toContain("Animated.spring(chipX, { toValue: pageX - chipWRef.current / 2, ...SPRING, useNativeDriver: true }).start();");
    expect(tree).toContain("Animated.spring(chipY, { toValue: pageY - CHIP_LIFT, ...SPRING, useNativeDriver: true }).start();");
    expect(tree).not.toContain("chipX.setValue(pageX)");
    expect(tree).not.toContain("chipY.setValue(pageY)");
    // the chip's own width feeds the centering (measured on the chip; the
    // late measure re-centers on the last touch point while it runs free)
    expect(tree).toContain("const w = event.nativeEvent.layout.width;");
    expect(tree).toContain("if (grew && st !== null && st.landing === null && point !== null) {");
    // the ticks: exactly two vibrate sites — the arm and the zone change
    expect(tree.split("Vibration.vibrate(TICK_MS);").length - 1).toBe(2);
    expect(tree.indexOf("Vibration.vibrate(TICK_MS);")).toBeLessThan(tree.indexOf("const onDragMove = useCallback("));
    expect(tree.indexOf("Vibration.vibrate(TICK_MS);", tree.indexOf("const onDragMove = useCallback("))).toBeGreaterThan(
      tree.indexOf("if (hovered === st.hoverKey) {"),
    );
    // the stale promise is real now (no comment-only −28 left)
    expect(tree).toContain("CHIP_LIFT (28dp) above it");
  });

  it("TreeList: the line follows the finger's half — the FINGER's row + edge drives the lines; the line's knob settles on a spring; the untouched behaviors stay", () => {
    const tree = src(TREE);
    expect(tree).toContain("const rel = relativeRowPosition(rects.current, pageY, scrollY.current);");
    expect(tree).toContain("hoveredTargetKey(hit, rowsRef.current, st.drag, st.rowKey, rel)");
    expect(tree).toContain("const gapTarget = hovered !== null && /^(m?gap|m?after):/.test(hovered);");
    expect(tree).toContain("edge: topHalf ? \"top\" : \"bottom\" }");
    expect(tree).toContain("dragState.line.edge === \"top\" ? dragState.line.key : null");
    expect(tree).toContain("dragState.line.edge === \"bottom\" ? dragState.line.key : null");
    expect(tree).not.toContain("insertHover: dragState?.hoverKey ?? null");
    // the knob settles: an Animated.View with the spring-driven opacity
    expect(tree).toContain("Animated.spring(shown, { toValue: active ? 1 : 0, ...SPRING, useNativeDriver: true }).start();");
    expect(tree).not.toContain("opacity: active ? 1 : 0,");
    /* the harness drag walk found the v0.20.0 bottom band one gap too high
     * (translateY(-12) drew the "after" line ABOVE its own row — the last
     * row's append-at-end line drew above itself); the band is flush with
     * the row's BOTTOM edge now */
    expect(tree).toContain(
      'className={edge === "top" ? "absolute inset-x-0 top-0 h-3 items-center justify-center" : "absolute inset-x-0 top-full h-3 items-center justify-center"}',
    );
    expect(tree).not.toContain("edge === \"top\" ? 0 : -12");
    // the untouched engine (the spec's own list)
    expect(tree).toContain("const HOVER_EXPAND_MS = 600;");
    expect(tree).toContain("AUTOSCROLL_STEP");
    expect(tree).toContain("function GapShade()");
    expect(tree).toContain("collapsedToSpacer ? { opacity: 0.25, transform: [{ scale: 0.9 }] } : undefined");
    expect(tree).toContain("Animated.timing(chipDock, {");
    expect(tree).toContain("const UNDO_MS");
  });
});
