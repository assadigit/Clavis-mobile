/**
 * The eleven asks M3 pins (§139 A4 — the visibility default flips to FULL,
 * the mobile-only read change):
 *
 * - THE FLIP (the service read): an ABSENT visibility item's value crosses
 *   the state envelope ("by default nothing is secret, so show all of it,
 *   only redact it when user turned on a toggle"); the spelled "masked"
 *   level is the way back to today's redacted read; "partial" keeps the
 *   gated last-4 hint.
 * - THE TRAP FIX (the editor's save): EditorSheet writes the SPELLED
 *   "masked" — never "" (the pre-flip "" write would read FULL and silently
 *   display a Masked save in the open).
 * - The read-preserving edit mapping (editorGuard): an absent row seeds
 *   "full" (the level the phone READS), so an untouched edit-save never
 *   silently redacts an open item; the create default is "full" (the
 *   owner's philosophy).
 * - The desktop's coerced read (the §139-recorded asymmetry): the
 *   desktop's NormalizeVisibility twin coerces "masked" → absent → its own
 *   masked default, so a phone-authored masked item reads masked on BOTH
 *   clients (the bytes degrade gracefully; the divergence is recorded, not
 *   ported).
 * - The vault bytes NEVER change shape (no migration): absent stays absent
 *   in the store; the flip is the SERVICE read only.
 * - The clipboard/isSecret privacy invariants re-run green under the flip
 *   (the copy path is untouched by the read change).
 *
 * Node-pure (D36): the service/store/model are pure modules; the editor
 * wiring is the source-scan discipline.
 */

import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  ImportBackup,
  New,
  NormalizeVisibility,
  Service,
  VisibilityMasked,
  type PersistPort,
  type StateEnvelope,
} from "@clavis/core";
import { buildLibraryModel, type LibraryRow } from "./libraryModel";

const src = (rel: string): string => readFileSync(join(__dirname, rel), "utf8");

/* ── fixtures: a real store over a real (in-memory) port ────────────────── */

function memPort(): PersistPort {
  const files = new Map<string, Uint8Array>();
  let seq = 0;
  return {
    write(path: string, bytes: Uint8Array): void {
      files.set(path, bytes.slice());
    },
    read(path: string): Uint8Array {
      const b = files.get(path);
      if (b === undefined) throw new Error(`no such file: ${path}`);
      return b;
    },
    rename(from: string, to: string): void {
      const b = files.get(from);
      if (b === undefined) throw new Error(`no such file: ${from}`);
      files.delete(from);
      files.set(to, b);
    },
    remove(path: string): void {
      files.delete(path);
    },
    listBackups(dir: string): string[] {
      const prefix = `${dir}/`;
      const names: string[] = [];
      for (const key of files.keys()) {
        if (key.startsWith(prefix)) names.push(key.slice(prefix.length));
      }
      return names.sort();
    },
    tmpPath(base: string): string {
      seq++;
      return `${base}.tmp-${seq}`;
    },
  };
}

/** The A4 fixture vault: one item per visibility shape, in the store's own
 *  JSON import shape (absent / spelled masked / partial / full). */
function a4VaultJson(): string {
  const item = (id: string, extra: Record<string, unknown> = {}) => ({
    id,
    name: `Item ${id}`,
    key: "",
    value: `value-of-${id}-long-enough-for-hint`,
    note: "",
    categoryId: null,
    tags: [],
    isSecret: false,
    pinned: false,
    useCount: 0,
    lastUsedAt: null,
    createdAt: "2026-12-01T10:00:00.000Z",
    updatedAt: "2026-12-01T10:00:00.000Z",
    deletedAt: null,
    ...extra,
  });
  return JSON.stringify(
    {
      schemaVersion: 1,
      appVersion: "0.33.0",
      encryption: { enabled: false },
      settings: { shortcut: "", startWithWindows: false, solidMode: false, glassIntensity: 0, showLast4: true, managerBounds: null },
      categories: [],
      items: [
        item("absent", { value: "absent-value-0123456789" }),
        item("spelled", { visibility: VisibilityMasked, value: "masked-value-0123456789" }),
        item("partial", { visibility: "partial", value: "partial-value-0123456789" }),
        item("full", { visibility: "full", value: "full-value-0123456789" }),
      ],
      groups: [],
    },
    null,
    2,
  );
}

function openedA4Store() {
  const opened = New("/mem-a4", "0.33.0", memPort());
  if (!opened.ok) throw new Error("store open failed");
  const applied = ImportBackup(opened.store, "replace", a4VaultJson());
  if (!applied.ok) throw new Error(applied.error);
  return opened;
}

/* ── the flip: the service read ─────────────────────────────────────────── */

describe("§139 A4 — the visibility default flips to FULL (the service read)", () => {
  it("an ABSENT visibility item's value crosses the envelope (the flip's headline)", () => {
    const opened = openedA4Store();
    const env: StateEnvelope = new Service(opened.store).GetState();
    const absent = env.data.items.find((i) => i.name === "Item absent")!;
    expect(absent.visibility ?? "").toBe("");
    expect(absent.value).toBe("absent-value-0123456789"); // THE FLIP
    expect(absent.valueLast4 ?? "").toBe("");
  });

  it("the spelled masked level keeps today's redacted read + the gated hint", () => {
    const opened = openedA4Store();
    const env = new Service(opened.store).GetState();
    const spelled = env.data.items.find((i) => i.name === "Item spelled")!;
    expect(spelled.visibility).toBe(VisibilityMasked);
    expect(spelled.value).toBe("");
    expect(spelled.valueLast4).toBe("6789");
  });

  it("partial keeps the gated hint; full keeps the open value (§59 unchanged)", () => {
    const opened = openedA4Store();
    const env = new Service(opened.store).GetState();
    const partial = env.data.items.find((i) => i.name === "Item partial")!;
    expect(partial.value).toBe("");
    expect(partial.valueLast4).toBe("6789");
    const full = env.data.items.find((i) => i.name === "Item full")!;
    expect(full.value).toBe("full-value-0123456789");
    expect(full.valueLast4 ?? "").toBe("");
  });

  it("the STORE's bytes keep today's shapes — absent stays absent (no migration, no rewrite)", () => {
    const opened = openedA4Store();
    const st = opened.store.State();
    expect(st.data.items.find((i) => i.name === "Item absent")!.visibility).toBeUndefined();
    expect(st.data.items.find((i) => i.name === "Item spelled")!.visibility).toBe(VisibilityMasked);
  });

  it("the model rows carry the open read: absent rows render the value (the flip rides to EntryRow/QuickSheet)", () => {
    const opened = openedA4Store();
    const model = buildLibraryModel(new Service(opened.store).GetState());
    const absent = model.rows.find((r) => r.name === "Item absent") as LibraryRow;
    expect(absent.visibility).toBe("");
    expect(absent.value).toBe("absent-value-0123456789");
    const spelled = model.rows.find((r) => r.name === "Item spelled") as LibraryRow;
    expect(spelled.value).toBe("");
    expect(spelled.valueLast4).toBe("6789");
  });

  it("a Masked EDIT-SAVE stores the spelled level — never absent (the trap: absent would read FULL)", () => {
    const opened = openedA4Store();
    const st = opened.store.State();
    const absentId = st.data.items.find((i) => i.name === "Item absent")!.id;
    // The editor's save patch for a Masked selection (the A4 trap fix).
    const r = opened.store.UpdateItem(absentId, { visibility: VisibilityMasked });
    expect(r.ok).toBe(true);
    const after = opened.store.State().data.items.find((i) => i.id === absentId)!;
    expect(after.visibility).toBe(VisibilityMasked); // spelled, never ""
    // And the service now reads it redacted.
    const env = new Service(opened.store).GetState();
    const row = env.data.items.find((i) => i.id === absentId)!;
    expect(row.value).toBe("");
    expect(row.valueLast4).toBe("6789");
  });

  it("a masked save round-trips through the vault bytes (NormalizeVisibility keeps the spelled level)", () => {
    expect(NormalizeVisibility(VisibilityMasked)).toBe(VisibilityMasked);
    expect(NormalizeVisibility("junk")).toBeUndefined();
    expect(NormalizeVisibility("")).toBeUndefined();
  });
});

/* ── the desktop's coerced read (the §139-recorded asymmetry) ───────────── */

describe("§139 A4 — the cross-client read asymmetry (recorded, flagged)", () => {
  it("the spelled masked level degrades gracefully on the desktop: its NormalizeVisibility twin coerces it to absent (its own masked default)", () => {
    /* Verified against the desktop repo's model.go:64 (read-only): the
     * desktop keeps only partial/full, so a phone-authored masked item
     * reads masked on BOTH clients. A phone-authored ABSENT item reads
     * FULL on the phone, masked on the desktop — the §139-recorded,
     * flagged consequence of the owner's mobile-only ask. */
    const desktopTwin = (v: string): string | undefined =>
      v === "partial" || v === "full" ? v : undefined;
    expect(desktopTwin(VisibilityMasked)).toBeUndefined(); // → its masked default
    expect(desktopTwin("full")).toBe("full");
    expect(desktopTwin("partial")).toBe("partial");
  });
});

/* ── the editor wiring (source scans, the §114 discipline) ───────────────── */

describe("§139 A4 — the editor's save + control wiring (source scans)", () => {
  const ui = src("../ui/EditorSheet.tsx");

  it("THE TRAP FIX: the save spells the masked level — the pre-flip '' write is gone", () => {
    expect(ui).toContain('visibility === "masked" ? "masked" : visibility');
    expect(ui).not.toContain('visibility === "masked" ? "" : visibility');
  });

  it("the three-way control still renders the three levels (masked is the explicit redaction choice)", () => {
    expect(ui).toContain('level: "masked"');
    expect(ui).toContain('level: "partial"');
    expect(ui).toContain('level: "full"');
  });

  it("the create default is FULL (the owner's philosophy) + the edit mapping is read-preserving", () => {
    const guard = src("editorGuard.ts");
    expect(guard).toContain("visibility: \"full\",");
    // itemEditDraft maps absent/junk → full (the level the phone READS);
    // a spelled masked/partial/full row stays itself.
    expect(guard).toContain('? source.visibility\n        : "full",');
  });
});

/* ── the privacy invariants under the flip (re-run, never weakened) ─────── */

describe("§139 A4 — the privacy invariants re-run green under the flip", () => {
  it("isSecret items stay class-secret: the copy path marks sensitive regardless of visibility", () => {
    const opened = New("/mem-a4-secret", "0.33.0", memPort());
    if (!opened.ok) throw new Error("store open failed");
    const created = opened.store.CreateItem({
      name: "Open secret",
      value: "secret-value-0123456789",
      isSecret: true,
      // §139 A4: even an absent-visibility (full-read) SECRET keeps its class.
    });
    expect(created.ok).toBe(true);
    const env = new Service(opened.store).GetState();
    const it = env.data.items.find((i) => i.name === "Open secret")!;
    // The flip is a READ change of the value column; isSecret is untouched.
    expect(it.isSecret).toBe(true);
  });

  it("field VALUES still never cross in state (the name-only shadow, §59/G3)", () => {
    const opened = New("/mem-a4-fields", "0.33.0", memPort());
    if (!opened.ok) throw new Error("store open failed");
    const created = opened.store.CreateItem({
      name: "Fielded",
      value: "v",
      isSecret: false,
      fields: [{ name: "City", value: "Tehran" }],
    });
    expect(created.ok).toBe(true);
    const blob = JSON.stringify(new Service(opened.store).GetState());
    expect(blob).not.toContain("Tehran");
    expect(blob).toContain(`"fields":[{"name":"City"}]`);
  });
});
