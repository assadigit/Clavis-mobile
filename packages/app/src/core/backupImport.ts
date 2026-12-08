/**
 * The backup picker (§79 — the first-run/key-loss "Import from Backup"
 * exit). expo-document-picker launches the OS file picker (SAF on Android:
 * no storage permission needed — the D9 no-permission guarantee holds), and
 * the picked file is read through expo-file-system's LEGACY reader, the one
 * API that accepts Android's `content://` URIs.
 *
 * The picked bytes are NOT trusted here: `importFromBackup` validates the
 * text with the core's `ImportBackupPreview` (a full clavis-backup JSON or
 * a clavis-fragment, desktop v1.16.0's formats) before anything on disk
 * changes. This module only picks and reads.
 */

import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system/legacy";
import { appStringsFor } from "../strings";
import { mirrorLocale } from "./locale";

export type BackupPickResult =
  | { readonly kind: "cancelled" }
  | { readonly kind: "ok"; readonly name: string; readonly text: string }
  | { readonly kind: "failed"; readonly error: string };

/**
 * Opens the system file picker and reads the chosen file as UTF-8 text.
 * The filter accepts every MIME type on purpose: file managers report
 * desktop `.json` backups with varying (or no) MIME types — content
 * validation is the core's job, not the picker's.
 */
export async function pickAndReadBackup(): Promise<BackupPickResult> {
  let picked: DocumentPicker.DocumentPickerResult;
  try {
    picked = await DocumentPicker.getDocumentAsync({
      type: "*/*",
      multiple: false,
      copyToCacheDirectory: false,
    });
  } catch {
    /* §120: a pure module — the failures resolve through the current-locale
     *  mirror (the desktop's i18n-core shape), never the hook. */
    return { kind: "failed", error: appStringsFor(mirrorLocale()).importFlow.pickerFailed };
  }
  if (picked.canceled) {
    return { kind: "cancelled" };
  }
  const asset = picked.assets[0];
  if (asset === undefined) {
    return { kind: "cancelled" };
  }
  try {
    const text = await FileSystem.readAsStringAsync(asset.uri, {
      encoding: FileSystem.EncodingType.UTF8,
    });
    return { kind: "ok", name: asset.name ?? "backup.json", text };
  } catch {
    return { kind: "failed", error: appStringsFor(mirrorLocale()).importFlow.readFailed };
  }
}

/* ── §113: the in-Settings import flow's node-pure half ─────────────────── */

/**
 * A picked backup awaiting the owner's Replace/Merge answer. The draft
 * lives at App level (§83's lesson: the picker backgrounds the app and the
 * screens unmount — screen-local state would drop the very file the owner
 * just picked); the ImportSheet renders it as a shell-owned modal.
 * `pickError` carries a picker/read failure (the sheet shows it instead of
 * a preview — the pick DID produce something to say).
 */
export interface ImportDraft {
  readonly fileName: string;
  readonly text: string;
  readonly pickError: string | null;
  /** §113: the applied import's summary — non-null once the owner answered
   *  Replace/Merge and the core applied it (the sheet's Done stage). Held
   *  in the draft so a background cycle (the sheet remounts, its local
   *  state resets) can never resurrect the choice buttons over an already
   *  applied import. */
  readonly appliedSummary: ImportSummary | null;
}

/**
 * What `importBackupPreview` told us, read out of the dispatch envelope.
 * Node-pure (testable beside the source): the sheet never re-parses the
 * wire shape inline.
 */
export interface ImportPreview {
  readonly valid: boolean;
  /** The core's pinned error, verbatim (§8.1/D38) — "" when valid. */
  readonly error: string;
  readonly items: number;
  readonly groups: number;
  readonly categories: number;
  /** A clavis-fragment's scope (merge-only — it is not a vault), or null. */
  readonly fragment: { readonly type: string; readonly name: string } | null;
}

/** Reads the `importBackupPreview` dispatch result into the shape above. */
export function parseImportPreview(r: Record<string, unknown>): ImportPreview {
  const preview = r["preview"];
  if (typeof preview !== "object" || preview === null || Array.isArray(preview)) {
    return {
      valid: false,
      error: "Not a valid Clavis backup file.",
      items: 0,
      groups: 0,
      categories: 0,
      fragment: null,
    };
  }
  const p = preview as Record<string, unknown>;
  const num = (v: unknown): number => (typeof v === "number" && Number.isFinite(v) ? v : 0);
  const inc: Record<string, unknown> =
    typeof p["incoming"] === "object" && p["incoming"] !== null && !Array.isArray(p["incoming"])
      ? (p["incoming"] as Record<string, unknown>)
      : {};
  const frag = p["fragment"];
  const fragment =
    typeof frag === "object" && frag !== null && !Array.isArray(frag)
      ? (() => {
          const f = frag as Record<string, unknown>;
          return typeof f["type"] === "string" && typeof f["name"] === "string"
            ? { type: f["type"], name: f["name"] }
            : null;
        })()
      : null;
  return {
    valid: p["valid"] === true,
    error: typeof p["error"] === "string" ? p["error"] : "",
    items: num(inc["items"]),
    groups: num(inc["groups"]),
    categories: num(inc["categories"]),
    fragment,
  };
}

/** The Added/updated/skipped triple the import summary shows. */
export interface ImportSummary {
  readonly added: number;
  readonly updated: number;
  readonly skipped: number;
}

/** Reads the `importBackup` dispatch result's summary; null when absent. */
export function parseImportSummary(r: Record<string, unknown>): ImportSummary | null {
  const s = r["summary"];
  if (typeof s !== "object" || s === null || Array.isArray(s)) {
    return null;
  }
  const m = s as Record<string, unknown>;
  const num = (v: unknown): number => (typeof v === "number" && Number.isFinite(v) ? v : 0);
  return { added: num(m["added"]), updated: num(m["updated"]), skipped: num(m["skipped"]) };
}
