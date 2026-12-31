/**
 * The multi-file .md/.txt import sheet (W5 A6 — §127, v0.29.0; the desktop's
 * settings/import-flows.tsx conflict dialog, mobile-shaped per the frozen W5
 * design): Settings → Data tools → "Import Markdown / TXT" opens the sheet's
 * empty state; the SAF multi-pick (expo-document-picker — the backup picker's
 * §79 seam, `multiple: true` + the markdown/text MIME pair) reads each
 * picked file; `importFilesPreview` counts the parseable files and lists
 * conflicts (names only — T3); conflicts resolve IN the sheet — the
 * "For every conflict below:" pair (Reuse existing / Keep both) plus a
 * per-file override per row, the override WINNING (the core's perFile
 * entries override `choice`, import.ts) — then `importFilesApply` imports,
 * the summary lands as the house toast, and the model re-reads (App's
 * re-render re-seats getModel; every tab follows). parsedCount === 0 shows
 * the noImportable empty state; a CANCELLED pick is not an error.
 *
 * G3 (the envelope law): the real file text crosses the service boundary
 * only through importFilesPreview/importFilesApply — never the state
 * snapshot; the draft carries names and the preview's counts/conflicts.
 *
 * The DRAFT lives at App (§83's lesson, the backup-import idiom: the picker
 * backgrounds the app — the shell and every screen unmount — so the picked
 * files, the preview, the apply-all choice and every per-file choice must
 * survive the cycle; this modal is a pure function of the draft). The
 * Settings row reaches App's flow through FilesImportContext (the context
 * flows through the shell; the shell's own prop thread is not this round's
 * surface).
 *
 * §81 discipline: button/header/alert/radio roles only. Tokens only.
 */

import { createContext, useContext, useState } from "react";
import { Modal, Pressable, ScrollView, View } from "react-native";
import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system/legacy";
import { AppText as Text } from "./AppText";
import { parseImportSummary, type ImportSummary } from "../core/backupImport";
import { mirrorLocale } from "../core/locale";
import type { DispatchFn } from "./EntryDetail";
import { IcFileText } from "./icons";
import { Toast, useToast } from "./Toast";
import { useTopAlignedScroll } from "./useTopAlignedScroll";
import { appStringsFor, useStrings } from "../strings";
import { useSc } from "../core/uiScale";

/** The desktop's FileChoice (choice-pair.tsx): one conflict's resolution. */
export type FileChoice = "reuse" | "keepBoth";

/** One picked file: the name the OS picker reported + the UTF-8 text. */
export interface PickedFile {
  readonly name: string;
  readonly text: string;
}

/** One conflict row (the core's ImportConflict — names only, never values). */
export interface FilesImportConflict {
  readonly fileIndex: number;
  readonly fileName: string;
  /** The incoming entry's name. */
  readonly name: string;
  /** The live entry it collides with. */
  readonly existingName: string;
  /** "key" | "name" — the reasonKey/reasonName chip. */
  readonly reason: string;
}

/** The App-held draft (the §113 ImportDraft idiom, files-shaped): every
 *  stage the sheet renders survives the picker's background cycle. */
export interface FilesImportDraft {
  readonly files: readonly PickedFile[];
  /** A picker/read failure (importFlow.pickerFailed/readFailed); a
   *  cancelled pick is NOT an error (no state change, no toast). */
  readonly pickError: string | null;
  readonly conflicts: readonly FilesImportConflict[];
  /** How many picked files parsed — the Import N files button's N. */
  readonly parsedCount: number;
  /** "For every conflict below:" — the default every row inherits. */
  readonly globalChoice: FileChoice;
  /** Per-FILE overrides (fileIndex → choice) — they win over globalChoice
   *  (the desktop's `choices` map, keyed by fileIndex, not by conflict). */
  readonly choices: Readonly<Partial<Record<number, FileChoice>>>;
}

/** The sheet's opening state: the empty explainer + the pick button. */
export function emptyFilesImportDraft(): FilesImportDraft {
  return {
    files: [],
    pickError: null,
    conflicts: [],
    parsedCount: 0,
    globalChoice: "reuse",
    choices: {},
  };
}

/** Reads the `importFilesPreview` result's preview out of the dispatch
 *  envelope — node-pure (the parseImportPreview idiom; the sheet never
 *  re-parses the wire shape inline). */
export function parseFilesPreview(r: Record<string, unknown>): {
  conflicts: FilesImportConflict[];
  parsedCount: number;
} {
  const p = r["preview"];
  if (typeof p !== "object" || p === null || Array.isArray(p)) {
    return { conflicts: [], parsedCount: 0 };
  }
  const m = p as Record<string, unknown>;
  const conflicts: FilesImportConflict[] = [];
  const arr = m["conflicts"];
  if (Array.isArray(arr)) {
    for (const x of arr) {
      if (typeof x !== "object" || x === null || Array.isArray(x)) {
        continue;
      }
      const c = x as Record<string, unknown>;
      conflicts.push({
        fileIndex:
          typeof c["fileIndex"] === "number" && Number.isFinite(c["fileIndex"]) ? c["fileIndex"] : 0,
        fileName: typeof c["fileName"] === "string" ? c["fileName"] : "",
        name: typeof c["name"] === "string" ? c["name"] : "",
        existingName: typeof c["existingName"] === "string" ? c["existingName"] : "",
        reason: typeof c["reason"] === "string" ? c["reason"] : "name",
      });
    }
  }
  const parsedCount =
    typeof m["parsedCount"] === "number" && Number.isFinite(m["parsedCount"]) ? m["parsedCount"] : 0;
  return { conflicts, parsedCount };
}

/** The core's ImportedFile wire shape ({name, content} — filesOf, service.ts). */
export function toWireFiles(files: readonly PickedFile[]): { name: string; content: string }[] {
  return files.map((f) => ({ name: f.name, content: f.text }));
}

/** The apply wire (§5.8B): every conflicted file rides perFile with its
 *  EFFECTIVE choice — the row's override, else the apply-all default (the
 *  core's perFile entries override `choice`, import.ts; `choice` carries the
 *  apply-all pair as the unoverridden default, applyAll false — the mobile
 *  sheet always shows the per-file pair, desktop's applyAll checkbox
 *  collapses into the shared default). */
export function resolutionOf(draft: FilesImportDraft): {
  choice: string;
  applyAll: boolean;
  perFile: { fileIndex: number; choice: string }[];
} {
  const perFile: { fileIndex: number; choice: string }[] = [];
  const seen = new Set<number>();
  for (const c of draft.conflicts) {
    if (seen.has(c.fileIndex)) {
      continue;
    }
    seen.add(c.fileIndex);
    const override = draft.choices[c.fileIndex];
    perFile.push({
      fileIndex: c.fileIndex,
      choice: override !== undefined ? override : draft.globalChoice,
    });
  }
  return { choice: draft.globalChoice, applyAll: false, perFile };
}

/* ── the pick (the frozen W5 shape: Expo's bundled picker, multi) ────────── */

type FilesPickResult =
  | { readonly kind: "cancelled" }
  | { readonly kind: "ok"; readonly files: PickedFile[] }
  | { readonly kind: "failed"; readonly error: string };

/**
 * The SAF multi-pick: expo-document-picker with `multiple: true` + the
 * markdown/text MIME pair, each file read through expo-file-system's LEGACY
 * reader (the one API that accepts Android's content:// URIs — the backup
 * picker's §79 seam; no storage permission, D9 holds). Failures resolve
 * through the current-locale mirror (§120 — never a literal); a cancelled
 * pick is NOT an error.
 */
export async function pickImportFiles(): Promise<FilesPickResult> {
  let picked: DocumentPicker.DocumentPickerResult;
  try {
    picked = await DocumentPicker.getDocumentAsync({
      type: ["text/markdown", "text/plain"],
      multiple: true,
      copyToCacheDirectory: false,
    });
  } catch {
    return { kind: "failed", error: appStringsFor(mirrorLocale()).importFlow.pickerFailed };
  }
  if (picked.canceled || picked.assets.length === 0) {
    return { kind: "cancelled" };
  }
  const files: PickedFile[] = [];
  try {
    for (let i = 0; i < picked.assets.length; i++) {
      const asset = picked.assets[i]!;
      const text = await FileSystem.readAsStringAsync(asset.uri, {
        encoding: FileSystem.EncodingType.UTF8,
      });
      files.push({
        name: asset.name ?? appStringsFor(mirrorLocale()).importFiles.fileLabel(i + 1),
        text,
      });
    }
  } catch {
    return { kind: "failed", error: appStringsFor(mirrorLocale()).importFlow.readFailed };
  }
  return { kind: "ok", files };
}

/* ── the row's seam to App's flow (the context flows through the shell) ──── */

export interface FilesImportApi {
  /** Opens the sheet at its empty state (App owns the draft). */
  readonly start: () => void;
}

/** Default: a no-op — provider-less renders (tests) open nothing (the
 *  StringsContext/LocaleContext default pattern). */
export const FilesImportContext = createContext<FilesImportApi>({ start: () => undefined });

export function useFilesImport(): FilesImportApi {
  return useContext(FilesImportContext);
}

/* ── the sheet ───────────────────────────────────────────────────────────── */

export interface FilesImportSheetProps {
  draft: FilesImportDraft;
  dispatch: DispatchFn;
  /** §86/§87: the carrier holds the dark class (RN Modal = a separate root). */
  dark: boolean;
  /** App's guarded pick flow — resolves when the draft has settled. */
  onPick: () => Promise<void>;
  /** The draft is App's: every choice edit rides this back up (remount-safe). */
  onDraftChange: (next: FilesImportDraft) => void;
  /** An applied import — App closes the sheet, toasts the summary, and the
   *  App re-render re-seats getModel (every tab re-reads: the §86 idiom). */
  onApplied: (summary: ImportSummary) => void;
  onClose: () => void;
}

export function FilesImportSheet({
  draft,
  dispatch,
  dark,
  onPick,
  onDraftChange,
  onApplied,
  onClose,
}: FilesImportSheetProps) {
  const sc = useSc();
  const t = useStrings();
  const [picking, setPicking] = useState(false);
  const [applying, setApplying] = useState(false);
  /* The in-sheet error toast (the house idiom): a refused apply surfaces
   * r["error"] verbatim while the choices stay for a retry. Success rides
   * App's own toast — it must outlive this modal's unmount. */
  const { toast, show, dismiss } = useToast();
  /* §89: the measured top-pin — the conflict list is a vertical scroller;
   *  the rule is one rule (onLayout + the measured minHeight). */
  const top = useTopAlignedScroll();

  const pick = () => {
    if (picking || applying) {
      return;
    }
    setPicking(true);
    void (async () => {
      try {
        await onPick();
      } finally {
        setPicking(false);
      }
    })();
  };

  const apply = () => {
    if (applying || picking || draft.parsedCount === 0) {
      return;
    }
    setApplying(true);
    try {
      const r = dispatch("importFilesApply", {
        files: toWireFiles(draft.files),
        resolution: resolutionOf(draft),
      });
      if (r["ok"] === true) {
        const summary = parseImportSummary(r);
        if (summary !== null) {
          onApplied(summary);
          return;
        }
      }
      show(typeof r["error"] === "string" ? (r["error"] as string) : t.dataTools.importFailed);
    } catch {
      show(t.dataTools.importFailed);
    } finally {
      setApplying(false);
    }
  };

  const close = () => {
    if (picking || applying) {
      return;
    }
    onClose();
  };

  const setGlobalChoice = (choice: FileChoice) => onDraftChange({ ...draft, globalChoice: choice });
  const setFileChoice = (fileIndex: number, choice: FileChoice) =>
    onDraftChange({ ...draft, choices: { ...draft.choices, [fileIndex]: choice } });

  /* Conflicts grouped per file (the desktop's conflictGroups) — a file's
   * every row shares its per-file choice. */
  const conflictGroups: Map<number, FilesImportConflict[]> = new Map();
  for (const c of draft.conflicts) {
    const arr = conflictGroups.get(c.fileIndex) ?? [];
    arr.push(c);
    conflictGroups.set(c.fileIndex, arr);
  }

  const cancelLabel = t.strings.editor.cancel;

  /* ── the stages ─────────────────────────────────────────────────────────── */

  let body: React.ReactNode;
  let actions: React.ReactNode;

  if (draft.pickError !== null) {
    // The picker failed before any file existed — say so, done (the backup
    // ImportSheet's pickError shape).
    body = <SheetText text={draft.pickError} />;
    actions = <CancelButton onPress={close} label={cancelLabel} />;
  } else if (draft.files.length === 0) {
    // The empty state: the explainer + the pick button.
    body = <SheetText text={t.importFiles.importMarkdownTitle} />;
    actions = (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t.importFiles.importMarkdown}
        onPress={pick}
        className={sc("min-h-cta items-center justify-center self-stretch rounded-control border border-line bg-brand px-screen active:opacity-80 dark:border-line-night")}
      >
        <Text className={sc("text-button text-onBrand")}>{t.importFiles.importMarkdown}</Text>
      </Pressable>
    );
  } else if (draft.parsedCount === 0) {
    // (c): nothing in the pick parsed — the noImportable empty state, with
    // the pick button for a re-pick.
    body = <SheetText text={t.importFiles.noImportable} />;
    actions = (
      <View className="flex-row gap-2">
        <CancelButton onPress={close} label={cancelLabel} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.importFiles.importMarkdown}
          onPress={pick}
          className={sc("min-h-cta flex-1 items-center justify-center rounded-control border border-line bg-brand px-screen active:opacity-80 dark:border-line-night")}
        >
          <Text className={sc("text-button text-onBrand")}>{t.importFiles.importMarkdown}</Text>
        </Pressable>
      </View>
    );
  } else {
    // The flow proper: the conflicts (if any) inside the same sheet, then
    // the Import N files button.
    body = (
      <View className="gap-3">
        {draft.conflicts.length > 0 ? (
          <>
            <View className="flex-row items-center justify-between gap-3">
              <Text
                accessibilityLabel={t.importFiles.conflictsAria}
                className={sc("flex-1 text-body text-ink dark:text-ink-night")}
              >
                {t.importFiles.forEveryConflict}
              </Text>
              <ChoicePair value={draft.globalChoice} onChange={setGlobalChoice} />
            </View>
            {[...conflictGroups.entries()].map(([fileIndex, conflicts]) => (
              <View
                key={fileIndex}
                className="gap-2 rounded-control border border-line bg-surface p-3 dark:border-line-night dark:bg-surface-night"
              >
                <View className="flex-row items-center gap-2">
                  <IcFileText
                    className="h-5 w-5 text-ink-muted dark:text-ink-muted-night"
                    accessibilityElementsHidden
                  />
                  <Text
                    numberOfLines={1}
                    className={sc("flex-1 text-detail font-medium text-ink dark:text-ink-night")}
                  >
                    {draft.files[fileIndex]?.name ?? t.importFiles.fileLabel(fileIndex + 1)}
                  </Text>
                </View>
                <View className="gap-2">
                  {conflicts.map((c, k) => {
                    const override = draft.choices[c.fileIndex];
                    return (
                      <View
                        key={`${c.fileIndex}-${k}-${c.name}`}
                        className="flex-row items-center justify-between gap-3"
                      >
                        <View className="min-w-0 flex-1 gap-0.5">
                          <Text
                            numberOfLines={1}
                            className={sc("text-detail font-medium text-ink dark:text-ink-night")}
                          >
                            {`“${c.name}”`}
                          </Text>
                          <Text
                            numberOfLines={1}
                            className="text-tab text-ink-muted dark:text-ink-muted-night"
                          >
                            {`${c.reason === "key" ? t.importFiles.reasonKey : t.importFiles.reasonName} “${c.existingName}”`}
                          </Text>
                        </View>
                        <ChoicePair
                          value={override !== undefined ? override : draft.globalChoice}
                          onChange={(choice) => setFileChoice(c.fileIndex, choice)}
                        />
                      </View>
                    );
                  })}
                </View>
              </View>
            ))}
          </>
        ) : null}
      </View>
    );
    actions = (
      <View className="flex-row gap-2">
        <CancelButton onPress={close} label={cancelLabel} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.importFiles.importNFiles(draft.parsedCount)}
          onPress={apply}
          className={sc("min-h-cta flex-1 items-center justify-center rounded-control border border-line bg-brand px-screen active:opacity-80 dark:border-line-night")}
        >
          <Text className={sc("text-button text-onBrand")}>
            {t.importFiles.importNFiles(draft.parsedCount)}
          </Text>
        </Pressable>
      </View>
    );
  }

  return (
    <Modal transparent animationType="fade" visible={true} onRequestClose={close}>
      {/* §86/§87: the carrier holds the dark class and fills the Modal's
       *  root — a centered dialog over the scrim. */}
      <View className={dark ? "dark flex-1" : "flex-1"}>
        <Pressable
          accessibilityLabel={cancelLabel}
          className="absolute inset-0 bg-scrim dark:bg-scrim-night"
          onPress={close}
        />
        <View className="flex-1 items-center justify-center px-6">
          <View className={sc("max-h-full w-full max-w-md gap-4 rounded-card border border-line bg-surface p-screen dark:border-line-night dark:bg-surface-night")}>
            <Text
              accessibilityRole="header"
              numberOfLines={1}
              className={sc("text-section text-ink dark:text-ink-night")}
            >
              {draft.conflicts.length > 0 ? t.importFiles.conflictsTitle : t.importFiles.importMarkdown}
            </Text>
            {/* Many picked files can list many conflicts — the body scrolls
             * inside the card while the title and the actions stay put. */}
            <ScrollView
              className="max-h-96"
              onLayout={top.onLayout}
              contentContainerStyle={top.contentContainerStyle}
            >
              <View className="gap-3">{body}</View>
            </ScrollView>
            {picking || applying ? (
              <Text className={sc("text-detail text-ink-muted dark:text-ink-muted-night")}>…</Text>
            ) : (
              actions
            )}
          </View>
        </View>
        <Toast toast={toast} onDismiss={dismiss} />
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

/** The reuse/keep-both pair (the desktop ChoicePair's mobile shape — the
 *  Settings theme-pill pattern: the active half tinted in the brand). The
 *  pair label (conflictsAria) rides the parent's context per §81 (radio
 *  roles carry their own labels). */
function ChoicePair({
  value,
  onChange,
}: {
  value: FileChoice;
  onChange: (choice: FileChoice) => void;
}) {
  const sc = useSc();
  const t = useStrings();
  return (
    <View className="flex-row gap-1">
      {(
        [
          { choice: "reuse" as const, label: t.importFiles.reuse },
          { choice: "keepBoth" as const, label: t.importFiles.keepBoth },
        ]
      ).map((opt) => {
        const active = value === opt.choice;
        return (
          <Pressable
            key={opt.choice}
            accessibilityRole="radio"
            accessibilityState={{ selected: active }}
            accessibilityLabel={opt.label}
            onPress={() => onChange(opt.choice)}
            className={`min-h-touch items-center justify-center rounded-full border px-3 active:opacity-80 ${
              active
                ? "border-brand bg-brandSoft dark:border-brand dark:bg-brandSoft-night"
                : "border-line bg-surface dark:border-line-night dark:bg-surface-night"
            }`}
          >
            <Text
              className={sc(active
                  ? "text-detail font-medium text-brand dark:text-brandNight"
                  : "text-detail text-ink dark:text-ink-night")}
            >
              {opt.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
