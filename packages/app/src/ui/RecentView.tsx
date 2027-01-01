/**
 * The Recent tab (the library-UX round): everything used or opened — the
 * §5.1 lastUsedAt contract (the core bumps it on every successful copy and
 * on every open that rides MarkUsed) — newest first, grouped **Today /
 * Yesterday / This week / Earlier** (the owner's answered shape).
 *
 * Rows are the shared EntryRow anatomy; tap opens the entry's detail on
 * Home (the shell's hand-off), the copy button copies with the ✓ toast,
 * long-press opens the action card — the Favorites tab's own trio, the
 * same file's twin.
 *
 * §81 discipline: button/header/alert roles only. Tokens only.
 */

import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FlatList, Pressable, View } from "react-native";
import { AppText as Text } from "./AppText";
import type { LibraryModel, LibraryRow } from "../core/libraryModel";
import { ActionCard, ActionCardHeader, ActionRow } from "./ActionCard";
import { ConfirmDialog } from "./ConfirmDialog";
import type { DispatchFn } from "./EntryDetail";
import { copyToastText, runCopy } from "./EntryDetail";
import type { EditorTarget } from "./EditorSheet";
import { EmptyIllustration } from "./EmptyIllustration";
import { EntryRow } from "./EntryRow";
import { onTogglePin } from "../core/pinToggle";
import { Toast, useToast } from "./Toast";
import { useTopAlignedScroll } from "./useTopAlignedScroll";
import { useStrings } from "../strings";
import { useSc } from "../core/uiScale";

/** The copy-feedback hold (§3.3's row ✓ window, ~1.4 s — Library parity). */
const COPIED_FEEDBACK_MS = 1400;
/** §5.7 → UX Round 15 (§157, the desktop j.png delete rule): the Undo window is 5 s (was 8 s — the desktop shortened its own the same round: the shorter beat is the undo-snackbar convention, and the toast now carries a close ✕). */
const UNDO_MS = 5000;

/* ── the grouping (pure — the day math, local midnight boundaries) ────── */

type RecentBucket = "today" | "yesterday" | "thisWeek" | "earlier";

/** One flat-list item: a section header or an entry row. */
type RecentItem =
  | { readonly kind: "header"; readonly key: string; readonly label: string }
  | { readonly kind: "row"; readonly key: string; readonly row: LibraryRow };

const DAY_MS = 24 * 60 * 60 * 1000;

/** The local-midnight start of `d`'s day (the groups read off the owner's
 *  clock, not UTC — "Today" means today where they stand). */
function dayStart(d: Date): number {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

/** Which bucket an ISO-8601 lastUsedAt falls into, relative to `now`. */
export function bucketOf(iso: string, now: Date): RecentBucket {
  const t = Date.parse(iso);
  if (Number.isNaN(t)) {
    return "earlier";
  }
  const today = dayStart(now);
  if (t >= today) {
    return "today";
  }
  if (t >= today - DAY_MS) {
    return "yesterday";
  }
  if (t >= today - 7 * DAY_MS) {
    return "thisWeek";
  }
  return "earlier";
}

/** §120: the bucket headers — built inside the component (the labels ride
 *  the live locale through the seam hook; module-level tables can't). */
function bucketLabels(t: ReturnType<typeof useStrings>): Record<RecentBucket, string> {
  return {
    today: t.recentView.today,
    yesterday: t.recentView.yesterday,
    thisWeek: t.recentView.thisWeek,
    earlier: t.recentView.earlier,
  };
}

/* ── the view ───────────────────────────────────────────────────────────── */

/* §176 P0-3: memoized — the keep-alive shell renders every
 *  visited tab; a hidden panel must not re-render its tree on
 *  the shell's state beats (a toast, a model re-read) when its
 *  props have not changed. */
export const RecentView = memo(function RecentView({
  model,
  dispatch,
  dark,
  onOpenRow,
  onOpenEditor,
  onModelChanged,
}: {
  model: LibraryModel;
  dispatch: DispatchFn;
  /** §87 (the A3 dialog's carrier): the effective theme — the Clear
   * confirm is an RN Modal, its own native root that needs the dark
   * class carried in (the ItemDetail W5 A3 precedent). */
  dark: boolean;
  /** Opens the entry's detail on Home (the shell's hand-off). */
  onOpenRow: (row: LibraryRow) => void;
  onOpenEditor: (target: EditorTarget) => void;
  /** After a favorite/delete from the action card — the model re-reads. */
  onModelChanged: () => void;
}) {
  const sc = useSc();
  const t = useStrings();
  const LABELS = bucketLabels(t);

  const { toast, show, dismiss } = useToast();
  const [copiedId, setCopiedId] = useState<string | null>(null);
  /** The long-press action card's row (null = closed). */
  const [actionRow, setActionRow] = useState<LibraryRow | null>(null);
  /* UX Round 16 A3 (§171): the Clear confirm — the destructive pattern
   * (a ConfirmDialog first, the vault write only on the confirm side;
   * Cancel leaves everything). */
  const [clearOpen, setClearOpen] = useState(false);
  const copiedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  /* §89: the measured top-pin — every vertical scroller pins its content
   *  from the top by measurement (the topAlign gate's one rule). */
  const top = useTopAlignedScroll();

  /* Newest first, bucketed as the sections render (one pass; the buckets
   * are contiguous in a descending sort — the header only changes when the
   * bucket does). */
  const sections = useMemo((): RecentItem[] => {
    const now = new Date();
    const used = model.rows
      .filter((r) => r.lastUsedAt !== null)
      .sort((a, b) => Date.parse(b.lastUsedAt ?? "") - Date.parse(a.lastUsedAt ?? ""));
    const out: RecentItem[] = [];
    let last: RecentBucket | null = null;
    for (const row of used) {
      const bucket = bucketOf(row.lastUsedAt ?? "", now);
      if (bucket !== last) {
        out.push({ kind: "header", key: `h:${bucket}`, label: LABELS[bucket] });
        last = bucket;
      }
      out.push({ kind: "row", key: `r:${row.id}`, row });
    }
    return out;
  }, [model]);

  useEffect(() => {
    return () => {
      if (copiedTimer.current !== null) {
        clearTimeout(copiedTimer.current);
      }
    };
  }, []);

  const copyEntry = useCallback(
    (row: LibraryRow) => {
      const outcome = runCopy(dispatch, row.kind, row.id);
      show(copyToastText(outcome), { check: outcome.ok });
      if (outcome.ok) {
        setCopiedId(row.id);
        if (copiedTimer.current !== null) {
          clearTimeout(copiedTimer.current);
        }
        copiedTimer.current = setTimeout(() => setCopiedId(null), COPIED_FEEDBACK_MS);
      }
    },
    [dispatch, show],
  );

  /** §5.7's delete toast — 8 s, with Undo wired to the core's undoToken. */
  const showUndoToast = useCallback(
    (text: string, undoToken: string) => {
      show(text, {
        actionLabel: t.strings.undo.toast("").action,
        onAction: () => {
          try {
            dispatch("undoDelete", { undoToken });
            onModelChanged();
          } catch {
            // An expired/failed undo lands as a no-op; the toast is gone.
          }
        },
        duration: UNDO_MS,
      });
    },
    [dispatch, onModelChanged, show],
  );

  const handleRowDelete = useCallback(
    (row: LibraryRow) => {
      setActionRow(null);
      try {
        const r = dispatch("deleteEntry", { kind: row.kind, id: row.id });
        if (r["ok"] === true && typeof r["undoToken"] === "string") {
          onModelChanged();
          showUndoToast(t.editorToasts.deleted(row.name), r["undoToken"] as string);
          return;
        }
        if (r["ok"] === true) {
          onModelChanged();
          return;
        }
        show(typeof r["error"] === "string" ? (r["error"] as string) : t.editorToasts.deleteFailed);
      } catch {
        show(t.editorToasts.deleteFailed);
      }
    },
    [dispatch, onModelChanged, show, showUndoToast],
  );

  /* UX Round 16 A3 (§171): the Clear verb — confirm-first, then the
   * core's clearRecent (every live entry's lastUsedAt nulls in one vault
   * write; useCount/pinned untouched by design), then the model re-read
   * (the empty state renders after). A read-only vault never sees the
   * button (the model's own readOnly gate — the same rule every write
   * affordance follows). */
  const handleClearRecent = useCallback(() => {
    setClearOpen(false);
    try {
      const r = dispatch("clearRecent", {});
      if (r["ok"] === true) {
        onModelChanged();
        return;
      }
      show(typeof r["error"] === "string" ? (r["error"] as string) : t.editorToasts.deleteFailed);
    } catch {
      show(t.editorToasts.deleteFailed);
    }
  }, [dispatch, onModelChanged, show, t]);

  return (
    <View className="flex-1">
      <View className={sc("flex-1 gap-4 px-screen py-screen")}>
        {/* the header row — the title + the A3 Clear action (right-aligned,
            confirm-first; hidden while the list is empty or the vault is
            read-only — a Clear with nothing to clear is noise, and a
            read-only vault never offers a write). */}
        <View className="min-h-touch flex-row items-center justify-between gap-2">
          <Text
            accessibilityRole="header"
            className={sc("text-title text-ink dark:text-ink-night")}
          >
            {t.recentView.title}
          </Text>
          {sections.length > 0 && !model.readOnly ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t.recentView.clear}
              onPress={() => setClearOpen(true)}
              className="min-h-touch items-center justify-center rounded-control px-3 active:opacity-80"
            >
              <Text className={sc("text-button text-dangerText dark:text-dangerText-night")}>
                {t.recentView.clear}
              </Text>
            </Pressable>
          ) : null}
        </View>
        <FlatList
          /* §176 P1-6: a smaller render window — the default 21 keeps ~3 screens of rows
           *  mounted and re-rendering on every mutation; 9 holds the scroll smooth
           *  while bounding the per-mutation row work. */
          windowSize={9}
          data={sections}
          keyExtractor={(item) => item.key}
          keyboardShouldPersistTaps="handled"
          onLayout={top.onLayout}
          contentContainerStyle={[{ gap: 8, paddingBottom: 16 }, top.contentContainerStyle]}
          renderItem={({ item }) =>
            item.kind === "header" ? (
              <Text className="pt-2 text-tab font-medium uppercase tracking-widest text-ink-muted dark:text-ink-muted-night">
                {item.label}
              </Text>
            ) : (
              <EntryRow
                row={item.row}
                copied={copiedId === item.row.id}
                onOpen={onOpenRow}
                onCopy={copyEntry}
                onLongPress={setActionRow}
              />
            )
          }
          ListEmptyComponent={
            /* The 2026-12-26 artist commission (IL-02): the unstarted
             * clock above the existing hint. */
            <View className="flex-1 items-center justify-center gap-2 py-12">
              <EmptyIllustration name="recent" />
              <Text className={sc("text-body text-center text-ink-muted dark:text-ink-muted-night")}>
                {t.recentView.emptyHint}
              </Text>
            </View>
          }
        />
      </View>
      <Toast toast={toast} onDismiss={dismiss} />
      {/* UX Round 16 A3 (§171): the Clear confirm — the destructive
          pattern's dialog (the pastel-danger confirm side, the scrim and
          system back agree with Cancel). */}
      {clearOpen ? (
        <ConfirmDialog
          dark={dark === true}
          title={t.recentView.clearTitle}
          cancelLabel={t.strings.editor.cancel}
          confirmLabel={t.recentView.clear}
          onCancel={() => setClearOpen(false)}
          onConfirm={handleClearRecent}
        >
          <Text className={sc("text-detail text-ink-muted dark:text-ink-muted-night")}>
            {t.recentView.clearBody}
          </Text>
        </ConfirmDialog>
      ) : null}
      {/* The long-press action card — the Library's own card (§111.5). */}
      {actionRow !== null ? (
        <ActionCard closeLabel={t.quick.close} onClose={() => setActionRow(null)}>
          <ActionCardHeader
            kind={actionRow.kind}
            isSecret={actionRow.isSecret}
            isDocument={actionRow.isDocument}
            icon={actionRow.icon}
            iconName={actionRow.iconName}
            name={actionRow.name}
          />
          <View className="pb-3">
            <ActionRow
              label={actionRow.kind === "group" ? t.quick.copyGroup : t.quick.actionCopy}
              onPress={() => {
                const row = actionRow;
                setActionRow(null);
                copyEntry(row);
              }}
            />
            {model.readOnly ? null : (
              <>
                <ActionRow
                  label={actionRow.pinned ? t.quick.actionUnpin : t.quick.actionPin}
                  onPress={() => {
                    /* UX Round 17 (§194 ask 5): the cap — a sixth pin at
                     * one level refuses with the house sentence (the
                     * un-pin arm never refuses). */
                    const row = actionRow;
                    onTogglePin(dispatch, row, { model, refused: () => show(t.quick.pinCapToast) });
                    setActionRow(null);
                    onModelChanged();
                  }}
                />
                <ActionRow
                  label={t.quick.actionEdit}
                  onPress={() => {
                    const row = actionRow;
                    setActionRow(null);
                    onOpenEditor(row.kind === "group" ? { mode: "editGroup", row } : { mode: "editItem", row });
                  }}
                />
                <ActionRow label={t.quick.actionDelete} destructive onPress={() => handleRowDelete(actionRow)} />
              </>
            )}
          </View>
        </ActionCard>
      ) : null}
    </View>
  );
});
