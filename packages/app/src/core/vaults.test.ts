/**
 * The vault registry's node-pure suite (the §124 multi-vault round) — the
 * desktop's internal/vaults tests' mirror shape, run against a FAITHFUL
 * in-memory model of expo-file-system/next (the same D36 boundary
 * discipline as persistPort.test.ts: the RN side is tested through mocks,
 * keeping the suite runnable by `test:core`).
 *
 * The mock carries the §84 hazards verbatim (the moved object's uri is
 * rewritten; moveSync refuses an existing destination without overwrite;
 * delete() throws on a missing target) so the migration's rollback runs
 * against the same failure surface the device would show. expo-secure-store
 * (the active pointer) and @clavis/core (the NewUUID seam) are mocked with
 * deterministic counters — the ids under test are knowable, so a
 * mid-migration failure can be staged by pre-creating the destination file.
 */

import { beforeEach, describe, expect, it, vi } from "vitest";

/* ── the mocks ───────────────────────────────────────────────────── */

const fs = vi.hoisted(() => {
  /** File path → bytes. Directories are implicit (a dir exists iff some
   *  file lives under it). */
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
        throw new Error("mock: File.moveSync(Directory) is not modeled");
      }
      if (target.exists && options?.overwrite !== true) {
        throw new Error(
          "Call to function 'FileSystemFile.moveSync' has been rejected.\n→ Caused by: Destination already exists",
        );
      }
      if (target.exists) {
        files.delete(target.uri);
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

    /** Recursive; throws on a missing dir like the native one. */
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

const store = vi.hoisted(() => {
  const items = new Map<string, string>();
  return {
    items,
    getItemAsync: vi.fn(async (key: string) => items.get(key) ?? null),
    setItemAsync: vi.fn(async (key: string, value: string) => void items.set(key, value)),
    deleteItemAsync: vi.fn(async (key: string) => void items.delete(key)),
  };
});

vi.mock("expo-secure-store", () => store);

const ids = vi.hoisted(() => ({ counter: 0 }));
vi.mock("@clavis/core", () => ({
  NewUUID: (): string => {
    ids.counter += 1;
    return `uuid-${String(ids.counter).padStart(2, "0")}`;
  },
}));

/* ── the real code under test ──────────────────────────────────── */

import {
  activeVaultId,
  createVaultEntry,
  deleteVaultEntry,
  ensureVaultLayout,
  envelopeExistsFor,
  listVaults,
  parseRegistry,
  readRegistry,
  removeVaultEntry,
  renameVaultEntry,
  resolveActiveVaultId,
  stampOpenedVault,
  writeRegistry,
  DEFAULT_VAULT_NAME,
  type VaultEntry,
} from "./vaults";

/* ── helpers ───────────────────────────────────────────────────── */

const DOC = "file:///document";
const LEGACY = `${DOC}/vault`;
const ENVELOPE = `${LEGACY}/clavis-mobile-envelope`;
const REGISTRY = `${DOC}/vaults.json`;
const ACTIVE_ITEM = "clavis.mobile.vault";

const encoder = new TextEncoder();
const decoder = new TextDecoder();
const enc = (s: string): Uint8Array => encoder.encode(s);
const dec = (b: Uint8Array): string => decoder.decode(b);

/** Writes the registry file directly (bypassing the module — for seeding). */
function seedRegistry(text: string): void {
  fs.files.set(REGISTRY, enc(text));
}

function entry(partial: Partial<VaultEntry> & { id: string }): VaultEntry {
  return {
    name: `vault ${partial.id}`,
    createdAt: "2026-12-01T10:00:00.000Z",
    lastOpenedAt: "2026-12-01T10:00:00.000Z",
    ...partial,
  };
}

/** Places a sealed-envelope-shaped file inside vaults/<id>/. */
function seedVaultFolder(id: string, extraFiles: string[] = []): void {
  fs.files.set(`${DOC}/vaults/${id}/clavis-mobile-envelope`, enc(`envelope-of-${id}`));
  for (const name of extraFiles) {
    fs.files.set(`${DOC}/vaults/${id}/${name}`, enc(`${name}-of-${id}`));
  }
}

/** Seeds the legacy single-vault family. */
function seedLegacyFamily(withDeletions = true, withBackups = true): void {
  fs.files.set(ENVELOPE, enc("legacy-envelope-bytes"));
  if (withDeletions) {
    fs.files.set(`${LEGACY}/deletions.json`, enc("legacy-deletions"));
  }
  if (withBackups) {
    fs.files.set(`${LEGACY}/backups/clavis-data-20261201-090000.json`, enc("old-backup"));
    fs.files.set(`${LEGACY}/backups/index.json`, enc("old-index"));
  }
}

const reset = (): void => {
  fs.files.clear();
  store.items.clear();
  ids.counter = 0;
  vi.clearAllMocks();
};

beforeEach(() => {
  reset();
});

/* ── parseRegistry ─────────────────────────────────────────────── */

describe("vaults — parseRegistry (the defensive parse)", () => {
  it("parses a valid registry and round-trips the reserved path field", () => {
    const text = JSON.stringify([
      { id: "a", name: "Main", createdAt: "2026-12-01T10:00:00.000Z", lastOpenedAt: "2026-12-02T10:00:00.000Z" },
      { id: "b", name: "Notes", createdAt: "2026-12-01T11:00:00.000Z", lastOpenedAt: "", path: "C:\\somewhere" },
    ]);
    const outcome = parseRegistry(text);
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) {
      return;
    }
    expect(outcome.entries).toHaveLength(2);
    expect(outcome.entries[1]!.path).toBe("C:\\somewhere");
    expect(outcome.entries[1]!.lastOpenedAt).toBe("");
  });

  it("an empty path round-trips as absent (Go's omitempty)", () => {
    const outcome = parseRegistry(JSON.stringify([{ id: "a", name: "Main", createdAt: "", lastOpenedAt: "", path: "" }]));
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) {
      return;
    }
    expect(outcome.entries[0]!.path).toBeUndefined();
  });

  it("an empty array is a valid empty registry", () => {
    const outcome = parseRegistry("[]");
    expect(outcome).toEqual({ ok: true, entries: [] });
  });

  it("rejects broken JSON, non-arrays, and non-object entries", () => {
    expect(parseRegistry("{").ok).toBe(false);
    expect(parseRegistry('{"a":1}').ok).toBe(false);
    expect(parseRegistry("[1]").ok).toBe(false);
    expect(parseRegistry('["x"]').ok).toBe(false);
  });

  it("rejects duplicate ids and blank ids/names", () => {
    const dup = JSON.stringify([
      { id: "a", name: "A", createdAt: "", lastOpenedAt: "" },
      { id: "a", name: "B", createdAt: "", lastOpenedAt: "" },
    ]);
    expect(parseRegistry(dup).ok).toBe(false);
    expect(parseRegistry(JSON.stringify([{ id: "", name: "A", createdAt: "", lastOpenedAt: "" }])).ok).toBe(false);
    expect(parseRegistry(JSON.stringify([{ id: "a", name: "  ", createdAt: "", lastOpenedAt: "" }])).ok).toBe(false);
  });

  it("rejects invalid timestamps (shape and calendar sanity)", () => {
    expect(parseRegistry(JSON.stringify([{ id: "a", name: "A", createdAt: "not-a-date", lastOpenedAt: "" }])).ok).toBe(false);
    expect(parseRegistry(JSON.stringify([{ id: "a", name: "A", createdAt: "", lastOpenedAt: "2026-13-45T99:00:00Z" }])).ok).toBe(false);
  });
});

/* ── active resolution ─────────────────────────────────────────── */

describe("vaults — active resolution (the Obsidian rule)", () => {
  it("the newest lastOpenedAt wins; ties fall back to the newest createdAt", () => {
    const entries = [
      entry({ id: "a", lastOpenedAt: "2026-12-02T10:00:00.000Z" }),
      entry({ id: "b", lastOpenedAt: "2026-12-03T10:00:00.000Z" }),
      entry({ id: "c", lastOpenedAt: "2026-12-01T10:00:00.000Z" }),
    ];
    expect(activeVaultId(entries)).toBe("b");
    const tied = [
      entry({ id: "a", lastOpenedAt: "2026-12-02T10:00:00.000Z", createdAt: "2026-12-01T09:00:00.000Z" }),
      entry({ id: "b", lastOpenedAt: "2026-12-02T10:00:00.000Z", createdAt: "2026-12-01T08:00:00.000Z" }),
    ];
    expect(activeVaultId(tied)).toBe("a");
  });

  it("an empty lastOpenedAt can never win (the desktop rule); ties among the never-opened fall to createdAt", () => {
    // The desktop's parity rule (vaults.go): entries with an empty
    // LastOpenedAt keep a zero time — they can never win the newest-opened
    // resolution (the write paths always stamp it).
    const stampedVsEmpty = [
      entry({ id: "a", createdAt: "2026-12-01T10:00:00.000Z", lastOpenedAt: "2026-12-01T10:00:00.000Z" }),
      entry({ id: "b", createdAt: "2026-12-05T10:00:00.000Z", lastOpenedAt: "" }),
    ];
    expect(activeVaultId(stampedVsEmpty)).toBe("a");
    const bothEmpty = [
      entry({ id: "a", createdAt: "2026-12-01T10:00:00.000Z", lastOpenedAt: "" }),
      entry({ id: "b", createdAt: "2026-12-05T10:00:00.000Z", lastOpenedAt: "" }),
    ];
    expect(activeVaultId(bothEmpty)).toBe("b"); // the newer creation wins
  });

  it("an empty registry resolves to null", () => {
    expect(activeVaultId([])).toBeNull();
  });

  it("the pointer names the active vault when its entry exists; ignored otherwise", () => {
    const entries = [
      entry({ id: "a", lastOpenedAt: "2026-12-03T10:00:00.000Z" }),
      entry({ id: "b", lastOpenedAt: "2026-12-02T10:00:00.000Z" }),
    ];
    expect(resolveActiveVaultId(entries, "b")).toBe("b");
    expect(resolveActiveVaultId(entries, "gone")).toBe("a");
    expect(resolveActiveVaultId(entries, null)).toBe("a");
    expect(resolveActiveVaultId([], "a")).toBeNull();
  });
});

/* ── the registry file + the heal ─────────────────────────────── */

describe("vaults — the registry file", () => {
  it("a missing file reads as an empty registry", () => {
    expect(readRegistry()).toEqual({ ok: true, entries: [] });
  });

  it("writeRegistry → readRegistry round-trips (the house shape: 2-space + newline)", () => {
    const entries = [entry({ id: "a", name: "Main" })];
    writeRegistry(entries);
    expect(fs.files.get(REGISTRY)).toBeDefined();
    expect(dec(fs.files.get(REGISTRY)!)).toBe(`${JSON.stringify(entries, null, 2)}\n`);
    const read = readRegistry();
    expect(read.ok).toBe(true);
    if (read.ok) {
      expect(read.entries).toEqual(entries);
    }
  });

  it("listVaults heals a corrupt registry by scan — folders are never deleted", () => {
    seedVaultFolder("a");
    seedVaultFolder("b");
    seedRegistry("{corrupt");
    const healed = listVaults();
    expect(healed.map((e) => e.id).sort()).toEqual(["a", "b"]);
    expect(healed[0]!.name).toBe("a"); // the id fallback, renamable
    // The healed registry is written back.
    const read = readRegistry();
    expect(read.ok).toBe(true);
  });
});

/* ── scanRebuild (through the heal) ────────────────────────────── */

describe("vaults — the scan rebuild", () => {
  it("a folder without an envelope is not a vault — left alone", () => {
    fs.files.set(`${DOC}/vaults/empty-folder/notes.txt`, enc("junk"));
    expect(listVaults()).toEqual([]);
    // The folder is untouched.
    expect(fs.files.has(`${DOC}/vaults/empty-folder/notes.txt`)).toBe(true);
  });
});

/* ── the verbs ─────────────────────────────────────────────────── */

describe("vaults — the registry verbs", () => {
  it("createVaultEntry appends the entry and creates the folder; blank names refused", () => {
    seedVaultFolder("a");
    seedRegistry(JSON.stringify([entry({ id: "a", name: "Main" })]));
    const created = createVaultEntry("  Credentials  ");
    expect("error" in created).toBe(false);
    if ("error" in created) {
      return;
    }
    expect(created.name).toBe("Credentials"); // trimmed
    expect(envelopeExistsFor(created.id)).toBe(false); // folder exists (created), envelope not yet
    expect(fs.files.has(`${DOC}/vaults/${created.id}/`)).toBe(false); // implicit dirs: no file yet
    const after = listVaults();
    expect(after.map((e) => e.name)).toEqual(["Main", "Credentials"]);
    expect(createVaultEntry("   ")).toEqual({ error: "empty-name" });
    expect(createVaultEntry("")).toEqual({ error: "empty-name" });
  });

  it("renameVaultEntry edits the registry only — no file moves", () => {
    seedVaultFolder("a");
    seedRegistry(JSON.stringify([entry({ id: "a", name: "Main" })]));
    expect(renameVaultEntry("a", "Vaulty").ok).toBe(true);
    expect(listVaults()[0]!.name).toBe("Vaulty");
    expect(renameVaultEntry("missing", "X")).toEqual({ ok: false, error: "not-found" });
    expect(renameVaultEntry("a", "  ")).toEqual({ ok: false, error: "empty-name" });
  });

  it("removeVaultEntry: the active vault and the last vault are refused; removal keeps the files", () => {
    seedVaultFolder("a");
    seedVaultFolder("b");
    const entries = [entry({ id: "a", name: "Main" }), entry({ id: "b", name: "Notes" })];
    seedRegistry(JSON.stringify(entries));
    expect(removeVaultEntry("a", "a")).toEqual({ ok: false, error: "active" });
    // Not-found answers from the healthy 2-entry registry.
    expect(removeVaultEntry("ghost", "a")).toEqual({ ok: false, error: "not-found" });
    expect(removeVaultEntry("b", "a")).toEqual({ ok: true });
    expect(listVaults().map((e) => e.id)).toEqual(["a"]);
    // The files stay on disk (the Obsidian wording).
    expect(fs.files.has(`${DOC}/vaults/b/clavis-mobile-envelope`)).toBe(true);
    // The active check runs first, the last-vault check second (the
    // desktop's order — a ghost id on a 1-entry registry answers "last").
    expect(removeVaultEntry("a", "a")).toEqual({ ok: false, error: "active" });
    expect(removeVaultEntry("a", "ghost-active")).toEqual({ ok: false, error: "last" });
  });

  it("§139 A7 deleteVaultEntry: the registry entry AND the whole folder go; the same two refusals, same order", () => {
    seedVaultFolder("a");
    seedVaultFolder("b", ["deletions.json", "backups/clavis-data-20261201-090000.json"]);
    const entries = [entry({ id: "a", name: "Main" }), entry({ id: "b", name: "Notes" })];
    seedRegistry(JSON.stringify(entries));
    // The ACTIVE vault refuses (one cannot delete the vault one is
    // standing in — the switch-away sentence).
    expect(deleteVaultEntry("a", "a")).toEqual({ ok: false, error: "active" });
    // Not-found from the healthy registry (the checks run before the act).
    expect(deleteVaultEntry("ghost", "a")).toEqual({ ok: false, error: "not-found" });
    // A good delete: the registry entry goes…
    expect(deleteVaultEntry("b", "a")).toEqual({ ok: true });
    expect(listVaults().map((e) => e.id)).toEqual(["a"]);
    // …AND the whole folder goes — the envelope, deletions, the backups
    // family — unrecoverable (the permanence the confirm names).
    expect(fs.files.has(`${DOC}/vaults/b/clavis-mobile-envelope`)).toBe(false);
    expect(fs.files.has(`${DOC}/vaults/b/deletions.json`)).toBe(false);
    expect(fs.files.has(`${DOC}/vaults/b/backups/clavis-data-20261201-090000.json`)).toBe(false);
    expect([...fs.files.keys()].filter((k) => k.startsWith(`${DOC}/vaults/b/`))).toEqual([]);
    // The active vault's folder stays untouched.
    expect(fs.files.has(`${DOC}/vaults/a/clavis-mobile-envelope`)).toBe(true);
    // The LAST vault refuses (the same rule as remove — no vault-less
    // state exists on mobile), the active check first.
    expect(deleteVaultEntry("a", "a")).toEqual({ ok: false, error: "active" });
    expect(deleteVaultEntry("a", "ghost-active")).toEqual({ ok: false, error: "last" });
  });

  it("stampOpenedVault stamps lastOpenedAt and persists the pointer", async () => {
    seedVaultFolder("a");
    seedVaultFolder("b");
    seedRegistry(
      JSON.stringify([
        entry({ id: "a", lastOpenedAt: "2026-12-01T10:00:00.000Z" }),
        entry({ id: "b", lastOpenedAt: "2026-12-02T10:00:00.000Z" }),
      ]),
    );
    await stampOpenedVault("a");
    const after = listVaults();
    expect(after.find((e) => e.id === "a")!.lastOpenedAt > "2026-12-02T10:00:00.000Z").toBe(true);
    expect(store.items.get(ACTIVE_ITEM)).toBe("a");
    expect(activeVaultId(after)).toBe("a"); // the stamp wins the newest-opened rule
  });
});

/* ── ensureVaultLayout — the boot seam ─────────────────────────── */

describe("vaults — ensureVaultLayout (the boot seam)", () => {
  it("a fresh device is an empty layout — nothing is auto-created", async () => {
    const layout = await ensureVaultLayout();
    expect(layout).toEqual({ ok: true, entries: [], activeId: null, migrated: false, rebuilt: false });
    expect(fs.files.size).toBe(0);
  });

  it("resolves the active vault by the registry's newest-opened; the pointer wins", async () => {
    seedVaultFolder("a");
    seedVaultFolder("b");
    seedRegistry(
      JSON.stringify([
        entry({ id: "a", lastOpenedAt: "2026-12-01T10:00:00.000Z" }),
        entry({ id: "b", lastOpenedAt: "2026-12-02T10:00:00.000Z" }),
      ]),
    );
    const layout = await ensureVaultLayout();
    expect(layout.ok).toBe(true);
    if (layout.ok) {
      expect(layout.activeId).toBe("b");
      expect(layout.migrated).toBe(false);
    }
    store.items.set(ACTIVE_ITEM, "a");
    const pointed = await ensureVaultLayout();
    expect(pointed.ok).toBe(true);
    if (pointed.ok) {
      expect(pointed.activeId).toBe("a");
    }
  });

  it("entries whose folder vanished are skipped — the newest live entry wins", async () => {
    seedVaultFolder("a");
    seedRegistry(
      JSON.stringify([
        entry({ id: "a", lastOpenedAt: "2026-12-01T10:00:00.000Z" }),
        entry({ id: "b", lastOpenedAt: "2026-12-02T10:00:00.000Z" }), // folder missing
      ]),
    );
    const layout = await ensureVaultLayout();
    expect(layout.ok).toBe(true);
    if (layout.ok) {
      expect(layout.activeId).toBe("a");
    }
  });

  it("when every folder is gone the first entry's folder is recreated (empty)", async () => {
    seedRegistry(JSON.stringify([entry({ id: "a" }), entry({ id: "b" })]));
    const layout = await ensureVaultLayout();
    expect(layout.ok).toBe(true);
    if (layout.ok) {
      expect(layout.activeId).toBe("a");
    }
    // An empty folder exists on disk (a file-less probe: the create is
    // implicit in the mock; the envelope probe still answers false).
    expect(envelopeExistsFor("a")).toBe(false);
  });

  it("a corrupt registry is rebuilt by scan and the heal is written", async () => {
    seedVaultFolder("a");
    seedRegistry("{corrupt");
    const layout = await ensureVaultLayout();
    expect(layout.ok).toBe(true);
    if (layout.ok) {
      expect(layout.rebuilt).toBe(true);
      expect(layout.activeId).toBe("a");
      expect(layout.entries[0]!.name).toBe("a"); // the id fallback
    }
    expect(readRegistry().ok).toBe(true);
  });
});

/* ── the one-time legacy migration ────────────────────────────── */

describe("vaults — the one-time legacy migration", () => {
  it("moves the family byte-identical, registers Main, and backs up first", async () => {
    seedLegacyFamily();
    // The legacy tmp leftovers are swept (dead writers).
    fs.files.set(`${LEGACY}/clavis-mobile-envelope.tmp-x`, enc("tmp-junk"));
    fs.files.set(`${LEGACY}/deletions.json.tmp-y`, enc("tmp-junk"));

    const layout = await ensureVaultLayout();
    expect(layout.ok).toBe(true);
    if (!layout.ok) {
      return;
    }
    expect(layout.migrated).toBe(true);
    expect(layout.entries).toHaveLength(1);
    expect(layout.entries[0]!.name).toBe(DEFAULT_VAULT_NAME);
    expect(layout.activeId).toBe(layout.entries[0]!.id);

    const id = layout.activeId!;
    const dest = `${DOC}/vaults/${id}`;
    // The family moved BYTE-IDENTICAL (the spec's strongest pin).
    expect(dec(fs.files.get(`${dest}/clavis-mobile-envelope`)!)).toBe("legacy-envelope-bytes");
    expect(dec(fs.files.get(`${dest}/deletions.json`)!)).toBe("legacy-deletions");
    expect(dec(fs.files.get(`${dest}/backups/clavis-data-20261201-090000.json`)!)).toBe("old-backup");
    expect(dec(fs.files.get(`${dest}/backups/index.json`)!)).toBe("old-index");
    // The pre-migration backup landed BEFORE the move (a clavis-data-*
    // name beside the old backups, holding the envelope bytes verbatim).
    const backupNames = [...fs.files.keys()]
      .filter((k) => k.startsWith(`${dest}/backups/clavis-data-`) && k.endsWith(".json"))
      .filter((k) => k !== `${dest}/backups/clavis-data-20261201-090000.json`);
    expect(backupNames).toHaveLength(1);
    expect(dec(fs.files.get(backupNames[0]!)!)).toBe("legacy-envelope-bytes");
    // The legacy folder is gone (the temps swept, the family moved).
    expect(fs.files.has(ENVELOPE)).toBe(false);
    expect(fs.files.has(`${LEGACY}/deletions.json`)).toBe(false);
    expect(fs.files.has(`${LEGACY}/clavis-mobile-envelope.tmp-x`)).toBe(false);
    // The registry is written LAST (the success marker).
    const registry = readRegistry();
    expect(registry.ok).toBe(true);
  });

  it("idempotent: a second boot never re-migrates", async () => {
    seedLegacyFamily();
    const first = await ensureVaultLayout();
    expect(first.ok && first.migrated).toBe(true);
    const second = await ensureVaultLayout();
    expect(second.ok && second.migrated).toBe(false);
    // And the entries are stable (same id, no second folder).
    expect(second.ok && second.entries).toEqual(first.ok ? first.entries : []);
  });

  it("a crashed migration (files moved, registry never written) heals by scan", async () => {
    // Stage the crash window: the family was moved but the process died
    // before writeRegistry — the registry is absent.
    const id = "crashed-id";
    fs.files.set(`${DOC}/vaults/${id}/clavis-mobile-envelope`, enc("crashed-envelope"));
    fs.files.set(`${DOC}/vaults/${id}/deletions.json`, enc("crashed-deletions"));
    const layout = await ensureVaultLayout();
    expect(layout.ok).toBe(true);
    if (!layout.ok) {
      return;
    }
    expect(layout.rebuilt).toBe(true);
    expect(layout.activeId).toBe(id);
    expect(dec(fs.files.get(`${DOC}/vaults/${id}/clavis-mobile-envelope`)!)).toBe("crashed-envelope");
  });

  it("a pre-existing destination file refuses the migration — nothing is touched", async () => {
    seedLegacyFamily();
    // The deterministic id is uuid-01; a hand-made file already inside the
    // destination folder trips the defensive guard BEFORE any move.
    fs.files.set(`${DOC}/vaults/uuid-01/deletions.json`, enc("poison"));
    const layout = await ensureVaultLayout();
    expect(layout).toEqual({ ok: false, kind: "migration-failed" });
    // The legacy family stays byte-identical, untouched.
    expect(dec(fs.files.get(ENVELOPE)!)).toBe("legacy-envelope-bytes");
    expect(dec(fs.files.get(`${LEGACY}/deletions.json`)!)).toBe("legacy-deletions");
    expect(dec(fs.files.get(`${LEGACY}/backups/clavis-data-20261201-090000.json`)!)).toBe("old-backup");
    // No registry was written (the success marker is absent).
    expect(fs.files.has(REGISTRY)).toBe(false);
    // The foreign file stays — never ours to delete.
    expect(dec(fs.files.get(`${DOC}/vaults/uuid-01/deletions.json`)!)).toBe("poison");
  });

  it("a mid-move failure rolls the family back — the legacy layout stays byte-identical", async () => {
    seedLegacyFamily();
    // Stage the failure: a NESTED folder under legacy backups/ (never written
    // by the port, but legal on a real disk) — the flat move loop hits it as
    // a name that is not a file → the move throws → the rollback runs.
    fs.files.set(`${LEGACY}/backups/nested/keep.txt`, enc("nested"));
    const layout = await ensureVaultLayout();
    expect(layout).toEqual({ ok: false, kind: "migration-failed" });
    // The legacy family is restored byte-identical (the nested file rides along).
    expect(dec(fs.files.get(ENVELOPE)!)).toBe("legacy-envelope-bytes");
    expect(dec(fs.files.get(`${LEGACY}/deletions.json`)!)).toBe("legacy-deletions");
    expect(dec(fs.files.get(`${LEGACY}/backups/clavis-data-20261201-090000.json`)!)).toBe("old-backup");
    expect(dec(fs.files.get(`${LEGACY}/backups/index.json`)!)).toBe("old-index");
    expect(dec(fs.files.get(`${LEGACY}/backups/nested/keep.txt`)!)).toBe("nested");
    // No registry was written (the success marker is absent).
    expect(fs.files.has(REGISTRY)).toBe(false);
    // The vaults/ side carries nothing of the family (only the swept-away
    // rollback leftovers of the empty destination folder, which is gone).
    expect([...fs.files.keys()].filter((k) => k.startsWith(`${DOC}/vaults/`))).toEqual([]);
    // The retry contract: a re-run retries the migration (fail-stable, never destructive).
    const retried = await ensureVaultLayout();
    expect(retried).toEqual({ ok: false, kind: "migration-failed" });
    expect(dec(fs.files.get(ENVELOPE)!)).toBe("legacy-envelope-bytes");
  });

  it("a legacy family with only the envelope migrates fine", async () => {
    seedLegacyFamily(false, false);
    const layout = await ensureVaultLayout();
    expect(layout.ok).toBe(true);
    if (layout.ok) {
      expect(layout.migrated).toBe(true);
      const id = layout.activeId!;
      expect(dec(fs.files.get(`${DOC}/vaults/${id}/clavis-mobile-envelope`)!)).toBe("legacy-envelope-bytes");
      // The pre-migration backup created the backups folder itself.
      const backups = [...fs.files.keys()].filter((k) => k.startsWith(`${DOC}/vaults/${id}/backups/clavis-data-`));
      expect(backups).toHaveLength(1);
    }
  });

  it("a corrupt registry with an empty scan falls through to the legacy migration", async () => {
    seedLegacyFamily();
    seedRegistry("{corrupt"); // no vaults/ folders → the scan heals to nothing
    const layout = await ensureVaultLayout();
    expect(layout.ok).toBe(true);
    if (layout.ok) {
      expect(layout.migrated).toBe(true);
      expect(layout.entries[0]!.name).toBe(DEFAULT_VAULT_NAME);
    }
  });
});

/* ── the pointer (SecureStore) ─────────────────────────────────── */

describe("vaults — the active pointer", () => {
  it("the pointer is stored under clavis.mobile.vault and read back", async () => {
    seedVaultFolder("a");
    seedRegistry(JSON.stringify([entry({ id: "a" })]));
    await stampOpenedVault("a");
    expect(store.items.get(ACTIVE_ITEM)).toBe("a");
    const layout = await ensureVaultLayout();
    expect(layout.ok && layout.activeId).toBe("a");
  });
});
