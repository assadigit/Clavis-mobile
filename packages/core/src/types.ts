/**
 * CLAVIS — the app-facing shared types (01-ANALYSIS §5: the desktop
 * frontend's `frontend/src/lib/clavis/types.ts`, plus client.ts's ApiResult
 * — the response envelope of the §9.2 seam; the Wails transport itself does
 * not port, a function call replaces it).
 *
 * The desktop file re-declared the vault model by hand. Here every shape
 * that already lives in the core is REFERENCED, never duplicated: two
 * declarations of the same wire shape will drift, and the core's are the
 * parity-pinned ones (model.ts's header discipline). The aliases below keep
 * the desktop's frontend-side NAMES so the app reads like the desktop UI
 * code:
 *
 *  - `Item`/`Group`/`VaultData` are the REDACTED state views (the service's
 *    UIItem/UIGroup/UIVaultData — value "" + valueLast4 hint, document
 *    absent + doc* hints, D12), which is what the desktop's frontend types
 *    described all along; the store's own Item/Group (value-carrying) stay
 *    inside packages/core.
 *  - `ClavisState` is the service's StateEnvelope — the desktop's name for
 *    the GetState/dispatch `state` payload.
 *  - `APP_VERSION` has exactly one source, ./version (the D52 five-place
 *    guard); it is re-exported, never re-declared.
 *
 * Not ported from the desktop file: ImportConflict.existingId — a phantom
 * (the Go backend never sends it; grep finds only the frontend's own
 * declaration). The same "do not port a phantom" rule 01-ANALYSIS §3's
 * count note applies to the stale WriteClipboard.
 */
import type { BackupInfo, Category, CustomField, EntryKind, ManagerBounds, Settings } from "./store/model";
import { CurrentSchemaVersion, GroupModeDocument } from "./store/model";
import type { ImportConflict, ImportSummary, FilesPreview } from "./store/store";
import type { SharedDuplicateCluster, SharedDuplicateMember } from "./store/shared";
import type { FragmentScope } from "./store/fragment";
import type { StateEnvelope, UIItem, UIGroup, UIVaultData } from "./service/service";

/** The app's version — single source: ./version (D52 five-place guard). */
export { APP_VERSION } from "./version";

/* ---- wire shapes (store/model.ts, byte-pinned by D3) ---- */

export type { BackupInfo, Category, CustomField, EntryKind, ManagerBounds, Settings };
/** Desktop's CURRENT_SCHEMA_VERSION constant, aliased to the core's. */
export { CurrentSchemaVersion as CURRENT_SCHEMA_VERSION };
/** The only document-mode value (§40). */
export { GroupModeDocument };

/* ---- the redacted state views (service/service.ts, D12) ---- */

/** The desktop frontend's ClavisState: the service's state envelope. */
export type ClavisState = StateEnvelope;
/** The desktop frontend's Item: the redacted UI view (value "",
 *  valueLast4 hint — D12), NOT the store's value-carrying Item. */
export type Item = UIItem;
/** The desktop frontend's Group: the redacted UI view (document absent,
 *  docChars/docLines/docRich hints — D12). */
export type Group = UIGroup;
/** The desktop frontend's VaultData: the redacted UI view. */
export type VaultData = UIVaultData;

/**
 * True when the group stores one verbatim pasted document (§40). The
 * desktop's lenient frontend helper (null/undefined-safe, `g?.mode === …`)
 * over the core's single document-mode constant.
 */
export function isDocumentGroup(g: Pick<Group, "mode"> | undefined | null): boolean {
  return g?.mode === GroupModeDocument;
}

/* ---- import flows (store/store.ts + store/shared.ts) ---- */

/** A named duplicate (names only — never values). The desktop type narrowed
 *  `reason` to "name" | "key" and declared a phantom `existingId` the
 *  backend never sends; the core's shape is the wire truth. */
export type { ImportConflict, ImportSummary };
export type { SharedDuplicateCluster, SharedDuplicateMember };

/** FilesPreview — the `importFilesPreview` response payload (§5.8B): the
 *  conflict list plus how many files parsed. */
export type { FilesPreview };

/**
 * BackupPreview — the `importBackupPreview` response payload (§5.8A). The
 * DISPATCH shape (service.go:673): counts nested under `incoming`, plus the
 * fragment scope when the file is a clavis-fragment (UI-audit round 1
 * Phase 4). Distinct from the core's internal BackupPreview
 * (store/store.ts), which the service reshapes into this view.
 */
export interface BackupPreview {
  valid: boolean;
  /** "" when valid (the Go map always carries the key, service.go:674). */
  error?: string;
  incoming: { items: number; groups: number; categories: number };
  /** Set when the file is a clavis-fragment (a partial export that merges). */
  fragment?: FragmentScope;
}

/* ---- the dispatch envelope (desktop client.ts's ApiResult) ---- */

/**
 * The envelope returned by every dispatch call (01-ANALYSIS §3). Success:
 * `{ok: true, …extras, state}`; failure: `{ok: false, error, status}`.
 *
 * `status` is present ONLY on failures (Go's done() never sets it; Fail
 * always does). The desktop's client.ts:79 normalized it to 200 on success
 * client-side — that normalization belonged to the Wails transport, which
 * does not port (§9.2); the app's thin dispatch adapter does the same or
 * reads status only on failure.
 */
export interface ApiResult {
  ok: boolean;
  /** HTTP-ish status; present only when ok is false (400/409). */
  status?: number;
  error?: string;
  /** The redacted state snapshot — present on every mutation, absent on the
   *  three on-demand reads (getValue/getGroupDocument/getGroupCopyText) and
   *  on detectSharedDuplicates. */
  state?: ClavisState;
  /** createItem/createGroup/…/mergeSharedDuplicates: the new/canonical id. */
  id?: string;
  /** deleteEntry: the opaque undo token. */
  undoToken?: string;
  /** "copy"/"copyGroupMarkdown": did the payload reach the clipboard
   *  (written behind the ClipboardPort)? */
  copied?: boolean;
  /** "copy": the payload's line count. */
  lineCount?: number;
  /** "copy"/"getGroupCopyText": the store's §5.2 privacy verdict. */
  containsSecret?: boolean;
  /** "getValue" / "getGroupDocument" / "getGroupCopyText": on-demand
   *  payloads for the edit form and the manual-copy fallback. getValue's
   *  payload grew in desktop v1.17.0 (§59): the item's custom fields ride
   *  along with the value (field values are secret-class in state, fetched
   *  here — one round trip). */
  value?: string;
  /** getValue's grown payload (§59): the item's custom fields. */
  fields?: CustomField[];
  document?: string;
  text?: string;
  /** importBackup/importFilesApply: the merge report. */
  summary?: ImportSummary;
  /** importBackupPreview/importFilesPreview. */
  preview?: BackupPreview | FilesPreview;
  /** "detectSharedDuplicates" (v1.8.0 §48): the backend scan result —
   *  name-only summaries, never values. */
  clusters?: SharedDuplicateCluster[];
}

/** Light view of an item or a group used by lists & the Quick sheet. */
export type AnyEntry =
  | ({ kind: "item" } & Item)
  | ({ kind: "group" } & Group);
