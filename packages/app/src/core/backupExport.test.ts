/**
 * §86 suite — the export half of D7 (backupExport.ts), node-pure under the
 * D36 discipline: the two native seams (expo-file-system/next, expo-sharing)
 * are mocked; the payload is the REAL core's ExportBackupString over a REAL
 * store (New over the in-memory port) — these tests run the actual bytes
 * the device would hand the share sheet, minus only the OS.
 *
 * Pins:
 * - the payload is the byte-exact desktop backup (it re-imports through
 *   the core's own ImportBackupPreview — the round-trip proof);
 * - the filename is the desktop's pattern (clavis-backup-YYYYMMDD-HHmm[-
 *   <vaultID>].json, app_exports.go; §124 appends the ACTIVE vault's id
 *   so two vaults' exports never collide in a Downloads folder — an
 *   empty id keeps the pre-§124 shape);
 * - a write/share failure reports its class without throwing.
 */

import { beforeEach, describe, expect, it, vi } from "vitest";

/* ── the mocks: the two native seams ────────────────────────────────────── */

const fs = vi.hoisted(() => {
  /** path → text. */
  const files = new Map<string, string>();
  let failWrites = false;
  class MockFile {
    readonly uri: string;
    constructor(
      public readonly parent: { uri: string },
      public readonly name: string,
    ) {
      this.uri = `${parent.uri}/${name}`;
    }
    write(text: string): void {
      if (failWrites) {
        throw new Error("disk full");
      }
      files.set(this.uri, text);
    }
    get text(): string {
      return files.get(this.uri) ?? "";
    }
  }
  return {
    files,
    failWrites(fail: boolean) {
      failWrites = fail;
    },
    Paths: { cache: { uri: "file:///cache" }, document: { uri: "file:///document" } },
    File: MockFile,
  };
});

const sharing = vi.hoisted(() => {
  /** The share seam's state — the vi.fn originals close over it, so tests
   *  flip flags (never implementations); clearAllMocks cannot break them. */
  const self = {
    available: true,
    shared: [] as Array<{ uri: string; options: Record<string, unknown> }>,
    isAvailableAsync: vi.fn(async () => self.available),
    shareAsync: vi.fn(async (uri: string, options?: Record<string, unknown>) => {
      self.shared.push({ uri, options: options ?? {} });
    }),
  };
  return self;
});

vi.mock("expo-file-system/next", () => ({ File: fs.File, Paths: fs.Paths }));
vi.mock("expo-sharing", () => ({ ...sharing }));

import { APP_VERSION, ImportBackupPreview, New } from "@clavis/core";
import { exportAndShareBackup } from "./backupExport";
import { createMemPort } from "./memPort";
import { LOGICAL_ROOT } from "./persistPort";

/** A real store over the in-memory port (session.ts's probe pattern). */
function realStore() {
  const opened = New(LOGICAL_ROOT, APP_VERSION, createMemPort());
  if (!opened.ok) {
    throw new Error("store failed to open");
  }
  return opened.store;
}

describe("backupExport (§86 — D7's mobile→desktop half)", () => {
  beforeEach(() => {
    fs.files.clear();
    fs.failWrites(false);
    sharing.available = true;
    sharing.shared.length = 0;
    sharing.isAvailableAsync.mockImplementation(async () => sharing.available);
    vi.clearAllMocks();
  });

  it("shares the byte-exact desktop backup under the desktop's filename pattern", async () => {
    const store = realStore();
    const outcome = await exportAndShareBackup({ store, vaultId: "d4e5f67890ab" } as never);
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) {
      return;
    }
    // §124: the filename carries the ACTIVE vault's id after the stamp
    // (clavis-backup-YYYYMMDD-HHmm[-<vaultID>].json) — two vaults' exports
    // never collide in a Downloads folder.
    expect(outcome.fileName).toMatch(/^clavis-backup-\d{8}-\d{4}-d4e5f67890ab\.json$/);
    // Exactly one file written to the cache, exactly one share.
    expect(fs.files.size).toBe(1);
    expect(sharing.shared.length).toBe(1);
    expect(sharing.shared[0]?.uri).toContain("clavis-backup-");
    expect(sharing.shared[0]?.options.mimeType).toBe("application/json");
  });

  it("keeps the pre-§124 filename shape for an empty vault id (a bare store)", async () => {
    const store = realStore();
    const outcome = await exportAndShareBackup({ store, vaultId: "" } as never);
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) {
      return;
    }
    // An empty id (a bare store, pre-wiring): the pre-§124 shape — old
    // exports keep working, importers validate content, never filenames.
    expect(outcome.fileName).toMatch(/^clavis-backup-\d{8}-\d{4}\.json$/);
  });

  it("writes the payload the core itself accepts back (the round trip)", async () => {
    const store = realStore();
    const outcome = await exportAndShareBackup({ store, vaultId: "d4e5f67890ab" } as never);
    expect(outcome.ok).toBe(true);
    const [written] = [...fs.files.values()];
    expect(written).toBeDefined();
    // ImportBackupPreview is the same validator the landing's import runs —
    // the shared file IS a desktop backup, by the core's own word.
    const probe = New(LOGICAL_ROOT, APP_VERSION, createMemPort());
    if (!probe.ok) {
      throw new Error("probe store failed to open");
    }
    expect(ImportBackupPreview(probe.store, written).valid).toBe(true);
  });

  it("reports a share failure when the sheet cannot open (write class)", async () => {
    fs.failWrites(true);
    const outcome = await exportAndShareBackup({ store: realStore(), vaultId: "d4e5f67890ab" } as never);
    expect(outcome).toEqual({ ok: false, error: "share" });
    expect(sharing.shared.length).toBe(0);
  });

  it("reports a share failure when sharing is unavailable", async () => {
    sharing.available = false;
    const outcome = await exportAndShareBackup({ store: realStore(), vaultId: "d4e5f67890ab" } as never);
    expect(outcome).toEqual({ ok: false, error: "share" });
    expect(sharing.shared.length).toBe(0);
  });
});
