/**
 * The W5 rows (A5 + A7 — docs/07-W5-PARITY-ROUND.md): the export surface,
 * the "Open in browser" row, and the recovery banner's X. Three standalone
 * props-only components — no shared state; the detail wiring rides the
 * post-merge step (the sibling wave owns EntryDetail's threading).
 *
 * G3 (the envelope law): the export bodies cross the service boundary
 * through the exportEntry verb ONLY — the same on-demand read class as
 * getValue (service.ts:978), flowing straight to the OS Share sheet, never
 * into the state snapshot or the store. No clipboard write, no MarkUsed:
 * the verb is read-only by design and these rows keep it so.
 *
 * House discipline: §81 (no accessibilityRole beyond the Android whitelist
 * — button only here), tokens-only classNames, the AppText primitive, a
 * dark: mirror on every class.
 */

import { useState } from "react";
import { Pressable, Share, View } from "react-native";
import { AppText as Text } from "./AppText";
import type { DispatchFn } from "./EntryDetail";
import { IcX } from "./icons";
import { useStrings } from "../strings";
import { useSc } from "../core/uiScale";

/* ── (a) the export rows ────────────────────────────────────────────────── */

/**
 * runExport — one export press's read half: the exportEntry dispatch (the
 * 44th verb) narrowed to its result union. The !ok arm carries the
 * service's own error sentence when it has one (the engines' notFound
 * through Fail/FailErr); the UI toasts it verbatim — the house error idiom
 * (EditorSheet's SAVE_FAILED pattern, LibraryHome's delete rows).
 */
function runExport(
  dispatch: DispatchFn,
  kind: "item" | "group",
  id: string,
  what: "md" | "txt" | "json",
): { ok: true; body: string; filename: string } | { ok: false; error: string | null } {
  try {
    const r = dispatch("exportEntry", { kind, id, what });
    if (
      r["ok"] === true &&
      typeof r["body"] === "string" &&
      typeof r["filename"] === "string"
    ) {
      return {
        ok: true,
        body: r["body"] as string,
        filename: r["filename"] as string,
      };
    }
    return {
      ok: false,
      error: typeof r["error"] === "string" ? (r["error"] as string) : null,
    };
  } catch {
    return { ok: false, error: null };
  }
}

/**
 * EntryExportRows — the per-entry export surface (W5 A5).
 *
 * Desktop twin: the item export rows (the ExportSave arm, app_exports.go —
 * the desktop saves the same bytes through the Windows dialog; the labels
 * are editorFields' exportMarkdown/exportText/exportJson, en.ts:213-215)
 * and the group menu's pair (group-editor.tsx:552 — groupMarkdown is
 * "Copy all as markdown", en.ts:560; groupText the editorFields.exportText
 * sentence reused). Group + JSON is NOT rendered: the verb refuses it
 * (the mobile ships the item fragment only, service.ts:995).
 *
 * Each row dispatches exportEntry {kind, id, what} and hands the body +
 * filename to the OS Share sheet (Expo's Share.share — the §111.1
 * mechanism). A share-cancel is silent success: RN RESOLVES on the
 * dismissedAction (it never throws there), so no toast fires. A failed
 * verb toasts the service's own sentence; a failed OS handoff toasts the
 * share-failure sentence. The rows never write the clipboard and never
 * MarkUsed — read-only by design (G3).
 */
export function EntryExportRows({
  kind,
  id,
  dispatch,
  onToast,
  isGroup,
}: {
  /** The exportEntry payload's kind — the wiring passes row.kind. */
  kind: "item" | "group";
  /** The entry's id — the engines build the filename from the store. */
  id: string;
  /** The entry's display name — call-site parity with the sibling detail
   *  rows (the wiring passes row.name); the rows themselves export by id. */
  name: string;
  dispatch: DispatchFn;
  /** The house toast (the detail's showToast voice). */
  onToast: (text: string) => void;
  /** Selects the group row pair; keep it consistent with `kind`
   *  (the wiring passes row.kind === "group"). */
  isGroup: boolean;
}) {
  const sc = useSc();
  const t = useStrings();
  const [sharing, setSharing] = useState(false);

  const rows = isGroup
    ? ([
        ["groupMarkdown", "md", t.exportRows.groupMarkdown],
        ["groupText", "txt", t.exportRows.groupText],
      ] as const)
    : ([
        ["markdown", "md", t.exportRows.markdown],
        ["text", "txt", t.exportRows.text],
        ["json", "json", t.exportRows.json],
      ] as const);

  const run = async (what: "md" | "txt" | "json"): Promise<void> => {
    if (sharing) {
      return;
    }
    setSharing(true);
    try {
      const r = runExport(dispatch, kind, id, what);
      if (!r.ok) {
        onToast(r.error ?? t.detail.shareFailed);
        return;
      }
      try {
        await Share.share({ message: r.body, title: r.filename });
      } catch {
        onToast(t.detail.shareFailed);
      }
    } finally {
      setSharing(false);
    }
  };

  return (
    <View className="gap-2">
      <Text className={sc("text-detail text-ink dark:text-ink-night")}>
        {t.exportRows.sectionTitle}
      </Text>
      {rows.map(([rowKey, what, label]) => (
        <Pressable
          key={rowKey}
          accessibilityRole="button"
          accessibilityLabel={label}
          onPress={() => void run(what)}
          disabled={sharing}
          className={sc("min-h-toolbar items-center justify-center rounded-control border border-line bg-surface px-screen active:opacity-80 dark:border-line-night dark:bg-surface-night")}
        >
          <Text className={sc("text-button text-ink dark:text-ink-night")}>{label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

/* ── (b) the "Open in browser" row ────────────────────────────────────────── */

/**
 * OpenInBrowserRow — the revealed link's affordance (W5 A7).
 *
 * Desktop twin: the member row's openLink ghost button
 * (group-member-row.tsx:170-180; label en.ts:300, aria :307). The scheme
 * gate is built IN: null unless the trimmed, lowercased value starts with
 * http:// or https:// (the core's own rule, service.go:597 — only http(s)
 * ever reaches the shell). onPress hands the trimmed url to the parent's
 * onOpen, which wires the landed openURL hook (dispatch "openUrl" — the
 * serviceClient seam, fire-and-forget).
 */
export function OpenInBrowserRow({
  value,
  onOpen,
}: {
  /** The revealed value (the parent passes it after its own reveal). */
  value: string;
  /** Opens the url through the openURL seam (the parent dispatches). */
  onOpen: (url: string) => void;
}) {
  const sc = useSc();
  const t = useStrings();
  const url = value.trim();
  const low = url.toLowerCase();
  if (!low.startsWith("http://") && !low.startsWith("https://")) {
    return null;
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t.openLink.aria(url)}
      onPress={() => onOpen(url)}
      className={sc("min-h-toolbar items-center justify-center rounded-control border border-line bg-surface px-screen active:opacity-80 dark:border-line-night dark:bg-surface-night")}
    >
      <Text className={sc("text-button text-brand")}>{t.openLink.label}</Text>
    </Pressable>
  );
}

/* ── (c) the recovery banner's X ─────────────────────────────────────────── */

/**
 * RecoveryBannerX — the recovery banner's dismiss button (W5 A7).
 *
 * Desktop twin: the shell's dismiss sentence (en.ts:538, "Dismiss notice"
 * — library.dismissNotice). The house X idiom: the import notice's own
 * button (LibraryHome.tsx:540-550) — the same min-h-touch well, IcX muted,
 * glyph hidden from a11y (the label carries the meaning). onPress → the
 * parent's onDismiss (dispatch "clearRecoveredNotice" {} + the model
 * refresh — the notice vanishes with the re-read).
 */
export function RecoveryBannerX({
  onDismiss,
  ariaLabel,
}: {
  onDismiss: () => void;
  /** The a11y sentence — library.dismissNotice. */
  ariaLabel: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={ariaLabel}
      onPress={onDismiss}
      className="min-h-touch min-w-touch items-center justify-center rounded-lg active:opacity-80"
    >
      <IcX
        className="h-4 w-4 text-ink-muted dark:text-ink-muted-night"
        accessibilityElementsHidden
      />
    </Pressable>
  );
}
