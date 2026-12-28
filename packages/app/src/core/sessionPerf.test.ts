/**
 * §176 — the session-side performance pins (P0-2 the model cache + P0-1's
 * dispose durability seam).
 *
 * The owner's v0.46.1 device report ("visual/response/interactivity/
 * sweeping between pages LAG") — the audit's F2: every post-mutation
 * consumer re-ran the FULL model pipeline (GetState's redaction walk +
 * a native listBackups listing + buildLibraryModel), two–three times per
 * mutation. The session now caches its LibraryModel on (store version,
 * searchRedact) — one build per vault change, the identity stable across
 * every other read (a remount, the double refresh).
 *
 * Node-pure (D36): the sessionCreate.test.ts mock scaffolding verbatim
 * (expo-file-system/next, expo-secure-store, expo-crypto, expo, react-native
 * mocked; @clavis/core the REAL module with only NewUUID swapped).
 */

import { beforeEach, describe, expect, it, vi } from "vitest";

/* ── the mocks (vaults.test.ts / sessionCreate.test.ts's faithful shapes) ── */

const fs = vi.hoisted(() => {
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
      this.uri = target.uri;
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

const secureStore = vi.hoisted(() => {
  const items = new Map<string, string>();
  return {
    items,
    getItemAsync: vi.fn(async (key: string) => items.get(key) ?? null),
    setItemAsync: vi.fn(async (key: string, value: string) => void items.set(key, value)),
    deleteItemAsync: vi.fn(async (key: string) => void items.delete(key)),
    WHEN_UNLOCKED_THIS_DEVICE_ONLY: 1,
  };
});

vi.mock("expo-secure-store", () => secureStore);

vi.mock("expo-crypto", () => ({
  getRandomValues: (buffer: Uint8Array): Uint8Array => {
    for (let i = 0; i < buffer.length; i += 1) {
      buffer[i] = (i * 7 + 11) % 251;
    }
    return buffer;
  },
}));

vi.mock("expo", () => ({
  requireOptionalNativeModule: () => null,
}));

vi.mock("react-native", () => ({
  Linking: {
    canOpenURL: vi.fn(async () => false),
    openURL: vi.fn(async () => undefined),
  },
}));

const ids = vi.hoisted(() => ({ counter: 0 }));
vi.mock("@clavis/core", async () => {
  const actual = await vi.importActual<typeof import("@clavis/core")>("@clavis/core");
  return {
    ...actual,
    NewUUID: (): string => {
      ids.counter += 1;
      return `uuid-${String(ids.counter).padStart(2, "0")}`;
    },
  };
});

/* ── the real code under test ──────────────────────────────── */

import { createNewVault, openVault } from "./session";
import { readFileSync } from "node:fs";
import { join } from "node:path";

beforeEach(() => {
  fs.files.clear();
  secureStore.items.clear();
  ids.counter = 0;
  vi.clearAllMocks();
});

/** A mutation through the REAL session dispatch seam. */
function createItem(session: { dispatch: (a: string, p: Record<string, unknown>) => Record<string, unknown> }, name: string): void {
  const r = session.dispatch("createItem", { input: { name, value: `FAKE-${name}`, isSecret: false } });
  if (r.ok !== true) {
    throw new Error("createItem failed: " + JSON.stringify(r).slice(0, 200));
  }
}

describe("§176 P0-2 — the session model cache", () => {
  it("libraryView() is identity-stable across reads (one build, every consumer)", async () => {
    const outcome = await createNewVault(null);
    if (!outcome.ok) {
      throw new Error("open failed");
    }
    const m1 = outcome.session.libraryView();
    const m2 = outcome.session.libraryView();
    expect(m2, "the second read serves the SAME object — no rebuild").toBe(m1);
    outcome.session.dispose();
  });

  it("a mutation invalidates the cache: the fresh model carries the row, then identity re-stabilizes", async () => {
    const outcome = await createNewVault(null);
    if (!outcome.ok) {
      throw new Error("open failed");
    }
    const before = outcome.session.libraryView();
    createItem(outcome.session, "the-new-row");
    const after = outcome.session.libraryView();
    expect(after, "a real vault change rebuilds the model").not.toBe(before);
    expect(after.rows.map((r) => r.name)).toContain("the-new-row");
    const again = outcome.session.libraryView();
    expect(again, "reads after the rebuild serve the cached identity").toBe(after);
    outcome.session.dispose();
  });

  it("a searchRedact flip invalidates the cache (the scope re-index rule, §126 W2)", async () => {
    const outcome = await createNewVault(null);
    if (!outcome.ok) {
      throw new Error("open failed");
    }
    const m1 = outcome.session.libraryView();
    outcome.session.setSearchRedact(!outcome.session.searchRedact);
    const m2 = outcome.session.libraryView();
    expect(m2, "the scope change rebuilds the model (the content index pair)").not.toBe(m1);
    outcome.session.dispose();
  });
});

describe("§176 P0-1 — the session's interaction-first flush seams", () => {
  it("dispose() flushes the queued write BEFORE the key zeroes — the vault survives a reopen", async () => {
    const outcome = await createNewVault(null);
    if (!outcome.ok) {
      throw new Error("open failed");
    }
    const vaultId = outcome.session.vaultId;
    // The mutation's disk work is QUEUED (the idle scheduler has not run —
    // the test holds the tick). dispose() must land it before the key
    // zeroes: the reopen below reads the sealed file, not memory.
    createItem(outcome.session, "survives-the-flush");
    outcome.session.dispose();

    const reopened = await openVault(vaultId);
    expect(reopened.ok, "the vault reopens").toBe(true);
    if (reopened.ok) {
      expect(
        reopened.session.libraryView().rows.map((r) => r.name),
        "the queued mutation landed on disk at dispose",
      ).toContain("survives-the-flush");
      reopened.session.dispose();
    }
  });
});

describe("§176 — the source wiring (the seams the device rides)", () => {
  const src = (rel: string): string => readFileSync(join(__dirname, rel), "utf8");

  it("session.ts: the scheduler injection + the model cache keys on the store version", () => {
    const s = src("./session.ts");
    expect(s).toContain("EnableDeferredWrites(scheduleFlushAfterInteraction)");
    expect(s).toContain("const version = opened.store.Version();");
    expect(s).toContain("modelCache.version === version && modelCache.redact === searchRedact");
    expect(s).toContain("opened.store.FlushPendingWrites();");
    expect(s).toContain("requestIdleCallback");
  });

  it("TabShell.tsx: the keep-alive panels + the keyboard release + the memoized views", () => {
    const s = src("../ui/TabShell.tsx");
    expect(s).toContain("display: \"none\"");
    expect(s).toContain("visitedTabs.has(");
    expect(s).toContain("Keyboard.dismiss();");
    for (const view of ["LibraryHome", "FavoritesView", "SharedView", "RecentView", "SettingsScreen", "TrashView"]) {
      const v = src(`../ui/${view}.tsx`);
      expect(v, `${view} is memoized for the keep-alive shell`).toContain(`export const ${view} = memo(`);
    }
  });
});

describe("§178 — the performance round II (the v0.46.2 device report)", () => {
  const src = (rel: string): string => readFileSync(join(__dirname, rel), "utf8");

  it("P0-C: the session's dispatch rides the LIGHT form (no embedded state per mutation)", async () => {
    const outcome = await createNewVault(null);
    if (!outcome.ok) {
      throw new Error("open failed");
    }
    const r = outcome.session.dispatch("createItem", { input: { name: "light", value: "V", isSecret: false } });
    expect(r.ok, "the extras answer exactly as before").toBe(true);
    expect(Object.hasOwn(r, "state"), "no per-mutation full-envelope JSON round-trip").toBe(false);
    outcome.session.dispose();
  });

  it("P0-C: the source seam — session.ts speaks DispatchLight", () => {
    expect(src("./session.ts")).toContain("service.DispatchLight(action, JSON.stringify(payload))");
  });

  it("P0-E: the post-mutation refresh is a TRANSITION (the model build off the tap's frame)", () => {
    const s = src("../ui/TabShell.tsx");
    expect(s).toContain("startTransition(() => {");
    expect(s).toContain("setModel(() => getModel());");
  });

  it("P0-D: the optimistic star flip patches the top detail row in the tap's own frame", () => {
    const s = src("../ui/LibraryHome.tsx");
    expect(s).toContain("§178 P0-D");
    expect(s).toContain("{ ...top, row: { ...top.row, pinned: next } }");
  });

  it("P1-F: the search query is DEFERRED (the input echoes, the walk renders low-priority)", () => {
    const s = src("../ui/LibraryHome.tsx");
    expect(s).toContain("const dq = useDeferredValue(query);");
    expect(s).toContain("filterAndRank(model, { view: \"all\" }, dq)");
  });

  it("P0-A: the store's backups-listing cache — the invalidation sites all speak", () => {
    const s = readFileSync(join(__dirname, "../../../core/src/store/store.ts"), "utf8");
    expect(s).toContain("private backupsListCache: BackupInfo[] | null = null;");
    expect(s).toContain("this.backupsListCache = out;");
    /* the four locked invalidation seats + the external-restore drop */
    const drops = s.match(/this\.backupsListCache = null;/g) ?? [];
    expect(drops.length, "backupLocked, writeBackupIndexLocked, eraseBackupsLocked, Reopen").toBe(4);
  });
});
