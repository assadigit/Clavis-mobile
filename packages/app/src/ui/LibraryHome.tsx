/**
 * The Library home v3 (§85's list + §86's DNA pass, Build Session 10 — the
 * v0.8.0 device report: "switching between tabs they become over-sized and
 * messed up", "there is no + button to add new items", and the DNA ask).
 *
 * The chip glitch, fixed at the root: the v0.8.0 chips carried only
 * min-h-11 (a floor, not a size) inside a horizontal ScrollView whose
 * content container STRETCHES children cross-axis; any re-layout after a
 * filter switch (the FlatList's new content re-measures the column) could
 * hand the ScrollView a bogus height and the chips ballooned into the tall
 * blocks the report screenshotted. The chips are now FIXED-height pills
 * (h-11 — a set height defeats the stretch) and the ScrollView itself is
 * height-bounded: the row can no longer blow up, whatever measures it.
 *
 * The desktop DNA (the Bitwarden recipe set, D26/D27):
 * - chips are PILLS (radius 999) — selected = the desktop sidebar's tinted
 *   selected state (brandSoft fill + brand border + brand text), not a
 *   solid fill; unselected = surface + 1px line;
 * - the search + "+ New" toolbar row (the desktop manager's middle column);
 * - rows carry the EntryTile (key/text/layers in a recessed well) and the
 *   brand pin mark;
 * - rows/buttons/inputs are radius 8 (rounded-lg, --radius-row); cards and
 *   sheets stay 12 (rounded-xl, --radius-panel).
 *
 * §86's editor wiring: the + button (and the empty state's buttons) open
 * the NewSheet → EditorSheet; saves refresh the model and rebuild the
 * detail stack; deletes (from the details) pop with an Undo toast (the
 * core's undoToken, §5.7's 8 s window).
 *
 * §81 discipline: NO accessibilityRole beyond the Android whitelist
 * (button/header/alert). Virtualized list (D29): FlatList. Tokens only.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BackHandler,
  FlatList,
  Pressable,
  ScrollView,
  View,
  type LayoutChangeEvent,
} from "react-native";
import { AppText as Text, AppTextInput as TextInput } from "./AppText";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  filterAndRank,
  type LibraryFilter,
  type LibraryModel,
  type LibraryRow,
} from "../core/libraryModel";
import type { QuickRow } from "../core/quickSheetModel";
import type { DispatchFn } from "./EntryDetail";
import { GroupDetail, ItemDetail, copyToastText } from "./EntryDetail";
import { EditorSheet, type EditorTarget } from "./EditorSheet";
import { KeyGlyph } from "./KeyGlyph";
import { NewSheet } from "./NewSheet";
import { QuickSheet } from "./QuickSheet";
import { EntryTile, PinGlyph, SearchGlyph } from "./TypeGlyph";
import { useTopAlignedScroll } from "./useTopAlignedScroll";
import { perfMark } from "../core/perf";
import { appName, detail, editorToasts, library, newMenu, quick, settingsLock, strings } from "../strings";

/** The copy-feedback hold (§3.3's row ✓ window, ~1.4 s). */
const COPIED_FEEDBACK_MS = 1400;
/** The toast hold (desktop toast voice, §5.4 — 2.5 s on a phone). */
const TOAST_MS = 2500;
/** §5.7: the delete toast's Undo window (8 s, desktop parity). */
const UNDO_MS = 8000;

/** One toast: a sentence, and (deletes) an Undo action. */
interface ToastState {
  readonly text: string;
  readonly actionLabel: string | null;
  readonly onAction: (() => void) | null;
  readonly duration: number;
}

export function LibraryHome({
  getModel,
  dispatch,
  onOpenSettings,
  importNotice,
  onDismissImportNotice,
  dark,
}: {
  /** Fresh model reads (the session seam — refreshes after every dispatch). */
  getModel: () => LibraryModel;
  dispatch: DispatchFn;
  onOpenSettings: () => void;
  /** §85: "Imported N entries." — shown once after a completed import. */
  importNotice: string | null;
  onDismissImportNotice: () => void;
  /** §86: the effective theme (the sheets are RN Modals — separate roots). */
  dark: boolean;
}) {
  const [model, setModel] = useState<LibraryModel>(() => getModel());
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<LibraryFilter>({ view: "all" });
  const [detailStack, setDetailStack] = useState<LibraryRow[]>([]);
  /* §89: the measured top-pin — the frame's own height as the content
   * container's minHeight (the v0.11.0 report: a justify alone left a
   * short container floating mid-frame). */
  const top = useTopAlignedScroll();
  const [toast, setToast] = useState<ToastState | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  /** §86: the + menu and the editor (one at a time; NewSheet picks the target). */
  const [newSheetOpen, setNewSheetOpen] = useState(false);
  const [editor, setEditor] = useState<EditorTarget | null>(null);
  /** §16 (Roadmap Phase 1): the Quick sheet — summoned from the header key
   *  button (§103.8); its v0.12.0 RELEASE waits on the owner's Phase-0 gate. */
  const [quickOpen, setQuickOpen] = useState(false);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const copiedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  /* The model follows the session: a new session (App re-render) or an
   * explicit refresh after a dispatch re-reads the redacted snapshot. */
  useEffect(() => {
    setModel(getModel());
  }, [getModel]);

  const refresh = useCallback(() => {
    setModel(getModel());
  }, [getModel]);

  const rows = useMemo(() => filterAndRank(model, filter, query), [model, filter, query]);

  const showToast = useCallback((text: string) => {
    setToast({ text, actionLabel: null, onAction: null, duration: TOAST_MS });
  }, []);

  /** §5.7's delete toast — 8 s, with Undo wired to the core's undoToken. */
  const showUndoToast = useCallback(
    (text: string, undoToken: string) => {
      setToast({
        text,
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
    [dispatch, refresh],
  );

  useEffect(() => {
    if (toast === null) {
      return;
    }
    if (toastTimer.current !== null) {
      clearTimeout(toastTimer.current);
    }
    toastTimer.current = setTimeout(() => setToast(null), toast.duration);
    return () => {
      if (toastTimer.current !== null) {
        clearTimeout(toastTimer.current);
      }
    };
  }, [toast]);

  useEffect(() => {
    return () => {
      if (toastTimer.current !== null) {
        clearTimeout(toastTimer.current);
      }
      if (copiedTimer.current !== null) {
        clearTimeout(copiedTimer.current);
      }
    };
  }, []);

  /* §3.2: system back pops one level of the detail stack (then the sheets,
   * most recent first); on the root it falls through (leave the app). */
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (editor !== null) {
        return false; // the Modal's own onRequestClose handles it
      }
      if (newSheetOpen) {
        setNewSheetOpen(false);
        return true;
      }
      if (detailStack.length > 0) {
        setDetailStack((stack) => stack.slice(0, -1));
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [detailStack.length, editor, newSheetOpen]);

  const openDetail = useCallback((row: LibraryRow) => {
    setDetailStack((stack) => [...stack, row]);
  }, []);

  const openItemById = useCallback(
    (id: string) => {
      const row = model.rowById.get(id);
      if (row !== undefined) {
        openDetail(row);
      }
    },
    [model, openDetail],
  );

  const copyEntry = useCallback(
    (row: LibraryRow) => {
      const r = dispatch("copy", { kind: row.kind, id: row.id });
      const outcome = {
        ok: r["ok"] === true && r["copied"] === true,
        containsSecret: r["containsSecret"] === true,
        lineCount: typeof r["lineCount"] === "number" ? (r["lineCount"] as number) : 1,
      };
      showToast(copyToastText(outcome));
      if (outcome.ok) {
        setCopiedId(row.id);
        if (copiedTimer.current !== null) {
          clearTimeout(copiedTimer.current);
        }
        copiedTimer.current = setTimeout(() => setCopiedId(null), COPIED_FEEDBACK_MS);
      }
      refresh(); // copies bump useCount → the ranking may move
    },
    [dispatch, refresh, showToast],
  );

  /* ── §86: the editor lifecycle ─────────────────────────────────────────── */

  /** A completed save: close, refresh, rebuild the stack, toast. */
  const handleEditorSaved = useCallback(
    (message: string) => {
      setEditor(null);
      const fresh = getModel();
      setModel(fresh);
      // The stack's rows are snapshots — re-read each by id (edits rename,
      // recategorize, repin; ids are stable).
      setDetailStack((stack) => stack.map((r) => fresh.rowById.get(r.id) ?? r));
      showToast(message);
    },
    [getModel, showToast],
  );

  /** A delete from a detail screen: dispatch, pop, Undo toast (§5.7). */
  const handleDelete = useCallback(
    (row: LibraryRow) => {
      try {
        const r = dispatch("deleteEntry", { kind: row.kind, id: row.id });
        if (r["ok"] === true && typeof r["undoToken"] === "string") {
          setDetailStack((stack) => stack.slice(0, -1));
          refresh();
          showUndoToast(editorToasts.deleted(row.name), r["undoToken"] as string);
          return;
        }
        if (r["ok"] === true) {
          setDetailStack((stack) => stack.slice(0, -1));
          refresh();
          return;
        }
        showToast(typeof r["error"] === "string" ? (r["error"] as string) : editorToasts.deleteFailed);
      } catch {
        showToast(editorToasts.deleteFailed);
      }
    },
    [dispatch, refresh, showToast, showUndoToast],
  );

  /* ── §16 (Roadmap Phase 1): the Quick sheet's action-card seams ───────── */

  /**
   * The sheet's Edit action (§103.5): close the sheet, open the editor —
   * one full-screen modal at a time. The sheet's QuickRow maps back to the
   * model row the editor targets (ids are stable).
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
      setEditor(libRow.kind === "group" ? { mode: "editGroup", row: libRow } : { mode: "editItem", row: libRow });
    },
    [model],
  );

  /**
   * The sheet's Delete action (§103.5): close the sheet, dispatch, and the
   * Library's §5.7 Undo toast shows beneath (the v0.12.0 checklist's item).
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
        showToast(typeof r["error"] === "string" ? (r["error"] as string) : editorToasts.deleteFailed);
      } catch {
        showToast(editorToasts.deleteFailed);
      }
    },
    [dispatch, refresh, showToast, showUndoToast],
  );

  /* ── the detail stack renders instead of the list when non-empty ─────── */

  if (detailStack.length > 0) {
    const top = detailStack[detailStack.length - 1]!;
    const pop = () => setDetailStack((stack) => stack.slice(0, -1));
    return (
      <SafeAreaView className="flex-1 bg-canvas dark:bg-canvas-night">
        {top.kind === "group" ? (
          <GroupDetail
            row={top}
            model={model}
            dispatch={dispatch}
            onBack={pop}
            onOpenItem={openItemById}
            showToast={showToast}
            readOnly={model.readOnly}
            onEdit={() => setEditor({ mode: "editGroup", row: top })}
            onDelete={() => handleDelete(top)}
            onAddMember={() => setEditor({ mode: "newMember", groupId: top.id })}
          />
        ) : (
          <ItemDetail
            row={top}
            dispatch={dispatch}
            onBack={pop}
            showToast={showToast}
            readOnly={model.readOnly}
            onEdit={() => setEditor({ mode: "editItem", row: top })}
            onDelete={() => handleDelete(top)}
          />
        )}
        <Toast toast={toast} onDismiss={() => setToast(null)} />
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
      </SafeAreaView>
    );
  }

  /* ── the list ─────────────────────────────────────────────────────────── */

  const chipActive = (candidate: LibraryFilter): boolean => {
    if (filter.view === "all" && candidate.view === "all") {
      return true;
    }
    if (filter.view === "uncategorized" && candidate.view === "uncategorized") {
      return true;
    }
    return (
      filter.view === "category" &&
      candidate.view === "category" &&
      filter.categoryId === candidate.categoryId
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-canvas dark:bg-canvas-night">
      <View className="flex-1 gap-3 px-4 py-4">
        {/* header */}
        <View className="flex-row items-center justify-between">
          <Text
            accessibilityRole="header"
            className="text-xl font-semibold text-ink dark:text-ink-night"
          >
            {appName}
          </Text>
          <View className="flex-row items-center gap-1">
            {/* §16 (Roadmap Phase 1, §103.8): the Quick sheet's summon —
             *  the header key button (one summon point; the tab-bar
             *  affordance rides Phase 2's bar). */}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={quick.summon}
              onPress={() => setQuickOpen(true)}
              className="min-h-11 min-w-11 items-center justify-center rounded-lg active:opacity-80"
            >
              <KeyGlyph />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={settingsLock.title}
              onPress={onOpenSettings}
              className="min-h-11 items-center justify-center rounded-lg px-3 active:opacity-80"
            >
              <Text className="text-base font-medium text-brand">{settingsLock.title}</Text>
            </Pressable>
          </View>
        </View>

        {/* the banners (core constants, passed through unwrapped — §8.2) */}
        {model.readOnly && model.readOnlyReason !== null ? (
          <View
            accessibilityRole="alert"
            className="rounded-xl border border-line bg-surface p-3 dark:border-line-night dark:bg-surface-night"
          >
            <Text className="text-sm text-ink dark:text-ink-night">{model.readOnlyReason}</Text>
          </View>
        ) : null}
        {model.recoveredNotice !== null ? (
          <View
            accessibilityRole="alert"
            className="rounded-xl border border-line bg-surface p-3 dark:border-line-night dark:bg-surface-night"
          >
            <Text className="text-sm text-ink dark:text-ink-night">{model.recoveredNotice}</Text>
          </View>
        ) : null}

        {/* §85: the import notice — the completed import, counted */}
        {importNotice !== null ? (
          <View className="flex-row items-center gap-2 rounded-xl border border-line bg-surface p-3 dark:border-line-night dark:bg-surface-night">
            <Text className="flex-1 text-sm text-ink dark:text-ink-night">{importNotice}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={detail.back}
              onPress={onDismissImportNotice}
              className="min-h-11 min-w-11 items-center justify-center rounded-lg active:opacity-80"
            >
              <Text className="text-base text-ink-muted dark:text-ink-muted-night">×</Text>
            </Pressable>
          </View>
        ) : null}

        {model.firstRun ? null : (
          <>
            {/* the desktop's middle-column toolbar: search + "+ New" */}
            <View className="flex-row items-center gap-2">
              <View className="relative min-h-12 flex-1 justify-center">
                <View
                  className="absolute left-3 top-0 bottom-0 justify-center"
                  accessibilityElementsHidden
                >
                  <SearchGlyph />
                </View>
                <TextInput
                  accessibilityLabel={strings.search.ariaLabel}
                  placeholder={strings.search.placeholder}
                  value={query}
                  onChangeText={setQuery}
                  autoCorrect={false}
                  autoCapitalize="none"
                  returnKeyType="search"
                  className="min-h-12 rounded-lg border border-line bg-surface pl-9 pr-3 text-base text-ink dark:border-line-night dark:bg-surface-night dark:text-ink-night"
                />
              </View>
              {model.readOnly ? null : (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={newMenu.title}
                  onPress={() => setNewSheetOpen(true)}
                  className="h-12 w-12 items-center justify-center rounded-lg bg-brand active:opacity-80"
                >
                  <Text className="text-2xl font-medium leading-8 text-onBrand">+</Text>
                </Pressable>
              )}
            </View>

            {/* the chips: All + categories (subtree counts) + Uncategorized.
             *  §86: FIXED-HEIGHT pills in a height-bounded scroller — the
             *  v0.8.0 stretch blow-up cannot reoccur (h-11 beats stretch;
             *  the ScrollView cannot hand its children a taller box). */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              className="h-11 shrink-0"
              contentContainerStyle={{ gap: 8, height: 44 }}
            >
              <Chip
                label={`${library.all} (${model.totalLive})`}
                active={chipActive({ view: "all" })}
                onPress={() => setFilter({ view: "all" })}
              />
              {model.categories.map((category) => (
                <Chip
                  key={category.id}
                  label={`${category.name} (${category.entryCount})`}
                  active={chipActive({ view: "category", categoryId: category.id })}
                  onPress={() => setFilter({ view: "category", categoryId: category.id })}
                />
              ))}
              {model.uncategorizedCount > 0 ? (
                <Chip
                  label={`${library.uncategorized} (${model.uncategorizedCount})`}
                  active={chipActive({ view: "uncategorized" })}
                  onPress={() => setFilter({ view: "uncategorized" })}
                />
              ) : null}
            </ScrollView>
          </>
        )}

        {/* the list / the empty states */}
        {model.firstRun ? (
          /* The in-process empty vault (§82: a just-created/imported empty
           * vault stays open) — the desktop's empty-vault state: hint plus
           * the two creates (§86: the vault must be able to GAIN content). */
          <View className="flex-1 items-center justify-center gap-4">
            <Text
              accessibilityRole="header"
              className="text-2xl font-semibold text-center text-ink dark:text-ink-night"
            >
              {strings.welcome.title}
            </Text>
            <Text className="text-sm text-center text-ink-muted dark:text-ink-muted-night">
              {strings.welcome.emptyHint}
            </Text>
            {model.readOnly ? null : (
              <View className="gap-2 self-stretch px-4">
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={newMenu.item}
                  onPress={() => setEditor({ mode: "newItem" })}
                  className="min-h-12 items-center justify-center rounded-lg bg-brand px-4 active:opacity-80"
                >
                  <Text className="text-base font-medium text-onBrand">{newMenu.item}</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={newMenu.group}
                  onPress={() => setEditor({ mode: "newGroup" })}
                  className="min-h-12 items-center justify-center rounded-lg border border-line bg-surface px-4 active:opacity-80 dark:border-line-night dark:bg-surface-night"
                >
                  <Text className="text-base font-medium text-ink dark:text-ink-night">
                    {newMenu.group}
                  </Text>
                </Pressable>
              </View>
            )}
          </View>
        ) : (
          <FlatList
            data={rows}
            keyExtractor={(row) => row.id}
            keyboardShouldPersistTaps="handled"
            /* §89 (the v0.11.0 device report: "Align from the top, not
             * center"): §88 pinned the justify but never made the
             * container TALL — on the New Architecture the scroll
             * content's flexGrow resolves against indefinite main-axis
             * space, a short container stayed content-sized, and the
             * platform centered it (a ~790px void above the single
             * Credentials row, ~890px below — measured off the report's
             * screenshot). The hook adds the measured minHeight: the
             * container can never be smaller than its frame, so there is
             * no slack to center in, and the grown box is what lets the
             * empty states' own justify-center land mid-screen (§88).
             *
             * §100 (D53): the same onLayout carries the list-interactive
             * mark — the entry list's first layout commit, the §3.5
             * "first row rendered & tappable" proxy. First-wins per
             * process; a no-op in un-instrumented builds (core/perf.ts). */
            onLayout={(event: LayoutChangeEvent) => {
              top.onLayout(event);
              perfMark("list-interactive");
            }}
            contentContainerStyle={[{ gap: 8, paddingBottom: 16 }, top.contentContainerStyle]}
            renderItem={({ item }) => (
              <EntryRow
                row={item}
                copied={copiedId === item.id}
                onOpen={() => openDetail(item)}
                onCopy={() => copyEntry(item)}
              />
            )}
            ListEmptyComponent={
              query !== "" ? (
                <View className="flex-1 items-center justify-center gap-1 py-12">
                  <Text className="text-base text-center text-ink-muted dark:text-ink-muted-night">
                    {strings.search.noResults(query)}
                  </Text>
                </View>
              ) : (
                <View className="flex-1 items-center justify-center gap-4 py-12">
                  <Text className="text-base text-center text-ink-muted dark:text-ink-muted-night">
                    {library.noResultsPlain}
                  </Text>
                  {model.readOnly ? null : (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={newMenu.item}
                      onPress={() => setEditor({ mode: "newItem" })}
                      className="min-h-12 items-center justify-center rounded-lg bg-brand px-4 active:opacity-80"
                    >
                      <Text className="text-base font-medium text-onBrand">{newMenu.item}</Text>
                    </Pressable>
                  )}
                </View>
              )
            }
          />
        )}
      </View>
      <Toast toast={toast} onDismiss={() => setToast(null)} />
      {/* §16 (Roadmap Phase 1): the Quick sheet — the v0.12.0 flagship.
       *  Rows derive from the model (Recent-first via buildTopEntries);
       *  its actions close the sheet first (edit → the editor, delete →
       *  the Library's Undo toast). */}
      <QuickSheet
        visible={quickOpen}
        model={model}
        dispatch={dispatch}
        refresh={refresh}
        dark={dark}
        onClose={() => setQuickOpen(false)}
        onEditRow={handleQuickEdit}
        onDeleteRow={handleQuickDelete}
      />
      <NewSheet
        visible={newSheetOpen}
        dark={dark}
        onClose={() => setNewSheetOpen(false)}
        onPick={(target) => {
          setNewSheetOpen(false);
          setEditor(target);
        }}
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
    </SafeAreaView>
  );
}

/* ── the pieces ─────────────────────────────────────────────────────────── */

/**
 * One filter chip — a FIXED-HEIGHT pill (§86). Selected = the desktop
 * sidebar's tinted selected state (brandSoft fill, brand border, brand
 * text — the BW primary-100 recipe); unselected = surface + 1px line.
 * The fixed h-11 is the §86 chip-glitch fix: an explicit height cannot be
 * stretched by the ScrollView's cross-axis layout, and the label keeps
 * its 44 dp touch target.
 */
function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      className={`h-11 items-center justify-center rounded-full border px-3.5 active:opacity-80 ${
        active
          ? "border-brand bg-brandSoft dark:border-brand dark:bg-brandSoft-night"
          : "border-line bg-surface dark:border-line-night dark:bg-surface-night"
      }`}
    >
      <Text
        className={
          active ? "text-sm font-medium text-brand" : "text-sm text-ink dark:text-ink-night"
        }
      >
        {label}
      </Text>
    </Pressable>
  );
}

/** One row — the desktop's anatomy: EntryTile, name + meta, pin, Copy. */
function EntryRow({
  row,
  copied,
  onOpen,
  onCopy,
}: {
  row: LibraryRow;
  copied: boolean;
  onOpen: () => void;
  onCopy: () => void;
}) {
  // The meta line — desktop row anatomy (entry-list-row.tsx), mobile-voiced:
  // items show their key label + masked hint; groups show member counts or
  // document stats; everyone shows their category when set.
  const meta = useMemo(() => {
    const parts: string[] = [];
    if (row.kind === "group") {
      if (row.isDocument) {
        parts.push(strings.doc.stats(row.docChars ?? 0, row.docLines ?? 0));
      } else {
        parts.push(library.memberCount(row.memberCount ?? 0));
      }
    } else if (row.key !== "") {
      parts.push(row.key);
    }
    if (row.categoryName !== "") {
      parts.push(row.categoryName);
    }
    return parts.join(" · ");
  }, [row]);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={row.name}
      onPress={onOpen}
      className="min-h-14 flex-row items-center gap-3 rounded-lg border border-line bg-surface px-3 active:opacity-80 dark:border-line-night dark:bg-surface-night"
    >
      <EntryTile kind={row.kind} isSecret={row.isSecret} icon={row.icon} />
      <View className="min-w-0 flex-1 gap-1">
        <View className="flex-row items-center gap-1.5">
          {row.pinned ? <PinGlyph active /> : null}
          <Text numberOfLines={1} className="flex-shrink text-base font-medium text-ink dark:text-ink-night">
            {row.name}
          </Text>
          {row.shared ? (
            <View className="rounded-full border border-line px-1.5 py-0.5 dark:border-line-night">
              <Text className="text-xs text-ink-muted dark:text-ink-muted-night">
                {strings.shared.tab}
              </Text>
            </View>
          ) : null}
        </View>
        <Text numberOfLines={1} className="text-xs text-ink-muted dark:text-ink-muted-night">
          {meta}
          {row.kind === "item" && row.valueLast4 !== "" ? ` · ••••• ${row.valueLast4}` : ""}
        </Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={copied ? strings.copy.label : detail.copyAction}
        onPress={onCopy}
        className="min-h-11 min-w-11 items-center justify-center rounded-lg border border-line px-2 active:opacity-80 dark:border-line-night"
      >
        <Text className={`text-sm font-medium ${copied ? "text-success dark:text-success-night" : "text-brand"}`}>
          {copied ? "✓" : detail.copyAction}
        </Text>
      </Pressable>
    </Pressable>
  );
}

/** The transient copy/delete feedback (§5.4's toast voice, bottom-anchored;
 *  deletes carry §5.7's Undo action). */
function Toast({ toast, onDismiss }: { toast: ToastState | null; onDismiss: () => void }) {
  if (toast === null) {
    return null;
  }
  return (
    <View className="absolute bottom-4 left-4 right-4">
      <View
        accessibilityRole="alert"
        className="flex-row items-center gap-3 rounded-xl border border-line bg-surface p-3 dark:border-line-night dark:bg-surface-night"
      >
        <Text className="flex-1 text-sm text-ink dark:text-ink-night">{toast.text}</Text>
        {toast.actionLabel !== null && toast.onAction !== null ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={toast.actionLabel}
            onPress={() => {
              toast.onAction?.();
              onDismiss();
            }}
            className="min-h-11 items-center justify-center rounded-lg px-3 active:opacity-80"
          >
            <Text className="text-sm font-medium text-brand">{toast.actionLabel}</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}
