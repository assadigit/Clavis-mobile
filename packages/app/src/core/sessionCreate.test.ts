/**
 * The §137 create-path pins (the clean slate round): every phone-side
 * vault-creation path — the Welcome landing's first vault
 * (createNewVault on an empty registry, minted as "Main") and the vault
 * switcher's "New vault…" (createAdditionalVault) — opens EMPTY: zero
 * categories, zero items, zero groups. The owner's 2026-12-21 ask 16
 * ("user must begin with a clean slate for a new vault") at the session
 * seam, one level above the core's TestStarterVault pin: the REAL session
 * wiring (registry entry → fresh per-vault key → sealed port → New) runs,
 * and the resulting store's live State() — the exact envelope the app
 * renders after the switch — is asserted empty.
 *
 * Node-pure (D36 discipline): expo-file-system/next, expo-secure-store,
 * expo-crypto, expo (the clipboard seam), and react-native (Linking) are
 * mocked exactly as vaults.test.ts / persistPort.test.ts /
 * clipboardPort.test.ts set the pattern; @clavis/core is the REAL module
 * (importActual) with only NewUUID swapped for a deterministic counter,
 * so New() writes the (now empty) StarterVault through the real sealed
 * persist port into the mocked filesystem.
 */

import { beforeEach, describe, expect, it, vi } from "vitest";

/* ── the mocks (vaults.test.ts's faithful shapes) ────────────────── */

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
    // keyPort's itemOptions() reads this accessibility constant (the real
    // module exports it; the mock must too).
    WHEN_UNLOCKED_THIS_DEVICE_ONLY: 1,
  };
});

vi.mock("expo-secure-store", () => secureStore);

vi.mock("expo-crypto", () => ({
  /** Deterministic bytes — the key only needs to BE 32 bytes; it is wrapped
   *  into the mocked secure-store and never cryptographically judged. */
  getRandomValues: (buffer: Uint8Array): Uint8Array => {
    for (let i = 0; i < buffer.length; i += 1) {
      buffer[i] = (i * 7 + 11) % 251;
    }
    return buffer;
  },
}));

vi.mock("expo", () => ({
  /** The clipboard seam resolves to nothing — fail-closed (SC-10), the
   *  session still opens; copy verbs answer copied=false. */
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

/* ── the real code under test ──────────────────────────────────── */

import { createAdditionalVault, createNewVault } from "./session";
import { DEFAULT_VAULT_NAME } from "./vaults";

/* Every test boots on a fresh device: the mocked fs and secure-store are
 * cleared, and the registry/pointer state is wherever the last session
 * wiring left them — the mocks are module-level, so the reset is manual. */
beforeEach(() => {
  fs.files.clear();
  secureStore.items.clear();
  ids.counter = 0;
  vi.clearAllMocks();
});

/** The §137 clean-slate assertion, shared by both paths: the LIVE store
 *  state a switcher/Welcome flow hands the UI — zero of everything. */
function expectEmptySlate(st: { data: { categories: unknown[]; items: unknown[]; groups: unknown[] } }): void {
  expect(st.data.categories, "§137: a new vault begins with ZERO categories").toHaveLength(0);
  expect(st.data.items, "§137: a new vault begins with ZERO items").toHaveLength(0);
  expect(st.data.groups, "§137: a new vault begins with ZERO groups").toHaveLength(0);
}

describe("session create paths — the §137 clean slate", () => {
  it("the Welcome landing's first vault (empty registry, minted Main) opens EMPTY", async () => {
    const outcome = await createNewVault(null);
    expect(outcome.ok, "createNewVault on a fresh device must open the first vault").toBe(true);
    if (!outcome.ok) {
      return;
    }
    expect(outcome.session.vaultName).toBe(DEFAULT_VAULT_NAME);
    expectEmptySlate(outcome.session.store.State());
    outcome.session.dispose();
  });

  it("the switcher's 'New vault…' opens EMPTY (the §137 pin)", async () => {
    // The device already has a vault (Main) — the switcher's flow.
    const first = await createNewVault(null);
    expect(first.ok).toBe(true);
    if (first.ok) {
      first.session.dispose();
    }

    const second = await createAdditionalVault("Work vault");
    expect(second.ok, "createAdditionalVault must open the new vault").toBe(true);
    if (!second.ok) {
      return;
    }
    expect(second.session.vaultName).toBe("Work vault");
    expectEmptySlate(second.session.store.State());
    second.session.dispose();
  });

  it("the sealed envelope on disk backs the empty state (the write really happened)", async () => {
    const outcome = await createNewVault(null);
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) {
      return;
    }
    outcome.session.dispose();
    // New() wrote the starter through the sealed port: the vault folder
    // holds real bytes (the envelope), not an empty promise.
    const vaultFiles = [...fs.files.keys()].filter((k) => k.includes("/vaults/"));
    expect(vaultFiles.length, `the vault folder must hold written files: [${vaultFiles.join(" ")}]`).toBeGreaterThan(0);
    for (const uri of vaultFiles) {
      expect(fs.files.get(uri)!.byteLength, `${uri} must not be a zero-byte stub`).toBeGreaterThan(0);
    }
  });
});
