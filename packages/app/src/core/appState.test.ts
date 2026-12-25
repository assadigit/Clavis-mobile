/**
 * The §137 M2 keep-my-edit suite — the spec's four pins, plus the machine,
 * the persistence, and the wiring scans:
 *
 * 1. background → active WITHIN grace: the tree intact (NO remount). The
 *    identity rule is pinned at its two real seats: rootRender (the pure
 *    decision the render follows — a masked phase with a LIVE session
 *    answers "shell-masked", the shell STAYS MOUNTED under the overlay)
 *    and App.tsx's render scan (the shell + MaskOverlay as fragment
 *    siblings; the pre-§137 swap line is asserted GONE). A regression to
 *    the swap fails here — a remount is a failure, not a pass.
 * 2. beyond grace (graceExpired): masked + DROPPED — today's re-lock, the
 *    snapshot cleared with it (D18's bound owns the edit's end).
 * 3. cold start with a persisted draft: restored — same-vault only, the
 *    row re-resolved against the fresh model, a vanished row refuses the
 *    editor (the tab still restores), the create targets literal.
 * 4. save/discard/explicit close clears the persisted copy (TabShell's
 *    editor-null effect, source-scanned).
 *
 * Node-pure (D36): the machine and rootRender are pure functions; the
 * secure-store verbs run against a faithful mock (the vaults.test.ts
 * pattern); the wiring pins are the §114 source-scan discipline.
 */

import { beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

/* ── the mocks (the vaults.test.ts pattern) ───────────────────────── */

const secureStore = vi.hoisted(() => {
  const items = new Map<string, string>();
  return {
    items,
    getItemAsync: vi.fn(async (key: string) => items.get(key) ?? null),
    setItemAsync: vi.fn(async (key: string, value: string) => void items.set(key, value)),
    deleteItemAsync: vi.fn(async (key: string) => void items.delete(key)),
  };
});
vi.mock("expo-secure-store", () => secureStore);

/* ── the real code under test ─────────────────────────────────────────── */

import {
  appSwitchDecision,
  BACKGROUND_GRACE_MS,
  rootRender,
  type AppListenerState,
} from "./appStateModel";
import {
  captureEditorSnapshot,
  clearEditorSnapshot,
  loadEditorSnapshotRaw,
  parseSnapshot,
  registerDraftReporter,
  registerShellReporter,
  resolveRestoredEditorTarget,
  type SerializedEditorTarget,
} from "./uiState";
import { createDraft, isDraftDirty, type EditorDraft } from "./editorGuard";
import type { LibraryRow } from "./libraryModel";

beforeEach(() => {
  secureStore.items.clear();
  vi.clearAllMocks();
});

/* ── 1. the machine: the decision table ─────────────────────────────────── */

describe("appStateModel — the §137 decision table", () => {
  const alive: AppListenerState = { sessionAlive: true, phaseKind: "ready" };

  it("background NEVER drops — mask + capture + grace armed (the quick switch)", () => {
    const d = appSwitchDecision(alive, { type: "background" });
    expect(d.mask).toBe(true);
    expect(d.captureSnapshot).toBe(true);
    expect(d.startGrace).toBe(true);
    expect(d.dropSession, "§137: the background event itself must never drop the session").toBe(false);
    expect(d.liftToReady).toBe(false);
    expect(d.reboot).toBe(false);
  });

  it("active within grace: the mask LIFTS, the snapshot clears (memory wins)", () => {
    const d = appSwitchDecision({ sessionAlive: true, phaseKind: "mask" }, { type: "active" });
    expect(d.liftToReady).toBe(true);
    expect(d.clearSnapshot, "in-memory wins — the snapshot only serves process death").toBe(true);
    expect(d.cancelGrace).toBe(true);
    expect(d.reboot, "no boot — the tree never left").toBe(false);
    expect(d.dropSession).toBe(false);
  });

  it("graceExpired: the deliberate re-lock — drop + mask stays + the snapshot clears", () => {
    const d = appSwitchDecision({ sessionAlive: true, phaseKind: "mask" }, { type: "graceExpired" });
    expect(d.dropSession, "D18 kept as a bound: 5 minutes is the limit").toBe(true);
    expect(d.mask).toBe(true);
    expect(d.clearSnapshot, "the drop is a re-lock — the draft dies by design").toBe(true);
  });

  it("active beyond grace (masked, no session): today's guarded re-boot", () => {
    const d = appSwitchDecision({ sessionAlive: false, phaseKind: "mask" }, { type: "active" });
    expect(d.reboot).toBe(true);
    expect(d.cancelGrace).toBe(true);
    expect(d.liftToReady).toBe(false);
  });

  it("a stray active with nothing masked is a no-op (disarm only)", () => {
    const d = appSwitchDecision(alive, { type: "active" });
    expect(d.cancelGrace).toBe(true);
    expect(d.reboot).toBe(false);
    expect(d.mask).toBe(false);
    expect(d.liftToReady).toBe(false);
  });

  it("the grace bound is 5 minutes — the spec's named constant", () => {
    expect(BACKGROUND_GRACE_MS).toBe(5 * 60 * 1000);
  });
});

/* ── 2. rootRender: the identity rule ──────────────────────────────────── */

describe("rootRender — the identity rule (a remount is a failure)", () => {
  it("a masked phase with a LIVE session keeps the shell mounted (the overlay, never a swap)", () => {
    expect(rootRender("mask", true)).toBe("shell-masked");
  });

  it("ready with a live session: the plain shell", () => {
    expect(rootRender("ready", true)).toBe("shell");
  });

  it("a masked phase with NO session is the standalone mask (the grace drop / boot)", () => {
    expect(rootRender("mask", false)).toBe("mask");
    expect(rootRender("boot", false)).toBe("mask");
    expect(rootRender("boot", true)).toBe("mask");
  });

  it("a raced ready-without-session falls back to the mask", () => {
    expect(rootRender("ready", false)).toBe("mask");
  });

  it("the phase screens own their roots", () => {
    expect(rootRender("welcome", false)).toBe("welcome");
    expect(rootRender("keyloss", false)).toBe("keyloss");
    expect(rootRender("loadfailed", false)).toBe("loadfailed");
  });
});

/* ── 3. the persistence: capture → load → clear (mocked secure-store) ───── */

const DRAFT_WITH_SECRET: EditorDraft = {
  ...createDraft(),
  name: "Half-typed token",
  value: "super-secret-draft-value",
  fields: [{ name: "City", value: "Tehran" }],
};

function armReporters(editor: SerializedEditorTarget | null, draft: EditorDraft | null) {
  const unregisterShell = registerShellReporter(() => ({ tab: "settings", editor }));
  const unregisterDraft = registerDraftReporter(() => draft);
  return () => {
    unregisterShell();
    unregisterDraft();
  };
}

describe("uiState — the process-death net", () => {
  it("capture → raw load round-trips the snapshot (target + draft + tab + vaultId)", async () => {
    const teardown = armReporters({ mode: "editItem", rowId: "item-7" }, DRAFT_WITH_SECRET);
    await captureEditorSnapshot("vault-a");
    const loaded = await loadEditorSnapshotRaw();
    teardown();
    expect(loaded).not.toBeNull();
    expect(loaded?.vaultId).toBe("vault-a");
    expect(loaded?.tab).toBe("settings");
    expect(loaded?.editor).toEqual({ mode: "editItem", rowId: "item-7" });
    expect(loaded?.draft?.name).toBe("Half-typed token");
    expect(loaded?.draft?.value).toBe("super-secret-draft-value");
  });

  it("no editor open (or no shell mounted): the capture CLEARS any stale item", async () => {
    secureStore.items.set("clavis.mobile.ui-state", "stale");
    const teardown = armReporters(null, null);
    await captureEditorSnapshot("vault-a");
    teardown();
    expect(await loadEditorSnapshotRaw()).toBeNull();
  });

  it("a dead reporter never answers: unregistered reporters capture as empty → clear", async () => {
    const teardown = armReporters({ mode: "editItem", rowId: "x" }, DRAFT_WITH_SECRET);
    await captureEditorSnapshot("vault-a");
    teardown(); // the shell unmounts — its reporter dies with it
    await captureEditorSnapshot("vault-a");
    expect(await loadEditorSnapshotRaw()).toBeNull();
  });

  it("clearEditorSnapshot deletes the item", async () => {
    const teardown = armReporters({ mode: "newItem" }, DRAFT_WITH_SECRET);
    await captureEditorSnapshot("vault-a");
    teardown();
    await clearEditorSnapshot();
    expect(await loadEditorSnapshotRaw()).toBeNull();
  });

  it("parseSnapshot refuses corrupt/foreign payloads (never opens)", () => {
    expect(parseSnapshot("not json")).toBeNull();
    expect(parseSnapshot("{}")).toBeNull();
    expect(parseSnapshot(JSON.stringify({ vaultId: 1, tab: "home" }))).toBeNull();
    expect(parseSnapshot(JSON.stringify({ vaultId: "v", tab: "mars" }))).toBeNull();
    expect(parseSnapshot(JSON.stringify({ vaultId: "v", tab: "home", editor: { mode: "nonsense" } }))).toBeNull();
  });
});

/* ── 4. the restore resolution ──────────────────────────────────────────── */

const row = (id: string, kind: "item" | "group"): LibraryRow => ({ id, kind, name: `Row ${id}` }) as LibraryRow;

const rowById = new Map<string, LibraryRow>([
  ["i1", row("i1", "item")],
  ["g1", row("g1", "group")],
]);

describe("resolveRestoredEditorTarget", () => {
  it("an edit target re-resolves the row from the FRESH model (item and group)", () => {
    expect(resolveRestoredEditorTarget({ mode: "editItem", rowId: "i1" }, rowById)).toEqual({
      mode: "editItem",
      row: rowById.get("i1"),
    });
    expect(resolveRestoredEditorTarget({ mode: "editGroup", rowId: "g1" }, rowById)).toEqual({
      mode: "editGroup",
      row: rowById.get("g1"),
    });
  });

  it("a vanished row refuses the editor (the row was deleted — no restore)", () => {
    expect(resolveRestoredEditorTarget({ mode: "editItem", rowId: "gone" }, rowById)).toBeNull();
  });

  it("a missing rowId refuses the edit target", () => {
    expect(resolveRestoredEditorTarget({ mode: "editItem" }, rowById)).toBeNull();
  });

  it("the create targets are literal (newMember needs its groupId)", () => {
    expect(resolveRestoredEditorTarget({ mode: "newItem" }, rowById)).toEqual({ mode: "newItem" });
    expect(resolveRestoredEditorTarget({ mode: "newGroup" }, rowById)).toEqual({ mode: "newGroup" });
    expect(resolveRestoredEditorTarget({ mode: "newFolder" }, rowById)).toEqual({ mode: "newFolder" });
    expect(resolveRestoredEditorTarget({ mode: "newMember" }, rowById)).toBeNull();
    expect(resolveRestoredEditorTarget({ mode: "newMember", groupId: "g1" }, rowById)).toEqual({
      mode: "newMember",
      groupId: "g1",
    });
  });
});

/* ── 5. the spec's restore-scenario pin (the end-to-end shape) ─────────── */

describe("the cold-start restore scenario (the spec's pin 3)", () => {
  it("a same-vault snapshot restores its target + draft; another vault's never opens", async () => {
    // The process-death state: a background capture under vault-a.
    const teardown = armReporters({ mode: "editItem", rowId: "i1" }, DRAFT_WITH_SECRET);
    await captureEditorSnapshot("vault-a");
    teardown();

    const raw = await loadEditorSnapshotRaw();
    expect(raw).not.toBeNull();
    // The vault gate (App's adopt hand-off): the CURRENT vault decides.
    const currentVault = "vault-a";
    if (raw === null || raw.editor === null || raw.vaultId !== currentVault) {
      // The stale-draft branch: the snapshot is discarded and cleared.
      await clearEditorSnapshot();
      expect((await loadEditorSnapshotRaw())).toBeNull();
      return;
    }
    const target = resolveRestoredEditorTarget(raw.editor, rowById);
    expect(target).toEqual({ mode: "editItem", row: rowById.get("i1") });
    // The restored draft carries the typed state — the dirty guard sees
    // it against the row-derived initial exactly as the sheet would.
    const restored = raw.draft;
    expect(restored?.name).toBe("Half-typed token");
    expect(isDraftDirty(createDraft(), restored as EditorDraft)).toBe(true);
    await clearEditorSnapshot();
  });

  it("the same-walk with the OTHER vault: the snapshot is refused, cleared, never opened", async () => {
    const teardown = armReporters({ mode: "editItem", rowId: "i1" }, DRAFT_WITH_SECRET);
    await captureEditorSnapshot("vault-a");
    teardown();
    const raw = await loadEditorSnapshotRaw();
    const currentVault = "vault-b";
    const opens = raw !== null && raw.editor !== null && raw.vaultId === currentVault;
    expect(opens, "a stale draft from another vault never opens").toBe(false);
    await clearEditorSnapshot();
    expect(await loadEditorSnapshotRaw()).toBeNull();
  });
});

/* ── 6. the wiring scans (the §114 source-scan discipline) ──────────────── */

describe("the §137 M2 wiring scans (D36 source discipline)", () => {
  const src = (rel: string): string => readFileSync(join(__dirname, rel), "utf8");

  it("App.tsx's render follows rootRender — the shell + MaskOverlay are FRAGMENT SIBLINGS (the identity rule)", () => {
    const app = src("../App.tsx");
    // The decision is computed from the live phase + session…
    expect(app).toContain("const root = rootRender(phase.kind, session !== null);");
    // …the masked-with-live-session answer paints the overlay OVER the
    // still-mounted shell (never a swap — the old ternary head is gone).
    expect(app).toContain('root === "shell-masked" ? (');
    expect(app).toContain("<MaskOverlay />");
    expect(
      app.includes('phase.kind === "boot" || phase.kind === "mask" ? (\\n              <MaskScreen />'),
      "the pre-§137 swap (boot||mask ⇒ MaskScreen) must be gone from the render",
    ).toBe(false);
    // The shell's mount never depends on the mask phase: both answers ride
    // the session-alive branch.
    expect(app).toMatch(/root === "mask" \? \(\s*[\s\S]{0,400}?<MaskScreen \/>\s*\) : session !== null \? \(/);
  });

  it("App.tsx's listener applies the machine's decisions (capture → mask → grace; NO drop on background)", () => {
    const app = src("../App.tsx");
    expect(app).toContain("applySwitch(");
    expect(app).toContain("appSwitchDecision(");
    // The background handler itself must not call dropSession directly —
    // the ONLY drop on the switch path is the grace expiry's.
    const listenerBody = app.slice(app.indexOf('AppState.addEventListener("change"'), app.indexOf("return () => {", app.indexOf('AppState.addEventListener("change"')));
    expect(listenerBody.includes("dropSession()"), "the listener body must not drop directly").toBe(false);
    // The grace expiry's timeout body: clear + mask + drop (D18's bound).
    const armBody = app.slice(app.indexOf("graceTimerRef.current = setTimeout"), app.indexOf("}, BACKGROUND_GRACE_MS);"));
    expect(armBody).toContain("clearEditorSnapshot()");
    expect(armBody).toContain("dropSession()");
  });

  it("App.tsx's restore: the snapshot loads BEFORE the first boot; the adopt gates on vaultId and consumes once", () => {
    const app = src("../App.tsx");
    expect(app).toContain("void loadEditorSnapshotRaw().then((snap) => {");
    expect(app).toContain("pendingRestoreRef.current = snap;");
    expect(app).toContain("snap.vaultId === next.vaultId");
    expect(app).toContain("restoreConsumedRef.current = true;");
  });

  it("TabShell: the shell reporter registers its live tab + serialized editor; the editor close clears the snapshot", () => {
    const shell = src("../ui/TabShell.tsx");
    expect(shell).toContain("registerShellReporter(() => ({");
    expect(shell).toContain("tab: activeTab,");
    // The editor-null effect = the spec's "cleared on save/discard/explicit
    // close" (every close path lands on setEditor(null)).
    expect(shell).toMatch(/if \(editor === null\) \{\s*\n\s*void clearEditorSnapshot\(\);/);
    // The restore seeds are mount-time only.
    expect(shell).toContain("restored?.tab ?? \"home\"");
    expect(shell).toContain("resolveRestoredEditorTarget(restored.editor, getModel().rowById)");
    expect(shell).toContain("onRestoreConsumed={() => setRestoredDraft(null)}");
  });

  it("EditorSheet: the restoreDraft seeds + the live draft reporter + the one-shot consumption", () => {
    const sheet = src("../ui/EditorSheet.tsx");
    // The reporter: a ref kept current on every render, registered once.
    expect(sheet).toContain("const draftRef = useRef<EditorDraft>(draft);");
    expect(sheet).toContain("draftRef.current = draft;");
    expect(sheet).toContain("useEffect(() => registerDraftReporter(() => draftRef.current), []);");
    // The consumption: the first mount spends the one-shot restore.
    expect(sheet).toMatch(/onRestoreConsumed\?\.\(\);/);
    // The seeds: the persisted draft wins over the row-derived initial
    // (the owner's typed state is exactly what must come back).
    expect(sheet).toContain("restoreDraft?.name ?? initial.name");
    expect(sheet).toContain("restoreDraft?.value ?? initial.value");
    expect(sheet).toContain("restoreDraft?.fields ?? initial.fields");
    expect(sheet).toContain("restoreDraft?.visibility ?? initial.visibility");
  });

  it("the grace constant is imported by App (the timer arms on the machine's bound)", () => {
    const app = src("../App.tsx");
    expect(app).toContain("BACKGROUND_GRACE_MS");
    expect(app).toContain("}, BACKGROUND_GRACE_MS);");
  });
});
