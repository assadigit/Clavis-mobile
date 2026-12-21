/**
 * harness/src/memory-port.ts — the in-browser PersistPort (dev-only).
 *
 * The store's whole persistence surface (write/read/rename/remove/
 * listBackups/tmpPath) rides this Map of path → bytes: the FAKE vault JSON is
 * seeded under <dir>/clavis-data.json BEFORE New(), so the store's load path
 * reads it exactly as it would a persisted vault. Nothing touches a real
 * filesystem; no real vault or secret is ever near this module.
 *
 * { empty: true } skips the seed entirely — New() then lands on the fresh
 * file branch and writes the StarterVault itself, which since §137 is the
 * CLEAN SLATE (zero categories/items/groups): the M1 capture fixture.
 */
import type { PersistPort } from "../../packages/core/src/store/store";
import { fakeVaultData } from "./fake-vault";

const enc = new TextEncoder();

export function memoryPersistPort(dir: string, options?: { readonly empty?: boolean }): PersistPort {
  const files = new Map<string, Uint8Array>();
  const dataFile = `${dir}/clavis-data.json`;
  if (options?.empty !== true) {
    files.set(dataFile, enc.encode(JSON.stringify(fakeVaultData(), null, 2)));
  }
  let seq = 0;

  const basenamesUnder = (parent: string): string[] => {
    const prefix = `${parent}/`;
    return [...files.keys()]
      .filter((k) => k.startsWith(prefix))
      .map((k) => k.slice(prefix.length))
      .sort((a, b) => a.localeCompare(b));
  };

  return {
    write(path: string, bytes: Uint8Array): void {
      files.set(path, bytes.slice());
    },
    read(path: string): Uint8Array {
      const f = files.get(path);
      if (f === undefined) {
        throw new Error(`ENOENT: ${path}`);
      }
      return f.slice();
    },
    rename(from: string, to: string): void {
      const f = files.get(from);
      if (f === undefined) {
        throw new Error(`ENOENT: ${from}`);
      }
      files.delete(from);
      files.set(to, f);
    },
    remove(path: string): void {
      files.delete(path);
    },
    listBackups(listDir: string): string[] {
      return basenamesUnder(listDir);
    },
    tmpPath(base: string): string {
      seq += 1;
      return `${base}.tmp-harness-${seq}`;
    },
  };
}
