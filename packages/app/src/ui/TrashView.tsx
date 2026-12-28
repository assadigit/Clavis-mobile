/**
 * The Trash view (§112, Roadmap Phase 2 session 1 — SPEC §5.7's soft-delete
 * home, matrix row M-46): every soft-deleted entry (name, type, deleted
 * date) with per-row Restore / Delete forever and the header's Empty trash.
 *
 * The three result toasts are §8.2's exact sentences (@clavis/strings'
 * trash.*): Restored “{name}”. / Deleted “{name}” forever. / Trash emptied.
 * No confirmations (§5.7: no are-you-sure outside the shared modals,
 * Replace-everything imports, and the two-step inline delete) — everything
 * here is already in the trash; Delete forever and Empty trash write the
 * tombstones the core keeps final (gone stays gone, D§42/D§46).
 *
 * §89: the list is a vertical scroller — the measured top-pin wires both
 * halves like every other list (a short trash list must not float
 * mid-frame). §81 discipline: button/header/alert roles only. Tokens
 * only. Read-only vaults hide every write affordance (the banners explain
 * why — the LibraryHome precedent).
 *
 * The library-UX round: the view's title rides its own strings section
 * (t.trashView.title) — the retired nav tab no longer carries it.
 */

import { memo, useCallback } from "react";
import { FlatList, Pressable, View } from "react-native";
import { AppText as Text } from "./AppText";
import type { DispatchFn } from "./EntryDetail";
import { EmptyIllustration } from "./EmptyIllustration";
import { EntryTile } from "./TypeGlyph";
import { Toast, useToast } from "./Toast";
import { useTopAlignedScroll } from "./useTopAlignedScroll";
import { useStrings } from "../strings";
import type { LibraryModel, TrashRow } from "../core/libraryModel";

/* §176 P0-3: memoized — the keep-alive shell renders every
 *  visited tab; a hidden panel must not re-render its tree on
 *  the shell's state beats (a toast, a model re-read) when its
 *  props have not changed. */
export const TrashView = memo(function TrashView({
  model,
  dispatch,
  onChanged,
}: {
  /** The redacted snapshot (trashRows derives from it). */
  model: LibraryModel;
  dispatch: DispatchFn;
  /** The shell's refresh — every mutation re-reads the model everywhere. */
  onChanged: () => void;
}) {
  const t = useStrings();

  const top = useTopAlignedScroll();
  const { toast, show, dismiss } = useToast();

  /* UX Round 15 (§157): the permanent seats' hold — 5 s, the round's
   *  delete-rule beat (the toasts carry the close ✕ through the Toast
   *  component itself). */
  const PURGE_MS = 5000;

  /** One action, one toast — §8.2's sentences on success, the core's own
   *  error verbatim on refusal (the read-only banner explains the rest).
   *  UX Round 15 (§157, the desktop's j.png delete rule mirror — the
   *  recorded boundary): the PURGE and EMPTY seats are permanent by
   *  design (the tombstones are gone; the trash WAS the undo), so their
   *  toasts carry the close ✕ (every toast does now) at 5 s and NO Undo
   *  verb — the desktop's own boundary wording, mirrored honestly. The
   *  RESTORE toast keeps its plain 2.5 s beat (it is a confirmation, not
   *  a deletion — the round's rule rides the destructive family only). */
  const run = useCallback(
    (
      action: "restoreEntry" | "purgeEntry" | "emptyTrash",
      payload: Record<string, unknown>,
      message: string,
      permanent = false,
    ) => {
      try {
        const r = dispatch(action, payload);
        if (r["ok"] === true) {
          onChanged();
          show(message, permanent ? { duration: PURGE_MS } : undefined);
          return;
        }
        show(typeof r["error"] === "string" ? (r["error"] as string) : t.trashView.failed);
      } catch {
        show(t.trashView.failed);
      }
    },
    [dispatch, onChanged, show],
  );

  const restore = useCallback(
    (row: TrashRow) =>
      run("restoreEntry", { kind: row.kind, id: row.id }, t.strings.trash.restored(row.name)),
    [run],
  );
  const purge = useCallback(
    (row: TrashRow) =>
      run("purgeEntry", { kind: row.kind, id: row.id }, t.strings.trash.purged(row.name), true),
    [run],
  );
  const empty = useCallback(
    () => run("emptyTrash", {}, t.strings.trash.emptied, true),
    [run],
  );

  return (
    <View className="flex-1 gap-3 px-4 py-4">
      {/* header: the title + Empty trash (destructive voice; §5.7's letter —
       *  no confirmation: everything here is already in the trash). */}
      <View className="flex-row items-center justify-between">
        <Text
          accessibilityRole="header"
          className="text-xl font-semibold text-ink dark:text-ink-night"
        >
          {t.trashView.title}
        </Text>
        {model.trashRows.length > 0 && !model.readOnly ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.trashView.emptyTrash}
            onPress={empty}
            className="min-h-11 items-center justify-center rounded-lg px-3 active:opacity-80"
          >
            <Text className="text-base font-medium text-dangerText dark:text-dangerText-night">
              {t.trashView.emptyTrash}
            </Text>
          </Pressable>
        ) : null}
      </View>

      <FlatList
        data={model.trashRows}
        keyExtractor={(row) => row.id}
        keyboardShouldPersistTaps="handled"
        /* §89: the measured top-pin — the same rule as every vertical
         * scroller in the app, both halves on the same element. */
        onLayout={top.onLayout}
        contentContainerStyle={[{ gap: 8, paddingBottom: 16 }, top.contentContainerStyle]}
        renderItem={({ item }) => (
          <TrashRowCard
            row={item}
            readOnly={model.readOnly}
            onRestore={() => restore(item)}
            onPurge={() => purge(item)}
          />
        )}
        ListEmptyComponent={
          /* The 2026-12-26 artist commission (IL-06): the resting bin
           * above the existing hint. */
          <View className="flex-1 items-center justify-center gap-1 py-12">
            <EmptyIllustration name="trash" />
            <Text className="text-base text-center text-ink-muted dark:text-ink-muted-night">
              {t.trashView.emptyHint}
            </Text>
          </View>
        }
      />
      <Toast toast={toast} onDismiss={dismiss} />
    </View>
  );
});

/**
 * One soft-deleted entry: EntryTile + name + (type · deleted date), with
 * Restore and Delete forever (destructive) on the trailing edge. The row
 * itself is inert — there is no trash detail; the actions are the surface.
 */
function TrashRowCard({
  row,
  readOnly,
  onRestore,
  onPurge,
}: {
  row: TrashRow;
  readOnly: boolean;
  onRestore: () => void;
  onPurge: () => void;
}) {
  const t = useStrings();

  // The ISO date (YYYY-MM-DD) — stable, Latin digits (§88's numerals rule).
  const deletedOn = row.deletedAt.slice(0, 10);
  const meta = `${row.kind === "group" ? t.trashView.kindGroup : t.trashView.kindItem} · ${t.trashView.deletedOn(deletedOn)}`;
  return (
    <View className="min-h-14 flex-row items-center gap-3 rounded-lg border border-line bg-surface px-3 dark:border-line-night dark:bg-surface-night">
      <EntryTile kind={row.kind} isSecret={row.isSecret} isDocument={row.isDocument} icon={row.icon} iconName={row.iconName} />
      <View className="min-w-0 flex-1 gap-1">
        <Text numberOfLines={1} className="text-base font-medium text-ink dark:text-ink-night">
          {row.name}
        </Text>
        <Text numberOfLines={1} className="text-xs text-ink-muted dark:text-ink-muted-night">
          {meta}
          {row.categoryName !== "" ? ` · ${row.categoryName}` : ""}
        </Text>
      </View>
      {readOnly ? null : (
        <>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.trashView.restore}
            onPress={onRestore}
            className="min-h-11 items-center justify-center rounded-lg border border-line px-3 active:opacity-80 dark:border-line-night"
          >
            <Text className="text-sm font-medium text-brand">{t.trashView.restore}</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.trashView.deleteForever}
            onPress={onPurge}
            className="min-h-11 items-center justify-center rounded-lg px-2 active:opacity-80"
          >
            <Text className="text-sm font-medium text-dangerText dark:text-dangerText-night">
              {t.trashView.deleteForever}
            </Text>
          </Pressable>
        </>
      )}
    </View>
  );
}
