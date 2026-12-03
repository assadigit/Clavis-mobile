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
 *
 * §112 (Roadmap Phase 2): the tab shell owns the editor and the Quick
 * sheet now — this component opens them through `onOpenEditor` and
 * `setQuickOpen`, follows shell-side mutations through `vaultVersion`
 * (model re-read + detail-stack heal), and renders inside the shell's
 * safe area (its roots are plain Views). Settings is a tab — the header's
 * Settings button is retired with the swap-over screen.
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
import {
  filterAndRank,
  type LibraryFilter,
  type LibraryModel,
  type LibraryRow,
} from "../core/libraryModel";
import { ActionCard, ActionCardHeader, ActionRow } from "./ActionCard";
import type { DispatchFn } from "./EntryDetail";
import { GroupDetail, ItemDetail, copyToastText } from "./EntryDetail";
import type { EditorTarget } from "./EditorSheet";
import { KeyGlyph } from "./KeyGlyph";
import { NewSheet } from "./NewSheet";
import { onTogglePin } from "./QuickSheet";
import { CopyGlyph, EntryTile, PinGlyph, SearchGlyph } from "./TypeGlyph";
import { Toast, useToast } from "./Toast";
import { useTopAlignedScroll } from "./useTopAlignedScroll";
import { perfMark } from "../core/perf";
import { appName, detail, editorToasts, library, newMenu, quick, strings } from "../strings";

/** The copy-feedback hold (§3.3's row ✓ window, ~1.4 s). */
const COPIED_FEEDBACK_MS = 1400;
/** §5.7: the delete toast's Undo window (8 s, desktop parity). */
const UNDO_MS = 8000;

export function LibraryHome({
  getModel,
  dispatch,
  dark,
  onOpenEditor,
  editorOpen,
  setQuickOpen,
  vaultVersion,
  importNotice,
  onDismissImportNotice,
}: {
  /** Fresh model reads (the session seam — refreshes after every dispatch). */
  getModel: () => LibraryModel;
  dispatch: DispatchFn;
  /** §86: the effective theme (NewSheet is an RN Modal — a separate root). */
  dark: boolean;
  /** §112: opens the editor (the editor lives at the tab shell). */
  onOpenEditor: (target: EditorTarget) => void;
  /** §112: true while the shell's editor Modal is open (back defers to it). */
  editorOpen: boolean;
  /** §112: the header key summon (§103.8) — the state lives at the shell. */
  setQuickOpen: (open: boolean) => void;
  /** §112: bumped by the shell after every shell-side vault mutation —
   *  the model re-reads and the detail stack heals (rows re-read by id). */
  vaultVersion: number;
  /** §85: "Imported N entries." — shown once after a completed import. */
  importNotice: string | null;
  onDismissImportNotice: () => void;
}) {
  const [model, setModel] = useState<LibraryModel>(() => getModel());
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<LibraryFilter>({ view: "all" });
  const [detailStack, setDetailStack] = useState<LibraryRow[]>([]);
  /* §89: the measured top-pin — the frame's own height as the content
   * container's minHeight (the v0.11.0 report: a justify alone left a
   * short container floating mid-frame). */
  const top = useTopAlignedScroll();
  /* §112: the toast surface (extracted — the tab shell and the Trash view
   * share it); `show` keeps the old showToast name at the call sites. */
  const { toast, show: showToast, dismiss } = useToast();
  const [copiedId, setCopiedId] = useState<string | null>(null);
  /** §111.5: the long-press action card's row (null = closed) — the
   *  sheet's card pattern, reused on the Library's own rows. */
  const [actionRow, setActionRow] = useState<LibraryRow | null>(null);
  /** §86: the + menu (NewSheet picks the editor target — the editor itself
   *  opens at the tab shell, §112). */
  const [newSheetOpen, setNewSheetOpen] = useState(false);
  const copiedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  /* The model follows the session: a new session (App re-render) or an
   * explicit refresh after a dispatch re-reads the redacted snapshot. */
  useEffect(() => {
    setModel(getModel());
  }, [getModel]);

  /* §112: the editor and the Quick sheet live at the tab shell — their
   *  saves, copies, and deletes mutate the vault out there. The shell's
   *  version counter follows: re-read the model and heal the detail stack
   *  (each row re-read by id — §86's rebuild, relocated). */
  useEffect(() => {
    if (vaultVersion === 0) {
      return;
    }
    const fresh = getModel();
    setModel(fresh);
    setDetailStack((stack) => stack.map((r) => fresh.rowById.get(r.id) ?? r));
  }, [vaultVersion, getModel]);

  const refresh = useCallback(() => {
    setModel(getModel());
  }, [getModel]);

  const rows = useMemo(() => filterAndRank(model, filter, query), [model, filter, query]);

  /** §5.7's delete toast — 8 s, with Undo wired to the core's undoToken. */
  const showUndoToast = useCallback(
    (text: string, undoToken: string) => {
      showToast(text, {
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
    [dispatch, refresh, showToast],
  );

  useEffect(() => {
    return () => {
      if (copiedTimer.current !== null) {
        clearTimeout(copiedTimer.current);
      }
    };
  }, []);

  /* §3.2: system back pops one level of the detail stack (then the sheets,
   * most recent first); on the root it falls through (the tab shell's own
   * handler returns to the Library from the other tabs, then out). The
   * editor check defers to the editor Modal — §112: it lives at the shell
   * now, so the flag travels in. */
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (editorOpen) {
        return false; // the Modal's own onRequestClose handles it
      }
      if (actionRow !== null) {
        setActionRow(null); // §111.5: the card is the topmost sheet-level surface
        return true;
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
  }, [actionRow, detailStack.length, editorOpen, newSheetOpen]);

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

  /* ── §86: the editor lifecycle (§112: the sheet itself lives at the tab
   *    shell — this component opens it through onOpenEditor; the save's
   *    model re-read + stack heal ride the shell's vaultVersion) ───────── */

  /** §111.5: a delete from the long-press action card (over the LIST, not
   *  a detail) — dispatch, the §5.7 Undo toast, the model re-read; there is
   *  no detail row to pop. The sheet's Delete twin. */
  const handleRowDelete = useCallback(
    (row: LibraryRow) => {
      setActionRow(null);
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

  /* ── the detail stack renders instead of the list when non-empty ─────── */

  if (detailStack.length > 0) {
    const top = detailStack[detailStack.length - 1]!;
    const pop = () => setDetailStack((stack) => stack.slice(0, -1));
    return (
      <View className="flex-1">
        {top.kind === "group" ? (
          <GroupDetail
            row={top}
            model={model}
            dispatch={dispatch}
            onBack={pop}
            onOpenItem={openItemById}
            showToast={showToast}
            readOnly={model.readOnly}
            onEdit={() => onOpenEditor({ mode: "editGroup", row: top })}
            onDelete={() => handleDelete(top)}
            onAddMember={() => onOpenEditor({ mode: "newMember", groupId: top.id })}
          />
        ) : (
          <ItemDetail
            row={top}
            dispatch={dispatch}
            onBack={pop}
            showToast={showToast}
            readOnly={model.readOnly}
            onEdit={() => onOpenEditor({ mode: "editItem", row: top })}
            onDelete={() => handleDelete(top)}
          />
        )}
        <Toast toast={toast} onDismiss={dismiss} />
      </View>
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
    <View className="flex-1">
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
            {/* §16 (Roadmap Phase 1, §103.8): the Quick sheet's header
             *  summon — one summon point here; §112 adds the tab-bar key
             *  affordance (§99: the sheet from ANY tab — both buttons set
             *  the shell's state). */}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={quick.summon}
              onPress={() => setQuickOpen(true)}
              className="min-h-11 min-w-11 items-center justify-center rounded-lg active:opacity-80"
            >
              <KeyGlyph />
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
                  onPress={() => onOpenEditor({ mode: "newItem" })}
                  className="min-h-12 items-center justify-center rounded-lg bg-brand px-4 active:opacity-80"
                >
                  <Text className="text-base font-medium text-onBrand">{newMenu.item}</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={newMenu.group}
                  onPress={() => onOpenEditor({ mode: "newGroup" })}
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
                onLongPress={() => setActionRow(item)}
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
                      onPress={() => onOpenEditor({ mode: "newItem" })}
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
      <Toast toast={toast} onDismiss={dismiss} />
      {/* §111.5: the long-press action card — the sheet's pattern
       *  (ui/ActionCard.tsx) reused on the Library's own rows: copy / pin /
       *  edit / delete, the destructive one in the danger voice. */}
      {actionRow !== null ? (
        <ActionCard closeLabel={quick.close} onClose={() => setActionRow(null)}>
          <ActionCardHeader
            kind={actionRow.kind}
            isSecret={actionRow.isSecret}
            isDocument={actionRow.isDocument}
            icon={actionRow.icon}
            name={actionRow.name}
          />
          <View className="pb-2">
            <ActionRow
              label={actionRow.kind === "group" ? quick.copyGroup : quick.actionCopy}
              onPress={() => {
                const row = actionRow;
                setActionRow(null);
                copyEntry(row);
              }}
            />
            {/* §114 (the ledger decision): the write actions hide in
             * read-only vaults (the Library's card mirrors the sheet's —
             * one rule, every surface; the dispatches refused before, now
             * the affordances agree too). Copy is a read — it stays. */}
            {model.readOnly ? null : (
              <>
                <ActionRow
                  label={actionRow.pinned ? quick.actionUnpin : quick.actionPin}
                  onPress={() => {
                    onTogglePin(dispatch, actionRow);
                    setActionRow(null);
                    refresh();
                  }}
                />
                <ActionRow
                  label={quick.actionEdit}
                  onPress={() => {
                    const row = actionRow;
                    setActionRow(null);
                    onOpenEditor(row.kind === "group" ? { mode: "editGroup", row } : { mode: "editItem", row });
                  }}
                />
                <ActionRow label={quick.actionDelete} destructive onPress={() => handleRowDelete(actionRow)} />
              </>
            )}
          </View>
        </ActionCard>
      ) : null}
      {/* §86: the + menu — its target opens the editor at the tab shell
       *  (§112: the sheet + the editor live there, over any tab). */}
      <NewSheet
        visible={newSheetOpen}
        dark={dark}
        onClose={() => setNewSheetOpen(false)}
        onPick={(target) => {
          setNewSheetOpen(false);
          onOpenEditor(target);
        }}
      />
    </View>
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

/** One row — the desktop's anatomy: EntryTile, name + meta, pin, the
 *  copy glyph (§111.4). §111.5: long-press opens the action card. */
function EntryRow({
  row,
  copied,
  onOpen,
  onCopy,
  onLongPress,
}: {
  row: LibraryRow;
  copied: boolean;
  onOpen: () => void;
  onCopy: () => void;
  onLongPress: () => void;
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
      onLongPress={onLongPress}
      className="min-h-14 flex-row items-center gap-3 rounded-lg border border-line bg-surface px-3 active:opacity-80 dark:border-line-night dark:bg-surface-night"
    >
      <EntryTile kind={row.kind} isSecret={row.isSecret} isDocument={row.isDocument} icon={row.icon} />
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
          {/* §59: the row preview honors the per-item visibility level — a
           * full item shows its value (the one envelope exception — state
           * carries it; standing alone when there is no meta line), a
           * partial shows the dots + gated hint even when non-secret,
           * masked keeps today's hint-when-present meta. */}
          {row.kind === "item"
            ? row.visibility === "full"
              ? meta !== ""
                ? ` · ${row.value}`
                : row.value
              : row.valueLast4 !== ""
                ? ` · ••••• ${row.valueLast4}`
                : row.visibility === "partial"
                  ? ` · •••••`
                  : ""
              : ""}
        </Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={copied ? strings.copy.label : detail.copyAction}
        onPress={onCopy}
        className="min-h-11 min-w-11 items-center justify-center rounded-lg border border-line px-2.5 active:opacity-80 dark:border-line-night"
      >
        {copied ? (
          <Text className="text-base font-medium text-success dark:text-success-night">✓</Text>
        ) : (
          <CopyGlyph />
        )}
      </Pressable>
    </Pressable>
  );
}
