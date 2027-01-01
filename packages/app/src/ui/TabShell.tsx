/**
 * The tab shell (§112, Roadmap Phase 2 session 1 — SPEC §3.1's bottom bar;
 * the library-UX round reshapes it per the owner's 2026-12-06 answers):
 * **Home / Favorites / Settings / Recent** — one bar, icon-above-label
 * tabs. UX Round 16 A2 (§171): the §99 key affordance RETIRES with the
 * Quick sheet (the owner's "totally redundant" ask). The Trash tab is
 * RETIRED: recovery lives
 * inside Settings now (the "Trash & recovery" row, count badge and all),
 * keeping the bar for the four everyday surfaces.
 *
 * The shell owns what must transcend tabs:
 * - the editor — an RN Modal mounted HERE, so an edit started from any
 *   tab overlays whatever tab is active (a modal must never depend on a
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

import { startTransition, useCallback, useEffect, useState, type ReactNode } from "react";
import { BackHandler, Keyboard, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppText as Text } from "./AppText";
import type { ExportOutcome } from "../core/backupExport";
import type { ImportDraft, ImportSummary } from "../core/backupImport";
import type { LibraryModel, LibraryRow } from "../core/libraryModel";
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
import { type Created } from "../core/created";
import { PIN_CAP, pinnedCountAt } from "../core/libraryTree";
import { DocumentEditorSheet } from "./DocumentEditorSheet";
import { EditorSheet, type EditorTarget } from "./EditorSheet";
import { FavoritesView } from "./FavoritesView";
import { ImportSheet } from "./ImportSheet";
import { LibraryHome } from "./LibraryHome";
import { RecentView } from "./RecentView";
import { SettingsScreen } from "./SettingsScreen";
import { LoginSheet } from "./LoginSheet";
import { SharedView } from "./SharedView";
import { setToastCloseLabel, Toast, useToast } from "./Toast";
import { TrashView } from "./TrashView";
import { VaultSwitcher } from "./VaultSwitcher";
import { IcHistory, IcHome, IcSettings, IcStar } from "./icons";
import type { ThemePref } from "../core/theme";
import type { UiScale } from "../core/uiScale";
import { useStrings } from "../strings";
import { useSc } from "../core/uiScale";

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
  uiScale,
  onUiScaleChange,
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
  sharedModule,
  onSharedModuleChange,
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
  /** The ui-scale round (docs/ui-scale/SPEC.md §3): the interface scale
   *  (uiScale.ts — Small/Normal/Large), threaded to Settings the theme's
   *  own way. */
  uiScale: UiScale;
  onUiScaleChange: (scale: UiScale) => void;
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
  /** §180 ask 4 (the v0.46.3 device report): the Shared-credentials module
   *  switch — ON shows the module's surfaces (the Settings row that opens
   *  the scan/merge page; the shared marks on items read the same flag
   *  through SharedModuleContext); OFF hides them. The vault is untouched. */
  sharedModule: boolean;
  onSharedModuleChange: (on: boolean) => void;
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
  /* §176 P0-3 (keep-alive tabs): the set of tabs that have been VISITED —
   * each tab mounts on its FIRST visit and stays mounted; inactive tabs
   * are hidden (display: "none" detaches them from the native layout and
   * the accessibility tree). The owner's report's "sweeping between pages"
   * lag was the conditional unmount/remount: every switch rebuilt the
   * incoming screen from scratch — the Library's full model read + tree
   * build + list mount + every effect — and lost the scroll position and
   * the detail stack. A switch is now a show/hide, not a rebuild. The seed
   * matches the activeTab seed (the §137 M2 restored-tab rule). */
  /* §180 ask 8: "shared" left the bar (it is a Settings sub-view now) — a
   * persisted snapshot that still speaks it restores Home. */
  const initialTab: TabKind = restored?.tab === "shared" ? "home" : (restored?.tab ?? "home");
  const [visitedTabs, setVisitedTabs] = useState<ReadonlySet<TabKind>>(
    () => new Set<TabKind>([initialTab]),
  );
  /** §176 P0-3: the one switch verb — visit, activate, and release the
   * keyboard (a kept-alive search field must not hold the soft keyboard
   * over the next tab; the unmount path used to close it for free). */
  const switchTab = useCallback((tab: TabKind) => {
    setVisitedTabs((prev) => (prev.has(tab) ? prev : new Set(prev).add(tab)));
    setActiveTab(tab);
    Keyboard.dismiss();
  }, []);
  /* §137 M2: the cold-boot restore's mount seeds — the persisted tab + the
   *  editor target re-resolved against the FRESH model (a vanished row
   *   refuses the editor, the tab still restores). */
  const [activeTab, setActiveTab] = useState<TabKind>(initialTab);
  /** §112: bumped after every shell-side vault mutation — the Library (and
   *  anything holding a derived copy) re-reads and heals on the change. */
  const [vaultVersion, setVaultVersion] = useState(0);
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
  /** §180 asks 4 + 8: the Shared scan/merge page — the retired tab's new
   *  home, the trash sub-view's own shape (back returns to Settings). The
   *  module switch owns the row that opens it; a switch flipped OFF while
   *  the page is open closes it (the render gate below). */
  const [sharedOpen, setSharedOpen] = useState(false);
  const openShared = useCallback(() => setSharedOpen(true), []);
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

  /* §176 P0-3: the stable per-tab verbs — the tab views are memoized, so
   * every callback they receive holds its identity across the shell's
   * re-renders (a toast beat or a model change must not re-render a hidden
   * panel's whole tree). */
  const openVaultSwitcher = useCallback(() => {
    setVaultSwitcherOpen(true);
  }, []);
  const dismissImportNoticeHere = useCallback(() => {
    onDismissImportNotice();
  }, [onDismissImportNotice]);
  const handlePendingOpenHandled = useCallback(() => {
    setPendingRow(null);
  }, []);
  const openTrash = useCallback(() => {
    setTrashOpen(true);
  }, []);
  const openVaults = useCallback(() => {
    setVaultSwitcherOpen(true);
  }, []);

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
        editor === null || editor.mode === "newLogin"
          ? null /* §180 ask 9: the login sheet persists no draft */
          : "row" in editor
            ? { mode: editor.mode, rowId: editor.row.id }
            : "categoryId" in editor
              /* UX Round 17 (§194 ask 4): the folder edit re-resolves by its id. */
              ? { mode: editor.mode, categoryId: editor.categoryId }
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
   *  follows shell-side mutations (its own refresh covers its own).
   *
   *  §178 P0-E (the v0.46.2 report: the tap still "lagged"): the refresh is
   *  a TRANSITION. The model read moves into the setState updater, so the
   *  build (a full toLibraryView walk) runs in the deferred render — the
   *  tap's own frame paints the press feedback + the §178 optimistic flip
   *  first, and the fresh model lands a frame later, imperceptibly. The
   *  Library's vaultVersion effect (the reRead heal) rides the same
   *  transition and reconciles to the same truth. */
  const refresh = useCallback(() => {
    startTransition(() => {
      setModel(() => getModel());
      setVaultVersion((v) => v + 1);
    });
  }, [getModel]);

  /* ── the editor's save (§86's lifecycle, relocated) ──────────────────── */

  /* UX Round 17 (§194 ask 2 — every create lands on the created thing's
   * page): the shell routes a create's hand-back. An item / login / group
   * becomes a pending hand-off to Home (resolved by id against the LIVE
   * model there — a member's carries its group, so the detail opens
   * inside it); a folder becomes a reveal request (the tree expands its
   * ancestors and scrolls its row into view). The toast rides along
   * exactly as before the round. */
  const [pendingCreated, setPendingCreated] = useState<{ id: string; groupId: string | null } | null>(null);
  const [revealRequest, setRevealRequest] = useState<{ id: string; nonce: number } | null>(null);
  const landCreated = useCallback((created?: Created) => {
    if (created === undefined) {
      return;
    }
    setActiveTab("home");
    if (created.kind === "category") {
      setRevealRequest({ id: created.id, nonce: Date.now() });
      return;
    }
    setPendingCreated({ id: created.id, groupId: created.kind === "item" ? (created.groupId ?? null) : null });
  }, []);
  const handlePendingCreatedHandled = useCallback(() => {
    setPendingCreated(null);
  }, []);
  const handleRevealHandled = useCallback(() => {
    setRevealRequest(null);
  }, []);

  /** A completed save: close, refresh (the model + the version — the
   *  Library heals its detail stack), toast; a create lands on its page. */
  const handleEditorSaved = useCallback(
    (message: string, created?: Created) => {
      setEditor(null);
      refresh();
      show(message);
      landCreated(created);
    },
    [refresh, show, landCreated],
  );

  /* UX Round 17 (§194 ask 5): the editor's pin-cap probe — the sheet's
   * pinned switch refuses a sixth pin at the draft's level (the LIVE model
   * answers: the probe reads the session, never the shell's state copy). */
  const pinCapReached = useCallback(
    (kind: "item" | "group", parentId: string | null): boolean => pinnedCountAt(getModel(), kind, parentId) >= PIN_CAP,
    [getModel],
  );

  /* §180 ask 9: the login sheet's open state + the one router every
   * onOpenEditor seam speaks — "newLogin" opens LoginSheet (the desktop's
   * Add Login twin), every other target the EditorSheet as before. */
  const [loginOpen, setLoginOpen] = useState(false);
  const openEditor = useCallback((target: EditorTarget) => {
    if (target.mode === "newLogin") {
      setLoginOpen(true);
      return;
    }
    setEditor(target);
  }, []);

  /** The favorites/recent hand-off: open the row's detail ON HOME. */
  const openRowAtHome = useCallback((row: LibraryRow) => {
    setActiveTab("home");
    setPendingRow(row);
  }, []);

  /* ── back (§3.2, tab-shaped) ─────────────────────────────────────────── */

  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (activeTab === "settings" && sharedOpen) {
        setSharedOpen(false);
        return true;
      }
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
  }, [activeTab, trashOpen, sharedOpen]);

  /* §174 (the report's ask 3: the bottom bar "moves and shifts, from the
   * real edge of screen to its appropriate place, sometimes"): the shell
   * applies the insets as JS PADDING off the root provider's synchronous
   * initialWindowMetrics — the FIRST layout already seats the bar above
   * the gesture area. The native inset-dispatching wrapper this replaced
   * painted its first frame(s) without padding and jumped when the
   * dispatch arrived late (device-dependent, hence "sometimes"). Same
   * edges as ever: top + bottom only. */
  const insets = useSafeAreaInsets();

  /* ── render ───────────────────────────────────────────────────────────── */

  return (
    <View
      className="flex-1 bg-canvas dark:bg-canvas-night"
      style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}
    >
      <View className="flex-1">
        {visitedTabs.has("home") ? (
          <TabPanel active={activeTab === "home"}>
            <LibraryHome
              getModel={getModel}
              dispatch={dispatch}
              dark={dark}
              onOpenEditor={openEditor}
              editorOpen={editor !== null || loginOpen}
              vaultVersion={vaultVersion}
              /* §174: the Library's own mutations ride the SHELL refresh —
               * the model re-read lands here AND the version bump re-reads
               * the home's local copy + heals its detail stack (the
               * favorites-delay fix's one seam). */
              onVaultMutation={refresh}
              vaultName={activeVaultName}
              onOpenVaultSwitcher={openVaultSwitcher}
              importNotice={importNotice}
              onDismissImportNotice={dismissImportNoticeHere}
              pendingOpen={pendingRow}
              onPendingOpenHandled={handlePendingOpenHandled}
              /* UX Round 17 (§194 ask 2): a just-created thing lands on its
               * own page here; a created folder reveals itself on the tree. */
              pendingCreated={pendingCreated}
              onPendingCreatedHandled={handlePendingCreatedHandled}
              revealRequest={revealRequest}
              onRevealHandled={handleRevealHandled}
              onOpenDocEditor={setDocEditor}
            />
          </TabPanel>
        ) : null}
        {visitedTabs.has("favorites") ? (
          <TabPanel active={activeTab === "favorites"}>
            <FavoritesView
              model={model}
              dispatch={dispatch}
              onOpenRow={openRowAtHome}
              onOpenEditor={openEditor}
              onModelChanged={refresh}
            />
          </TabPanel>
        ) : null}
        {visitedTabs.has("recent") ? (
          <TabPanel active={activeTab === "recent"}>
            <RecentView
              model={model}
              dispatch={dispatch}
              dark={dark}
              onOpenRow={openRowAtHome}
              onOpenEditor={openEditor}
              onModelChanged={refresh}
            />
          </TabPanel>
        ) : null}
        {visitedTabs.has("settings") ? (
          <TabPanel active={activeTab === "settings"}>
            {sharedOpen && sharedModule ? (
              /* §180 asks 4 + 8: the scan/merge page as a Settings sub-view
               * (onModelChanged rides `refresh` so a merge re-reads the
               * model; `dark` carries into the merge ConfirmDialog). */
              <SharedView model={model} dispatch={dispatch} dark={dark} onModelChanged={refresh} />
            ) : trashOpen ? (
              <TrashView model={model} dispatch={dispatch} onChanged={refresh} dark={dark === true} />
            ) : (
              <SettingsScreen
                getModel={getModel}
                dispatch={dispatch}
                themePref={themePref}
                onThemeChange={onThemeChange}
                uiScale={uiScale}
                onUiScaleChange={onUiScaleChange}
                onExport={onExport}
                onImportStart={onImportStart}
                importBusy={importBusy}
                onVaultMutation={refresh}
                onOpenTrash={openTrash}
                sharedModule={sharedModule}
                onSharedModuleChange={onSharedModuleChange}
                onOpenShared={openShared}
                activeVaultName={activeVaultName}
                onOpenVaults={openVaults}
                onToggleSearchRedact={onToggleSearchRedact}
                dark={dark}
              />
            )}
          </TabPanel>
        ) : null}
        <Toast toast={toast} onDismiss={dismiss} />
      </View>
      <TabBar active={activeTab} onTab={switchTab} />
      {/* UX Round 16 A2 (§171): the QuickSheet and its two summons RETIRE
       *  (the owner's "totally redundant" — the Recent tab and the
       *  Library's own search are the honest replacements; the sheet is
       *  unreachable by design, the component deleted with this round). */}
      {/* §180 ask 9: the "New login" sheet — the shell mounts it beside the
       * EditorSheet (the same one-full-screen-modal rule); a save re-reads
       * the model and toasts through the shell's own show. */}
      {loginOpen ? (
        <LoginSheet
          categories={model.categories}
          dispatch={dispatch}
          dark={dark === true}
          onClose={() => setLoginOpen(false)}
          onSaved={(message, created) => {
            /* UX Round 17 (§194 ask 2): the login lands on its own page
             * (the sheet closes itself through onClose, as before). */
            landCreated(created);
            refresh();
            show(message);
          }}
        />
      ) : null}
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
          pinCapReached={pinCapReached}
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
    </View>
  );
}

/** §176 P0-3: one keep-alive panel — a flex-1 container that detaches from
 *  the native layout (and the accessibility tree) when its tab is inactive
 *  (display: "none"). Nothing unmounts, so the Library's scroll position,
 *  detail stack and query survive a tab switch — and a switch never
 *  rebuilds a screen. */
function TabPanel({ active, children }: { active: boolean; children: ReactNode }) {
  return (
    <View className="flex-1" style={active ? undefined : { display: "none" }}>
      {children}
    </View>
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
 * The bottom tab bar: FOUR icon-above-label tabs in the owner's order —
 * Home / Recent / Favorites / Settings (§180 ask 8, the v0.46.3 device
 * report) — plus the §99 key affordance. Active = brand icon + medium label
 * (the desktop sidebar's tinted-selected voice). The trash count lives in
 * Settings' own row (the retired tab's badge, kept); the Shared tab left
 * the bar the same round (ask 4 — the scan/merge page is a Settings
 * sub-view behind the module switch).
 */
/* M3.1: exported for the harness's tabbar stage (the D28 touch-target
 * census at 360×740 needs the REAL bar in the DOM — the shell itself is
 * too heavy to stage; the export changes no behavior). */
export function TabBar({ active, onTab }: { active: TabKind; onTab: (tab: TabKind) => void }) {
  const sc = useSc();
  const t = useStrings();

  return (
    <View className={sc("min-h-bar flex-row items-center border-t border-line bg-surface dark:border-line-night dark:bg-surface-night")}>
      <TabButton icon={IcHome} label={t.tabs.home} active={active === "home"} onPress={() => onTab("home")} />
      <TabButton
        icon={IcHistory}
        label={t.tabs.recent}
        active={active === "recent"}
        onPress={() => onTab("recent")}
      />
      <TabButton
        icon={IcStar}
        label={t.tabs.favorites}
        active={active === "favorites"}
        onPress={() => onTab("favorites")}
      />
      <TabButton
        icon={IcSettings}
        label={t.tabs.settings}
        active={active === "settings"}
        onPress={() => onTab("settings")}
      />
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
  const sc = useSc();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: active }}
      onPress={onPress}
      className={sc("min-h-bar flex-1 items-center justify-center gap-1 py-2 active:opacity-80")}
    >
      {/* Redesign "Comfortable" (SPEC §4.3): the active tab carries the
       * solid brand pill behind its 24dp icon (the reference's pill
       * behind the active tab — 64×32, onBrand icon); the label stays
       * outside the pill, brand-coloured (brandNight in dark). The
       * inactive tab keeps the muted icon + label, pill-free. */}
      <View
        className={sc(`h-pill w-pill items-center justify-center rounded-full ${
          active ? "bg-brand" : ""
        }`)}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <Icon
          className={
            active
              ? "h-6 w-6 text-onBrand"
              : "h-6 w-6 text-ink-muted dark:text-ink-muted-night"
          }
          accessibilityElementsHidden
        />
      </View>
      <Text
        className={
          active
            ? "text-tab text-brand dark:text-brandNight"
            : "text-tab text-ink-muted dark:text-ink-muted-night"
        }
      >
        {label}
      </Text>
    </Pressable>
  );
}
