/**
 * CLAVIS — data model (SPEC §4.2). One-to-one port of the desktop's
 * `internal/store/model.go` (v1.16.0).
 *
 * JSON keys match the reference implementation byte-for-byte so the file on
 * disk stays compatible across editions (fixed constraint D3). Item values
 * are never logged.
 *
 * Marshal discipline (see json.ts): Go emits keys in struct-declaration
 * order, so every interface below declares its fields in the Go struct's
 * order, and objects built for serialization must insert keys in that order
 * and omit keys exactly where the Go tags say `omitempty`. Pointer mapping
 * used throughout:
 *
 *  - Go `*T` WITHOUT omitempty (categoryId, lastUsedAt, deletedAt,
 *    settings.managerBounds): nil ⇔ `null` — Go emits `"key":null` and so
 *    does JSON.stringify.
 *  - Go `*T` / zero value WITH omitempty (Category.parentId, Category.pinned,
 *    Item.shared, Group.mode, Group.document, Group.isSecret): zero ⇔ key
 *    ABSENT — mirrored as optional (`?`) properties; JSON.stringify drops
 *    undefined exactly like Go's omitempty. Never assign an explicit zero
 *    (`shared: false`) to an optional field: it would emit a key Go omits.
 *    Read optional booleans with falsy checks (`if (item.shared)`), never
 *    `=== false`.
 */

export const CurrentSchemaVersion = 1;
/** TrashDays is how long soft-deleted entries stay in the trash. */
export const TrashDays = 30;
/** DailyKeep is the number of newest daily backups kept. */
export const DailyKeep = 10;
/** PreKeepDays is how long pre-migration/pre-import backups are kept. */
export const PreKeepDays = 30;
/** ManualKeep is the number of newest manual backups kept (§126 W4,
 *  v0.28.0 — the owner's "up to 30 backups" ask): DailyKeep + ManualKeep =
 *  the combined 30 cap. The desktop twin's model.go:21 (§71 W4, v1.28.0). */
export const ManualKeep = 20;
/**
 * MaxCategoryDepth caps how deep categories may nest (v1.4.0, DECISIONS.md
 * §41). 8 is far beyond any sane sidebar tree while still bounding the
 * ancestor walks that guard against cycles.
 */
export const MaxCategoryDepth = 8;
/**
 * GroupModeDocument marks a whole-document group (v1.5.0, DECISIONS.md §40):
 * the user pasted one entire text/markdown file during creation and the group
 * stores it VERBATIM. Anything else — including "" — is a classic items
 * group (a references list over shared items).
 */
export const GroupModeDocument = "document";

/**
 * VisibilityPartial / VisibilityFull are the two §59 per-item visibility
 * levels (desktop v1.17.0 DECISIONS §59 — Phase 2.5, the owner's "not all
 * data are sensitive" ask; mobile §116): "partial" = the last-4 hint
 * (gated by settings.showLast4), "full" = the value shown in the open.
 *
 * §139 A4 (the mobile-only flip): the phone's read default INVERTED —
 * absent/"" now reads FULL on mobile ("by default nothing is secret, so
 * show all of it, only redact it when user turned on a toggle"), so
 * masking on the phone needs a LEVEL the SERVICE recognizes: VisibilityMasked,
 * the spelled "masked" the editor's save writes (EditorSheet.tsx:474 — the
 * trap fix; writing "" would read FULL under the flip). The vault bytes
 * keep today's shapes for existing items (no migration): an absent
 * visibility item authored pre-flip reads FULL on the phone now (the
 * intended flip) and stays masked on the desktop (absent = masked there —
 * the §139-recorded cross-client read asymmetry). The desktop's
 * NormalizeVisibility coerces "masked" → "" → its own masked default, so a
 * phone-authored masked item reads masked on BOTH clients (verified
 * against the desktop repo's model.go:64). NormalizeVisibility keeps the
 * three spelled levels; junk still coerces to "".
 */
export const VisibilityMasked = "masked";
export const VisibilityPartial = "partial";
export const VisibilityFull = "full";

/**
 * NormalizeVisibility keeps only the spelled levels (§59 + §139 A4's
 * "masked"); everything else — missing, "", a hand-edited value — coerces
 * to "" (the omitempty default). (The Go twin keeps only partial/full and
 * coerces "masked" to "" — the divergence is §139's recorded, flagged
 * mobile-only flip.) Return semantics: undefined = ABSENT, which the
 * SERVICE reads as full on mobile (§139 A4) — the STORE keeps storing it
 * as the absent key (no format change).
 */
export function NormalizeVisibility(v: string): string | undefined {
  if (v === VisibilityMasked || v === VisibilityPartial || v === VisibilityFull) {
    return v;
  }
  return undefined;
}

/**
 * CustomField is one user-defined name→value pair on an item (desktop
 * v1.17.0 DECISIONS §59 — Phase 2.5; mobile §116): the postal-code case and
 * friends. Insertion order is the editor's order; duplicate names are
 * allowed (the dotenv dedupe applies at copy time, not storage time — the
 * `key` philosophy). Field VALUES are secret-class in the state envelope
 * (names + count only — see the service's UIItem).
 *
 * §174 (the v0.46.0 device report's ask 9): the optional `icon` — the
 * owner-picked EMOJI that labels the field (a telephone emoji on the
 * phone-number field), the §88 entry-emoji's field twin. Display-only
 * metadata: never copied, never exported, never searched. omitempty —
 * absent on every pre-§174 vault (old files re-save byte-exact); dropped
 * by the desktop's Go loader on a desktop-side re-save (its struct has no
 * such key — Go ignores unknown fields on load; the desktop re-save loses
 * the decoration, a recorded interop caveat, never data).
 */
export interface CustomField {
  name: string;
  value: string;
  icon?: string;
}

/** Encryption is the hook for a future master password (always off in v1). */
export interface Encryption {
  enabled: boolean;
}

/** ManagerBounds remembers the Manager window geometry (DIP units). */
export interface ManagerBounds {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Settings mirrors the settings block of the data file. */
export interface Settings {
  shortcut: string;
  startWithWindows: boolean;
  solidMode: boolean;
  /**
   * GlassIntensity is reserved and unused (the slider feature was removed;
   * UI-audit round 1 Phase 9, F-025). Kept so old data files keep loading;
   * NormalizeVault still clamps it defensively.
   */
  glassIntensity: number;
  showLast4: boolean;
  managerBounds: ManagerBounds | null;
}

/**
 * Category is a user-created category. parentId nests it under another
 * category (absent/null = top level); nesting arrived in v1.4.0
 * (DECISIONS.md §41). The field is omitempty in Go so flat vaults stay
 * byte-identical to older files, and older Clavis versions simply ignore the
 * unknown key (§4.2 lenient loading) — subcategories then appear as plain
 * top-level categories.
 */
export interface Category {
  id: string;
  name: string;
  sortOrder: number;
  parentId?: string | null;
  /**
   * Pinned marks a folder the user wants in the mini palette (v1.11.0,
   * DECISIONS.md §51): a pinned folder rides the palette's top list and
   * drills into its whole subtree. omitempty in Go keeps vaults written by
   * older versions byte-identical, and older Clavis builds simply ignore the
   * unknown key (§4.2 lenient loading); NormalizeVault defaults absent →
   * false.
   */
  pinned?: boolean;
  /**
   * Icon / IconName (UX Round 17 §194 ask 4 — "folders carry icons like
   * every other kind"): the SAME pair Items and Groups carry (the §88
   * emoji, the §135/brand/iran curated name), on the folder kind. Additive
   * and omitempty — "" stays absent, so every pre-Round-17 vault re-saves
   * byte-identical and old builds ignore the unknown keys (§4.2 lenient
   * loading; the desktop drops them on a desktop-side re-save until its
   * twin lands — the CustomField.icon interop caveat, verbatim). The
   * render chain needs nothing new: EntryTile resolves iran → brand →
   * lucide → emoji → the kind glyph, and kind=category stays the fallback.
   */
  icon?: string;
  iconName?: string;
}

/** Item is a stored secret / prompt / note. Value never appears in logs. */
export interface Item {
  id: string;
  name: string;
  /**
   * Icon (mobile v0.11.0, DECISIONS §88): one emoji the owner picked for
   * this entry (the mobile picker's full Unicode set). omitempty — "" stays
   * absent, so vaults written without icons stay byte-identical; older
   * builds (desktop included) ignore the unknown key on load (§4.2 lenient
   * loading, the §44 `shared` precedent).
   */
  icon?: string;
  /**
   * IconName is a curated lucide icon picked on the desktop (its UX Round 2
   * §3.16/U21, v1.32.0 — the mobile catch-up round, DECISIONS §135). Same
   * shape and rules as icon: stored VERBATIM, never trimmed, "" stays
   * absent (omitempty) — old builds that predate the field simply ignore
   * the unknown key on load (§4.2 lenient loading). The render chain is
   * iconName → icon (the §88 emoji) → the type glyph; ICON_NAME_SET is the
   * presentation seam's only gate — the store NEVER validates a name (a
   * stray value rides verbatim and the UI falls back through the chain).
   * Declaration position: after `icon`, before `key` — the Go struct's own
   * position (the JSON key emits in struct order; byte-compat D3, the
   * desktop's v1.32.0 contract).
   */
  iconName?: string;
  /** Variable name used when a group is copied as NAME=value. May be "". */
  key: string;
  value: string;
  note: string;
  categoryId: string | null;
  tags: string[];
  isSecret: boolean;
  /**
   * Shared marks a shared credential (v1.6.0, DECISIONS.md §44): defined
   * once — e.g. a GitHub token that works for every repo — then added to any
   * number of project groups. It is a normal item in every other way (same
   * copy path, same secret masking); the flag only drives the Shared view in
   * the sidebar and the quick-add chips in the Manage items modal. omitempty
   * in Go keeps vaults written by older versions byte-identical, and older
   * Clavis builds simply ignore the unknown key (§4.2 lenient loading).
   */
  shared?: boolean;
  /**
   * Fields are the user-defined name→value pairs (desktop v1.17.0 DECISIONS
   * §59 — Phase 2.5; mobile §116). omitempty keeps vaults written by older
   * versions byte-identical, and older Clavis builds simply ignore the
   * unknown key (§4.2 lenient loading) — until they re-save, which is why
   * the lockstep release rule exists (§116.2). Declaration order: after
   * `shared`, before `visibility` (the Go struct's position — the JSON keys
   * emit in struct order and this order is the byte-compat contract with
   * the desktop's v1.17.0). Field VALUES are secret-class in the state
   * envelope (names + count only — see the service's UIItem).
   */
  fields?: CustomField[];
  /**
   * Visibility is the per-item display level (desktop v1.17.0 DECISIONS
   * §59): "partial" | "full" (NormalizeVisibility coerces the rest to
   * absent = masked = today's behavior). A display preference only — it
   * never changes what is copied, and isSecret keeps driving the
   * clipboard-privacy verdict. After `fields` in the Go struct order.
   */
  visibility?: string;
  /**
   * Manual order (desktop v1.21.0, lockstep): the drag-reorder position
   * among the sibling entries of one folder (1-based, renumbered by
   * moveEntry). Absent/0 = never ordered — the finding rank applies.
   * omitempty mirrors Go's tag (byte-identical re-save, D3).
   */
  sortOrder?: number;
  pinned: boolean;
  useCount: number;
  lastUsedAt: string | null;
  createdAt: string; // ISO-8601 (NowISO)
  updatedAt: string; // ISO-8601 (NowISO)
  deletedAt: string | null; // soft delete (trash)
}

/**
 * Group stores references to items (shared items), in group order — or, in
 * document mode, one verbatim pasted document (v1.5.0, DECISIONS.md §40).
 * mode/document/isSecret are omitempty in Go so vaults written by older
 * versions stay byte-identical on load+save, and older Clavis builds simply
 * ignore the unknown keys (§4.2 lenient loading).
 */
export interface Group {
  id: string;
  name: string;
  /** Icon (mobile v0.11.0, DECISIONS §88) — the Item.icon shape and rules. */
  icon?: string;
  /**
   * IconName — Item.iconName's own shape and rules (the desktop's UX Round 2
   * §3.16/U21, v1.32.0; the mobile catch-up round, DECISIONS §135): the
   * curated lucide pack, verbatim, never trimmed, "" absent (omitempty),
   * ignored by old builds on load. Position: after `icon`, before
   * `categoryId` — the Go struct's own position (byte-compat D3).
   */
  iconName?: string;
  categoryId: string | null;
  tags: string[];
  /** References to items (shared items), in group order. */
  itemIds: string[];
  /** "" (classic items group) or GroupModeDocument. */
  mode?: string;
  /**
   * Document holds the whole pasted file byte-exact (every whitespace char,
   * line break and blank line) when mode == GroupModeDocument.
   */
  document?: string;
  /**
   * IsSecret marks document-group copies as secret payloads so the §5.2
   * clipboard-privacy formats apply (kept out of Win+V history and cloud
   * sync). Items-mode groups derive the verdict from their members, exactly
   * as before.
   */
  isSecret?: boolean;
  /**
   * Manual order (desktop v1.21.0, lockstep) — Item.sortOrder's rules.
   */
  sortOrder?: number;
  pinned: boolean;
  useCount: number;
  lastUsedAt: string | null;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

/**
 * IsDocumentGroup reports whether the group stores one verbatim document
 * instead of a member-item list. (Go method, model.go:133.)
 */
export function IsDocumentGroup(g: Group): boolean {
  return g.mode === GroupModeDocument;
}

/** VaultData is the whole clavis-data.json document. */
export interface VaultData {
  schemaVersion: number;
  appVersion: string;
  encryption: Encryption;
  settings: Settings;
  categories: Category[];
  items: Item[];
  groups: Group[];
}

/** EntryKind discriminates items and groups. */
export type EntryKind = "item" | "group";

export const KindItem: EntryKind = "item";
export const KindGroup: EntryKind = "group";

/** BackupInfo describes one file inside backups/. */
export interface BackupInfo {
  name: string;
  takenAt: string;
  sizeBytes: number;
}

/** State is the full snapshot served to the frontend. */
export interface State {
  data: VaultData;
  backups: BackupInfo[];
  readOnly: boolean;
  readOnlyReason: string | null;
  recoveredNotice: string | null;
  dataDir: string;
  appVersion: string;
}

/**
 * DefaultSettings is the first-run settings block (§4.2). Keys are inserted
 * in Go struct-declaration order so the object marshals byte-exactly.
 */
export function DefaultSettings(): Settings {
  return {
    shortcut: "Ctrl+Shift+Space",
    startWithWindows: true,
    solidMode: false,
    glassIntensity: 100,
    showLast4: true,
    managerBounds: null,
  };
}

/** NewerVersionMessage is the read-only guard message (§4.4). */
export const NewerVersionMessage =
  "This data was created by a newer version of Clavis. Please update the app.";

/**
 * NowISO emits the same shape as the reference implementation's toISOString
 * (UTC, millisecond precision, always "Z"). Lexicographic comparison of two
 * NowISO strings is chronological.
 *
 * Go: `t.UTC().Format("2006-01-02T15:04:05.000Z")` — the trailing "Z" is a
 * literal in that layout, and Date#toISOString() produces exactly this wire
 * format (UTC, always three fractional digits, "Z"). Go-vs-JS edge: years
 * outside 0–9999 make toISOString emit expanded-year form ("+010000-…")
 * where Go prints the bare year — unreachable for vault timestamps.
 */
export function NowISO(t: Date): string {
  return t.toISOString();
}

/**
 * StarterVault builds the first-run content: the §137 CLEAN SLATE — zero
 * categories, zero items, zero groups ("user must begin with a clean slate
 * for a new vault", the owner's 2026-12-21 ask; supersedes §22's desktop
 * parity for new-vault content — the desktop keeps its three-category
 * seeding, a deliberate cross-repo divergence recorded in DECISIONS §137
 * both sides). The third parameter is unused in Go too (model.go:195); it
 * is kept for signature parity with the desktop (the `_` prefix satisfies
 * noUnusedParameters; the void statement satisfies no-unused-vars).
 */
export function StarterVault(
  appVersion: string,
  newID: () => string,
  _now: Date,
): VaultData {
  void _now;
  void newID;
  return {
    schemaVersion: CurrentSchemaVersion,
    appVersion,
    encryption: { enabled: false },
    settings: DefaultSettings(),
    categories: [],
    items: [],
    groups: [],
  };
}
