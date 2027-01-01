/**
 * §113 suite — the Data tools surfaces (Roadmap Phase 2 session 2: the
 * in-Settings import + the backups list; the §111 polish pack's wiring).
 * Node-pure under the D36 discipline (no React Native imports — the views
 * are source-scanned where wiring must be pinned), the trashView.test.ts
 * pattern:
 *
 * 1. WIRE READERS — parseImportPreview/parseImportSummary (backupImport.ts):
 *    the dispatch envelopes read into honest shapes (a full backup's
 *    counts, a clavis-fragment's scope, the pinned invalid message).
 * 2. DISPATCH (the real core, the §85 fixture pattern — a real store over
 *    an in-memory port, a real Service): import MERGE into a LIVE vault
 *    says Added/updated/skipped exactly (new ids added, the newer side of
 *    each collision wins, nothing the phone added is lost); import REPLACE
 *    counts everything the backup brought and leaves the backup's world —
 *    and BOTH modes land the pre-import backup in the backups list
 *    afterwards (the checklist's item 3); restoreBackup BY NAME rolls the
 *    vault back to the snapshot the list named (item 4). The model's
 *    backups derivation (name/takenAt/size, oldest first, T3) rides along.
 * 3. WIRING (source scan): the Settings rows (Import starts App's flow,
 *    Share backup through the OS sheet), the ImportSheet's exact desktop
 *    strings + dispatches, the App-held draft with §83's picker guard, and
 *    the §111 pack — ONE share affordance (Email/Messaging retired), the
 *    copy glyph, the brand-blue stroke type set, the Library's long-press
 *    action card.
 *
 * (Fixture dates are far-future-safe by construction: nothing here relies
 * on the 30-day trash purge — the entries are all live.)
 */

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";

/* ── the mocks: the picker's two native seams (D36 — the module must load
 * under plain Node; the parse helpers under test never call them) ──────── */

vi.mock("expo-document-picker", () => ({
  getDocumentAsync: vi.fn(async () => ({ canceled: true, assets: [] })),
}));
vi.mock("expo-file-system/legacy", () => ({
  default: {
    readAsStringAsync: vi.fn(async () => ""),
    EncodingType: { UTF8: "utf8" },
  },
  readAsStringAsync: vi.fn(async () => ""),
  EncodingType: { UTF8: "utf8" },
}));
/* §120: the import flow's failures now resolve through the locale mirror —
   backupImport's import of ./locale brings expo-secure-store into this
   node-pure graph; the theme.test.ts mock pattern covers the native seam
   (the suite's subjects never call it). */
vi.mock("expo-secure-store", () => ({
  getItemAsync: vi.fn(async () => null),
  setItemAsync: vi.fn(async () => undefined),
}));

import {
  ExportEntryFragment,
  ImportBackup,
  New,
  Service,
  type PersistPort,
  type StateEnvelope,
} from "@clavis/core";
import { parseImportPreview, parseImportSummary } from "./backupImport";
import { buildLibraryModel, type BackupRow } from "./libraryModel";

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

/** One vault item in the desktop's own JSON shape. */
function itemJson(id: string, name: string, extra: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id,
    name,
    key: "",
    value: `value-${id}`,
    note: "",
    categoryId: null,
    tags: [],
    isSecret: false,
    pinned: false,
    useCount: 0,
    lastUsedAt: null,
    createdAt: "2026-11-01T10:00:00Z",
    updatedAt: "2026-11-01T10:00:00Z",
    deletedAt: null,
    ...extra,
  };
}

/** One vault group in the desktop's own JSON shape. */
function groupJson(id: string, name: string, itemIds: string[] = []): Record<string, unknown> {
  return {
    id,
    name,
    categoryId: null,
    tags: [],
    itemIds,
    pinned: false,
    useCount: 0,
    lastUsedAt: null,
    createdAt: "2026-11-01T10:00:00Z",
    updatedAt: "2026-11-01T10:00:00Z",
    deletedAt: null,
  };
}

function vaultJson(items: Record<string, unknown>[], groups: Record<string, unknown>[]): string {
  return JSON.stringify(
    {
      schemaVersion: 1,
      appVersion: "1.16.0",
      encryption: { enabled: false },
      settings: { shortcut: "", startWithWindows: false, solidMode: false, glassIntensity: 0, showLast4: true, managerBounds: null },
      categories: [],
      items,
      groups,
    },
    null,
    2,
  );
}

/* The collision clock: T0 < T2 < T3 (ISO strings sort chronologically). */
const T0 = "2026-11-01T08:00:00Z";
const T2 = "2026-11-02T08:00:00Z";
const T3 = "2026-11-03T08:00:00Z";

/**
 * The LIVE phone vault (world A): four items — "mine" (phone-only; merge
 * must never lose it), "fresh" (updated T0 — the incoming T2 is newer and
 * wins), "stale" (updated T3 — the incoming T2 is older and loses), and
 * "keep" (a plain survivor) — plus a classic group.
 */
function liveVaultJson(): string {
  return vaultJson(
    [
      itemJson("mine", "Phone-only item"),
      itemJson("keep", "Kept item"),
      itemJson("fresh", "Fresh live", { updatedAt: T0 }),
      itemJson("stale", "Stale live", { updatedAt: T3 }),
    ],
    [groupJson("g-live", "Live group", ["keep"])],
  );
}

/**
 * The INCOMING desktop backup (world B): one brand-new item, the "fresh"
 * collision with the NEWER side (T2 > T0 — the incoming version wins and
 * is visibly renamed), the "stale" collision with the OLDER side (T2 < T3
 * — the live version stays), plus one brand-new group. Merge math:
 * added 2 (item-new + g-new), updated 1 (fresh), skipped 1 (stale).
 */
function incomingBackupJson(): string {
  return vaultJson(
    [
      itemJson("item-new", "Desktop new item"),
      itemJson("fresh", "Fresh from desktop", { updatedAt: T2 }),
      itemJson("stale", "Stale from desktop", { updatedAt: T2 }),
    ],
    [groupJson("g-new", "Desktop group", ["item-new"])],
  );
}

/** The live world, opened exactly like the app opens it. */
function open() {
  const opened = New("/mem", "0.12.0", memPort());
  if (!opened.ok) throw new Error("store open failed");
  // New() writes the starter vault, so THIS setup import takes its own
  // pre-import backup of the starter — backups[0] after open() is that
  // starter snapshot, and every later snapshot appends after it (the
  // store's oldest-first list order).
  const applied = ImportBackup(opened.store, "replace", liveVaultJson());
  if (!applied.ok) throw new Error(applied.error);
  const service = new Service(opened.store);
  const dispatch = (action: string, payload: Record<string, unknown>) =>
    service.Dispatch(action, JSON.stringify(payload));
  const state = (): StateEnvelope => service.GetState();
  return { store: opened.store, dispatch, state };
}

/* ── 1. the wire readers ─────────────────────────────────────────────────── */

describe("§113 parseImportPreview / parseImportSummary — the node-pure wire readers", () => {
  it("reads a full backup's preview: valid, the counts, no fragment", () => {
    const { dispatch } = open();
    const r = dispatch("importBackupPreview", { json: incomingBackupJson() });
    const preview = parseImportPreview(r);
    expect(preview.valid).toBe(true);
    expect(preview.error).toBe("");
    expect(preview.items).toBe(3);
    expect(preview.groups).toBe(1);
    expect(preview.categories).toBe(0);
    expect(preview.fragment).toBeNull();
  });

  it("reads a clavis-fragment's preview: the scope announces itself (merge-only)", () => {
    const { store, dispatch } = open();
    const frag = ExportEntryFragment(store, "item", "mine");
    if (!frag.ok) throw new Error(frag.error);
    const r = dispatch("importBackupPreview", { json: frag.target.body });
    const preview = parseImportPreview(r);
    expect(preview.valid).toBe(true);
    expect(preview.fragment).toEqual({ type: "item", name: "Phone-only item" });
  });

  it("reads the pinned invalid message verbatim for garbage (nothing was touched)", () => {
    const { dispatch } = open();
    const r = dispatch("importBackupPreview", { json: "not json at all" });
    const preview = parseImportPreview(r);
    expect(preview.valid).toBe(false);
    expect(preview.error).toBe("Not a valid Clavis backup file.");
  });

  it("falls back honestly on a malformed envelope", () => {
    const preview = parseImportPreview({ ok: true, preview: null });
    expect(preview.valid).toBe(false);
    expect(preview.error).toBe("Not a valid Clavis backup file.");
    const empty = parseImportSummary({ ok: true });
    expect(empty).toBeNull();
  });
});

/* ── 2. the imports + the restore, through the real service ─────────────── */

describe("§113 import MERGE into a live vault (the checklist's item 2)", () => {
  it("says Added/updated/skipped exactly: the new ids add, the newer side of each collision wins", () => {
    const { dispatch } = open();
    const r = dispatch("importBackup", { mode: "merge", json: incomingBackupJson() });
    expect(r["ok"]).toBe(true);
    const summary = parseImportSummary(r);
    expect(summary).toEqual({ added: 2, updated: 1, skipped: 1 });
  });

  it("loses nothing the phone added: the phone-only item stays live", () => {
    const { dispatch } = open();
    const r = dispatch("importBackup", { mode: "merge", json: incomingBackupJson() });
    const model = buildLibraryModel(r["state"] as StateEnvelope);
    expect(model.rows.map((row) => row.id)).toContain("mine");
    expect(model.rows.map((row) => row.id)).toContain("item-new");
    expect(model.rows.map((row) => row.id)).toContain("g-new");
  });

  it("keeps the NEWER side of each collision, both directions", () => {
    const { dispatch } = open();
    const r = dispatch("importBackup", { mode: "merge", json: incomingBackupJson() });
    const model = buildLibraryModel(r["state"] as StateEnvelope);
    // fresh: the incoming T2 beat the live T0 — the desktop rename shows.
    expect(model.rowById.get("fresh")?.name).toBe("Fresh from desktop");
    // stale: the live T3 beat the incoming T2 — the live name stays.
    expect(model.rowById.get("stale")?.name).toBe("Stale live");
  });

  it("lands the pre-import backup in the backups list afterwards (the checklist's item 3)", () => {
    const { dispatch, state } = open();
    const before = buildLibraryModel(state()).backups.length;
    const r = dispatch("importBackup", { mode: "merge", json: incomingBackupJson() });
    const model = buildLibraryModel(r["state"] as StateEnvelope);
    expect(model.backups.length).toBe(before + 1);
  });
});

describe("§113 import REPLACE into a live vault (the checklist's item 3)", () => {
  it("counts everything the backup brought, and the vault becomes the backup's world", () => {
    const { dispatch } = open();
    const r = dispatch("importBackup", { mode: "replace", json: incomingBackupJson() });
    expect(r["ok"]).toBe(true);
    expect(parseImportSummary(r)).toEqual({ added: 4, updated: 0, skipped: 0 });
    const model = buildLibraryModel(r["state"] as StateEnvelope);
    expect(model.rows.map((row) => row.id).sort()).toEqual(["fresh", "g-new", "item-new", "stale"]);
    // The phone's world is gone from the live list (it lives on in the
    // pre-import backup) — "mine" and the live group are not live anymore.
    expect(model.rows.map((row) => row.id)).not.toContain("mine");
    expect(model.rows.map((row) => row.id)).not.toContain("g-live");
  });

  it("shows the confirmation's other half: a pre-import backup of the phone's vault appears — and restoring it brings the phone's world back", () => {
    const { dispatch } = open();
    const r = dispatch("importBackup", { mode: "replace", json: incomingBackupJson() });
    expect(r["ok"]).toBe(true);
    const model = buildLibraryModel(r["state"] as StateEnvelope);
    // The list: [the starter snapshot (open()'s own setup), the phone's
    // pre-import world] — the NEWEST one is the pre-import backup the
    // confirmation promised ("A backup of your current data is made first,
    // either way.").
    expect(model.backups.length).toBe(2);
    const snapshot = model.backups[model.backups.length - 1]!.name;
    const restored = dispatch("restoreBackup", { name: snapshot });
    expect(restored["ok"]).toBe(true);
    const rolled = buildLibraryModel(restored["state"] as StateEnvelope);
    expect(rolled.rows.map((row) => row.id)).toContain("mine");
    expect(rolled.rows.map((row) => row.id)).toContain("g-live");
  });
});

describe("§113 restoreBackup BY NAME — the round-trip (the checklist's item 4)", () => {
  /** The list after a merge: [open()'s own starter snapshot, the pre-import
   *  snapshot of the live world] — the NEWEST is what the owner restores to
   *  undo the import. (A plain updateItem takes no second snapshot: the
   *  daily backup is one-per-day, and the starter already spent today's.) */
  function listedAfterMerge() {
    const { dispatch, state } = open();
    const merged = dispatch("importBackup", { mode: "merge", json: incomingBackupJson() });
    if (merged["ok"] !== true) throw new Error("merge failed");
    return { dispatch, model: buildLibraryModel(state()) };
  }

  it("the model's backups derive from the store's list: name/takenAt/size, oldest first, no values (T3)", () => {
    const { model } = listedAfterMerge();
    expect(model.backups.length).toBe(2);
    expect(model.backups[0]!.name < model.backups[1]!.name).toBe(true);
    const backup: BackupRow = model.backups[1]!;
    expect(backup.name).toMatch(/^clavis-data-\d{8}-\d{6}\.json$/);
    expect(backup.takenAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    expect(backup.sizeBytes).toBeGreaterThan(0);
    for (const row of model.backups) {
      expect((row as BackupRow & { value?: string }).value).toBeUndefined();
    }
  });

  it("import → regret → restore by the list's name → the vault rolls back to the pre-import world", () => {
    const { dispatch, model: merged } = listedAfterMerge();
    // The merge landed (the desktop world joined the phone's).
    expect(merged.rows.map((row) => row.id)).toContain("item-new");
    expect(merged.rows.map((row) => row.id)).toContain("g-new");
    // The NEWEST snapshot is the pre-import world (the oldest is open()'s
    // own starter snapshot).
    const snapshot = merged.backups[merged.backups.length - 1]!.name;

    // The restore, exactly as the Settings list wires it: by name.
    const r = dispatch("restoreBackup", { name: snapshot });
    expect(r["ok"]).toBe(true);
    const model = buildLibraryModel(r["state"] as StateEnvelope);
    // The vault rolled back to the pre-import world: the merged entries
    // are gone, every live-world entry is intact.
    expect(model.rows.map((row) => row.id)).not.toContain("item-new");
    expect(model.rows.map((row) => row.id)).not.toContain("g-new");
    expect(model.rowById.get("keep")?.name).toBe("Kept item");
    expect(model.rows.map((row) => row.id)).toContain("mine");
    expect(model.rows.map((row) => row.id)).toContain("g-live");
    // And the restore itself snapshotted (pre-restore) — the list grew.
    expect(model.backups.length).toBe(3);
  });

  it("refuses an unknown name with the core's own error (nothing changes)", () => {
    const { dispatch, state } = open();
    const r = dispatch("restoreBackup", { name: "not-a-backup.json" });
    expect(r["ok"]).toBe(false);
    expect(r["error"]).toBe("Invalid backup name");
    const model = buildLibraryModel(state());
    expect(model.rows.map((row) => row.id)).toContain("mine");
  });
});

/* ── 3. the wiring scan (D36 source discipline) ─────────────────────────── */

describe("§113 the wiring scan (D36 source discipline)", () => {
  const src = (rel: string): string => readFileSync(join(__dirname, rel), "utf8");

  it("SettingsScreen: the Import row starts App's flow; Share backup rides the OS sheet; the backups list restores by name", () => {
    const view = src("../ui/SettingsScreen.tsx");
    expect(view).toContain("onPress={onImportStart}");
    expect(view).toContain("t.dataTools.importBackup");
    expect(view).toContain("t.dataTools.shareBackup");
    expect(view).toContain('dispatch("restoreBackup"');
    expect(view).toContain("t.dataTools.restored(backup.name)");
    expect(view).toContain("onVaultMutation()");
    // The restore's toast rides the extracted Toast surface.
    expect(view).toContain("<Toast toast={toast} onDismiss={dismiss} />");
  });

  it("ImportSheet: the desktop's exact sentences, both dispatches, the fragment's merge-only branch", () => {
    const view = src("../ui/ImportSheet.tsx");
    expect(view).toContain('dispatch("importBackupPreview"');
    expect(view).toContain('dispatch("importBackup", { mode, json: draft.text }');
    expect(view).toContain("t.dataTools.contains(");
    expect(view).toContain("t.dataTools.replaceDiscards(");
    expect(view).toContain("t.dataTools.preImportNote");
    expect(view).toContain("t.dataTools.imported(");
    expect(view).toContain('apply("merge")');
    expect(view).toContain('apply("replace")');
    // A fragment is not a vault: Replace-everything is withheld.
    expect(view).toContain("preview.fragment === null");
  });

  it("App holds the draft and owns §83's picker cycle; the shell mounts the sheet, re-reads on apply, and the summary rides the draft (remount-safe)", () => {
    const app = src("../App.tsx");
    expect(app).toContain("setImportDraft(");
    expect(app).toContain("pickAndReadBackup()");
    expect(app).toContain("reopenAfterPicker");
    expect(app).toContain("settingsImportBusyRef.current");
    expect(app).toContain("onImportApplied={handleImportApplied}");
    expect(app).toContain("appliedSummary: null");
    const shell = src("../ui/TabShell.tsx");
    expect(shell).toContain("<ImportSheet");
    expect(shell).toContain("onImportStart={onImportStart}");
    expect(shell).toContain("refresh();");
    expect(shell).toContain("onImportApplied(summary)");
  });

  it("§111.1: ONE share affordance — the Email/Messaging buttons and their strings are gone", () => {
    const detail = src("../ui/EntryDetail.tsx");
    expect(detail).toContain("await Share.share({ message: body, title: sheetTitle })");
    expect(detail).not.toContain("Linking");
    expect(detail).not.toContain("shareEmail");
    expect(detail).not.toContain("shareMessage");
    expect(detail).not.toContain("emailNoApp");
    expect(detail).not.toContain("messageNoApp");
    const stringsFile = src("../strings.ts");
    expect(stringsFile).not.toContain("shareEmail:");
    expect(stringsFile).not.toContain("messageNoApp:");
    // The share backup row keeps the plaintext warning beneath it.
    expect(src("../ui/SettingsScreen.tsx")).toContain("t.strings.export.plaintextWarning");
  });

  it("§111.3: the type set — five kinds, the brand pair, the document distinction (Build Session 26: the LUCIDE swap — the pack's marks flow through ui/icons.tsx, and the brand pair is the STROKE color now: dark:text-brandNight)", () => {
    const glyphs = src("../ui/TypeGlyph.tsx");
    expect(glyphs).toContain('"secret" | "text" | "group" | "document" | "folder"');
    expect(glyphs).toContain("dark:text-brandNight");
    expect(glyphs).toContain("isDocument?: boolean");
    // The pack seam: the desktop's own Lucide marks, deep-imported (the
    // §3.5 cold-start budget refuses the 1,600-icon barrel) and bridged
    // once through NativeWind's cssInterop (className → size + stroke).
    const pack = src("../ui/icons.tsx");
    expect(pack).toContain('from "lucide-react-native/dist/esm/icons/key"');
    expect(pack).toContain('from "lucide-react-native/dist/esm/icons/align-left"');
    expect(pack).toContain('from "lucide-react-native/dist/esm/icons/layers"');
    expect(pack).toContain('from "lucide-react-native/dist/esm/icons/file-text"');
    expect(pack).toContain('from "lucide-react-native/dist/esm/icons/folder"');
    expect(pack).toContain('from "lucide-react-native/dist/esm/icons/copy"');
    const tailwind = src("../../tailwind.config.ts");
    // M1 re-aim (§138): the slot's INTENT — brand strokes stay readable on
    // the dark surfaces — now reads the D1 accessible brand FOREGROUND
    // (colorAccentText #8FB6F5, 7.7:1 on the new panel); dark.colorPrimary
    // became the deep #175DDC FILL, ~2:1 under an icon stroke.
    expect(tailwind).toContain('brandNight: "dark.colorAccentText"');
    // The callers that know the document distinction pass it. (v0.15.0
    // §118: the Library's row anatomy lives in ui/EntryRow.tsx now — the
    // extraction the tree demanded; the scan follows the wiring.)
    expect(src("../ui/EntryRow.tsx")).toContain("isDocument={row.isDocument}");
    /* UX16 A2 (§171): the QuickSheet's clause died with the sheet — the
     * document distinction rides the surviving rows + the action cards. */
    expect(src("../ui/LibraryHome.tsx")).toContain("isDocument={actionRow.isDocument}");
    expect(src("../ui/TrashView.tsx")).toContain("isDocument={row.isDocument}");
  });

  it("§111.4: the material copy glyph replaces the COPY text affordances", () => {
    /* UX Round 14 A1 (§154): the three row-copy seats' glyphs stepped to
     * the large form (<CopyGlyph large />) — the pin re-aimed in place,
     * the §138 discipline (the superseded source pin follows the truth). */
    expect(src("../ui/EntryRow.tsx")).toContain("<CopyGlyph large />");
    expect(src("../ui/EntryDetail.tsx")).toContain("<CopyGlyph large />");
    // The glyph itself is the two-page mark, in the brand pair.
    const glyphs = src("../ui/TypeGlyph.tsx");
    expect(glyphs).toContain("export function CopyGlyph({ large }: { large?: boolean })");
  });

  it("§111.5: long-press row actions in the Library — the sheet's card reused, all four actions wired", () => {
    // (v0.15.0 §118: the row's own long-press wiring lives in ui/EntryRow.tsx
    // after the extraction; the card and its actions stay in the home.
    // §174 re-aim: the row's verbs now take the ROW — the stable-callback
    // contract the memoized row needs — so the press site wraps the arg.)
    const home = src("../ui/LibraryHome.tsx");
    const row = src("../ui/EntryRow.tsx");
    expect(row).toContain("onLongPress={() => onLongPress(row)}");
    expect(home).toContain("<ActionCard ");
    expect(home).toContain("t.quick.actionCopy");
    /* UX Round 17 (§194 ask 5) re-aim BY NAME: the Favorite action speaks
     * the guarded form — the cap's refusal rides the same verb (the pin
     * toggle itself is unchanged). */
    expect(home).toContain("onTogglePin(dispatch, row, { model, refused: () => showToast(t.quick.pinCapToast) });");
    expect(home).toContain("t.quick.actionEdit");
    expect(home).toContain("handleRowDelete(actionRow)");
    // Back closes the card first.
    expect(home).toContain("if (actionRow !== null) {");
    /* UX16 A2 (§171): the sheet's card died with the sheet — the SAME
     * ActionCard carries the Library's + Favorites' + Recent's cards. */
    expect(src("../ui/FavoritesView.tsx")).toContain('<ActionCard closeLabel={t.quick.close}');
    expect(src("../ui/RecentView.tsx")).toContain('<ActionCard closeLabel={t.quick.close}');
  });

  it("§119 (Session 26 part 2): the consumers' text pseudo-glyphs are retired — every drawn-character stand-in (‹ › × ✓ + ▾ ▸ ≡) renders the pack's marks, imported by name from ui/icons.tsx", () => {
    // The swap's second half: the rows, sheets, tree and settings no
    // longer render text characters as icons — each consumer imports
    // the pack's components through the one seam (D36: the wiring is
    // pinned where it lives).
    expect(src("../ui/EditorSheet.tsx")).toContain('from "./icons"');
    expect(src("../ui/EntryDetail.tsx")).toContain('from "./icons"');
    expect(src("../ui/EntryRow.tsx")).toContain('from "./icons"');
    expect(src("../ui/LibraryHome.tsx")).toContain('from "./icons"');
    expect(src("../ui/SettingsScreen.tsx")).toContain('from "./icons"');
    expect(src("../ui/TreeList.tsx")).toContain('from "./icons"');
    // And no rendered pseudo-glyph remains in any consumer: a JSX text
    // child (‹ › × ✓ + ▾ ▸ ≡ between tags), not a comment's prose.
    for (const view of [
      "../ui/EditorSheet.tsx",
      "../ui/EntryDetail.tsx",
      "../ui/EntryRow.tsx",
      "../ui/LibraryHome.tsx",
      "../ui/SettingsScreen.tsx",
      "../ui/TreeList.tsx",
    ]) {
      for (const glyph of [">✓<", ">‹<", ">›<", ">×<", ">▾<", ">▸<", ">≡<"]) {
        expect(src(view)).not.toContain(glyph);
      }
    }
  });
});
