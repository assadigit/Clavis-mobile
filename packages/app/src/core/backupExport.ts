/**
 * The export half of D7 (§86, Build Session 10 — "Data tools" in Settings):
 * build the byte-exact desktop backup payload (ExportBackupString — the
 * same clavis-backup .json the desktop's ExportSave writes) and hand it to
 * the Android share sheet, where the owner can save it to Files, send it to
 * the computer, or park it anywhere SAF-registered apps accept files.
 *
 * This closes the round trip: a vault that GREW on the phone (the editor
 * suite) can go back to the desktop by the same plain-file path the import
 * came in on. The plaintext never touches the UI — ExportBackupString runs
 * inside the core over the open store (T3 stays intact: the payload goes
 * store → cache file → share sheet).
 *
 * The filename is the desktop's pattern (clavis-backup-YYYYMMDD-HHmm.json,
 * app_exports.go) so both ends' exports are indistinguishable on disk.
 */

import { ExportBackupString } from "@clavis/core";
import { File, Paths } from "expo-file-system/next";
import * as Sharing from "expo-sharing";
import type { VaultSession } from "./session";

export type ExportOutcome =
  | { readonly ok: true; /** The file the share sheet was handed. */ readonly fileName: string }
  | { readonly ok: false; readonly error: "build" | "write" | "share" };

/** Desktop pattern: clavis-backup-20060102-1504.json (local time, app_exports.go). */
function backupFileName(now: Date): string {
  const p = (n: number, width: number): string => String(n).padStart(width, "0");
  return `clavis-backup-${now.getFullYear()}${p(now.getMonth() + 1, 2)}${p(now.getDate(), 2)}-${p(now.getHours(), 2)}${p(now.getMinutes(), 2)}.json`;
}

/**
 * Builds and shares the backup. The cache directory is the only place the
 * app writes outside its sealed vault folder — the share sheet reads the
 * file from there (no storage permission: the URI is content-scoped).
 */
export async function exportAndShareBackup(session: VaultSession): Promise<ExportOutcome> {
  let body: string;
  try {
    body = ExportBackupString(session.store);
  } catch {
    return { ok: false, error: "build" };
  }

  const fileName = backupFileName(new Date());
  try {
    const file = new File(Paths.cache, fileName);
    file.write(body);
    if (!(await Sharing.isAvailableAsync())) {
      return { ok: false, error: "share" };
    }
    await Sharing.shareAsync(file.uri, {
      mimeType: "application/json",
      dialogTitle: fileName,
    });
    return { ok: true, fileName };
  } catch {
    return { ok: false, error: "share" };
  }
}
