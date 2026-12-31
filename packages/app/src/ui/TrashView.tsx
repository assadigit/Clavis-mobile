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

import { memo, useCallback, useState } from "react";
import { FlatList, Pressable, View } from "react-native";
import { AppText as Text } from "./AppText";
import { ConfirmDialog } from "./ConfirmDialog";
import type { DispatchFn } from "./EntryDetail";
import { EmptyIllustration } from "./EmptyIllustration";
import { EntryTile } from "./TypeGlyph";
import { Toast, useToast } from "./Toast";
import { useTopAlignedScroll } from "./useTopAlignedScroll";
import { useStrings } from "../strings";
import type { LibraryModel, TrashRow } from "../core/libraryModel";
import { useSc } from "../core/uiScale";

/* §176 P0-3: memoized — the keep-alive shell renders every
 *  visited tab; a hidden panel must not re-render its tree on
 *  the shell's state beats (a toast, a model re-read) when its
 *  props have not changed. */
export const TrashView = memo(function TrashView({
  model,
  dispatch,
  onChanged,
  dark,
}: {
  /** The redacted snapshot (trashRows derives from it). */
  model: LibraryModel;
  dispatch: DispatchFn;
  /** The shell's refresh — every mutation re-reads the model everywhere. */
  onChanged: () => void;
  /** §178 U7: the confirm dialog's carrier carries the dark class. */
  dark?: boolean;
}) {
  const sc = useSc();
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

  /* §178 U7 (the v0.46.2 report: “clear trash button (full list) need a
   * confirmation modal, like what you did for clear in recents”): the
   * Clear-recent pattern rides here now — Empty trash opens the house
   * ConfirmDialog; the verb runs only on the confirm side. The §5.7
   * “no confirmation” letter retires on the owner's own ask (the same
   * ask that once added it — the honest supersession). */
  const [emptyConfirmOpen, setEmptyConfirmOpen] = useState(false);

  return (
    <View className={sc("flex-1 gap-3 px-screen py-screen")}>
      {/* header: the title + Empty trash (§178 U7: the confirm-first
       *  destructive pattern — the Clear-recent precedent; the verb runs
       *  on the confirm side only). */}
      <View className="min-h-touch flex-row items-center justify-between">
        <Text
          accessibilityRole="header"
          className={sc("text-title text-ink dark:text-ink-night")}
        >
          {t.trashView.title}
        </Text>
        {model.trashRows.length > 0 && !model.readOnly ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.trashView.emptyTrash}
            onPress={() => setEmptyConfirmOpen(true)}
            className="min-h-touch items-center justify-center rounded-control px-3 active:opacity-80"
          >
            <Text className={sc("text-button text-dangerText dark:text-dangerText-night")}>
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
            <Text className={sc("text-body text-center text-ink-muted dark:text-ink-muted-night")}>
              {t.trashView.emptyHint}
            </Text>
          </View>
        }
      />
      <Toast toast={toast} onDismiss={dismiss} />
      {/* §178 U7: the Empty-trash confirm — the house dialog (the
          Clear-recent shape; the scrim and system back agree with
          Cancel; the confirm side carries the pastel danger fill). */}
      {emptyConfirmOpen ? (
        <ConfirmDialog
          dark={dark === true}
          title={t.trashView.emptyTrashTitle}
          cancelLabel={t.strings.editor.cancel}
          confirmLabel={t.trashView.emptyTrash}
          onCancel={() => setEmptyConfirmOpen(false)}
          onConfirm={() => {
            setEmptyConfirmOpen(false);
            empty();
          }}
        >
          <Text className={sc("text-detail text-ink-muted dark:text-ink-muted-night")}>
            {t.trashView.emptyTrashBody}
          </Text>
        </ConfirmDialog>
      ) : null}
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
  const sc = useSc();
  const t = useStrings();

  // The ISO date (YYYY-MM-DD) — stable, Latin digits (§88's numerals rule).
  const deletedOn = row.deletedAt.slice(0, 10);
  const meta = `${row.kind === "group" ? t.trashView.kindGroup : t.trashView.kindItem} · ${t.trashView.deletedOn(deletedOn)}`;
  return (
    <View className={sc("min-h-row flex-row items-center gap-3 rounded-card border border-line bg-surface px-screen dark:border-line-night dark:bg-surface-night")}>
      <EntryTile kind={row.kind} isSecret={row.isSecret} isDocument={row.isDocument} icon={row.icon} iconName={row.iconName} />
      <View className="min-w-0 flex-1 gap-1">
        <Text numberOfLines={1} className={sc("text-row text-ink dark:text-ink-night")}>
          {row.name}
        </Text>
        <Text numberOfLines={1} className={sc("text-detail text-ink-muted dark:text-ink-muted-night")}>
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
            className="min-h-touch items-center justify-center rounded-control border border-line px-3 active:opacity-80 dark:border-line-night"
          >
            <Text className={sc("text-detail text-brand")}>{t.trashView.restore}</Text>
          </Pressable>
          {/* §178 U6 (the report: "delete forever button needs a red
           *  button, currently it lacks it. only says delete forever"):
           *  the pastel-danger fill the house's destructive family speaks
           *  (the DeleteZone confirm's own surface), a bordered box with
           *  a full min-h-touch target beside Restore's — the bare floating
           *  text dies. The verb path is unchanged (the core PurgeEntry
           *  is sound + pinned; the device half rides the checklist). */}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.trashView.deleteForever}
            onPress={onPurge}
            className="min-h-touch items-center justify-center rounded-control border border-dangerSoft bg-dangerSoft px-3 active:opacity-80 dark:border-dangerSoft-night dark:bg-dangerSoft-night"
          >
            <Text className={sc("text-detail text-dangerText dark:text-dangerText-night")}>
              {t.trashView.deleteForever}
            </Text>
          </Pressable>
        </>
      )}
    </View>
  );
}
