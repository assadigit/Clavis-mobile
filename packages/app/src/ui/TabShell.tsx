/**
 * The tab shell (§112, Roadmap Phase 2 session 1 — SPEC §3.1's bottom bar:
 * Library / Trash / Settings, X-04's owner-confirmed shape §95; Shared
 * joins in Phase 3). One bar, three tabs, and the §99 key affordance — the
 * persistent summon button so the Quick sheet opens from ANY tab (the
 * touch analog of the desktop's summon-from-anywhere hotkey; Phase 1's
 * Library header button stays, §103.8).
 *
 * The shell owns what must transcend tabs:
 * - the Quick sheet and the editor — both RN Modals mounted HERE, so a
 *   sheet summoned from the Trash tab and an edit started from its action
 *   card overlay whatever tab is active (a modal must never depend on a
 *   hidden or unmounted parent);
 * - the model re-reads after every shell-side mutation (the sheet's pool
 *   stays fresh — the v0.12.0 report's "recently-copied first" depends
 *   on it);
 * - the vaultVersion counter, bumped on every shell-side mutation, which
 *   tells the Library (mounted only on its tab) to re-read its model and
 *   heal its detail stack (§86's rebuild, relocated).
 *
 * Back semantics (§3.2 "pop one level", tab-shaped): on Trash/Settings,
 * system back returns to the Library; on the Library it falls through to
 * LibraryHome's own handler (the detail stack, the + sheet) and then out.
 * Any open Modal (the sheets, the editor) wins first through RN Modal's
 * own back channel, as ever; LibraryHome declines while the editor is
 * open (its editorOpen flag).
 *
 * §81 discipline: button/header/alert roles only. Tokens only.
 */

import { useCallback, useEffect, useState } from "react";
import { BackHandler, Pressable, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { AppText as Text } from "./AppText";
import type { ExportOutcome } from "../core/backupExport";
import type { ImportDraft, ImportSummary } from "../core/backupImport";
import type { LibraryModel } from "../core/libraryModel";
import type { QuickRow } from "../core/quickSheetModel";
import type { DispatchFn } from "./EntryDetail";
import { EditorSheet, type EditorTarget } from "./EditorSheet";
import { ImportSheet } from "./ImportSheet";
import { KeyGlyph } from "./KeyGlyph";
import { LibraryHome } from "./LibraryHome";
import { QuickSheet } from "./QuickSheet";
import { SettingsScreen } from "./SettingsScreen";
import { Toast, useToast } from "./Toast";
import { TrashView } from "./TrashView";
import type { ThemePref } from "../core/theme";
import { editorToasts, quick, strings, tabs } from "../strings";

/** §5.7: the delete toast's Undo window (8 s, desktop parity). */
const UNDO_MS = 8000;

/** The three tabs (SPEC §3.1; Shared joins in Phase 3). */
type TabKind = "library" | "trash" | "settings";

export function TabShell({
  getModel,
  dispatch,
  importNotice,
  onDismissImportNotice,
  themePref,
  onThemeChange,
  onExport,
  importDraft,
  onImportStart,
  onImportDismiss,
  onImportApplied,
  importBusy,
  dark,
}: {
  getModel: () => LibraryModel;
  dispatch: DispatchFn;
  /** §85: "Imported N entries." — shown once after a completed import. */
  importNotice: string | null;
  onDismissImportNotice: () => void;
  /** §86: the persisted Appearance choice (theme.ts). */
  themePref: ThemePref;
  onThemeChange: (pref: ThemePref) => void;
  /** §86: Data tools — the export+share flow (backupExport.ts). */
  onExport: () => Promise<ExportOutcome>;
  /** §113: the in-Settings import draft — held at App (§83: the picker
   *  backgrounds the app; screens unmount, the draft must not) and
   *  rendered here as a shell-owned modal over whatever tab is active. */
  importDraft: ImportDraft | null;
  /** §113: opens the document picker (App's flow — the session survives). */
  onImportStart: () => void;
  /** §113: any ended import flow — clears the App-level draft. */
  onImportDismiss: () => void;
  /** §113: an applied import — App records the summary in the draft (the
   *  sheet's Done stage must survive a background-cycle remount). */
  onImportApplied: (summary: ImportSummary) => void;
  /** §113: true while the picker flow runs (the row defers). */
  importBusy: boolean;
  /** §86: the effective theme (the Modals are separate roots). */
  dark: boolean;
}) {
  const [model, setModel] = useState<LibraryModel>(() => getModel());
  const [activeTab, setActiveTab] = useState<TabKind>("library");
  /** §112: bumped after every shell-side vault mutation — the Library (and
   *  anything holding a derived copy) re-reads and heals on the change. */
  const [vaultVersion, setVaultVersion] = useState(0);
  /** §99: the sheet summons from ANY tab (the header button stays, §103.8). */
  const [quickOpen, setQuickOpen] = useState(false);
  /** The editor (§103.5's one-full-screen-modal rule, hoisted: an edit from
   *  the sheet must open over whatever tab is active). */
  const [editor, setEditor] = useState<EditorTarget | null>(null);
  const { toast, show, dismiss } = useToast();

  /* The model follows the session (App re-render = a new getModel). */
  useEffect(() => {
    setModel(getModel());
  }, [getModel]);

  /** The one refresh: re-read the model AND bump the version — the Library
   *  follows shell-side mutations (its own refresh covers its own). */
  const refresh = useCallback(() => {
    setModel(getModel());
    setVaultVersion((v) => v + 1);
  }, [getModel]);

  /** §5.7's delete toast — 8 s, with Undo wired to the core's undoToken. */
  const showUndoToast = useCallback(
    (text: string, undoToken: string) => {
      show(text, {
        actionLabel: strings.undo.toast("").action,
        onAction: () => {
          try {
            dispatch("undoDelete", { undoToken });
            refresh();
          } catch {
            // An expired/failed undo lands as a no-op; the toast is gone.
          }
        },
        duration: UNDO_MS,
      });
    },
    [dispatch, refresh, show],
  );

  /* ── the Quick sheet's action-card seams (§103.5, relocated here) ────── */

  /**
   * The sheet's Edit action: close the sheet, open the editor — the sheet's
   * QuickRow maps back to the model row the editor targets (ids are stable).
   */
  const handleQuickEdit = useCallback(
    (row: QuickRow) => {
      setQuickOpen(false);
      if (row.kind === "category") {
        return; // folders never offer Edit in the sheet (§103.5)
      }
      const libRow = model.rowById.get(row.id);
      if (libRow === undefined) {
        return;
      }
      setEditor(
        libRow.kind === "group"
          ? { mode: "editGroup", row: libRow }
          : { mode: "editItem", row: libRow },
      );
    },
    [model],
  );

  /**
   * The sheet's Delete action: close the sheet, dispatch, and the §5.7
   * Undo toast shows beneath (over whatever tab asked, §112).
   */
  const handleQuickDelete = useCallback(
    (row: QuickRow) => {
      setQuickOpen(false);
      if (row.kind === "category") {
        return;
      }
      try {
        const r = dispatch("deleteEntry", { kind: row.kind, id: row.id });
        if (r["ok"] === true && typeof r["undoToken"] === "string") {
          refresh();
          showUndoToast(editorToasts.deleted(row.name), r["undoToken"] as string);
          return;
        }
        if (r["ok"] === true) {
          refresh();
          return;
        }
        show(typeof r["error"] === "string" ? (r["error"] as string) : editorToasts.deleteFailed);
      } catch {
        show(editorToasts.deleteFailed);
      }
    },
    [dispatch, refresh, show, showUndoToast],
  );

  /* ── the editor's save (§86's lifecycle, relocated) ──────────────────── */

  /** A completed save: close, refresh (the model + the version — the
   *  Library heals its detail stack), toast. */
  const handleEditorSaved = useCallback(
    (message: string) => {
      setEditor(null);
      refresh();
      show(message);
    },
    [refresh, show],
  );

  /* ── back (§3.2, tab-shaped) ─────────────────────────────────────────── */

  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (activeTab !== "library") {
        setActiveTab("library");
        return true;
      }
      return false; // the Library's own handler (details, the + sheet) runs next
    });
    return () => sub.remove();
  }, [activeTab]);

  /* ── render ───────────────────────────────────────────────────────────── */

  return (
    <SafeAreaView className="flex-1 bg-canvas dark:bg-canvas-night" edges={["top", "bottom"]}>
      <View className="flex-1">
        {activeTab === "library" ? (
          <LibraryHome
            getModel={getModel}
            dispatch={dispatch}
            dark={dark}
            onOpenEditor={setEditor}
            editorOpen={editor !== null}
            setQuickOpen={setQuickOpen}
            vaultVersion={vaultVersion}
            importNotice={importNotice}
            onDismissImportNotice={onDismissImportNotice}
          />
        ) : activeTab === "trash" ? (
          <TrashView model={model} dispatch={dispatch} onChanged={refresh} />
        ) : (
          <SettingsScreen
            getModel={getModel}
            dispatch={dispatch}
            themePref={themePref}
            onThemeChange={onThemeChange}
            onExport={onExport}
            onImportStart={onImportStart}
            importBusy={importBusy}
            onVaultMutation={refresh}
            dark={dark}
          />
        )}
        <Toast toast={toast} onDismiss={dismiss} />
      </View>
      <TabBar
        active={activeTab}
        trashCount={model.trashCount}
        onTab={setActiveTab}
        onSummonQuick={() => setQuickOpen(true)}
      />
      {/* §99: the sheet summons from ANY tab; the footer's "Open Clavis"
       *  lands on the Library (whatever tab asked). */}
      <QuickSheet
        visible={quickOpen}
        model={model}
        dispatch={dispatch}
        refresh={refresh}
        dark={dark}
        onClose={() => setQuickOpen(false)}
        onOpenLibrary={() => {
          setQuickOpen(false);
          setActiveTab("library");
        }}
        onEditRow={handleQuickEdit}
        onDeleteRow={handleQuickDelete}
      />
      {editor !== null ? (
        <EditorSheet
          target={editor}
          categories={model.categories}
          dispatch={dispatch}
          dark={dark}
          onClose={() => setEditor(null)}
          onSaved={handleEditorSaved}
        />
      ) : null}
      {/* §113: the in-Settings import — the App-held draft rendered as a
       *  shell-owned modal (conditionally mounted per draft, the EditorSheet
       *  pattern; an applied import rides `refresh` so every surface heals). */}
      {importDraft !== null ? (
        <ImportSheet
          draft={importDraft}
          currentItems={model.rows.filter((r) => r.kind === "item").length}
          currentGroups={model.rows.filter((r) => r.kind === "group").length}
          dispatch={dispatch}
          dark={dark}
          onDismiss={onImportDismiss}
          onApplied={(summary) => {
            refresh();
            onImportApplied(summary);
          }}
        />
      ) : null}
    </SafeAreaView>
  );
}

/* ── the bar ─────────────────────────────────────────────────────────────── */

/**
 * The bottom tab bar: three labels + the §99 key affordance. Active = brand
 * text + medium (the desktop sidebar's tinted-selected voice); the trash
 * count rides its label as a brandSoft badge; the key mark is the app's own
 * glyph, bare — the header summon's twin (§103.8), scaled to the bar.
 */
function TabBar({
  active,
  trashCount,
  onTab,
  onSummonQuick,
}: {
  active: TabKind;
  trashCount: number;
  onTab: (tab: TabKind) => void;
  onSummonQuick: () => void;
}) {
  return (
    <View className="flex-row items-center border-t border-line bg-surface dark:border-line-night dark:bg-surface-night">
      <TabButton label={tabs.library} active={active === "library"} onPress={() => onTab("library")} />
      <TabButton
        label={tabs.trash}
        badge={trashCount}
        active={active === "trash"}
        onPress={() => onTab("trash")}
      />
      <TabButton
        label={tabs.settings}
        active={active === "settings"}
        onPress={() => onTab("settings")}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={quick.summon}
        onPress={onSummonQuick}
        className="min-h-14 min-w-14 items-center justify-center active:opacity-80"
      >
        <View className="scale-75">
          <KeyGlyph />
        </View>
      </Pressable>
    </View>
  );
}

/** One tab: a text label, active in the brand color; the trash badge rides
 *  the label when non-zero (the meta-line's voice). */
function TabButton({
  label,
  badge,
  active,
  onPress,
}: {
  label: string;
  badge?: number;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: active }}
      onPress={onPress}
      className="min-h-14 flex-1 items-center justify-center active:opacity-80"
    >
      <View className="flex-row items-center gap-1.5">
        <Text
          className={
            active ? "text-sm font-medium text-brand" : "text-sm text-ink-muted dark:text-ink-muted-night"
          }
        >
          {label}
        </Text>
        {badge !== undefined && badge > 0 ? (
          <View className="rounded-full bg-brandSoft px-1.5 py-0.5 dark:bg-brandSoft-night">
            <Text className="text-xs font-medium text-brand">{badge}</Text>
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}
