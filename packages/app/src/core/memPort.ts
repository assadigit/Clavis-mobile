/**
 * In-memory PersistPort — the validation seam for first-run imports (§79).
 *
 * `ImportBackupPreview` takes a Store, and a Store comes from `New` over a
 * port. New() over THIS port builds one without touching the app sandbox —
 * which is the point: an invalid backup pick on the key-loss screen must
 * leave the old (encrypted, unopenable) vault byte-identical on disk; the
 * user keeps both exits ("Import a backup" again, "Start a new vault").
 *
 * The same shape as the core tests' `nodePersistPort` (store/test-utils.ts),
 * minus node:fs — RN cannot import it, so the app carries its own twin.
 * Writes copy the bytes (real files do not alias the caller's buffer).
 */

import type { PersistPort } from "@clavis/core";

export function createMemPort(): PersistPort {
  const files = new Map<string, Uint8Array>();
  let seq = 0;

  const missing = (path: string): Error => new Error(`memPort: no such file: ${path}`);

  return {
    write(path: string, bytes: Uint8Array): void {
      files.set(path, bytes.slice());
    },

    read(path: string): Uint8Array {
      const bytes = files.get(path);
      if (bytes === undefined) {
        throw missing(path);
      }
      return bytes;
    },

    rename(from: string, to: string): void {
      const bytes = files.get(from);
      if (bytes === undefined) {
        throw missing(from);
      }
      files.delete(from);
      files.set(to, bytes);
    },

    remove(path: string): void {
      files.delete(path);
    },

    listBackups(dir: string): string[] {
      const prefix = `${dir}/`;
      const names: string[] = [];
      for (const key of files.keys()) {
        if (key.startsWith(prefix)) {
          names.push(key.slice(prefix.length));
        }
      }
      names.sort();
      return names;
    },

    tmpPath(base: string): string {
      seq++;
      return `${base}.tmp-mem-${seq}`;
    },
  };
}
