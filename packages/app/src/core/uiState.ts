/**
 * The §137 keep-my-edit persistence (M2 — the process-death safety net).
 *
 * On background the editor's transient state — the EditorTarget, the
 * assembled draft (core/editorGuard.ts's EditorDraft shape, value and
 * custom fields included), and the active tab — persists to
 * expo-secure-store under ONE dedicated item (the theme/locale KV
 * precedent); on the next COLD boot, after the vault opens, a snapshot
 * that belongs to the CURRENT vault restores the editor with it (a stale
 * draft from another vault never opens — the vaultId gate). PRIVACY
 * (§137, recorded): the draft may contain secret values; secure-store is
 * Keystore-encrypted at rest, device-only — the same class of device-local
 * exposure as the vault file itself; the copy clears on save/discard/close
 * and on every return-to-foreground (in-memory wins — the snapshot only
 * serves process death).
 *
 * Node-pure wiring (D36): the mounted TabShell/EditorSheet REGISTER
 * reporters here (a live getter each — the capture reads them on
 * background); the secure-store verbs are async. FAITHFUL MOCKS of
 * expo-secure-store run the suite (the vaults.test.ts pattern).
 */

import * as SecureStore from "expo-secure-store";
import type { EditorDraft } from "./editorGuard";
import type { LibraryRow } from "./libraryModel";
import type { EditorTarget } from "../ui/EditorSheet";

/** The secure-store item (never the keyPort's KEY_ITEM — that one is wiped). */
const UI_STATE_ITEM = "clavis.mobile.ui-state";

/* ── the snapshot shape ───────────────────────────────────────────────── */

/** The tab bar's kinds (TabShell's TabKind, defined here to keep this
 *  module import-clean of React Native). */
export type ShellTab = "home" | "favorites" | "shared" | "settings" | "recent";

const TABS: ReadonlySet<string> = new Set(["home", "favorites", "shared", "settings", "recent"]);

/** The editor target, serialized: the create targets are literal; the edit
 *  targets carry the row's id (the row itself re-resolves from the fresh
 *  model at restore — a snapshot never resurrects stale row bytes). */
export interface SerializedEditorTarget {
  readonly mode:
    | "newItem"
    | "newGroup"
    | "newFolder"
    | "newMember"
    | "editItem"
    | "editGroup"
    /* UX Round 17 (§194 ask 4): the folder editor — the folder re-resolves
     * by id like a row target (the create targets stay literal). */
    | "editCategory";
  readonly rowId?: string;
  /** newMember's group (the create target's own reference). */
  readonly groupId?: string;
  /** editCategory's folder (UX Round 17 — the edit target's own reference). */
  readonly categoryId?: string;
}

/** What a background capture writes. */
export interface EditorSnapshot {
  /** The gate: a snapshot of ANOTHER vault never opens (§137). */
  readonly vaultId: string;
  readonly tab: ShellTab;
  readonly editor: SerializedEditorTarget | null;
  readonly draft: EditorDraft | null;
}

/* ── the live reporters (registered by the mounted components) ─────────── */

/** What the shell reports: its tab + its serialized editor target. */
export interface ShellUiState {
  readonly tab: ShellTab;
  readonly editor: SerializedEditorTarget | null;
}

let shellReporter: (() => ShellUiState | null) | null = null;
let draftReporter: (() => EditorDraft | null) | null = null;

/** TabShell registers its live state getter; the unregister runs on
 *  unmount (a dead reporter must never answer a capture). */
export function registerShellReporter(fn: () => ShellUiState | null): () => void {
  shellReporter = fn;
  return () => {
    if (shellReporter === fn) {
      shellReporter = null;
    }
  };
}

/** EditorSheet registers its live draft getter (the sheet's own closure —
 *  its states die with the mount, so does the registration). */
export function registerDraftReporter(fn: () => EditorDraft | null): () => void {
  draftReporter = fn;
  return () => {
    if (draftReporter === fn) {
      draftReporter = null;
    }
  };
}

/* ── the verbs ────────────────────────────────────────────────────────── */

/**
 * The background capture: reads the reporters and writes (or clears) the
 * snapshot. No editor open (or no shell mounted) ⇒ the item is DELETED —
 * a capture must never resurrect an edit the tree no longer holds.
 * A keystore write failure is non-fatal (the mask + grace still ran; the
 * next launch just restores nothing).
 */
export async function captureEditorSnapshot(vaultId: string): Promise<void> {
  try {
    const shell = shellReporter?.() ?? null;
    if (shell === null || shell.editor === null) {
      await SecureStore.deleteItemAsync(UI_STATE_ITEM);
      return;
    }
    const draft = draftReporter?.() ?? null;
    await SecureStore.setItemAsync(
      UI_STATE_ITEM,
      JSON.stringify({ vaultId, tab: shell.tab, editor: shell.editor, draft } satisfies EditorSnapshot),
    );
  } catch {
    // Non-fatal: the safety net is best-effort by design.
  }
}

/**
 * The cold-boot read: the RAW snapshot (no vault gate — the vault id is
 * only known after the boot opens one; the CALLER gates on vaultId).
 * Absent/corrupt/unreadable ⇒ null.
 */
export async function loadEditorSnapshotRaw(): Promise<EditorSnapshot | null> {
  try {
    const raw = await SecureStore.getItemAsync(UI_STATE_ITEM);
    if (raw === null) {
      return null;
    }
    return parseSnapshot(raw);
  } catch {
    return null;
  }
}

/** The editor target's legal modes (the seven EditorTarget kinds). */
const MODES: ReadonlySet<string> = new Set([
  "newItem",
  "newGroup",
  "newFolder",
  "newMember",
  "editItem",
  "editGroup",
  "editCategory",
]);

/** Parses one snapshot defensively: a corrupt/foreign payload never opens
 *  (null — the caller clears the item). */
export function parseSnapshot(raw: string): EditorSnapshot | null {
  try {
    const parsed = JSON.parse(raw) as Partial<EditorSnapshot>;
    if (typeof parsed.vaultId !== "string" || typeof parsed.tab !== "string" || !TABS.has(parsed.tab)) {
      return null;
    }
    const e = parsed.editor;
    if (e !== null && e !== undefined) {
      if (typeof e !== "object" || !MODES.has((e as SerializedEditorTarget).mode)) {
        return null;
      }
    }
    return {
      vaultId: parsed.vaultId,
      tab: parsed.tab as ShellTab,
      editor: (e as SerializedEditorTarget | null) ?? null,
      draft: (parsed.draft as EditorDraft | null) ?? null,
    };
  } catch {
    return null;
  }
}

/** Deletes the persisted copy (consumed / stale / cleared on foreground). */
export async function clearEditorSnapshot(): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(UI_STATE_ITEM);
  } catch {
    // Non-fatal by the same policy.
  }
}

/* ── the restore resolution (pure) ────────────────────────────────────── */

/**
 * A serialized edit target back to a live EditorTarget: the row re-resolves
 * from the FRESH model (ids are stable); a create target is literal. A
 * vanished row (deleted before the process died) answers null — the editor
 * does not restore, the tab still does.
 */
export function resolveRestoredEditorTarget(
  editor: SerializedEditorTarget,
  rowById: ReadonlyMap<string, LibraryRow>,
): EditorTarget | null {
  switch (editor.mode) {
    case "editItem":
    case "editGroup": {
      if (editor.rowId === undefined) {
        return null;
      }
      const row = rowById.get(editor.rowId);
      if (row === undefined) {
        return null;
      }
      return row.kind === "group"
        ? { mode: "editGroup", row }
        : { mode: "editItem", row };
    }
    case "newItem":
      return { mode: "newItem" };
    case "newGroup":
      return { mode: "newGroup" };
    case "newFolder":
      return { mode: "newFolder" };
    case "newMember":
      return editor.groupId === undefined ? null : { mode: "newMember", groupId: editor.groupId };
    /* UX Round 17 (§194 ask 4): the folder edit re-resolves by its id —
     * an id-less snapshot (a corrupt/foreign payload) never opens. */
    case "editCategory":
      return editor.categoryId === undefined ? null : { mode: "editCategory", categoryId: editor.categoryId };
  }
}
