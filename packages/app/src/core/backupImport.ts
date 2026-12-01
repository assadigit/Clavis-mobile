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
import { importFlow } from "../strings";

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
    return { kind: "failed", error: importFlow.pickerFailed };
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
    return { kind: "failed", error: importFlow.readFailed };
  }
}
