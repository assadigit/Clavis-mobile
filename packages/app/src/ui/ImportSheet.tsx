/**
 * The import sheet (§113, Roadmap Phase 2 session 2 — the desktop's Import
 * backup dialog, mobile-shaped): the picked backup's preview (counts, the
 * Replace-everything warning naming what is replaced, and the pre-import-
 * backup note), the Merge / Replace-everything choice, and the full
 * Added/updated/skipped summary after either applies.
 *
 * Desktop parity (settings/import-flows.tsx at v1.16.0), one shape per
 * stage: the confirmation IS the dialog body — "Replacing discards your
 * current N items and N groups. Merging keeps both sides." + "A backup of
 * your current data is made first, either way." — then the buttons commit
 * (no second are-you-sure: the desktop has none, and §5.7's letter lists
 * Replace-everything imports among the confirmed surfaces, not the
 * double-confirmed ones). A clavis-fragment merges only (it is not a
 * vault). An invalid backup surfaces the core's error verbatim (§8.1/D38).
 *
 * The DRAFT lives at App (§83: the picker backgrounds the app — the sheet
 * must never own the picked file); this modal renders it over whatever tab
 * is active (§112: the shell owns the modals). T3 holds by construction —
 * the preview carries counts, never values.
 *
 * §81 discipline: button/header/alert roles only. Tokens only.
 */

import { useMemo, useState } from "react";
import { Modal, Pressable, View } from "react-native";
import { AppText as Text } from "./AppText";
import { parseImportPreview, parseImportSummary, type ImportDraft, type ImportSummary } from "../core/backupImport";
import type { DispatchFn } from "./EntryDetail";
import { useStrings } from "../strings";
import { useSc } from "../core/uiScale";

/** The live world's counts — the Replace warning names what is replaced. */
export interface ImportSheetProps {
  draft: ImportDraft;
  /** Live items/groups in the vault right now (the confirmation's N). */
  currentItems: number;
  currentGroups: number;
  dispatch: DispatchFn;
  /** §86/§87: the carrier holds the dark class (RN Modal = a separate root). */
  dark: boolean;
  /** Any answer that ends the flow — clears the App-level draft. */
  onDismiss: () => void;
  /** An applied import mutated the vault — the shell re-reads everywhere
   *  AND records the summary in the draft (the Done stage is remount-safe:
   *  it lives in the draft, not in this modal's local state). */
  onApplied: (summary: ImportSummary) => void;
}

export function ImportSheet({
  draft,
  currentItems,
  currentGroups,
  dispatch,
  dark,
  onDismiss,
  onApplied,
}: ImportSheetProps) {
  const sc = useSc();
  const t = useStrings();

  const [applying, setApplying] = useState(false);
  const [applyError, setApplyError] = useState<string | null>(null);

  /* The preview, computed once per picked file (the core parses and counts;
   * a dispatch throw is treated as the pinned invalid message). The sheet
   * is conditionally mounted per draft (the EditorSheet pattern) — every
   * pick starts with fresh stage state by construction. */
  const preview = useMemo(() => {
    try {
      return parseImportPreview(dispatch("importBackupPreview", { json: draft.text }));
    } catch {
      return parseImportPreview({});
    }
  }, [dispatch, draft.text]);

  const apply = (mode: "merge" | "replace") => {
    if (applying || draft.appliedSummary !== null) {
      return;
    }
    setApplying(true);
    setApplyError(null);
    try {
      const r = dispatch("importBackup", { mode, json: draft.text });
      if (r["ok"] === true) {
        const parsed = parseImportSummary(r);
        if (parsed !== null) {
          onApplied(parsed);
          return;
        }
      }
      // A refusal surfaces the core's error verbatim (the read-only banner
      // explains the rest) — the choice stays on screen to retry or cancel.
      setApplyError(typeof r["error"] === "string" ? (r["error"] as string) : t.dataTools.importFailed);
    } catch {
      setApplyError(t.dataTools.importFailed);
    } finally {
      setApplying(false);
    }
  };

  const close = () => {
    if (applying) {
      return;
    }
    setApplyError(null);
    onDismiss();
  };

  /* ── render ───────────────────────────────────────────────────────────── */

  let body: React.ReactNode;
  let actions: React.ReactNode;

  if (draft.pickError !== null) {
    // The picker failed before any file existed — say so, done.
    body = <SheetText text={draft.pickError} />;
    actions = <CancelButton onPress={close} label={t.strings.editor.cancel} />;
  } else if (!preview.valid) {
    // The core's pinned error, verbatim (§8.1) — nothing was touched.
    body = <SheetText text={preview.error !== "" ? preview.error : t.dataTools.importFailed} />;
    actions = <CancelButton onPress={close} label={t.strings.editor.cancel} />;
  } else if (draft.appliedSummary !== null) {
    // The full summary (either mode) — the roadmap's Added/updated/skipped.
    body = (
      <View className="gap-2">
        <SheetText
          text={t.dataTools.imported(
            draft.appliedSummary.added,
            draft.appliedSummary.updated,
            draft.appliedSummary.skipped,
          )}
        />
        <Text className="text-tab text-ink-muted dark:text-ink-muted-night">
          {t.dataTools.preImportNote}
        </Text>
      </View>
    );
    actions = (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t.dataTools.done}
        onPress={close}
        className={sc("min-h-cta flex-1 items-center justify-center rounded-control border border-line bg-brand px-screen active:opacity-80 dark:border-line-night")}
      >
        <Text className={sc("text-button text-onBrand")}>{t.dataTools.done}</Text>
      </Pressable>
    );
  } else {
    // The choice: the preview + the warning + the note, then the buttons.
    body = (
      <View className="gap-3">
        {preview.fragment !== null ? (
          <SheetText
            text={t.dataTools.fragmentNote(
              preview.fragment.type === "group" ? t.dataTools.fragmentKindGroup : t.dataTools.fragmentKindItem,
              preview.fragment.name,
              preview.items,
              preview.groups,
            )}
          />
        ) : (
          <>
            <SheetText text={t.dataTools.contains(preview.items, preview.groups, preview.categories)} />
            <SheetText text={t.dataTools.replaceDiscards(currentItems, currentGroups)} />
          </>
        )}
        <View className="flex-row items-center gap-2">
          <Text className="flex-1 text-tab text-ink-muted dark:text-ink-muted-night">
            {t.dataTools.preImportNote}
          </Text>
        </View>
        {applyError !== null ? (
          <Text accessibilityRole="alert" className={sc("text-detail text-dangerText dark:text-dangerText-night")}>
            {applyError}
          </Text>
        ) : null}
      </View>
    );
    actions = (
      <View className="flex-row gap-2">
        <CancelButton onPress={close} label={t.strings.editor.cancel} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.dataTools.merge}
          onPress={() => apply("merge")}
          disabled={applying}
          className={sc("min-h-cta flex-1 items-center justify-center rounded-control border border-line bg-surface px-3 active:opacity-80 dark:border-line-night dark:bg-surface-night")}
        >
          <Text className={sc("text-button text-brand")}>{t.dataTools.merge}</Text>
        </Pressable>
        {preview.fragment === null ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.dataTools.replace}
            onPress={() => apply("replace")}
            disabled={applying}
            className={sc("min-h-cta flex-1 items-center justify-center rounded-control border border-line bg-danger px-3 active:opacity-80 dark:border-line-night")}
          >
            <Text className={sc("text-button text-onBrand")}>{t.dataTools.replace}</Text>
          </Pressable>
        ) : null}
      </View>
    );
  }

  return (
    <Modal transparent animationType="fade" visible={true} onRequestClose={close}>
      {/* §86/§87: the carrier holds the dark class and fills the Modal's
       *  root — a centered dialog over the scrim. */}
      <View className={dark ? "dark flex-1" : "flex-1"}>
        <Pressable
          accessibilityLabel={t.strings.editor.cancel}
          className="absolute inset-0 bg-scrim dark:bg-scrim-night"
          onPress={close}
        />
        <View className="flex-1 items-center justify-center px-6">
          <View className={sc("w-full max-w-md gap-4 rounded-card border border-line bg-surface p-screen dark:border-line-night dark:bg-surface-night")}>
            <View className="gap-1">
              <Text
                accessibilityRole="header"
                numberOfLines={1}
                className={sc("text-section text-ink dark:text-ink-night")}
              >
                {t.dataTools.importTitle}
              </Text>
              {draft.pickError === null ? (
                <Text numberOfLines={1} className="text-tab text-ink-muted dark:text-ink-muted-night">
                  {draft.fileName}
                </Text>
              ) : null}
            </View>
            {body}
            {applying ? (
              <Text className={sc("text-detail text-ink-muted dark:text-ink-muted-night")}>…</Text>
            ) : (
              actions
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
}

/* ── the pieces ─────────────────────────────────────────────────────────── */

function SheetText({ text }: { text: string }) {
  const sc = useSc();
  return <Text className={sc("text-body text-ink dark:text-ink-night")}>{text}</Text>;
}

function CancelButton({ onPress, label }: { onPress: () => void; label: string }) {
  const sc = useSc();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      className={sc("min-h-menu items-center justify-center rounded-control px-screen active:opacity-80")}
    >
      <Text className={sc("text-button text-brand")}>{label}</Text>
    </Pressable>
  );
}
