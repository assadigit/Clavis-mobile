/**
 * The tab shell (§112, Roadmap Phase 2 session 1 — SPEC §3.1's bottom bar;
 * the library-UX round reshapes it per the owner's 2026-12-06 answers):
 * **Home / Favorites / Settings / Recent** — one bar, four icon-above-label
 * tabs, and the §99 key affordance kept as the fifth slot (the Quick sheet
 * opens from ANY tab — the touch analog of the desktop's
 * summon-from-anywhere hotkey). The Trash tab is RETIRED: recovery lives
 * inside Settings now (the "Trash & recovery" row, count badge and all),
 * keeping the bar for the four everyday surfaces.
 *
 * The shell owns what must transcend tabs:
 * - the Quick sheet and the editor — both RN Modals mounted HERE, so a
 *   sheet summoned from any tab and an edit started from its action
 *   card overlay whatever tab is active (a modal must never depend on a
 *   hidden or unmounted parent); the same for the whole-document editor
 *   (the library-UX round's §40 promise, kept);
 * - the model re-reads after every shell-side mutation (the sheet's pool
 *   stays fresh — the v0.12.0 report's "recently-copied first" depends
 *   on it);
 * - the vaultVersion counter, bumped on every shell-side mutation, which
 *   tells the Library (mounted only on its tab) to re-read its model and
 *   heal its detail stack (§86's rebuild, relocated);
 * - the favorites/recent hand-off (pendingRow): those tabs open an
 *   entry's detail ON HOME — the shell switches the tab and hands the row
 *   over; the Library pushes it once and reports back.
 *
 * Back semantics (§3.2 "pop one level", tab-shaped): inside Settings' trash
 * sub-view, back returns to Settings; on any non-Home tab, back returns to
 * Home; on Home it falls through to LibraryHome's own handler (the detail
 * stack, the + sheet) and then out. Any open Modal (the sheets, the
 * editors) wins first through RN Modal's own back channel, as ever;
 * LibraryHome declines while the editor is open (its editorOpen flag).
 *
 * §81 discipline: button/header/alert roles only. Tokens only.
 */

import { useCallback, useEffect, useState } from "react";
import { BackHandler, Pressable, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { AppText as Text } from "./AppText";
import type { ExportOutcome } from "../core/backupExport";
import type { ImportDraft, ImportSummary } from "../core/backupImport";
import type { LibraryModel, LibraryRow } from "../core/libraryModel";
import type { QuickRow } from "../core/quickSheetModel";
import type { DispatchFn } from "./EntryDetail";
import type { VaultEntry } from "../core/vaults";
import type { VerbOutcome } from "./VaultSwitcher";
import {
  clearEditorSnapshot,
  registerShellReporter,
  resolveRestoredEditorTarget,
  type EditorSnapshot,
  type ShellTab,
} from "../core/uiState";
import type { EditorDraft } from "../core/editorGuard";
import { DocumentEditorSheet } from "./DocumentEditorSheet";
import { EditorSheet, type EditorTarget } from "./EditorSheet";
import { FavoritesView } from "./FavoritesView";
import { ImportSheet } from "./ImportSheet";
import { KeyGlyph } from "./KeyGlyph";
import { LibraryHome } from "./LibraryHome";
import { QuickSheet } from "./QuickSheet";
import { RecentView } from "./RecentView";
import { SettingsScreen } from "./SettingsScreen";
import { SharedView } from "./SharedView";
import { setToastCloseLabel, Toast, useToast } from "./Toast";
import { TrashView } from "./TrashView";
import { VaultSwitcher } from "./VaultSwitcher";
import { IcHistory, IcHome, IcLayers, IcSettings, IcStar } from "./icons";
import type { ThemePref } from "../core/theme";
import { useStrings } from "../strings";

/** §5.7 → UX Round 15 (§157, the desktop j.png delete rule): the Undo window is 5 s (was 8 s — the desktop shortened its own the same round: the shorter beat is the undo-snackbar convention, and the toast now carries a close ✕). */
const UNDO_MS = 5000;

/** The tabs (the library-UX round's Home / Favorites / Settings / Recent +
 *  the W5 Shared tab, §127 row 1 — the desktop sidebar's fifth surface,
 *  the scan/merge home). §137: the kind lives in core/uiState.ts (the
 *  persisted snapshot speaks it). */
type TabKind = ShellTab;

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
  vaultEntries,
  activeVaultId,
  activeVaultName,
  onVaultSwitch,
  onVaultCreate,
  onVaultRename,
  onVaultRemove,
  onVaultDelete,
  onToggleSearchRedact,
  restored,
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
  /** §124: the registry's entries (App's state — the switcher's list,
   *  refreshed after every verb). */
  vaultEntries: ReadonlyArray<VaultEntry>;
  /** §124: the ACTIVE vault's id (the switcher's chip row + the remove
   *  refusals' rule). */
  activeVaultId: string;
  /** §124: the ACTIVE vault's name (the header chip + the Settings row). */
  activeVaultName: string;
  /** §124: switch vaults — App drops the session and boots the chosen
   *  vault (the sheet closes; the mask owns the in-between). */
  onVaultSwitch: (id: string) => void;
  /** §124: the switcher's "New vault…" — a NEW registry entry + folder +
   *  fresh key + starter vault, switched to in one action. */
  onVaultCreate: (name: string) => void;
  /** §124: rename — registry-only, instant (Q2=A). */
  onVaultRename: (id: string, name: string) => VerbOutcome;
  /** §124: remove from list — the files stay (the Obsidian wording). */
  onVaultRemove: (id: string) => VerbOutcome;
  /** §139 A7: the real Delete — the registry entry AND the folder go
   *  (unrecoverable); the active and last vaults are refused. */
  onVaultDelete: (id: string) => VerbOutcome;
  /** §126 W2: flips the device-local search scope (App owns the session's
   *  setSearchRedact call) — the model re-read re-indexes every surface. */
  onToggleSearchRedact: (next: boolean) => void;
  /** §137 M2: the cold-boot restore's one-shot hand-off (App sets it in the
   *  same commit that first mounts the shell — the seeds below read it at
   *  MOUNT time only; later changes are inert by design). Null = no
   *  restore (the normal boot). */
  restored?: EditorSnapshot | null;
  /** §86: the effective theme (the Modals are separate roots). */
  dark: boolean;
}) {
  const t = useStrings();

  const [model, setModel] = useState<LibraryModel>(() => getModel());
  /* §137 M2: the cold-boot restore's mount seeds — the persisted tab + the
   *  editor target re-resolved against the FRESH model (a vanished row
   *   refuses the editor, the tab still restores). */
  const [activeTab, setActiveTab] = useState<TabKind>(restored?.tab ?? "home");
  /** §112: bumped after every shell-side vault mutation — the Library (and
   *  anything holding a derived copy) re-reads and heals on the change. */
  const [vaultVersion, setVaultVersion] = useState(0);
  /** §99: the sheet summons from ANY tab (the header button stays, §103.8). */
  const [quickOpen, setQuickOpen] = useState(false);
  /** The editor (§103.5's one-full-screen-modal rule, hoisted: an edit from
   *  the sheet must open over whatever tab is active). §137 M2: a restored
   *  snapshot's editor reopens at mount (resolveRestoredEditorTarget — the
   *  create targets are literal; the edit targets re-resolve by rowId). */
  const [editor, setEditor] = useState<EditorTarget | null>(() => {
    if (restored === null || restored === undefined || restored.editor === null) {
      return null;
    }
    return resolveRestoredEditorTarget(restored.editor, getModel().rowById);
  });
  /** §137 M2: the restored draft rides ONE mount of the sheet — the state
   *  starts from the snapshot and the sheet's first mount consumes it
   *  (onRestoreConsumed); a later editor open (a different target, after
   *  the restored sheet closed) must never re-seed from a dead draft. */
  const [restoredDraft, setRestoredDraft] = useState<EditorDraft | null>(() => restored?.draft ?? null);
  /** The library-UX round: Settings' trash sub-view (the retired tab's
   *  new home — back returns to Settings). */
  const [trashOpen, setTrashOpen] = useState(false);
  /** The library-UX round: the whole-document editor's target (§40). */
  const [docEditor, setDocEditor] = useState<LibraryRow | null>(null);
  /** The library-UX round: a row handed over from Favorites/Recent — Home
   *  opens its detail once, then the hand-off is reported handled. */
  const [pendingRow, setPendingRow] = useState<LibraryRow | null>(null);
  /** §124: the vault switcher — shell-owned (§112's rule: a sheet summoned
   *  from ANY tab; the Library header chip and the Settings Vaults row
   * both open it). */
  const [vaultSwitcherOpen, setVaultSwitcherOpen] = useState(false);
  const { toast, show, dismiss } = useToast();

  /* UX Round 15 (§157): the toast's own close ✕ speaks the shared Close
   *  word in the live locale (the Toast module takes it once per locale
   *  change — its own injection seam, so it never imports the strings).
   *  The TabShell owns the surface every delete toast rides; the label
   *  it sets here is the one every Toast instance reads. */
  useEffect(() => {
    setToastCloseLabel(t.quick.close);
  }, [t]);

  /* The model follows the session (App re-render = a new getModel). */
  useEffect(() => {
    setModel(getModel());
  }, [getModel]);

  /* §137 M2: the shell's live reporter — the background capture (App's
   *  listener → core/uiState.ts) reads the CURRENT tab + the serialized
   *  editor target from here. Registered for the shell's lifetime,
   * re-registered on every relevant change (an effect always flushes before
   * a later native event can arrive). */
  useEffect(() => {
    return registerShellReporter(() => ({
      tab: activeTab,
      editor:
        editor === null
          ? null
          : "row" in editor
            ? { mode: editor.mode, rowId: editor.row.id }
            : { mode: editor.mode },
    }));
  }, [activeTab, editor]);

  /* §137 M2: the persisted snapshot is the process-death net — the moment
   *  the editor CLOSES (any path: saved, discarded, plain closed), the
   *  stored copy is stale by definition; clear it so no dead edit ever
   *  resurrects on the next cold start. */
  useEffect(() => {
    if (editor === null) {
      void clearEditorSnapshot();
    }
  }, [editor]);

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
        actionLabel: t.strings.undo.toast("").action,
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
          showUndoToast(t.editorToasts.deleted(row.name), r["undoToken"] as string);
          return;
        }
        if (r["ok"] === true) {
          refresh();
          return;
        }
        show(typeof r["error"] === "string" ? (r["error"] as string) : t.editorToasts.deleteFailed);
      } catch {
        show(t.editorToasts.deleteFailed);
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

  /** The favorites/recent hand-off: open the row's detail ON HOME. */
  const openRowAtHome = useCallback((row: LibraryRow) => {
    setActiveTab("home");
    setPendingRow(row);
  }, []);

  /* ── back (§3.2, tab-shaped) ─────────────────────────────────────────── */

  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (activeTab === "settings" && trashOpen) {
        setTrashOpen(false);
        return true;
      }
      if (activeTab !== "home") {
        setActiveTab("home");
        return true;
      }
      return false; // the Library's own handler (details, the + sheet) runs next
    });
    return () => sub.remove();
  }, [activeTab, trashOpen]);

  /* ── render ───────────────────────────────────────────────────────────── */

  return (
    <SafeAreaView className="flex-1 bg-canvas dark:bg-canvas-night" edges={["top", "bottom"]}>
      <View className="flex-1">
        {activeTab === "home" ? (
          <LibraryHome
            getModel={getModel}
            dispatch={dispatch}
            dark={dark}
            onOpenEditor={setEditor}
            editorOpen={editor !== null}
            setQuickOpen={setQuickOpen}
            vaultVersion={vaultVersion}
            vaultName={activeVaultName}
            onOpenVaultSwitcher={() => setVaultSwitcherOpen(true)}
            importNotice={importNotice}
            onDismissImportNotice={onDismissImportNotice}
            pendingOpen={pendingRow}
            onPendingOpenHandled={() => setPendingRow(null)}
            onOpenDocEditor={setDocEditor}
          />
        ) : activeTab === "favorites" ? (
          <FavoritesView
            model={model}
            dispatch={dispatch}
            onOpenRow={openRowAtHome}
            onOpenEditor={setEditor}
            onModelChanged={refresh}
          />
        ) : activeTab === "shared" ? (
          /* §127 row 1: the Shared tab — the scan/merge home. onModelChanged
           *  rides `refresh` so a merge re-reads the model (the view's scan
           *  effect re-runs on the new object; the merged cluster vanishes);
           *  `dark` carries into the merge ConfirmDialog (its own root). */
          <SharedView model={model} dispatch={dispatch} dark={dark} onModelChanged={refresh} />
        ) : activeTab === "recent" ? (
          <RecentView
            model={model}
            dispatch={dispatch}
            onOpenRow={openRowAtHome}
            onOpenEditor={setEditor}
            onModelChanged={refresh}
          />
        ) : trashOpen ? (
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
            onOpenTrash={() => setTrashOpen(true)}
            activeVaultName={activeVaultName}
            onOpenVaults={() => setVaultSwitcherOpen(true)}
            onToggleSearchRedact={onToggleSearchRedact}
            dark={dark}
          />
        )}
        <Toast toast={toast} onDismiss={dismiss} />
      </View>
      <TabBar active={activeTab} onTab={setActiveTab} onSummonQuick={() => setQuickOpen(true)} />
      {/* §99: the sheet summons from ANY tab; the footer's "Open Clavis"
       *  lands on the Home (whatever tab asked). */}
      <QuickSheet
        visible={quickOpen}
        model={model}
        dispatch={dispatch}
        refresh={refresh}
        dark={dark}
        onClose={() => setQuickOpen(false)}
        onOpenLibrary={() => {
          setQuickOpen(false);
          setActiveTab("home");
        }}
        onEditRow={handleQuickEdit}
        onDeleteRow={handleQuickDelete}
      />
      {editor !== null ? (
        <EditorSheet
          target={editor}
          categories={model.categories}
          dispatch={dispatch}
          restoreDraft={restoredDraft}
          onRestoreConsumed={() => setRestoredDraft(null)}
          dark={dark}
          onClose={() => setEditor(null)}
          onSaved={handleEditorSaved}
        />
      ) : null}
      {/* The library-UX round: the whole-document editor (§40) — mounted
       *  at the shell like its siblings, over whatever tab asked. */}
      {docEditor !== null ? (
        <DocumentEditorSheet
          row={docEditor}
          dispatch={dispatch}
          dark={dark}
          onClose={() => setDocEditor(null)}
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
      {/* §124: the vault switcher — shell-owned, conditionally mounted per
       *  the open flag (the EditorSheet pattern); the verbs are App's (a
       *  switch/create remounts the whole shell — the sheet's own close
       *  rides the tree change). */}
      {vaultSwitcherOpen ? (
        <VaultSwitcher
          visible={vaultSwitcherOpen}
          onClose={() => setVaultSwitcherOpen(false)}
          dark={dark}
          entries={vaultEntries}
          activeId={activeVaultId}
          busy={false}
          onSwitch={(id) => {
            setVaultSwitcherOpen(false);
            onVaultSwitch(id);
          }}
          onCreate={(name) => {
            setVaultSwitcherOpen(false);
            onVaultCreate(name);
          }}
          onRename={onVaultRename}
          onRemove={onVaultRemove}
          onDelete={onVaultDelete}
        />
      ) : null}
    </SafeAreaView>
  );
}

/* ── the bar ─────────────────────────────────────────────────────────────── */

/** One icon mark's shape (the pack's marks all speak className — the
 *  NativeWind bridge in ui/icons.tsx). */
type TabIcon = React.ComponentType<{
  className?: string;
  accessibilityElementsHidden?: boolean;
}>;

/**
 * The bottom tab bar: five icon-above-label tabs (Home / Favorites / Shared /
 * Settings / Recent) plus the §99 key affordance. Active = brand icon +
 * medium label (the desktop sidebar's tinted-selected voice); the trash
 * count moved to Settings' own row (the retired tab's badge, kept). The
 * Shared tab rides IcLayers (the closest mark in the pack to the desktop's
 * Link2 — layers read as "one credential, many groups").
 */
/* M3.1: exported for the harness's tabbar stage (the D28 touch-target
 * census at 360×740 needs the REAL bar in the DOM — the shell itself is
 * too heavy to stage; the export changes no behavior). */
export function TabBar({
  active,
  onTab,
  onSummonQuick,
}: {
  active: TabKind;
  onTab: (tab: TabKind) => void;
  onSummonQuick: () => void;
}) {
  const t = useStrings();

  return (
    <View className="flex-row items-center border-t border-line bg-surface dark:border-line-night dark:bg-surface-night">
      <TabButton icon={IcHome} label={t.tabs.home} active={active === "home"} onPress={() => onTab("home")} />
      <TabButton
        icon={IcStar}
        label={t.tabs.favorites}
        active={active === "favorites"}
        onPress={() => onTab("favorites")}
      />
      <TabButton
        icon={IcLayers}
        label={t.sharedTabs.shared}
        active={active === "shared"}
        onPress={() => onTab("shared")}
      />
      <TabButton
        icon={IcSettings}
        label={t.tabs.settings}
        active={active === "settings"}
        onPress={() => onTab("settings")}
      />
      <TabButton
        icon={IcHistory}
        label={t.tabs.recent}
        active={active === "recent"}
        onPress={() => onTab("recent")}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t.quick.summon}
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

/** One tab: an icon above its label, active in the brand color. */
function TabButton({
  icon: Icon,
  label,
  active,
  onPress,
}: {
  icon: TabIcon;
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: active }}
      onPress={onPress}
      className="min-h-14 flex-1 items-center justify-center gap-0.5 active:opacity-80"
    >
      <Icon
        className={
          active
            ? "h-5 w-5 text-brand dark:text-brandNight"
            : "h-5 w-5 text-ink-muted dark:text-ink-muted-night"
        }
        accessibilityElementsHidden
      />
      <Text
        className={
          active
            ? "text-xs font-medium text-brand dark:text-brandNight"
            : "text-xs text-ink-muted dark:text-ink-muted-night"
        }
      >
        {label}
      </Text>
    </Pressable>
  );
}
