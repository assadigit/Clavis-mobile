/**
 * The Favorites tab (the library-UX round): every starred entry — items,
 * groups and document notes alike (folders browse in the tree) — the vault's
 * `pinned` flag surfaced as the collection it always was. The desktop's
 * Favorites view is the same flag under the same star: one concept, one
 * glyph, both apps.
 *
 * Rows are the shared EntryRow anatomy over the model's live rows, A → Z,
 * with the category breadcrumb riding the meta line. Tap opens the entry's
 * detail on Home (the shell hands the row over and switches tabs); the copy
 * button copies with the ✓ toast; long-press opens the action card (copy /
 * favorite / edit / delete — the Library's own card).
 *
 * §81 discipline: button/header/alert roles only. Tokens only.
 */

import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FlatList, View } from "react-native";
import { AppText as Text } from "./AppText";
import type { LibraryModel, LibraryRow } from "../core/libraryModel";
import { ActionCard, ActionCardHeader, ActionRow } from "./ActionCard";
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

/* §176 P0-3: memoized — the keep-alive shell renders every
 *  visited tab; a hidden panel must not re-render its tree on
 *  the shell's state beats (a toast, a model re-read) when its
 *  props have not changed. */
export const FavoritesView = memo(function FavoritesView({
  model,
  dispatch,
  onOpenRow,
  onOpenEditor,
  onModelChanged,
}: {
  model: LibraryModel;
  dispatch: DispatchFn;
  /** Opens the entry's detail on Home (the shell's hand-off). */
  onOpenRow: (row: LibraryRow) => void;
  onOpenEditor: (target: EditorTarget) => void;
  /** After a favorite/delete from the action card — the model re-reads. */
  onModelChanged: () => void;
}) {
  const sc = useSc();
  const t = useStrings();

  const { toast, show, dismiss } = useToast();
  const [copiedId, setCopiedId] = useState<string | null>(null);
  /** The long-press action card's row (null = closed). */
  const [actionRow, setActionRow] = useState<LibraryRow | null>(null);
  const copiedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  /* §89: the measured top-pin — every vertical scroller pins its content
   *  from the top by measurement (the topAlign gate's one rule). */
  const top = useTopAlignedScroll();

  /* A → Z — the finding order for a hand-picked collection (the meta line
   * carries the category breadcrumb). */
  const rows = useMemo(
    () => model.rows.filter((r) => r.pinned).sort((a, b) => a.name.localeCompare(b.name)),
    [model],
  );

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

  return (
    <View className="flex-1">
      <View className={sc("flex-1 gap-4 px-screen py-screen")}>
        <Text
          accessibilityRole="header"
          className={sc("text-title text-ink dark:text-ink-night")}
        >
          {t.favorites.title}
        </Text>
        <FlatList
          /* §176 P1-6: a smaller render window — the default 21 keeps ~3 screens of rows
           *  mounted and re-rendering on every mutation; 9 holds the scroll smooth
           *  while bounding the per-mutation row work. */
          windowSize={9}
          data={rows}
          keyExtractor={(row) => row.id}
          keyboardShouldPersistTaps="handled"
          onLayout={top.onLayout}
          contentContainerStyle={[{ gap: 8, paddingBottom: 16 }, top.contentContainerStyle]}
          renderItem={({ item }) => (
            <EntryRow
              row={item}
              copied={copiedId === item.id}
              onOpen={onOpenRow}
              onCopy={copyEntry}
              onLongPress={setActionRow}
            />
          )}
          ListEmptyComponent={
            /* The 2026-12-26 artist commission (IL-03): the unlit star
             * above the existing hint. */
            <View className="flex-1 items-center justify-center gap-2 py-12">
              <EmptyIllustration name="favorites" />
              <Text className={sc("text-body text-center text-ink-muted dark:text-ink-muted-night")}>
                {t.favorites.emptyHint}
              </Text>
            </View>
          }
        />
      </View>
      <Toast toast={toast} onDismiss={dismiss} />
      {/* The long-press action card — the Library's own card (§111.5):
       *  copy / favorite / edit / delete, the destructive one in the pastel
       *  danger voice. */}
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
          <View className="pb-2">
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
