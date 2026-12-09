/**
 * §84 regression suite — the SealedPersistPort over a FAITHFUL in-memory
 * model of expo-file-system/next (node-pure: the RN side of the app is
 * tested through mocks, exactly the D36 boundary discipline that keeps the
 * whole suite runnable by `test:core`).
 *
 * The v0.6.0 device report: importing a desktop backup died with
 * "cannot replace data file: Call to function 'FileSystemFile.moveSync' has
 * been rejected. → Caused by: Destination already exists". Root cause (the
 * mock models it on purpose): expo-file-system's move REWRITES THE MOVED
 * OBJECT'S URI to the destination (FileSystemPath.move: `uri = finalUri` —
 * the JS File IS the native shared object), and moveSync refuses to
 * overwrite an existing destination (CopyMoveStrategy.LocalFile
 * .prepareAsDestination). The park-and-swap's swap step reused the park's
 * `toFile` handle — already rewritten to the KEEP path — so every replace
 * rename (every data-file write after the first; the import's pre-import
 * save is the first one) moved the temp ONTO the parked keep and failed.
 *
 * The mock mirrors the native surface the port touches, no more: uri
 * mutation on move, the "Destination already exists" refusal, delete()
 * throwing on a missing file, recursive Directory.delete(), and list()
 * yielding entry names. Everything else (sealing, the store, backups) is
 * the REAL core code — these tests run the actual write path the device
 * runs, minus only the OS.
 */

import { beforeEach, describe, expect, it, vi } from "vitest";

/* ── the mock: expo-file-system/next, hazards included ─────────────────── */

const fs = vi.hoisted(() => {
  /** File path → bytes. Directories are implicit (a dir exists iff some
   *  file lives under it) — every observable the port reads matches. */
  const files = new Map<string, Uint8Array>();

  function joinUris(parts: ReadonlyArray<string | { readonly uri: string }>): string {
    let uri = "";
    for (const part of parts) {
      const segment = typeof part === "string" ? part : part.uri;
      uri =
        uri === ""
          ? segment.replace(/\/+$/, "")
          : `${uri.replace(/\/+$/, "")}/${segment.replace(/^\/+|\/+$/g, "")}`;
    }
    return uri;
  }

  class MockFile {
    uri: string;

    constructor(...parts: Array<string | MockFile | MockDirectory>) {
      this.uri = joinUris(parts);
    }

    get name(): string {
      return this.uri.slice(this.uri.lastIndexOf("/") + 1);
    }

    get exists(): boolean {
      return files.has(this.uri);
    }

    get parentDirectory(): MockDirectory {
      return new MockDirectory(this.uri.slice(0, this.uri.lastIndexOf("/")));
    }

    /** The §84 hazard, verbatim: the moved object's uri is REWRITTEN, and
     *  an existing destination without overwrite is refused. */
    moveSync(target: MockFile | MockDirectory, options?: { readonly overwrite?: boolean }): void {
      if (!(target instanceof MockFile)) {
        throw new Error("mock: File.moveSync(Directory) is not modeled (the port never uses it)");
      }
      if (target.exists && options?.overwrite !== true) {
        throw new Error(
          "Call to function 'FileSystemFile.moveSync' has been rejected.\n→ Caused by: Destination already exists",
        );
      }
      if (target.exists) {
        files.delete(target.uri); // CopyMoveStrategy: deleteRecursively before the rename
      }
      const bytes = files.get(this.uri);
      if (bytes === undefined) {
        throw new Error(
          "Call to function 'FileSystemFile.moveSync' has been rejected.\n→ Caused by: Source doesn't exist",
        );
      }
      files.delete(this.uri);
      files.set(target.uri, bytes);
      this.uri = target.uri; // FileSystemPath.move: `uri = finalUri`
    }

    delete(): void {
      if (!files.delete(this.uri)) {
        throw new Error(`Unable to delete: uri '${this.uri}' does not exist`);
      }
    }

    writeSync(content: Uint8Array): void {
      files.set(this.uri, content.slice());
    }

    bytesSync(): Uint8Array {
      const bytes = files.get(this.uri);
      if (bytes === undefined) {
        throw new Error(`no such file: ${this.uri}`);
      }
      return bytes.slice();
    }
  }

  class MockDirectory {
    uri: string;

    constructor(...parts: Array<string | MockFile | MockDirectory>) {
      this.uri = joinUris(parts);
    }

    get exists(): boolean {
      const prefix = `${this.uri}/`;
      for (const key of files.keys()) {
        if (key.startsWith(prefix)) {
          return true;
        }
      }
      return false;
    }

    create(): void {
      /* implicit directories — nothing to do */
    }

    /** Recursive, and it throws on a missing dir like the native one. */
    delete(): void {
      const prefix = `${this.uri}/`;
      let removed = 0;
      for (const key of [...files.keys()]) {
        if (key.startsWith(prefix)) {
          files.delete(key);
          removed++;
        }
      }
      if (removed === 0) {
        throw new Error(`Unable to delete: uri '${this.uri}/' does not exist`);
      }
    }

    list(): Array<{ readonly name: string }> {
      const prefix = `${this.uri}/`;
      const names = new Set<string>();
      for (const key of files.keys()) {
        if (!key.startsWith(prefix)) {
          continue;
        }
        const rest = key.slice(prefix.length);
        const slash = rest.indexOf("/");
        names.add(slash === -1 ? rest : rest.slice(0, slash));
      }
      return [...names].sort().map((name) => ({ name }));
    }
  }

  return { files, MockFile, MockDirectory };
});

vi.mock("expo-file-system/next", () => ({
  File: fs.MockFile,
  Directory: fs.MockDirectory,
  Paths: { document: "file:///document" },
}));

/* ── the real code under test ──────────────────────────────────────────── */

import {
  ENVELOPE_KEY_BYTES,
  ExportBackupString,
  ImportBackup,
  New,
} from "@clavis/core";
import { createMemPort } from "./memPort";
import {
  createSealedPersistPort,
  LOGICAL_ROOT,
  VAULT_DATA_PATH,
} from "./persistPort";

/* ── helpers ───────────────────────────────────────────────────────────── */

const DOC = "file:///document";
const ENVELOPE = `${DOC}/vault/clavis-mobile-envelope`;
const KEEP = `${ENVELOPE}.rename-keep`;

const encoder = new TextEncoder();
const decoder = new TextDecoder();
const enc = (s: string): Uint8Array => encoder.encode(s);
const dec = (b: Uint8Array): string => decoder.decode(b);

/** Fresh 32-byte key instances with a fixed value (distinct objects, so a
 *  port's dispose() — which zeroes ITS array — cannot poison the others). */
function testKey(): Uint8Array {
  const key = new Uint8Array(ENVELOPE_KEY_BYTES);
  for (let i = 0; i < key.length; i++) {
    key[i] = i + 1;
  }
  return key;
}

function keepFiles(): string[] {
  return [...fs.files.keys()].filter((k) => k.endsWith(".rename-keep"));
}

/** One atomic write of the data file, exactly the store's sequence. */
function writeDataFile(port: ReturnType<typeof createSealedPersistPort>, text: string): void {
  const tmp = port.tmpPath(VAULT_DATA_PATH);
  port.write(tmp, enc(text));
  port.rename(tmp, VAULT_DATA_PATH);
}

/* ── the suite ─────────────────────────────────────────────────────────── */

describe("SealedPersistPort — §84 the moveSync uri mutation", () => {
  beforeEach(() => {
    fs.files.clear();
  });

  it("replaces an existing data file (the v0.6.0 import failure)", () => {
    const port = createSealedPersistPort({ key: testKey(), appVersion: "0.7.0-test" });
    writeDataFile(port, "one"); // first write — the plain-rename path
    expect(() => writeDataFile(port, "two")).not.toThrow(); // ← the §84 crasher
    expect(dec(port.read(VAULT_DATA_PATH))).toBe("two");
    expect(keepFiles()).toEqual([]);
  });

  it("the import flow end-to-end: starter write → ImportBackup(replace) → reopen", () => {
    // A "desktop export": a vault built over the in-memory port (the §79
    // probe), one item added, exported with the core's own marshal.
    const probe = New(LOGICAL_ROOT, "0.7.0-test", createMemPort());
    expect(probe.ok).toBe(true);
    if (!probe.ok) {
      return;
    }
    const created = probe.store.CreateItem({ name: "GitHub token", key: "GITHUB_TOKEN", value: "<value>" });
    expect(created.ok).toBe(true);
    const backupText = ExportBackupString(probe.store);

    // The commit phase of session.importFromBackup: re-key + starter vault
    // (the FIRST data-file write) + ImportBackup(replace) — whose
    // pre-import save and replace write are the SECOND and THIRD writes.
    const port = createSealedPersistPort({ key: testKey(), appVersion: "0.7.0-test" });
    const opened = New(LOGICAL_ROOT, "0.7.0-test", port);
    expect(opened.ok).toBe(true);
    if (!opened.ok) {
      return;
    }
    const applied = ImportBackup(opened.store, "replace", backupText);
    expect(applied.ok).toBe(true); // ← the v0.6.0 device report died here
    if (applied.ok) {
      expect(applied.summary.added).toBe(1); // the backup's items + groups
    }

    // The next process reopens the sealed envelope and sees the imported world.
    const reopened = New(LOGICAL_ROOT, "0.7.0-test", createSealedPersistPort({ key: testKey(), appVersion: "0.7.0-test" }));
    expect(reopened.ok).toBe(true);
    if (reopened.ok) {
      expect(reopened.store.data.items.some((it) => it.name === "GitHub token")).toBe(true);
    }
    expect(keepFiles()).toEqual([]);
  });

  it("recovery: parked-without-dest restores the pre-image on the next port's first operation", () => {
    // Seed a crash between park and swap: the envelope is gone, the keep
    // holds the pre-image.
    const port = createSealedPersistPort({ key: testKey(), appVersion: "t" });
    writeDataFile(port, "pre-image");
    fs.files.set(KEEP, fs.files.get(ENVELOPE)!);
    fs.files.delete(ENVELOPE);

    const next = createSealedPersistPort({ key: testKey(), appVersion: "t" });
    expect(dec(next.read(VAULT_DATA_PATH))).toBe("pre-image"); // read ⇒ ensureReady ⇒ recovery
    expect(keepFiles()).toEqual([]);
  });

  it("recovery: parked-with-dest drops the stale keep", () => {
    const port = createSealedPersistPort({ key: testKey(), appVersion: "t" });
    writeDataFile(port, "committed");
    fs.files.set(KEEP, enc("stale")); // the swap committed; the keep survived

    const next = createSealedPersistPort({ key: testKey(), appVersion: "t" });
    expect(dec(next.read(VAULT_DATA_PATH))).toBe("committed");
    expect(keepFiles()).toEqual([]);
  });

  it("the park is idempotent within one port instance (a stale keep after recovery ran)", () => {
    const port = createSealedPersistPort({ key: testKey(), appVersion: "t" });
    writeDataFile(port, "one"); // first op ran ensureReady (nothing to recover)

    // A replace that died between the swap and the keep-drop — AFTER this
    // port's one-shot recovery pass. The next replace must not trip over it.
    fs.files.set(KEEP, enc("stale"));
    expect(() => writeDataFile(port, "two")).not.toThrow();
    expect(dec(port.read(VAULT_DATA_PATH))).toBe("two");
    expect(keepFiles()).toEqual([]);
  });

  it("rollback: a failed swap restores the pre-image and leaves no keep", () => {
    const port = createSealedPersistPort({ key: testKey(), appVersion: "t" });
    writeDataFile(port, "one");

    // rename from a missing source: the park runs, the swap fails, the
    // rollback must put the pre-image back before the throw.
    expect(() => port.rename(`${VAULT_DATA_PATH}.tmp-nonexistent`, VAULT_DATA_PATH)).toThrow();
    expect(dec(port.read(VAULT_DATA_PATH))).toBe("one");
    expect(keepFiles()).toEqual([]);
  });
});
