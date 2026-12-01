/**
 * The Library home v2 (SPEC §3.4's first real slice; §85, Build Session 9 —
 * the v0.7.0 device report's "nothing appeared / nothing is clickable").
 *
 * What renders now — every piece the report asked for:
 * - the header: app name + Settings (unchanged);
 * - the §85 import notice ("Imported N entries.") right under it, so the
 *   owner can SEE a completed import — the v0.7.0 report could not tell;
 * - the search bar: instant, no debounce (desktop parity, §3.4);
 * - the chips: All + every category (subtree counts, items AND groups —
 *   desktop §41) + Uncategorized when it is non-empty (the v0.2.0 screen's
 *   invisible majority);
 * - the list: EVERY live entry — items AND groups, categorized OR NOT —
 *   search-ranked like the desktop's All view (pinned first, then
 *   most-used); each row opens its detail, each row copies in place;
 * - the detail stack (§3.2: system back pops one level).
 *
 * §81 discipline: NO accessibilityRole beyond Android's whitelist
 * (button/header/alert — list/listitem hard-crash at mount). Virtualized
 * list (D29): FlatList. Tokens only (§0.4). The model refreshes from the
 * session after every dispatch (copies bump useCount → ranking moves).
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BackHandler, FlatList, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  filterAndRank,
  type LibraryFilter,
  type LibraryModel,
  type LibraryRow,
} from "../core/libraryModel";
import type { DispatchFn } from "./EntryDetail";
import { GroupDetail, ItemDetail, copyToastText } from "./EntryDetail";
import { appName, detail, library, settingsLock, strings } from "../strings";

/** The copy-feedback hold (§3.3's row ✓ window, ~1.4 s). */
const COPIED_FEEDBACK_MS = 1400;
/** The toast hold (desktop toast voice, §5.4 — 2.5 s on a phone). */
const TOAST_MS = 2500;

export function LibraryHome({
  getModel,
  dispatch,
  onOpenSettings,
  importNotice,
  onDismissImportNotice,
}: {
  /** Fresh model reads (the session seam — refreshes after every dispatch). */
  getModel: () => LibraryModel;
  dispatch: DispatchFn;
  onOpenSettings: () => void;
  /** §85: "Imported N entries." — shown once after a completed import. */
  importNotice: string | null;
  onDismissImportNotice: () => void;
}) {
  const [model, setModel] = useState<LibraryModel>(() => getModel());
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<LibraryFilter>({ view: "all" });
  const [detailStack, setDetailStack] = useState<LibraryRow[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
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
    setToast(text);
    if (toastTimer.current !== null) {
      clearTimeout(toastTimer.current);
    }
    toastTimer.current = setTimeout(() => setToast(null), TOAST_MS);
  }, []);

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

  /* §3.2: system back pops one level of the detail stack; on the root it
   * falls through to the default (leave the app). */
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (detailStack.length > 0) {
        setDetailStack((stack) => stack.slice(0, -1));
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [detailStack.length]);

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
          />
        ) : (
          <ItemDetail row={top} dispatch={dispatch} onBack={pop} showToast={showToast} />
        )}
        <Toast text={toast} />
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
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={settingsLock.title}
            onPress={onOpenSettings}
            className="min-h-11 items-center justify-center rounded-xl px-3 active:opacity-80"
          >
            <Text className="text-base font-medium text-brand">{settingsLock.title}</Text>
          </Pressable>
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
              className="min-h-11 min-w-11 items-center justify-center rounded-xl active:opacity-80"
            >
              <Text className="text-base text-ink-muted dark:text-ink-muted-night">×</Text>
            </Pressable>
          </View>
        ) : null}

        {/* search — instant, no debounce (desktop parity, §3.4) */}
        {model.firstRun ? null : (
          <TextInput
            accessibilityLabel={strings.search.ariaLabel}
            placeholder={strings.search.placeholder}
            value={query}
            onChangeText={setQuery}
            autoCorrect={false}
            autoCapitalize="none"
            returnKeyType="search"
            className="min-h-12 rounded-xl border border-line bg-surface px-4 text-base text-ink dark:border-line-night dark:bg-surface-night dark:text-ink-night"
          />
        )}

        {/* the chips: All + categories (subtree counts) + Uncategorized */}
        {model.firstRun ? null : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 8 }}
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
        )}

        {/* the list / the empty states */}
        {model.firstRun ? (
          <View className="flex-1 items-center justify-center gap-1">
            <Text
              accessibilityRole="header"
              className="text-2xl font-semibold text-center text-ink dark:text-ink-night"
            >
              {strings.welcome.title}
            </Text>
            <Text className="text-sm text-center text-ink-muted dark:text-ink-muted-night">
              {strings.welcome.emptyHint}
            </Text>
          </View>
        ) : (
          <FlatList
            data={rows}
            keyExtractor={(row) => row.id}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ gap: 8, paddingBottom: 16 }}
            renderItem={({ item }) => (
              <EntryRow
                row={item}
                copied={copiedId === item.id}
                onOpen={() => openDetail(item)}
                onCopy={() => copyEntry(item)}
              />
            )}
            ListEmptyComponent={
              <View className="flex-1 items-center justify-center gap-1 py-12">
                <Text className="text-base text-center text-ink-muted dark:text-ink-muted-night">
                  {library.noResultsPlain}
                </Text>
              </View>
            }
          />
        )}
      </View>
      <Toast text={toast} />
    </SafeAreaView>
  );
}

/* ── the pieces ─────────────────────────────────────────────────────────── */

function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      className={`min-h-11 items-center justify-center rounded-xl border px-3 active:opacity-80 ${
        active
          ? "border-brand bg-brand"
          : "border-line bg-surface dark:border-line-night dark:bg-surface-night"
      }`}
    >
      <Text className={active ? "text-sm font-medium text-onBrand" : "text-sm text-ink dark:text-ink-night"}>
        {label}
      </Text>
    </Pressable>
  );
}

/** One row: name + kind hints on the left, the copy button on the right. */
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
      className="min-h-14 flex-row items-center gap-2 rounded-xl border border-line bg-surface px-4 active:opacity-80 dark:border-line-night dark:bg-surface-night"
    >
      <View className="min-w-0 flex-1 gap-1">
        <View className="flex-row items-center gap-2">
          {row.pinned ? <Text className="text-brand">•</Text> : null}
          <Text numberOfLines={1} className="flex-shrink text-base font-medium text-ink dark:text-ink-night">
            {row.name}
          </Text>
          {row.shared ? (
            <View className="rounded-lg border border-line px-1.5 py-0.5 dark:border-line-night">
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
        className="min-h-11 min-w-11 items-center justify-center rounded-xl border border-line px-2 active:opacity-80 dark:border-line-night"
      >
        <Text className="text-sm font-medium text-brand">
          {copied ? "✓" : detail.copyAction}
        </Text>
      </Pressable>
    </Pressable>
  );
}

/** The transient copy feedback (§5.4's toast voice, bottom-anchored). */
function Toast({ text }: { text: string | null }) {
  if (text === null) {
    return null;
  }
  return (
    <View className="absolute bottom-4 left-4 right-4">
      <View
        accessibilityRole="alert"
        className="rounded-xl border border-line bg-surface p-3 dark:border-line-night dark:bg-surface-night"
      >
        <Text className="text-sm text-ink dark:text-ink-night">{text}</Text>
      </View>
    </View>
  );
}
