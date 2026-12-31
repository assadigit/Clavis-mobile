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
 */

import { createContext, useContext } from "react";
import { View } from "react-native";
import type { DispatchFn } from "./EntryDetail";
import { type PickedFile, toWireFiles } from "./FilesImportSheet";
import { AppText as Text } from "./AppText";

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

/** The review sheet — a pure function of the draft. (STUB: sub-agent D
 *  fills the render; sub-agent E wires the callers against exactly these
 *  props — the shape is the contract, do not change it without telling the
 *  lead.) */
export function FolderImportSheet(_props: FolderImportSheetProps) {
  return (
    <View>
      <Text>folder import</Text>
    </View>
  );
}
