/**
 * The folder import review sheet (M1 — docs/specs/markdown-import-and-
 * preview.md §5 "Review window", mobile-shaped after FilesImportSheet; the
 * desktop's review window is frontend/src/components/clavis/
 * folder-import-modal.tsx). One row per picked file (name, size, status:
 * New / Duplicate / Can't import) with the duplicate choice ON the row and
 * the apply-to-all pair; the primary "Import N files" button and Cancel;
 * the sheet still shows when there are no problems, so the owner sees what
 * will happen; after the import the summary toast (added / replaced /
 * skipped); a cancelled pick is not an error. The engine's limits (100
 * files, 10 MB total) surface honestly.
 *
 * THE ROW CODES ARE THE ENGINE'S CONTRACT (packages/core/src/store/
 * folderimport.ts — the desktop's internal/store/folderimport.go verbatim),
 * worded in the strings' folderImport.* section — this sheet never touches
 * the codes' meaning:
 *   status: new | duplicate | cantImport
 *   reasons (cantImport): empty | notText | tooManyFiles | overSizeLimit
 *                         | unsupported | brokenHeader
 *   duplicate reasons:   identical | differentText | existingNotDocument
 *   choices: skip | replace | keepBoth
 *   summary: added / replaced / skipped / cantImport
 *
 * Two recorded edges word honestly (the desktop's DECISIONS §213, never
 * fixed engine-side):
 *   - a file whose front matter carries a type: key Clavis does not
 *     understand is "Can't import" (reasonBrokenHeader words it);
 *   - a picked file literally named "Name (2).md" beside "Name.md" lands
 *     as "Name (2) (2)" — keep-both's own numbering (keepBothHint words
 *     the numbering; the row shows the name the entry would get).
 *
 * The DRAFT lives at App (§83's lesson, the FilesImportSheet idiom: the
 * picker backgrounds the app — the shell and every screen unmount — so the
 * picked files, the review list and every choice must survive the cycle;
 * this modal is a pure function of the draft). The folder's action card
 * reaches App's flow through FolderImportContext (the context flows
 * through the shell; FilesImportContext's own pattern).
 *
 * G3 (the envelope law): the real file text crosses the service boundary
 * only through importFolderPreview/importFolderApply — never the state
 * snapshot; the draft carries names and the review's rows.
 *
 * §81 discipline: button/header/alert/radio roles only. Tokens only.
 */

import { createContext, useContext, useState } from "react";
import { Modal, Pressable, ScrollView, View } from "react-native";
import { AppText as Text } from "./AppText";
import type { DispatchFn } from "./EntryDetail";
import { type PickedFile, toWireFiles } from "./FilesImportSheet";
import { IcCheck, IcFileText } from "./icons";
import { Toast, useToast } from "./Toast";
import { useTopAlignedScroll } from "./useTopAlignedScroll";
import { type AppStrings, useStrings } from "../strings";
import { useSc } from "../core/uiScale";

/** The wire shape of one review row — the core contract's FolderImportRow
 *  (packages/core/src/store/folderimport.ts; the Go tags spelled as the
 *  service marshals them). The sheet words the codes; it never re-derives
 *  them. */
export interface FolderImportRowUI {
  readonly index: number;
  /** The file name as picked. */
  readonly name: string;
  /** Bytes as received (UTF-8 bytes, the engine's budget). */
  readonly size: number;
  /** new | duplicate | cantImport. */
  readonly status: string;
  /** cantImport's reason code, or the duplicate reason code; "" otherwise. */
  readonly reason: string;
  /** document | item | group ("" when can't import). */
  readonly kind: string;
  /** The name the new entry would get. */
  readonly entryName: string;
  readonly existingKind: string;
  readonly existingName: string;
  /** The twin is an earlier picked file, not a live entry. */
  readonly twinIsPicked: boolean;
  /** The choices offered on a duplicate row; else empty. */
  readonly choices: readonly string[];
  /** The default choice on a duplicate row; else "". */
  readonly default: string;
}

/** The wire shape of the review list — the core contract's
 *  FolderImportPreview. */
export interface FolderImportPreviewUI {
  readonly rows: readonly FolderImportRowUI[];
  readonly new: number;
  readonly duplicates: number;
  readonly cantImport: number;
}

/** The apply's answer — the core contract's FolderImportSummary. */
export interface FolderImportSummaryUI {
  readonly added: number;
  readonly replaced: number;
  readonly skipped: number;
  readonly cantImport: number;
}

/** The App-held draft (the §113 idiom, folder-shaped): every stage the
 *  sheet renders survives the picker's background cycle. */
export interface FolderImportDraft {
  /** The folder the files import into (its id + display name). */
  readonly folder: { readonly id: string; readonly name: string };
  /** The picked files, as read by the SAF pick. */
  readonly files: readonly PickedFile[];
  /** A picker/read failure (importFlow.pickerFailed/readFailed); a
   *  cancelled pick is NOT an error (no state change, no toast). */
  readonly pickError: string | null;
  /** The review list (null until the preview answers). */
  readonly preview: FolderImportPreviewUI | null;
  /** "Apply to all duplicates" — the checkbox. */
  readonly applyAll: boolean;
  /** The global choice under applyAll (skip | replace | keepBoth). */
  readonly globalChoice: string;
  /** Per-ROW overrides (index → choice) — they win over the row's default
   *  when applyAll is off; a row never touched rides its default. */
  readonly choices: Readonly<Record<number, string>>;
}

/** The sheet's opening state for one folder. */
export function emptyFolderImportDraft(folder: { id: string; name: string }): FolderImportDraft {
  return {
    folder,
    files: [],
    pickError: null,
    preview: null,
    applyAll: false,
    globalChoice: "skip",
    choices: {},
  };
}

/** Reads the `importFolderPreview` result's preview out of the dispatch
 *  envelope — node-pure (the parseFilesPreview idiom; the sheet never
 *  re-parses the wire shape inline). A malformed field coerces to its
 *  empty form; a missing preview answers null (the caller's error path). */
export function parseFolderImportPreview(r: Record<string, unknown>): FolderImportPreviewUI | null {
  const p = r["preview"];
  if (typeof p !== "object" || p === null || Array.isArray(p)) {
    return null;
  }
  const m = p as Record<string, unknown>;
  const rowsArr = m["rows"];
  const rows: FolderImportRowUI[] = [];
  if (Array.isArray(rowsArr)) {
    for (const x of rowsArr) {
      if (typeof x !== "object" || x === null || Array.isArray(x)) {
        continue;
      }
      const c = x as Record<string, unknown>;
      const choices: string[] = [];
      if (Array.isArray(c["choices"])) {
        for (const ch of c["choices"]) {
          if (typeof ch === "string") {
            choices.push(ch);
          }
        }
      }
      rows.push({
        index: typeof c["index"] === "number" && Number.isFinite(c["index"]) ? c["index"] : 0,
        name: typeof c["name"] === "string" ? c["name"] : "",
        size: typeof c["size"] === "number" && Number.isFinite(c["size"]) ? c["size"] : 0,
        status: typeof c["status"] === "string" ? c["status"] : "",
        reason: typeof c["reason"] === "string" ? c["reason"] : "",
        kind: typeof c["kind"] === "string" ? c["kind"] : "",
        entryName: typeof c["entryName"] === "string" ? c["entryName"] : "",
        existingKind: typeof c["existingKind"] === "string" ? c["existingKind"] : "",
        existingName: typeof c["existingName"] === "string" ? c["existingName"] : "",
        twinIsPicked: c["twinIsPicked"] === true,
        choices,
        default: typeof c["default"] === "string" ? c["default"] : "",
      });
    }
  }
  const num = (v: unknown): number =>
    typeof v === "number" && Number.isFinite(v) ? v : 0;
  return { rows, new: num(m["new"]), duplicates: num(m["duplicates"]), cantImport: num(m["cantImport"]) };
}

/** Reads the `importFolderApply` result's summary out of the envelope —
 *  null when the shape is not there (the caller's error path). */
export function parseFolderImportSummary(r: Record<string, unknown>): FolderImportSummaryUI | null {
  const s = r["summary"];
  if (typeof s !== "object" || s === null || Array.isArray(s)) {
    return null;
  }
  const m = s as Record<string, unknown>;
  const num = (v: unknown): number =>
    typeof v === "number" && Number.isFinite(v) ? v : 0;
  return {
    added: num(m["added"]),
    replaced: num(m["replaced"]),
    skipped: num(m["skipped"]),
    cantImport: num(m["cantImport"]),
  };
}

/** The apply wire: the draft's resolution as the engine reads it — the
 *  desktop's own shape (folder-import-modal.tsx applyImport): applyToAll
 *  rides the global choice; else every duplicate row rides its EFFECTIVE
 *  choice (the row's override, else the row's default — a row the owner
 *  never touched rides its default, exactly the engine's own rule). */
export function folderImportResolutionOf(
  draft: FolderImportDraft,
  rows: readonly FolderImportRowUI[],
): {
  applyToAll: boolean;
  choice: string;
  perFile: { index: number; choice: string }[];
} {
  if (draft.applyAll) {
    return { applyToAll: true, choice: draft.globalChoice, perFile: [] };
  }
  const perFile: { index: number; choice: string }[] = [];
  for (const row of rows) {
    if (row.status !== "duplicate") {
      continue;
    }
    const override = draft.choices[row.index];
    perFile.push({ index: row.index, choice: override !== undefined ? override : row.default });
  }
  return { applyToAll: false, choice: draft.globalChoice, perFile };
}

/** The files wire (toWireFiles' twin — the core's FolderImportFile shape:
 *  {name, content}). */
export function toFolderImportFiles(
  files: readonly PickedFile[],
): { name: string; content: string }[] {
  return toWireFiles(files);
}

/* ── the row's seam to App's flow (the context flows through the shell) ──── */

export interface FolderImportApi {
  /** Opens the sheet at its empty state for one folder (App owns the draft). */
  readonly start: (folder: { id: string; name: string }) => void;
}

/** Default: a no-op — provider-less renders (tests) open nothing (the
 *  StringsContext/LocaleContext default pattern). */
export const FolderImportContext = createContext<FolderImportApi>({
  start: () => undefined,
});

export function useFolderImport(): FolderImportApi {
  return useContext(FolderImportContext);
}

/* ── the sheet ───────────────────────────────────────────────────────────── */

export interface FolderImportSheetProps {
  draft: FolderImportDraft;
  dispatch: DispatchFn;
  /** §86/§87: the carrier holds the dark class (RN Modal = a separate root). */
  dark: boolean;
  /** A read-only vault still gets the review (the engine allows the
   *  preview), but the Import button stands disabled. */
  readOnly: boolean;
  /** App's guarded pick flow — resolves when the draft has settled. */
  onPick: () => Promise<void>;
  /** The draft is App's: every choice edit rides this back up
   *  (remount-safe). */
  onDraftChange: (next: FolderImportDraft) => void;
  /** An applied import — App closes the sheet, toasts the summary, and the
   *  App re-render re-seats getModel (every tab re-reads: the §86 idiom). */
  onApplied: (summary: FolderImportSummaryUI) => void;
  onClose: () => void;
}

/** The review sheet — a pure function of the draft (the desktop's review
 *  window, mobile-shaped after FilesImportSheet's staged sheet): the pick
 *  error, the empty pick state, the loading line while the preview is on
 *  its way, then the review itself — the apply-to-all checkbox + the
 *  global three-choice pair, one card per picked file (name, size, status
 *  chip, the reason lines, the duplicate choice ON the row), the engine's
 *  limits and the two §213 edge hints at the bottom, and the Cancel /
 *  "Import N files" pair. */
export function FolderImportSheet({
  draft,
  dispatch,
  dark,
  readOnly,
  onPick,
  onDraftChange,
  onApplied,
  onClose,
}: FolderImportSheetProps) {
  const sc = useSc();
  const t = useStrings();
  const [picking, setPicking] = useState(false);
  const [applying, setApplying] = useState(false);
  /* The in-sheet error toast (FilesImportSheet's idiom): a refused apply
   * surfaces r["error"] verbatim while the choices stay for a retry.
   * Success rides App's own toast (importedToast is App's to word) — it
   * must outlive this modal's unmount. */
  const { toast, show, dismiss } = useToast();
  /* §89: the review list is a vertical scroller — the measured top-pin,
   * one rule (onLayout + the measured minHeight). */
  const top = useTopAlignedScroll();

  const rows = draft.preview?.rows ?? [];
  const duplicates = draft.preview?.duplicates ?? 0;
  /* N: the rows the engine will actually process (new + duplicates — the
   * desktop's own importable). */
  const importable = rows.filter((r) => r.status === "new" || r.status === "duplicate").length;
  /* The Import button stands disabled while the preview loads, when
   * nothing can be imported, and on a read-only vault (the engine refuses
   * the apply — a live button would be a lie). */
  const importLocked = draft.preview === null || importable === 0 || readOnly;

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
    if (applying || picking || draft.preview === null || importable === 0 || readOnly) {
      return;
    }
    setApplying(true);
    try {
      const r = dispatch("importFolderApply", {
        folderId: draft.folder.id,
        files: toFolderImportFiles(draft.files),
        resolution: folderImportResolutionOf(draft, rows),
      });
      if (r["ok"] === true) {
        const summary = parseFolderImportSummary(r);
        if (summary !== null) {
          onApplied(summary);
          return;
        }
      }
      /* A failed apply changed nothing (all or nothing) — the engine's
       * words in the toast, the choices stay for another try. */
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

  const setGlobalChoice = (choice: string) => onDraftChange({ ...draft, globalChoice: choice });
  const setRowChoice = (index: number, choice: string) =>
    onDraftChange({ ...draft, choices: { ...draft.choices, [index]: choice } });

  /* The choice a locked row shows (and the engine takes) under
   * apply-to-all: the global choice where the row offers it, else the
   * row's default — the engine's own folderImportVerb rule. */
  const effectiveChoice = (row: FolderImportRowUI): string =>
    row.choices.includes(draft.globalChoice) ? draft.globalChoice : row.default;

  const cancelLabel = t.strings.editor.cancel;

  /* The Cancel + Import pair the loading and review stages share. */
  const flowActions = (
    <View className="flex-row gap-2">
      <CancelButton onPress={close} label={cancelLabel} />
      <ImportFilesButton
        label={t.folderImport.importN(importable)}
        onPress={apply}
        disabled={importLocked}
      />
    </View>
  );

  /* ── the stages ─────────────────────────────────────────────────────────── */

  let body: React.ReactNode;
  let actions: React.ReactNode;

  if (draft.pickError !== null) {
    // The picker failed before any file existed — say so, done (the
    // FilesImportSheet pickError shape).
    body = <SheetText text={draft.pickError} />;
    actions = <CancelButton onPress={close} label={cancelLabel} />;
  } else if (draft.files.length === 0) {
    // The empty state: the explainer + the pick button (FilesImportSheet's
    // own empty state, folder-shaped).
    body = <SheetText text={t.folderImport.pickTitle(draft.folder.name)} />;
    actions = (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t.folderImport.pickButton}
        onPress={pick}
        className={sc("min-h-cta items-center justify-center self-stretch rounded-control border border-line bg-brand px-screen active:opacity-80 dark:border-line-night")}
      >
        <Text className={sc("text-button text-onBrand")}>{t.folderImport.pickButton}</Text>
      </Pressable>
    );
  } else if (draft.preview === null) {
    // The preview is on its way — the loading "…" line, no pick button;
    // the Import pair stays visible but locked (the desktop's own loading
    // footer shape).
    body = <Text className={sc("text-detail text-ink-muted dark:text-ink-muted-night")}>…</Text>;
    actions = flowActions;
  } else {
    // The review: the apply-to-all pair (only when there are duplicates),
    // one card per picked file, the nothing-left line when every row
    // refused, and the limits + the two §213 hints worded quietly at the
    // bottom.
    body = (
      <View className="gap-3">
        {duplicates > 0 ? (
          <>
            {/* The apply-to-all checkbox — the mobile idiom (the check
             * glyph in a bordered slot, the sort sheet's checkmark pattern)
             * with the forEvery label. */}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t.folderImport.forEvery}
              accessibilityState={{ checked: draft.applyAll }}
              onPress={() => onDraftChange({ ...draft, applyAll: !draft.applyAll })}
              className="min-h-touch flex-row items-center gap-3 active:opacity-80"
            >
              <View className={sc("h-glyph w-glyph items-center justify-center rounded-lg border border-line dark:border-line-night")}>
                {draft.applyAll ? (
                  <IcCheck
                    className="h-4 w-4 text-brand dark:text-brandNight"
                    accessibilityElementsHidden
                  />
                ) : null}
              </View>
              <Text className={sc("flex-1 text-detail text-ink dark:text-ink-night")}>
                {t.folderImport.forEvery}
              </Text>
            </Pressable>
            {draft.applyAll ? (
              /* The global choice: the THREE pills (a row that does not
               * offer the chosen one falls back to its own default — the
               * engine's rule, shown honestly on the locked rows). */
              <ChoiceButtons
                offered={["skip", "replace", "keepBoth"]}
                value={draft.globalChoice}
                onChange={setGlobalChoice}
              />
            ) : null}
          </>
        ) : null}
        {rows.map((row) => (
          <View
            key={row.index}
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
                {row.name}
              </Text>
              <Text className="text-tab text-ink-muted dark:text-ink-muted-night">
                {t.dataTools.bytes(row.size)}
              </Text>
              <StatusChip status={row.status} />
            </View>
            {row.status === "cantImport" ? (
              <Text className="text-tab text-ink-muted dark:text-ink-muted-night">
                {cantImportWord(t, row.reason)}
              </Text>
            ) : null}
            {row.status === "duplicate" ? (
              <Text className="text-tab text-ink-muted dark:text-ink-muted-night">
                {`${duplicateWord(t, row.reason)} — ${
                  row.twinIsPicked
                    ? t.folderImport.duplicatePicked(row.existingName)
                    : t.folderImport.duplicateOf(row.existingName)
                }`}
              </Text>
            ) : null}
            {row.status !== "cantImport" && row.entryName.trim() !== fileBaseName(row.name) ? (
              <Text
                numberOfLines={1}
                className="text-tab text-ink-muted dark:text-ink-muted-night"
              >
                {t.folderImport.entryAs(row.entryName)}
              </Text>
            ) : null}
            {row.status === "duplicate" ? (
              draft.applyAll ? (
                /* Locked to the global choice: the muted word of what the
                 * engine will actually take with this row. */
                <Text className={sc("self-end text-detail text-ink-muted dark:text-ink-muted-night")}>
                  {choiceWord(t, effectiveChoice(row))}
                </Text>
              ) : (
                <ChoiceButtons
                  offered={row.choices}
                  value={draft.choices[row.index] ?? row.default}
                  onChange={(choice) => setRowChoice(row.index, choice)}
                />
              )
            ) : null}
          </View>
        ))}
        {importable === 0 ? (
          <Text className={sc("text-detail text-ink-muted dark:text-ink-muted-night")}>
            {t.folderImport.nothingImportable}
          </Text>
        ) : null}
        {/* The engine's limits and the two recorded §213 edges, worded
         * once, quietly, at the bottom of the sheet. */}
        <Text className={sc("text-detail text-ink-muted dark:text-ink-muted-night")}>
          {t.folderImport.limitsNote}
        </Text>
        <Text className={sc("text-detail text-ink-muted dark:text-ink-muted-night")}>
          {`${t.folderImport.keepBothHint} ${t.folderImport.replaceHint}`}
        </Text>
      </View>
    );
    actions = flowActions;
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
              {t.folderImport.title(draft.folder.name)}
            </Text>
            {/* Many picked files list many rows — the body scrolls inside
             * the card while the title and the actions stay put. */}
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

/** The primary "Import N files" — disabled stands dimmed (the filled-CTA
 *  disabled recipe, DocumentEditorSheet's contrast-measured 0.7) while
 *  the preview loads, when nothing can be imported, or on a read-only
 *  vault; the label always says the honest N. */
function ImportFilesButton({
  label,
  onPress,
  disabled,
}: {
  label: string;
  onPress: () => void;
  disabled: boolean;
}) {
  const sc = useSc();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      onPress={onPress}
      disabled={disabled}
      className={sc(`min-h-cta flex-1 items-center justify-center rounded-control border border-line bg-brand px-screen active:opacity-80 dark:border-line-night ${
        disabled ? "opacity-70" : ""
      }`)}
    >
      <Text className={sc("text-button text-onBrand")}>{label}</Text>
    </Pressable>
  );
}

/** The row's status chip — New / Duplicate / Can't import on the repo's
 *  quiet chip (EntryDetail's MetaChip recipe). The desktop's three
 *  status-subtle surfaces (info/warning/danger) have no mobile slots, so
 *  all three statuses share the one quiet pill and the state lives in
 *  the word alone — honest, and no color is invented. */
function StatusChip({ status }: { status: string }) {
  const t = useStrings();
  const word =
    status === "new"
      ? t.folderImport.statusNew
      : status === "duplicate"
        ? t.folderImport.statusDuplicate
        : t.folderImport.statusCantImport;
  return (
    <View className="rounded-full border border-line bg-surface px-2.5 py-1 dark:border-line-night dark:bg-surface-night">
      <Text className="text-tab text-ink-muted dark:text-ink-muted-night">{word}</Text>
    </View>
  );
}

/** The segmented choice pills (FilesImportSheet's ChoicePair shape, the
 *  desktop's ChoiceButtons vocabulary — skip/replace/keepBoth), rendering
 *  exactly the choices the row (or the apply-to-all row) offers, the
 *  value preselected. §81: radio roles carry their own labels. */
function ChoiceButtons({
  offered,
  value,
  onChange,
}: {
  offered: readonly string[];
  value: string;
  onChange: (choice: string) => void;
}) {
  const sc = useSc();
  const t = useStrings();
  return (
    <View className="flex-row gap-1">
      {offered.map((choice) => {
        const active = value === choice;
        const label = choiceWord(t, choice);
        return (
          <Pressable
            key={choice}
            accessibilityRole="radio"
            accessibilityState={{ selected: active }}
            accessibilityLabel={label}
            onPress={() => onChange(choice)}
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
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/* ── the contract's codes, worded from the strings (the desktop's own
 *    helpers, mirrored) — an unknown code words nothing, never invented ── */

function cantImportWord(t: AppStrings, reason: string): string {
  switch (reason) {
    case "empty":
      return t.folderImport.reasonEmpty;
    case "notText":
      return t.folderImport.reasonNotText;
    case "tooManyFiles":
      return t.folderImport.reasonTooManyFiles;
    case "overSizeLimit":
      return t.folderImport.reasonOverSizeLimit;
    case "unsupported":
      return t.folderImport.reasonUnsupported;
    case "brokenHeader":
      return t.folderImport.reasonBrokenHeader;
    default:
      return "";
  }
}

function duplicateWord(t: AppStrings, reason: string): string {
  switch (reason) {
    case "identical":
      return t.folderImport.dupIdentical;
    case "differentText":
      return t.folderImport.dupDifferent;
    case "existingNotDocument":
      return t.folderImport.dupNotDocument;
    default:
      return "";
  }
}

function choiceWord(t: AppStrings, choice: string): string {
  switch (choice) {
    case "skip":
      return t.folderImport.choiceSkip;
    case "replace":
      return t.folderImport.choiceReplace;
    case "keepBoth":
      return t.folderImport.choiceKeepBoth;
    default:
      return "";
  }
}

/** The file's name minus its one extension — the engine's own BaseName
 *  rule (the last dot, and only when it is not the leading one), with
 *  the .txt path's trim. The "as <name>" line shows exactly when the
 *  entry's name differs from this. */
function fileBaseName(name: string): string {
  const dot = name.lastIndexOf(".");
  return (dot > 0 ? name.slice(0, dot) : name).trim();
}
