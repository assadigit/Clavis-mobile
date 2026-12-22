/**
 * harness/src/main.tsx — the dev capture harness entry (dev-only, UNSHIPPED).
 *
 * The desktop's dev-harness-entry.tsx pattern, mobile-shaped: the REAL app
 * components (QuickSheet, ItemDetail, GroupDetail, EditorSheet) rendered in a
 * browser through react-native-web, against a FAKE-only vault loaded through
 * the REAL core Store + Service over an in-memory persist port. The search the
 * QuickSheet runs is the real engine over the real model — the M2 fix's
 * captures are the real behavior.
 *
 * Stages (the ?stage= param — the desktop's ?mode= convention):
 *   recent    QuickSheet, empty query (the Recent-first browse state)
 *   search    QuickSheet — type the query into its autofocused input from
 *             the browser (the §136 lesson: keystrokes, not empty fills)
 *   library   LibraryHome, the real tree (the §139 M1 capture vehicle —
 *             the collapse-all verb, the freed search field, the snippet
 *             rows; the missing stub was `Animated`/`BackHandler` on the
 *             rn.ts boundary, TreeList's drag chip imports Animated)
 *   detail    ItemDetail of FAKE GitHub token (the value block + ONE Copy);
 *             ?item= picks another row (fake-item-4 — the §137 M3 field
 *             rows + the heading copy capture fixture)
 *   group     GroupDetail of FAKE Deploy set (member rows + the group copy)
 *   editor    EditorSheet editing FAKE Postal code (fields + visibility)
 *   newitem   EditorSheet's NEW-ITEM form over the CLEAN vault (?empty=1
 *             boots the unseeded port — New() writes the §137 StarterVault
 *             itself: zero categories; the folder field + the picker's
 *             empty affordance are the M1 capture fixtures)
 *
 * ?empty=1 skips the FAKE seed on any stage (the clean-slate vault).
 *
 * Controls bar (bottom-anchored, the §137 lesson): the Light/Dark toggle.
 * Hide it via eval before captures (harness chrome only).
 *
 * FAKE data only. Never a real vault, never a real secret.
 */
import { useMemo, useState, useCallback } from "react";
import { createRoot } from "react-dom/client";
import { Pressable, View } from "react-native";

// The harness stylesheet — Tailwind over the app's own class vocabulary.
import "./harness.css";

// The real core: Store over the in-memory port + the real Service.
import { New, type Store } from "../../packages/core/src/store/store";
import { Service, type ClipboardPort } from "../../packages/core/src/service/service";
import { memoryPersistPort } from "./memory-port";
import { buildLibraryModel, type LibraryModel, type LibraryRow } from "../../packages/app/src/core/libraryModel";
import { setMirrorLocale } from "../../packages/app/src/core/locale";
import { appStringsFor, LocaleContext, StringsContext } from "../../packages/app/src/strings";

// The real components.
import { QuickSheet } from "../../packages/app/src/ui/QuickSheet";
import { LibraryHome } from "../../packages/app/src/ui/LibraryHome";
import { ItemDetail, GroupDetail } from "../../packages/app/src/ui/EntryDetail";
import { EditorSheet } from "../../packages/app/src/ui/EditorSheet";
import type { QuickRow } from "../../packages/app/src/core/quickSheetModel";

// The RN/Hermes `process` global (the app's perf module reads its env) —
// the browser has none, so the harness installs the RN-shaped minimal one.
// Must run before the app modules are imported.
(globalThis as { process?: { env: Record<string, string | undefined> } }).process = { env: {} };

setMirrorLocale("en");

/* ── the FAKE clipboard port: a no-op that always succeeds (dev-only) ───── */
const fakeClipboard: ClipboardPort = {
  write(_payload: { text: string; html?: string; sensitive?: boolean; autoClearMs?: number }): boolean {
    return true;
  },
  clear(): void {},
};

/* ── the boot: the real Store + Service over the FAKE vault ─────────────── */
const HARNESS_DIR = "/fake/data";

function boot(empty: boolean): { store: Store; service: Service } {
  const opened = New(HARNESS_DIR, "harness", memoryPersistPort(HARNESS_DIR, { empty }));
  if (!opened.ok) {
    throw new Error(`harness: store boot failed: ${opened.error}`);
  }
  return { store: opened.store, service: new Service(opened.store, { clipboard: fakeClipboard }) };
}

function dispatchOf(service: Service) {
  return (action: string, payload: Record<string, unknown>): Record<string, unknown> =>
    service.Dispatch(action, JSON.stringify(payload));
}

/* ── the stage machine ───────────────────────────────────────────────────── */

const params = new URLSearchParams(window.location.search);
const STAGE = params.get("stage") ?? "recent";
const THEME = params.get("theme") === "dark" ? "dark" : "light";
/** The editor stage's row (?item= — fake-item-4 default; fake-item-1 has NO
 *  fields, the compact empty state's capture fixture). */
const EDIT_ITEM = params.get("item") ?? "fake-item-4";
/** §137 (M1): boot over the UNSEEDED port — New() writes the clean-slate
 *  StarterVault itself (zero categories/items/groups). */
const EMPTY = params.get("empty") === "1";

function Harness() {
  const [dark, setDark] = useState(THEME === "dark");
  const [version, setVersion] = useState(0);

  const booted = useMemo(() => boot(EMPTY), []);
  const { service, store } = booted;
  const dispatch = useMemo(() => dispatchOf(service), [service]);

  const refresh = useCallback(() => setVersion((v) => v + 1), []);

  const model: LibraryModel = useMemo(
    () => buildLibraryModel(service.GetState(), store.State().data, false), // searchRedact=false: the content scope (the default)
    [service, store, version],
  );

  const rowById = (id: string): LibraryRow => {
    const row = model.rowById.get(id);
    if (row === undefined) {
      throw new Error(`harness: no row ${id}`);
    }
    return row;
  };

  return (
    <LocaleContext.Provider value={{ locale: "en", setLocale: () => undefined, rtl: false, bootLocale: "en" }}>
      <StringsContext.Provider value={appStringsFor("en")}>
        <View className={dark ? "dark flex-1" : "flex-1"}>
          <View className="flex-1 bg-canvas dark:bg-canvas-night" style={{ minHeight: "100vh" }}>
            {STAGE === "recent" || STAGE === "search" ? (
              <QuickSheet
                visible={true}
                model={model}
                dispatch={dispatch}
                refresh={refresh}
                dark={dark}
                onClose={() => undefined}
                onEditRow={(_row: QuickRow) => undefined}
                onDeleteRow={(_row: QuickRow) => undefined}
              />
            ) : STAGE === "detail" ? (
              <ItemDetail
                row={rowById(EDIT_ITEM)}
                dispatch={dispatch}
                onBack={() => undefined}
                showToast={(text) => {
                  console.info(`[harness toast] ${text}`);
                }}
                onEdit={() => undefined}
                onDelete={() => undefined}
                favorite={false}
                onToggleFavorite={() => undefined}
                dark={dark}
                model={model}
                currentGroupId={null}
                currentGroupName={null}
                onModelChanged={refresh}
              />
            ) : STAGE === "group" ? (
              <GroupDetail
                row={rowById("fake-group-1")}
                model={model}
                dispatch={dispatch}
                onBack={() => undefined}
                onOpenItem={() => undefined}
                showToast={(text) => {
                  console.info(`[harness toast] ${text}`);
                }}
                onEdit={() => undefined}
                onDelete={() => undefined}
                onAddMember={() => undefined}
                favorite={false}
                onToggleFavorite={() => undefined}
                onEditDocument={() => undefined}
              />
            ) : STAGE === "library" ? (
              <LibraryHome
                getModel={() => model}
                dispatch={dispatch}
                dark={dark}
                onOpenEditor={() => undefined}
                editorOpen={false}
                setQuickOpen={() => undefined}
                vaultVersion={version}
                vaultName="harness"
                onOpenVaultSwitcher={() => undefined}
                importNotice={null}
                onDismissImportNotice={() => undefined}
                pendingOpen={null}
                onPendingOpenHandled={() => undefined}
                onOpenDocEditor={() => undefined}
              />
            ) : STAGE === "editor" ? (
              <EditorSheet
                target={{ mode: "editItem", row: rowById(EDIT_ITEM) }}
                categories={model.categories}
                dispatch={dispatch}
                dark={dark}
                onClose={() => undefined}
                onSaved={() => refresh()}
              />
            ) : STAGE === "newitem" ? (
              <EditorSheet
                target={{ mode: "newItem" }}
                categories={model.categories}
                dispatch={dispatch}
                dark={dark}
                onClose={() => undefined}
                onSaved={() => refresh()}
              />
            ) : (
              <View className="flex-1 items-center justify-center">
                <p>Unknown stage — ?stage=recent|search|library|detail|group|editor|newitem</p>
              </View>
            )}
            {/* the controls bar (§137: bottom-anchored, harness chrome only —
                hide via eval before captures) */}
            <View
              style={{
                position: "fixed",
                bottom: 12,
                left: 0,
                right: 0,
                display: "flex",
                justifyContent: "center",
                zIndex: 999,
              }}
            >
              <Pressable
                onPress={() => setDark((d) => !d)}
                data-testid="theme-toggle"
                style={{
                  padding: "8px 14px",
                  borderRadius: 8,
                  background: dark ? "#F3F6F9" : "#202733",
                  border: "1px solid #3D4756",
                }}
              >
                <span style={{ color: dark ? "#121A27" : "#F3F6F9", font: "600 13px system-ui" }}>
                  {dark ? "Light" : "Dark"} · harness
                </span>
              </Pressable>
            </View>
          </View>
        </View>
      </StringsContext.Provider>
    </LocaleContext.Provider>
  );
}

createRoot(document.getElementById("root")!).render(<Harness />);
