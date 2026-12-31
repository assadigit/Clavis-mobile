/**
 * CLAVIS — batch import of .md/.txt files into a folder
 * (docs/specs/markdown-import-and-preview.md §4, session M1 — the mobile
 * port of the desktop's internal/store/folderimport.go, v1.55.0).
 *
 * One picked file becomes one entry in the chosen folder: a plain .md or
 * any .txt becomes a document entry (a group with mode "document", named
 * after the file without its extension); a .md with a valid Clavis header
 * becomes that item or group, filed in the chosen folder (the header's
 * category is ignored here). Text is stored exactly as read — only a UTF-8
 * BOM is removed; CRLF, blank lines and trailing newlines are kept.
 *
 * Safety: one pre-import backup, then ONE save for the whole batch — all
 * or nothing (a failed save leaves the in-memory vault untouched). A
 * read-only vault cannot import. File contents are never logged.
 *
 * THE CONTRACT (this file's exported shape) is fixed by the lead before the
 * engine body is written; the sub-agents fill the classify/apply walk
 * against it, and the tests are written from it and the spec — not from the
 * engine's body (the desktop §213 pattern).
 */

import type { Store } from "./store";

/* ── the limits (§4 rule 1) — the spec's own numbers, pinned by test ────── */

export const ImportFolderMaxFiles = 100;
/** 10 MB in total — UTF-8 BYTES, the same budget the desktop's Go len() counts. */
export const ImportFolderMaxBytes = 10 << 20;

/** One picked file: the name as picked and the decoded text. The engine
 *  never reads the filesystem. (FolderImportFile, folderimport.go:29.) */
export interface FolderImportFile {
  name: string;
  content: string;
}

/* ── row statuses of the review list (folderimport.go:34) ───────────────── */

export const FolderImportNew = "new";
export const FolderImportDuplicate = "duplicate";
export const FolderImportCantImport = "cantImport";

/* ── duplicate choices shown on a row (folderimport.go:41) ─────────────── */

export const FolderImportSkip = "skip";
export const FolderImportReplace = "replace";
export const FolderImportKeepBoth = "keepBoth";

/* ── what a file becomes (row and existing-entry kinds) ─────────────────── */

export const FolderImportKindDocument = "document";
export const FolderImportKindItem = "item";
export const FolderImportKindGroup = "group";

/* ── "Can't import" reasons — stable codes; the UI words them ───────────── */

export const FolderImportReasonEmpty = "empty"; // nothing after the BOM
export const FolderImportReasonNotText = "notText"; // contains NUL or U+FFFD
export const FolderImportReasonTooManyFiles = "tooManyFiles"; // past the 100-file cap
export const FolderImportReasonOverSizeLimit = "overSizeLimit"; // would push the batch past 10 MB
export const FolderImportReasonUnsupported = "unsupported"; // not a .md or .txt file
export const FolderImportReasonBrokenHeader = "brokenHeader"; // a Clavis header that does not parse

/* ── duplicate reasons — which row of the spec's table the pair is ──────── */

export const FolderImportDupIdentical = "identical"; // two documents, same text
export const FolderImportDupDifferent = "differentText"; // two documents, different text
/** Replace is not possible for this pair — the existing entry is not a
 *  document, or the incoming file is not one. */
export const FolderImportDupNotDocument = "existingNotDocument";

/** One line of the review list. (FolderImportRow, folderimport.go:76.) */
export interface FolderImportRow {
  index: number;
  /** The file name as picked. */
  name: string;
  /** Bytes as received — UTF-8 bytes, not UTF-16 code units. */
  size: number;
  /** new | duplicate | cantImport */
  status: string;
  /** cantImport / duplicate reason; "" otherwise. */
  reason: string;
  /** document | item | group ("" when can't import). */
  kind: string;
  /** The name the new entry would get. */
  entryName: string;
  /** document | item | group; "" when the row is new or can't import. */
  existingKind: string;
  existingName: string;
  /** The twin is an earlier picked file, not a live entry. */
  twinIsPicked: boolean;
  /** Offered on a duplicate row; else empty. */
  choices: string[];
  /** The default choice on a duplicate row; else "". */
  default: string;
}

/** The review list: one row per picked file, in picked order, plus the counts. */
export interface FolderImportPreview {
  rows: FolderImportRow[];
  new: number;
  duplicates: number;
  cantImport: number;
}

/** One per-row choice override (its index). */
export interface FolderImportChoice {
  index: number;
  choice: string;
}

/** The review sheet's answer: one choice for every duplicate (applyToAll),
 *  or per-row choices; a row without a choice takes its default. */
export interface FolderImportResolution {
  applyToAll: boolean;
  choice: string;
  perFile: FolderImportChoice[];
}

/** Counts what the apply did. */
export interface FolderImportSummary {
  added: number;
  replaced: number;
  skipped: number;
  cantImport: number;
}

/** The Go `(Preview, error)` pair of both verbs. */
export type FolderImportPreviewResult =
  | { readonly ok: true; readonly preview: FolderImportPreview }
  | { readonly ok: false; readonly error: string };
export type FolderImportApplyResult =
  | { readonly ok: true; readonly summary: FolderImportSummary }
  | { readonly ok: false; readonly error: string };

/** "folder not found" (no names, no file text). */
export const errFolderNotFound = "folder not found";

/**
 * ImportFolderPreview builds the review list for the files against the
 * folder as it is now. It changes nothing and works on a read-only vault.
 * An unknown folder is an error. (ImportFolderPreview, folderimport.go:129.)
 */
export function ImportFolderPreview(
  s: Store,
  folderID: string,
  files: FolderImportFile[],
): FolderImportPreviewResult {
  void s;
  void folderID;
  void files;
  return { ok: false, error: errFolderNotFound }; // STUB — sub-agent A fills
}

/**
 * ImportFolderApply imports the files into the folder per the resolution:
 * one pre-import backup, one save, all or nothing. A batch that changes
 * nothing (every row skipped or can't-import) takes no backup and no save.
 * An unknown folder, or a read-only vault, is an error and changes nothing.
 * (ImportFolderApply, folderimport.go:156.)
 */
export function ImportFolderApply(
  s: Store,
  folderID: string,
  files: FolderImportFile[],
  res: FolderImportResolution,
): FolderImportApplyResult {
  void s;
  void folderID;
  void files;
  void res;
  return { ok: false, error: errFolderNotFound }; // STUB — sub-agent A fills
}
