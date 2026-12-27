/**
 * The Quick sheet (Roadmap Phase 1, Build Session 16 — DECISIONS §103; the
 * desktop popup's mobile heir, SPEC §3.3, desktop SPEC §3.3b).
 *
 * One RN Modal, bottom-anchored panel (the NewSheet carrier pattern —
 * scrim + panel, dark-carried root, flex-1; §87's carrier rule): the
 * search input on top (autofocus, no debounce — §3.4), the row list
 * (FlatList with the §89 measured top-pin), and a footer carrying the
 * touch hints plus the "Open Clavis"-equivalent affordance (on mobile the
 * Library IS beneath the sheet — the affordance closes back to it).
 *
 * The touch map (§3.3, §103): tap an item row = copy (3-tap's fast path);
 * tap a folder/group row (or its chevron) = drill; group rows carry an
 * explicit "Copy group" affordance; long-press = the row-action card
 * (copy / pin / edit / delete — folders pin only). System back pops one
 * drill level, then the action card, then dismisses (§3.2).
 *
 * Copy feedback (§3.3/§103.4): the copied row swaps to ✓ + label, the
 * success haptic fires (ui/haptic.ts — D11/X-08), the secret-note toast
 * renders INSIDE the sheet (the Library's toast lives under the Modal),
 * and the sheet auto-closes 500 ms after the ✓ (the desktop popup's
 * hide timing).
 *
 * The data is derived, never held: rows come from core/quickSheetModel
 * (buildTopEntries over the model's redacted index — Recent-first, M-03)
 * and re-derive on every model change. T3/§0.5 hold by construction —
 * the model carries no values, and this component never calls getValue.
 *
 * Marks (§100): `quick-sheet-open` on summon (the open reset),
 * `quick-first-frame` on the list's first layout commit (layered on the
 * §89 top-pin, the LibraryHome list-interactive pattern).
 *
 * §81 discipline: accessibilityRole button/header/alert only. Tokens only.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  FlatList,
  Modal,
  Pressable,
  useColorScheme,
  View,
  type LayoutChangeEvent,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { AppText as Text, AppTextInput as TextInput } from "./AppText";
import { ActionCard, ActionCardHeader, ActionRow } from "./ActionCard";
import { copyToastText, runCopy, type DispatchFn } from "./EntryDetail";
import { EmptyIllustration } from "./EmptyIllustration";
import { CopyGlyph, EntryTile, PinGlyph } from "./TypeGlyph";
import { IcCheck, IcChevronLeft, IcChevronRight, IcX } from "./icons";
import { hapticSuccess } from "./haptic";
import { useTopAlignedScroll } from "./useTopAlignedScroll";
import { perfMark } from "../core/perf";
import {
  buildQuickDrillRows,
  buildQuickRows,
  quickPath,
  quickSectionHeaders,
  type QuickLoc,
  type QuickRow,
} from "../core/quickSheetModel";
import type { LibraryModel } from "../core/libraryModel";
import { shapeDigits } from "../core/farsiDigits";
import { rowMatchInfo, type RowMatchInfo } from "../core/searchMatch";
import { HighlightText } from "./EntryRow";
import { appStringsFor, useStrings } from "../strings";
import { mirrorLocale } from "../core/locale";
import { actionShadowStyle } from "./shadow";

/** The copied-row hold (§3.3's row ✓ window, ~1.4 s). */
const COPIED_FEEDBACK_MS = 1400;
/** §3.3: the sheet auto-closes this long after the ✓ (desktop parity). */
const SHEET_CLOSE_MS = 500;
/** The in-sheet toast hold (the §5.4 voice, 2.5 s on a phone). */
const TOAST_MS = 2500;

/** The copied state: which row (kind:id), and its label. */
interface CopiedState {
  readonly rowKey: string;
  readonly label: string;
}

/** The list's flat items: section markers interleave the rows. */
type ListItem =
  | { readonly type: "header"; readonly key: string; readonly label: string }
  | { readonly type: "row"; readonly key: string; readonly row: QuickRow };

export interface QuickSheetProps {
  visible: boolean;
  /** The redacted snapshot — re-derived rows follow every refresh. */
  model: LibraryModel;
  dispatch: DispatchFn;
  /** The session seam — refreshes the model after copies (useCount bumps
   *  → the ranking moves) and pin toggles, mirroring LibraryHome. */
  refresh: () => void;
  /** §86: the carrier holds the dark class (RN Modal = a separate root). */
  dark: boolean;
  onClose: () => void;
  /** §112: the footer's "Open Clavis" — when the sheet summons over the
   * Trash/Settings tabs, the affordance lands on the Library (the shell
   * closes + switches); falls back to a plain close when not provided. */
  onOpenLibrary?: () => void;
  /** The action card's Edit — the parent closes the sheet and opens the
   * editor (one full-screen modal at a time, §103.5). */
  onEditRow: (row: QuickRow) => void;
  /** The action card's Delete — the parent closes the sheet, dispatches,
   * and shows the Library's §5.7 Undo toast beneath. */
  onDeleteRow: (row: QuickRow) => void;
}

export function QuickSheet({
  visible,
  model,
  dispatch,
  refresh,
  dark,
  onClose,
  onOpenLibrary,
  onEditRow,
  onDeleteRow,
}: QuickSheetProps) {
  const t = useStrings();

  const [query, setQuery] = useState("");
  const [stack, setStack] = useState<QuickLoc[]>([]);
  const [copied, setCopied] = useState<CopiedState | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  /** The long-press action card's row (null = closed). */
  const [actionRow, setActionRow] = useState<QuickRow | null>(null);
  /* §89: the measured top-pin for the sheet's scroller. */
  const top = useTopAlignedScroll();
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const copiedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  /* The open reset (§100: the summon mark rides it — first-wins per
   * process, a no-op in un-instrumented builds). Every open starts clean:
   * no query, no drill stack, no feedback state. */
  useEffect(() => {
    if (!visible) {
      return;
    }
    perfMark("quick-sheet-open");
    setQuery("");
    setStack([]);
    setCopied(null);
    setToast(null);
    setActionRow(null);
    return () => {
      if (closeTimer.current !== null) {
        clearTimeout(closeTimer.current);
      }
      if (copiedTimer.current !== null) {
        clearTimeout(copiedTimer.current);
      }
      if (toastTimer.current !== null) {
        clearTimeout(toastTimer.current);
      }
    };
  }, [visible]);

  /* ── the derived list ─────────────────────────────────────────────────── */

  const rows = useMemo(
    () =>
      stack.length > 0
        ? buildQuickDrillRows(model, stack[stack.length - 1]!, query)
        : buildQuickRows(model, query),
    [model, stack, query],
  );

  const headers = useMemo(
    () => (stack.length === 0 ? quickSectionHeaders(model, query) : new Map<number, string>()),
    [model, stack, query],
  );

  /* The eleven asks A6: the query rows' match info (the name accents +
   * the snippet lines / the neutral secret label) — the QuickSheet's
   * rows are QuickRows, so the visibility/isSecret read falls back to the
   * row map (the same redacted row the Library renders); a folder row
   * (kind "category") never carries content, the derivation skips it.
   * The empty query keeps an empty map — the root list renders as today. */
  const matchMap = useMemo(() => {
    if (query.trim() === "") {
      return new Map<string, RowMatchInfo>();
    }
    const pool = model.contentSearchIndex ?? model.searchIndex;
    const entryOf = new Map(pool.map((e) => [e.id, e]));
    const map = new Map<string, RowMatchInfo>();
    for (const row of rows) {
      if (row.kind === "category") {
        continue;
      }
      const entry = entryOf.get(row.id);
      if (entry === undefined) {
        continue;
      }
      const lib = model.rowById.get(row.id);
      map.set(
        row.id,
        rowMatchInfo(query, {
          entry,
          visibility: lib?.visibility ?? "",
          isSecret: row.isSecret,
        }),
      );
    }
    return map;
  }, [model, query, rows]);

  const items = useMemo<ListItem[]>(() => {
    const list: ListItem[] = [];
    for (let i = 0; i < rows.length; i++) {
      const header = headers.get(i);
      if (header !== undefined) {
        list.push({ type: "header", key: `h:${i}`, label: header });
      }
      const row = rows[i]!;
      list.push({ type: "row", key: `${row.kind}:${row.id}`, row });
    }
    return list;
  }, [rows, headers]);

  const path = useMemo(() => quickPath(model, stack), [model, stack]);

  /* ── the copy flow (§3.3's feedback; §103.4) ───────────────────────────── */

  const copyRow = useCallback(
    (row: QuickRow) => {
      if (row.kind === "category") {
        return; // folders drill — there is nothing to copy
      }
      const outcome = runCopy(dispatch, row.kind, row.id);
      if (!outcome.ok) {
        setToast(copyToastText(outcome));
        if (toastTimer.current !== null) {
          clearTimeout(toastTimer.current);
        }
        toastTimer.current = setTimeout(() => setToast(null), TOAST_MS);
        return;
      }
      // Success: the in-row ✓ + label, the haptic (D11), the secret-note
      // toast in-sheet, and the 500 ms auto-close (desktop parity).
      const label = outcome.lineCount > 1 ? t.strings.copy.copiedLines(outcome.lineCount) : t.strings.copy.copied;
      setCopied({ rowKey: `${row.kind}:${row.id}`, label });
      hapticSuccess();
      if (outcome.containsSecret) {
        setToast(t.strings.copy.copiedSecretNote);
        if (toastTimer.current !== null) {
          clearTimeout(toastTimer.current);
        }
        toastTimer.current = setTimeout(() => setToast(null), TOAST_MS);
      }
      if (copiedTimer.current !== null) {
        clearTimeout(copiedTimer.current);
      }
      copiedTimer.current = setTimeout(() => setCopied(null), COPIED_FEEDBACK_MS);
      if (closeTimer.current !== null) {
        clearTimeout(closeTimer.current);
      }
      closeTimer.current = setTimeout(() => onClose(), SHEET_CLOSE_MS);
      refresh(); // copies bump useCount → the ranking may move (M-03)
    },
    [dispatch, onClose, refresh],
  );

  /* ── the drill stack (§3.2: back pops one level, root dismisses) ───────── */

  const drill = useCallback((row: QuickRow) => {
    if (row.kind === "category" || row.kind === "group") {
      // §3.3b: the query that found the container must not filter the
      // inside list — it is cleared, typing then searches within.
      const loc: QuickLoc = { kind: row.kind, id: row.id };
      setQuery("");
      setStack((s) => [...s, loc]);
    } else {
      copyRow(row);
    }
  }, [copyRow]);

  const pop = useCallback(() => {
    setStack((s) => s.slice(0, -1));
  }, []);

  /** The Modal's one back channel (system back = §3.2): the action card
   * first, then one drill level, then the sheet itself. */
  const handleBack = useCallback(() => {
    if (actionRow !== null) {
      setActionRow(null);
      return;
    }
    if (stack.length > 0) {
      pop();
      return;
    }
    onClose();
  }, [actionRow, stack.length, pop, onClose]);

  /* ── render ───────────────────────────────────────────────────────────── */

  const drilling = stack.length > 0;
  const noData = model.totalLive === 0 && model.categories.length === 0;

  return (
    <Modal transparent animationType="fade" visible={visible} onRequestClose={handleBack}>
      {/* §86/§87: the carrier holds the dark class and fills the Modal's
       *  root (flex-1) — a content-sized carrier collapses the scrim. */}
      <View className={dark ? "dark flex-1" : "flex-1"}>
        <Pressable
          accessibilityLabel={t.quick.close}
          className="absolute inset-0 bg-scrim dark:bg-scrim-night"
          onPress={onClose}
        />
        <View className="flex-1 justify-end">
          {/* The panel: 80% of the frame, bottom-anchored, rounded top. */}
          <SafeAreaView
            edges={["bottom"]}
            className="h-4/5 rounded-t-xl border border-line bg-surface pb-2 dark:border-line-night dark:bg-surface-night"
          >
            {/* the path header (drilling only — the whole path, §3.3b) */}
            {drilling && path !== null ? (
              <View className="flex-row items-center gap-2 border-b border-divider px-4 py-2 dark:border-divider-night">
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t.quick.back}
                  onPress={pop}
                  className="min-h-11 min-w-11 items-center justify-center rounded-lg active:opacity-80"
                >
                  <IcChevronLeft
                    className="h-5 w-5 text-brand dark:text-brandNight"
                    accessibilityElementsHidden
                  />
                </Pressable>
                <Text
                  numberOfLines={1}
                  className="flex-1 text-base font-semibold text-ink dark:text-ink-night"
                >
                  {path.path}
                </Text>
                <Text className="text-xs text-ink-muted dark:text-ink-muted-night">
                  {path.count}
                </Text>
              </View>
            ) : null}

            {/* the search input (no debounce — §3.4) */}
            <View className="px-4 py-2">
              <View className="flex-row items-center gap-2">
                <TextInput
                  accessibilityLabel={t.quick.searchLabel}
                  placeholder={t.quick.searchPlaceholder}
                  value={query}
                  onChangeText={setQuery}
                  autoFocus
                  autoCorrect={false}
                  autoCapitalize="none"
                  returnKeyType="search"
                  className="min-h-12 flex-1 rounded-lg border border-line bg-canvas px-3 text-base text-ink dark:border-line-night dark:bg-canvas-night dark:text-ink-night"
                />
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t.quick.close}
                  onPress={onClose}
                  className="min-h-11 min-w-11 items-center justify-center rounded-lg active:opacity-80"
                >
                  <IcX
                    className="h-4 w-4 text-ink-muted dark:text-ink-muted-night"
                    accessibilityElementsHidden
                  />
                </Pressable>
              </View>
              {/* The eleven asks A2: the §126 scope hint is RETIRED here
               * too (the same sentence the Library's box carried) — the
               * Settings row beside its own toggle keeps the scope
               * visible; the box keeps its full width. */}
            </View>

            {/* the rows (§89 top-pin + §100 quick-first-frame on the same
             *  onLayout — the LibraryHome list-interactive pattern). */}
            <FlatList
              data={items}
              keyExtractor={(item) => item.key}
              keyboardShouldPersistTaps="handled"
              onLayout={(event: LayoutChangeEvent) => {
                top.onLayout(event);
                perfMark("quick-first-frame");
              }}
              /* M2.2: the between-row gap rides the scale's own 4 (space1)
               * — the raw {gap: 2} literal was the one off-scale value in
               * the whole list family (the M2.a baseline finding #1). The
               * sheet keeps its compact quick-access rhythm (4, not the
               * library's 8) while every dimension now names a token. */
              contentContainerStyle={[{ gap: 4, paddingBottom: 8 }, top.contentContainerStyle]}
              renderItem={({ item }) =>
                item.type === "header" ? (
                  <Text className="px-4 pb-1 pt-3 text-xs font-medium uppercase text-ink-muted dark:text-ink-muted-night">
                    {item.label}
                  </Text>
                ) : (
                  <SheetRow
                    row={item.row}
                    copied={copied?.rowKey === item.key}
                    copiedLabel={copied?.label ?? ""}
                    onActivate={() => drill(item.row)}
                    onCopyGroup={() => copyRow(item.row)}
                    onLongPress={() => setActionRow(item.row)}
                    match={matchMap.get(item.row.id)}
                  />
                )
              }
              ListEmptyComponent={
                noData ? (
                  /* The 2026-12-26 artist commission (IL-01): the
                   * nothing-yet state gains the vault art — the sheet's
                   * constrained seat rides the 2.75x step (72 → 198 px,
                   * the enlargement round) on the 1024 px master. */
                  <View className="items-center gap-1 px-6 py-10">
                    <EmptyIllustration name="all" px={198} />
                    <Text className="text-base text-center text-ink dark:text-ink-night">
                      {t.quick.emptyNothingYet}
                    </Text>
                    <Text className="text-sm text-center text-ink-muted dark:text-ink-muted-night">
                      {t.quick.emptyHint}
                    </Text>
                  </View>
                ) : (
                  /* IL-07: the not-found state gains the honest
                   * magnifier at the same constrained 2.75x step. */
                  <View className="items-center justify-center gap-1 px-6 py-10">
                    <EmptyIllustration name="search" px={198} />
                    <Text className="text-base text-center text-ink-muted dark:text-ink-muted-night">
                      {t.quick.emptyNotFound}
                    </Text>
                  </View>
                )
              }
            />

            {/* the in-sheet toast (the Library's lives under the Modal) */}
            {toast !== null ? (
              <View
                accessibilityRole="alert"
                className="mx-4 mb-2 rounded-xl border border-line bg-canvas px-3 py-2 dark:border-line-night dark:bg-canvas-night"
              >
                <Text className="text-sm text-ink dark:text-ink-night">{toast}</Text>
              </View>
            ) : null}

            {/* the footer: touch hints + the Open-Clavis affordance */}
            <View className="flex-row items-center gap-3 border-t border-divider px-4 pt-2 dark:border-divider-night">
              <Text
                numberOfLines={2}
                className="flex-1 text-xs text-ink-muted dark:text-ink-muted-night"
              >
                {t.quick.hintTap} · {t.quick.hintDrill}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t.quick.openLibrary}
                onPress={onOpenLibrary ?? onClose}
                className="min-h-11 items-center justify-center rounded-lg border border-line bg-brand px-4 active:opacity-80 dark:border-line-night"
              >
                <Text className="text-sm font-semibold text-onBrand">{t.quick.openLibrary}</Text>
              </Pressable>
            </View>

            {/* the long-press action card (§103.5 — an in-sheet overlay,
             *  not a nested Modal: the EmojiPicker precedent swaps bodies,
             *  this overlays the list; §111.5 extracted the card into
             *  ui/ActionCard.tsx so the Library's rows reuse it). */}
            {actionRow !== null && !(model.readOnly && actionRow.kind === "category") ? (
              <ActionCard closeLabel={t.quick.close} onClose={() => setActionRow(null)}>
                <ActionCardHeader
                  kind={actionRow.kind}
                  isSecret={actionRow.isSecret}
                  isDocument={actionRow.isDocument}
                  icon={actionRow.icon}
                  iconName={actionRow.iconName}
                  name={actionRow.name}
                />
                <View className="pb-2">
                  {actionRow.kind === "category" ? (
                    /* Folders: pin/unpin only (folders have no copy/edit
                     * surface in the sheet — the desktop popup agrees).
                     * §114: a read-only vault never gets here — the only
                     * action would be a write, so the card never opens. */
                    <ActionRow
                      label={actionRow.pinned ? t.quick.actionUnpin : t.quick.actionPin}
                      onPress={() => {
                        onTogglePin(dispatch, actionRow);
                        setActionRow(null);
                        refresh();
                      }}
                    />
                  ) : (
                    <>
                      <ActionRow
                        label={actionRow.kind === "group" ? t.quick.copyGroup : t.quick.actionCopy}
                        onPress={() => {
                          setActionRow(null);
                          copyRow(actionRow);
                        }}
                      />
                      {/* §114 (the ledger decision): the write actions hide
                       * in read-only vaults (the sheet's card mirrors every
                       * other surface's rule — the dispatches refused
                       * before; now the affordances agree too). Copy is a
                       * read — it stays. */}
                      {model.readOnly ? null : (
                        <>
                          <ActionRow
                            label={actionRow.pinned ? t.quick.actionUnpin : t.quick.actionPin}
                            onPress={() => {
                              onTogglePin(dispatch, actionRow);
                              setActionRow(null);
                              refresh();
                            }}
                          />
                          <ActionRow
                            label={t.quick.actionEdit}
                            onPress={() => {
                              setActionRow(null);
                              onEditRow(actionRow);
                            }}
                          />
                          <ActionRow
                            label={t.quick.actionDelete}
                            destructive
                            onPress={() => {
                              setActionRow(null);
                              onDeleteRow(actionRow);
                            }}
                          />
                        </>
                      )}
                    </>
                  )}
                </View>
              </ActionCard>
            ) : null}
          </SafeAreaView>
        </View>
      </View>
    </Modal>
  );
}

/* ── the pieces ─────────────────────────────────────────────────────────── */

/** One sheet row — single-line, min-h-11 (D28's 44 dp floor; §103.3). */
function SheetRow({
  row,
  copied,
  copiedLabel,
  onActivate,
  onCopyGroup,
  onLongPress,
  match,
}: {
  row: QuickRow;
  copied: boolean;
  copiedLabel: string;
  onActivate: () => void;
  onCopyGroup: () => void;
  onLongPress: () => void;
  /** The eleven asks A6: the query's per-row match info (undefined = the
   *  empty-query rows render exactly as before). */
  match?: RowMatchInfo;
}) {
  const t = useStrings();

  if (copied) {
    // The copied state (desktop rows.tsx clavis-copied): the row swaps to
    // ✓ + the label — the sheet closes 500 ms later.
    return (
      <View className="min-h-11 flex-row items-center justify-center gap-2 rounded-lg bg-surface px-3 dark:bg-surface-night">
        <IcCheck
          className="h-4 w-4 text-success dark:text-success-night"
          accessibilityElementsHidden
        />
        <Text className="text-sm font-medium text-ink dark:text-ink-night">{copiedLabel}</Text>
      </View>
    );
  }
  const drills = row.kind === "category" || row.kind === "group";
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={a11yLabelOf(row)}
      onPress={onActivate}
      onLongPress={onLongPress}
      className="min-h-11 flex-row items-center gap-2 rounded-lg px-3 active:opacity-80"
    >
      <EntryTile kind={row.kind} isSecret={row.isSecret} isDocument={row.isDocument} icon={row.icon} iconName={row.iconName} />
      {/* The eleven asks A6: a row carrying match info grows the second
       *  line (the snippet / the neutral label) under the name line —
       *  the desktop's two-line row; no match keeps the single-line
       *  anatomy byte-identical. */}
      <View className={match !== undefined && (match.snippet !== null || match.secretHit) ? "min-w-0 flex-1 gap-0.5" : "h-11 min-w-0 flex-1 flex-row items-center gap-2"}>
        {match !== undefined && (match.snippet !== null || match.secretHit) ? (
          <>
            <View className="flex-row items-center gap-2">
              {row.pinned ? <PinGlyph active /> : null}
              <HighlightText
                text={row.name}
                ranges={match.nameRanges}
                numberOfLines={1}
                className="flex-shrink text-sm font-medium text-ink dark:text-ink-night"
              />
              {row.shared ? (
                /* M3 (the D5 §190 chip-yield, the same fix as EntryRow). */
                <View className="min-w-0 shrink flex-row items-center overflow-hidden rounded-full border border-line px-1.5 py-0.5 dark:border-line-night">
                  <Text numberOfLines={1} className="text-xs text-ink-muted dark:text-ink-muted-night">{t.strings.shared.tab}</Text>
                </View>
              ) : null}
            </View>
            {match.secretHit ? (
              <Text numberOfLines={1} className="text-xs font-medium text-ink-muted dark:text-ink-muted-night">
                {t.quick.matchedInSecret}
              </Text>
            ) : (
              <HighlightText
                /* A9: the display shape rides the snippet line (rune-
                 * count-preserving — the accent ranges stay valid). */
                text={shapeDigits(match.snippet ?? "")}
                ranges={match.snippetRanges}
                numberOfLines={1}
                className="text-xs text-ink-muted dark:text-ink-muted-night"
              />
            )}
          </>
        ) : (
          <>
            {row.pinned ? <PinGlyph active /> : null}
            <Text numberOfLines={1} className="flex-shrink text-sm font-medium text-ink dark:text-ink-night">
              {row.name}
            </Text>
            {row.meta !== "" ? (
              <Text numberOfLines={1} className="flex-shrink text-xs text-ink-muted dark:text-ink-muted-night">
                {row.meta}
              </Text>
            ) : null}
            {row.shared ? (
              /* M3 (the D5 §190 chip-yield, the same fix as EntryRow). */
              <View className="min-w-0 shrink flex-row items-center overflow-hidden rounded-full border border-line px-1.5 py-0.5 dark:border-line-night">
                <Text numberOfLines={1} className="text-xs text-ink-muted dark:text-ink-muted-night">{t.strings.shared.tab}</Text>
              </View>
            ) : null}
          </>
        )}
      </View>
      {row.preview !== "" ? (
        <Text numberOfLines={1} className="flex-shrink text-xs text-ink-muted dark:text-ink-muted-night">
          {row.preview}
        </Text>
      ) : null}
      {row.kind === "group" ? (
        // §3.3: container rows keep an explicit copy affordance — §111.4:
        // the material copy mark replaces the COPY text (the label stays).
        /* UX Round 14 A1 (§154): the glyph steps to the large size + the
         * pale action shadow (the parsed token, ui/shadow.ts). */
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.quick.copyGroup}
          onPress={onCopyGroup}
          /* M3 (D28): the CompactCopyButton family's own floor — 44×44. */
          className="min-h-11 min-w-11 items-center justify-center rounded-lg border border-line px-2.5 active:opacity-80 dark:border-line-night"
          style={actionShadowStyle(useColorScheme() === "dark")}
        >
          <CopyGlyph large />
        </Pressable>
      ) : null}
      {/* UX Round 14 A11 (§154): the drills chevron renders only when the
       * row has something to drill INTO (the model's drillsHasContent
       * truth — a childless group or an empty folder shows no chevron; a
       * document group keeps its chevron, it always drills into its file). */}
      {drills && row.drillsHasContent ? (
        <View className="min-h-11 min-w-11 items-center justify-center">
          <IcChevronRight
            className="h-5 w-5 text-ink-muted dark:text-ink-muted-night"
            accessibilityElementsHidden
          />
        </View>
      ) : null}
    </Pressable>
  );
}

/** One action of the long-press card lives in ui/ActionCard.tsx (§111.5 —
 *  the Library's rows reuse the sheet's card). */

/* ── helpers ─────────────────────────────────────────────────────────────── */

/** The row's a11y label says what TAPPING does (§3.3's touch map). */
function a11yLabelOf(row: QuickRow): string {
  if (row.kind === "category") {
    return row.name;
  }
  if (row.kind === "group") {
    return row.name;
  }
  /* §120: a pure helper — the mirror's live tables (the a11y label rides
   *  the copy voice, exactly as the toast helpers do). */
  return `${appStringsFor(mirrorLocale()).strings.copy.label} ${row.name}`;
}

/**
 * The pin toggle (§103.5): the inverted `pinned` patch through the entry's
 * update action (the desktop row toggle's semantics); folders pin through
 * setCategoryPinned. §111.5: the row shape is structural now — the
 * Library's long-press card reuses this with its own LibraryRow. Exported
 * for the source-scan test to pin the seam.
 */
export function onTogglePin(
  dispatch: DispatchFn,
  row: { readonly kind: "category" | "item" | "group"; readonly id: string; readonly pinned: boolean },
): void {
  const next = !row.pinned;
  try {
    if (row.kind === "category") {
      dispatch("setCategoryPinned", { id: row.id, pinned: next });
      return;
    }
    const action = row.kind === "group" ? "updateGroup" : "updateItem";
    dispatch(action, { id: row.id, patch: { pinned: next } });
  } catch {
    // A failed pin is a no-op — the row's glyph is the only feedback.
  }
}
