/**
 * CLAVIS — the pure dispatcher core (SPEC §5). One-to-one port of the
 * desktop's `internal/service/service.go` (v1.16.0, commit 194648b — the
 * parity baseline of 01-ANALYSIS.md). Go line numbers cite every non-obvious
 * parity choice.
 *
 * Everything the app can ask for that does NOT need a window, dialog or the
 * update network path lives here, free of React Native imports, so the whole
 * action surface — §127's corrected count is 43 verbs (the "40-action" of
 * the older ledgers undercounted: `backupNow` is the 43rd, not the 40th) —
 * plus W5's exportEntry, the 44th, is unit-testable in Node. The desktop's Windows shell (app.go) wrapped this
 * and injected its OS hooks; the mobile app is the shell now
 * (02-ARCHITECTURE §1: the service sits above the store, below the app; §2:
 * the app talks to the core through exactly GetState + Dispatch, SPEC §9.2).
 *
 * SECURITY (D12, 01-ANALYSIS §4): state snapshots NEVER contain item values
 * or group documents — `value` is always "" (the key IS present: Go's
 * uiItem.Value carries no omitempty, service.go:53), `document` is always
 * absent (omitempty + "", service.go:64), and only the valueLast4 /
 * docChars / docLines / docRich hints cross. Full values cross ONLY through
 * the three on-demand reads (getValue, getGroupDocument, getGroupCopyText —
 * §5.4 reveal/edit, §40 manual-copy fallback) and the two copy actions,
 * which write the clipboard behind the ClipboardPort and return metadata
 * only. Item values are never logged.
 *
 * ── The seams (desktop → mobile) ───────────────────────────────────────────
 *
 *  - system.TransparencyEnabled (service.go:153): Windows "Transparency
 *    effects". No translucent windows exist on phones (D27; the dark-mode
 *    toggle is the only survivor), so `osTransparency` below defaults to a
 *    constant false. The seam itself is kept — the flag is part of stateMap's
 *    cache key and must stay flippable in tests (the mirrored
 *    TestStateMapMemoizedUntilTheStoreChanges pins it), and the envelope's
 *    `osTransparency` field remains in the wire shape for byte parity.
 *
 *  - clipboard.WriteText(text, containsSecret) (service.go:162/184): the
 *    D36 ClipboardPort (02-ARCHITECTURE §4), defined below (the
 *    envelope/ports.ts placement note: a port lives beside its consumer).
 *    The app injects the modules/clipboard-html implementation (D31/D41);
 *    parity tests inject fakes. Go's nil-means-real-Win32 default has no
 *    core-side equivalent — the real writer is native — so an UNWIRED port
 *    is fail-closed (write returns false): a copy must never report success
 *    it cannot perform (the SC-10 invariant). Go's SetClipboardSeam
 *    (service.go:191, for the e2e bridge) is superseded by the port
 *    injection itself and not ported.
 *
 *  - system.OpenURL (service.go:597): the spec leaves openUrl's mobile seam
 *    open (01-ANALYSIS §3 row 25 fixes only the strings). It is an optional
 *    injected hook here: null = opened, a message = the OS failure surfaced
 *    through FailErr verbatim (the desktop's "could not open the link: …",
 *    system_windows.go:148). SYNCHRONOUS by the D67 contract — the whole
 *    dispatch surface is sync — so the app implementation fires its async
 *    opener (React Native Linking) and reports what it can determine
 *    synchronously. Unset = no-op success, the "nil = nothing to do, like a
 *    missing runtime" convention of the sibling hooks (service.go:156).
 *
 *  - RegisterShortcut / SyncAutostart (service.go:159-160): kept as optional
 *    hooks with Go's semantics (a failing hook rolls the setting back,
 *    service.go:914-931/752-766). Mobile has no global hotkeys (01-ANALYSIS
 *    §1 row 2) and no autostart (D15), so production leaves both unset —
 *    every call is then a no-op success and the desktop-only settings still
 *    round-trip byte-identically (SPEC §5.9: the core tolerates the fields;
 *    the mobile UI never edits them).
 *
 * ── Response contract (01-ANALYSIS §3) ─────────────────────────────────────
 *
 * Dispatch returns Go's map[string]any as a plain Record: `{ok: true, …extras,
 * state}` on success — `state` present on every mutation and on GetState,
 * absent on the three on-demand reads and detectSharedDuplicates — and
 * `{ok: false, error, status}` on failure, with any store message containing
 * "newer version" at status 409 (FailErr, service.go:241). Objects are built
 * with keys inserted in the Go struct-declaration order and omitted exactly
 * where the Go tags say omitempty (the model.ts marshal discipline), so
 * JSON.stringify reproduces the desktop's wire bytes; Go's map-marshal sorts
 * map keys alphabetically while JS preserves insertion order — no consumer
 * observes object key order (JS property access; Wails parsed the JSON too).
 *
 * Go↔JS fidelity shims (D70): Go's sync.Mutex is a no-op in single-threaded
 * JS (the store.ts precedent — cacheMu included); int(float64) is
 * Math.trunc; JSON.parse accepts a few inputs Go's json.Unmarshal rejects
 * (e.g. 1e999 overflows Go's float64) — a hand-crafted-payload-only
 * divergence of the same class parseVault documents (store.ts:574).
 */

import {
  type BackupInfo,
  type Category,
  type CustomField,
  type Encryption,
  type EntryKind,
  type Group,
  IsDocumentGroup,
  type Item,
  KindGroup,
  KindItem,
  type ManagerBounds,
  type Settings,
  type State,
  VisibilityFull,
} from "../store/model";
import {
  type BackupPreview,
  type ImportedFile,
  type ImportResolution,
  type OkResult,
  type Store,
} from "../store/store";
import {
  ExportEntryMarkdown,
  ExportEntryText,
  ImportBackup,
  ImportBackupPreview,
  ImportFilesApply,
  ImportFilesPreview,
} from "../store/import";
import {
  ImportFolderApply,
  ImportFolderPreview,
  type FolderImportFile,
  type FolderImportResolution,
} from "../store/folderimport";
import { DetectSharedDuplicates, MergeSharedDuplicates } from "../store/shared";
import { DocumentPlainText, IsRichDocument } from "../store/richdoc";
import { ExportEntryFragment } from "../store/fragment";
import { SafeFilename } from "../exchange/safe";

/* ────────────────────────── the ClipboardPort seam ─────────────────────── */

/**
 * The clipboard seam (02-ARCHITECTURE §4, D36/D41 — write + clear),
 * implemented by `modules/clipboard-html` in the app. SYNCHRONOUS by the
 * ARCH §4 listing (the D67 PersistPort precedent: ports without Promise
 * types are sync; Go's clipboard.WriteText is a sync Win32 call).
 */
export interface ClipboardPort {
  /**
   * Writes text to the clipboard. `sensitive` is the store's §5.2 privacy
   * verdict: the payload must be excluded from clipboard history and cloud
   * sync (Android sensitivity flag / iOS local-only pasteboard), and a
   * failed sensitive write must FAIL CLOSED — return false with the
   * pasteboard cleared, never an unprotected secret (SC-10, ARCH §5).
   * Returns whether the write succeeded.
   */
  write(payload: { text: string; html?: string; sensitive?: boolean; autoClearMs?: number }): boolean;
  /** Clears the clipboard. (The 60 s auto-clear, D19, is scheduled natively
   *  by the module's `write`; this is the on-demand clear.) */
  clear(): void;
}

/* ─────────────────────── the redacted state envelope ───────────────────── */

/**
 * StateEnvelope is the state snapshot plus the OS transparency flag (§5.9,
 * service.go:38). Item VALUES ARE REDACTED: the UI receives "" plus a
 * valueLast4 hint under the §5.2 rule (only when showLast4 is on and the
 * value is ≥ 12 UTF-16 units). The edit form fetches one value on demand
 * via getValue. Property order = the Go struct's declaration order.
 */
export interface StateEnvelope {
  data: UIVaultData;
  backups: BackupInfo[];
  readOnly: boolean;
  readOnlyReason: string | null;
  recoveredNotice: string | null;
  dataDir: string;
  appVersion: string;
  /** Desktop only (§5.9): whether Windows "Transparency effects" is on.
   *  Constant false on mobile (D27) — kept in the wire shape for parity. */
  osTransparency: boolean;
}

/**
 * UIField is the redacted state view of one custom field (desktop v1.17.0
 * §59): the NAME only. Names are metadata — same class as the item's own
 * name/key/note — so they cross unredacted; VALUES never do. (Go uiField.)
 * §174: the optional per-field `icon` emoji — metadata of the same class
 * as the name (display-only decoration), omitempty like its store twin.
 */
export interface UIField {
  name: string;
  icon?: string;
}

/**
 * UIItem is the frontend view of an item (service.go:51): the store Item's
 * fields pass through, but `value` is shadowed to "" (the key stays present —
 * no omitempty, service.go:53) and `valueLast4` carries the masked hint.
 * The outer `fields` (v1.17.0 §59) SHADOWS the inherited slice the same way
 * the value shadow works — the redacted, name-only view crosses instead of
 * the secret-bearing original; `fieldsCount` rides along as the spec'd
 * companion. Exported because StateEnvelope's public surface references it
 * (Go keeps it unexported; the structural-surface argument store.ts gives
 * for its public members).
 */
export interface UIItem extends Omit<Item, "fields"> {
  /** "" in state (D12 §1) — except visibility-FULL items, the one §59
   *  owner-chosen exception. */
  value: string;
  /** Masked hint (§5.2): last 4 UTF-16 units, only when showLast4 is on and
   *  the value is ≥ 12 units; absent (omitempty) when "". Empty for
   *  visibility-full items (the value itself is in `value`). */
  valueLast4?: string;
  /** Custom fields, NAMES ONLY (§59) — field values are secret-class and
   *  never cross in the state snapshot; the editor fetches them on demand
   *  through getValue. */
  fields?: UIField[];
  /** The item's field count (companion of fields; §59). */
  fieldsCount?: number;
  /** UX Round 16 A5: the value is rich text (sentinel + HTML) — `value`
   *  carries its PLAIN text; the flag lets the UI render blocks and the
   *  editor open in rich mode (the uiGroup docRich precedent). */
  valueRich?: boolean;
}

/**
 * UIGroup is the frontend view of a group (service.go:62). Document groups
 * (v1.5.0 §40) keep the pasted document OUT of the state snapshot exactly
 * like item values: `document` is shadowed to "" — and, being omitempty
 * (service.go:64), the key is absent altogether — only the size hints
 * (docChars/docLines) and the docRich flag travel to the UI; the editor
 * fetches the document on demand via getGroupDocument.
 */
export interface UIGroup extends Group {
  /** Always "" in state → the key is never emitted (omitempty). */
  document?: string;
  /** Rune count of the document's plain text (rich docs count their plain
   *  view, v1.15.0 §57). */
  docChars?: number;
  /** Plain-text newline count + 1; absent when the plain text is empty. */
  docLines?: number;
  /** v1.15.0 §57: rich-text document (sentinel-prefixed HTML) — the UI
   *  switches its hint and editor mode. The markup itself never crosses. */
  docRich?: boolean;
}

/** UIVaultData mirrors store.VaultData with redacted items and groups
 *  (service.go:71). */
export interface UIVaultData {
  schemaVersion: number;
  appVersion: string;
  encryption: Encryption;
  settings: Settings;
  categories: Category[];
  items: UIItem[];
  groups: UIGroup[];
}

/* ─────────────────────────── the §5.2 masked hint ──────────────────────── */

/**
 * last4PerRule implements the §5.2 masked-preview rule (service.go:85):
 * expose the last 4 characters only when showLast4 is on and the value is
 * at least 12 characters long. Go measures UTF-16 code units
 * (utf16.Encode/Decode) so the hint matches what the webview computed on
 * its own; a JS string IS UTF-16, so `length`/`slice` are the exact units
 * (a lone surrogate — reachable only through hand-crafted JSON — survives
 * the slice here where Go's utf16.Decode would substitute U+FFFD; no
 * store-generated value can contain one).
 */
function last4PerRule(value: string, show: boolean): string {
  if (!show) {
    return "";
  }
  if (value.length < 12) {
    return "";
  }
  return value.slice(value.length - 4);
}

/**
 * redactState converts a store snapshot into the UI envelope (values out,
 * service.go:97). Builds fresh item/group objects with keys in the Go
 * marshal order: the embedded struct's fields first, then the shadowing
 * fields — Go's encoding/json places a shadowing outer field AFTER the
 * embedded ones (byIndex on [1] vs [0,k]), so `value`/`valueLast4` and
 * `document`/doc* trail the pass-through fields exactly like the desktop's
 * wire bytes.
 */
function redactState(st: State, transparencyOn: boolean): StateEnvelope {
  const items: UIItem[] = st.data.items.map((it) => {
    /* UX Round 16 A5 (§171 — the desktop's value-field parity, its
     * service.go:128-135): a rich value (sentinel + HTML) crosses as its
     * PLAIN text — the dots preview masks words, never markup; a FULL
     * item's value renders as prose, not a sentinel. The RAW stored
     * string still never crosses except through the on-demand getValue
     * read (kept verbatim for editing); the valueRich flag (the uiGroup
     * docRich precedent) tells the UI the body is rich so the detail can
     * render its blocks and the editor can open in rich mode. */
    const raw = it.value;
    const v = IsRichDocument(raw) ? DocumentPlainText(raw) : raw;
    const valueRich = IsRichDocument(raw);
    const fields = it.fields;
    const last4 = last4PerRule(v, st.data.settings.showLast4);
    const ui: UIItem = {
      id: it.id,
      name: it.name,
      // Icon (§88): omitempty pass-through — absent stays absent.
      ...(it.icon ? { icon: it.icon } : {}),
      // IconName (§135): the icon twin's pass-through — presentation data,
      // never secret-class, emitted at the icon position (wire-key order).
      ...(it.iconName ? { iconName: it.iconName } : {}),
      key: it.key,
      note: it.note,
      categoryId: it.categoryId,
      tags: it.tags,
      isSecret: it.isSecret,
      // omitempty pass-through: absent/false stays absent (model.ts header).
      ...(it.shared ? { shared: it.shared } : {}),
      // v1.17.0 §59: the per-item visibility level passes through (the
      // embedded struct's position — after shared, before pinned).
      ...(it.visibility ? { visibility: it.visibility } : {}),
      pinned: it.pinned,
      useCount: it.useCount,
      lastUsedAt: it.lastUsedAt,
      createdAt: it.createdAt,
      updatedAt: it.updatedAt,
      deletedAt: it.deletedAt,
      ...(it.sortOrder ? { sortOrder: it.sortOrder } : {}), // v1.21.0 manual order
      value: "", // D12 §1: values never cross to the UI
      ...(last4 !== "" ? { valueLast4: last4 } : {}),
      /* UX Round 16 A5: the rich flag (the docRich precedent) — the plain
       * text above is the render; the flag says the body carries the §57
       * markup. */
      ...(valueRich ? { valueRich: true } : {}),
      /* v1.17.0 §59: field names cross (metadata), values never — the
       * name-only shadow, emitted in the trailing shadowing positions
         (Go's uiItem declaration order: value, valueLast4, fields,
         fieldsCount). */
      ...(fields !== undefined && fields.length > 0
        ? { fields: fields.map((f) => (f.icon !== undefined && f.icon !== "" ? { name: f.name, icon: f.icon } : { name: f.name })), fieldsCount: fields.length }
        : {}),
    };
    /* §59 + §139 A4 (the mobile-only flip): a visibility-FULL item carries
       its value in state ("values never cross in state, except items the
       owner marked full-visibility"); rows and the Quick sheet render it
       directly. Full items need no last4 hint (the value is already there);
       showLast4 stays the master gate for every HINT, untouched by the
       exception. THE FLIP: absent/undefined visibility now reads FULL on
       mobile (the §139 owner ask — "by default nothing is secret"); the
       spelled "masked" level (VisibilityMasked, what the editor's save
       writes under the flip) is the way back to today's redacted read, and
       "partial" keeps its gated hint. The desktop keeps absent=masked —
       the cross-client read asymmetry is §139's flagged, recorded
       consequence. */
    if (it.visibility === VisibilityFull || it.visibility === undefined) {
      ui.value = v;
      ui.valueLast4 = undefined;
    }
    return ui;
  });
  const groups: UIGroup[] = st.data.groups.map((g) => {
    const doc = g.document ?? ""; // capture before redaction…
    const ug: UIGroup = {
      id: g.id,
      name: g.name,
      // Icon (§88): omitempty pass-through — absent stays absent.
      ...(g.icon ? { icon: g.icon } : {}),
      // IconName (§135): the icon twin's pass-through, at the icon position.
      ...(g.iconName ? { iconName: g.iconName } : {}),
      categoryId: g.categoryId,
      tags: g.tags,
      itemIds: g.itemIds,
      ...(g.mode ? { mode: g.mode } : {}),
      // document: never set — shadowed to "" and omitempty keeps the key
      // absent; documents never cross to the UI in state (§40, D12 §3).
      ...(g.isSecret ? { isSecret: g.isSecret } : {}),
      pinned: g.pinned,
      useCount: g.useCount,
      lastUsedAt: g.lastUsedAt,
      createdAt: g.createdAt,
      updatedAt: g.updatedAt,
      deletedAt: g.deletedAt,
    };
    if (IsDocumentGroup(g)) {
      /* v1.15.0 §57: rich documents report the stats of their PLAIN text
         (the bytes a copy produces) and carry a docRich flag so the UI can
         switch its hint; the markup itself never crosses. */
      if (IsRichDocument(doc)) {
        ug.docRich = true;
      }
      const plain = DocumentPlainText(doc);
      ug.docChars = [...plain].length; // Go: len([]rune(plain))
      if (plain !== "") {
        ug.docLines = countChar(plain, "\n") + 1;
      }
    }
    return ug;
  });
  return {
    data: {
      schemaVersion: st.data.schemaVersion,
      appVersion: st.data.appVersion,
      encryption: st.data.encryption,
      settings: st.data.settings,
      categories: st.data.categories,
      items,
      groups,
    },
    backups: st.backups,
    readOnly: st.readOnly,
    readOnlyReason: st.readOnlyReason,
    recoveredNotice: st.recoveredNotice,
    dataDir: st.dataDir,
    appVersion: st.appVersion,
    osTransparency: transparencyOn,
  };
}

/* ─────────────────────────── the osTransparency seam ───────────────────── */

/**
 * osTransparency (service.go:151): a test seam over the OS flag. The flag is
 * part of stateMap's cache key and must be flippable in tests; the mobile
 * value is the CONSTANT false (D27 — glass/solid window modes do not port).
 * Swapped/restored through swapOSTransparency (the Go tests assign the
 * package var directly, service_test.go:401; an exported let would be a
 * read-only import binding, so the seam gets a swapper instead).
 */
let osTransparency: () => boolean = () => false;

/** Exchanges the osTransparency seam and returns the previous one — the
 *  test fixture's swap-and-restore (service_test.go:399-405). */
export function swapOSTransparency(fn: () => boolean): () => boolean {
  const old = osTransparency;
  osTransparency = fn;
  return old;
}

/* ────────────────────────────── the Service ────────────────────────────── */

/** The injectable seams (service.go:157-163: the Store field, the two OS
 *  hooks and the clipboard test seam) plus the mobile openURL seam. The
 *  hooks return null on success or a message on failure — Go's `error`,
 *  whose text FailErr surfaces verbatim. */
export interface ServiceOptions {
  /** The D36 clipboard port (write + clear), implemented by
   *  modules/clipboard-html in the app; tests inject fakes. */
  clipboard?: ClipboardPort;
  /** The global-hotkey hook (service.go:159): called when the shortcut
   *  setting changes. Mobile: no global hotkeys — leave unset (no-op). */
  registerShortcut?: (combo: string) => string | null;
  /** The autostart hook (service.go:160): called when Start-with-Windows
   *  changes. Mobile: no autostart (D15) — leave unset (no-op). */
  syncAutostart?: (enabled: boolean) => string | null;
  /** The openUrl seam (system.OpenURL, service.go:597): null = opened, a
   *  message = the OS failure surfaced verbatim through FailErr. */
  openURL?: (url: string) => string | null;
}

/**
 * Service is the pure dispatcher core (service.go:157): the action surface —
 * §127's corrected count is 43 verbs (backupNow the 43rd) plus W5's
 * exportEntry, the 44th — over a Store, plus the redacted state envelope.
 * Field/method
 * naming follows the landed Store class precedent — Go-exported methods
 * keep PascalCase; struct fields are camelCase (Go's exported AppVersion /
 * Service.Store became appVersion / store there).
 */
export class Service {
  readonly store: Store;
  /** Injected by the app shell. Unset = no-op success ("nil = nothing to
   *  do, like a missing runtime", service.go:156). */
  registerShortcut?: (combo: string) => string | null;
  /** Same convention (service.go:160). */
  syncAutostart?: (enabled: boolean) => string | null;
  /** The openUrl seam (see ServiceOptions.openURL). */
  openURL?: (url: string) => string | null;
  /** The D36 clipboard seam. Unset = fail-closed writes (see the module
   *  header): the real writer is the app's native module. */
  private readonly clipboard?: ClipboardPort;

  /* stateMap memoization (service.go:165-174): the JSON snapshot used to be
     re-serialized on EVERY dispatched action (done() embeds it in each
     response). It is now keyed on the store's snapshot generation plus the
     OS transparency flag, so unchanged state is served from cache. Go's
     cacheMu is a no-op in JS's single thread (D67); the cached map is
     shared read-only — the app only serializes/reads it, exactly like
     Wails did. */
  private cacheKey = 0; // store.Version() at cache time
  private cacheOS = false; // transparency flag at cache time
  private cacheSnap: Record<string, unknown> | null = null;

  constructor(store: Store, options: ServiceOptions = {}) {
    this.store = store;
    this.registerShortcut = options.registerShortcut;
    this.syncAutostart = options.syncAutostart;
    this.openURL = options.openURL;
    this.clipboard = options.clipboard;
  }

  /**
   * writeToClipboard puts text on the clipboard; secret payloads carry the
   * §5.2 privacy verdict (clipboard-history / cloud-sync exclusion — the
   * port's `sensitive`, service.go:180). html/autoClearMs stay unset: the
   * rich-text flavor belongs to the app's formatted copy and the 60 s
   * auto-clear (D19) is scheduled natively by the module's write.
   */
  private writeToClipboard(text: string, containsSecret: boolean): boolean {
    if (this.clipboard !== undefined) {
      return this.clipboard.write({ text, sensitive: containsSecret });
    }
    return false; // no port wired: fail-closed, never a phantom success
  }

  /** GetState returns the full (redacted) snapshot for the app
   *  (service.go:196).
   *
   *  §178 P0-B: the redaction walk is memoized on (store version, os
   *  transparency) — the same key stateMap already rides. Before this,
   *  a dispatch response (stateMap → GetState) and the model build
   *  (libraryView → GetState) each walked the whole vault per mutation;
   *  now the pair costs one walk. The envelope object is shared read-only
   *  across the two consumers (the app's toLibraryView never mutates;
   *  stateMap's JSON round-trip copies). */
  private getCacheKey = -1;
  private getCacheOS = false;
  private getCacheSnap: StateEnvelope | null = null;

  GetState(): StateEnvelope {
    const key = this.store.Version();
    const osT = osTransparency();
    if (this.getCacheSnap !== null && this.getCacheKey === key && this.getCacheOS === osT) {
      return this.getCacheSnap;
    }
    const env = redactState(this.store.State(), osT);
    this.getCacheKey = key;
    this.getCacheOS = osT;
    this.getCacheSnap = env;
    return env;
  }

  /**
   * stateMap (service.go:200): the memoized JSON-shaped state snapshot
   * embedded in every done() response. Public for the parity tests — Go
   * keeps it package-private; the undoRing precedent (store.ts).
   *
   * Go's two error arms (json.Marshal/Unmarshal failures, service.go:210/214)
   * are statically unreachable here — JSON.stringify/parse cannot fail on a
   * StateEnvelope — and are dropped per the D71 dead-arm policy.
   */
  stateMap(): Record<string, unknown> {
    const key = this.store.Version();
    const osT = osTransparency();
    if (this.cacheSnap !== null && this.cacheKey === key && this.cacheOS === osT) {
      return this.cacheSnap;
    }
    const m = JSON.parse(JSON.stringify(this.GetState())) as Record<string, unknown>;
    this.cacheKey = key;
    this.cacheOS = osT;
    this.cacheSnap = m;
    return m;
  }

  /**
   * Dispatch is the single app entry point: action + JSON payload
   * (service.go:222). Missing payload keys are zero values; an unparsable
   * or non-object payload is "Invalid request body." (400); an unknown
   * action is "Unknown action: <action>" (400).
   */
  /**
   *  §178 P0-C: the LIGHT dispatch — the same parse, the same verbs, the
   *  same response EXCEPT no embedded `state` snapshot. The production app
   *  never reads r["state"] (verified across every dispatch site; the
   *  extras — ok/copied/lineCount/… — carry everything it reads), so the
   *  per-mutation full-envelope JSON round-trip was pure tap-block. The
   *  DEFAULT Dispatch keeps the exact Go-parity contract (state in every
   *  response) for every existing caller and test. Single-threaded and
   *  non-reentrant by construction (no verb dispatches). */
  private light = false;

  Dispatch(action: string, payloadJSON: string): Record<string, unknown> {
    this.light = false;
    return this.parseAndDispatch(action, payloadJSON);
  }

  /** The light form — the app session's dispatch seam. */
  DispatchLight(action: string, payloadJSON: string): Record<string, unknown> {
    this.light = true;
    return this.parseAndDispatch(action, payloadJSON);
  }

  private parseAndDispatch(action: string, payloadJSON: string): Record<string, unknown> {
    let payload: Record<string, unknown> | undefined;
    if (trimSpace(payloadJSON) !== "") {
      let parsed: unknown;
      try {
        parsed = JSON.parse(payloadJSON);
      } catch {
        return Fail("Invalid request body.", 400);
      }
      /* Go unmarshals into map[string]any: JSON null leaves the map nil
         (→ the empty-payload fallback below); any other non-object is a
         type error → "Invalid request body." */
      if (parsed === null) {
        payload = undefined;
      } else if (typeof parsed === "object" && !Array.isArray(parsed)) {
        payload = parsed as Record<string, unknown>;
      } else {
        return Fail("Invalid request body.", 400);
      }
    }
    return this.dispatch(action, payload ?? {});
  }

  /** done (service.go:250): success envelope = ok + extras + the memoized
   *  redacted state. Go's nil-map range over `extras` is the null check.
   *  §178 P0-C: the light form skips the state embed (DispatchLight). */
  private done(extras: Record<string, unknown> | null): Record<string, unknown> {
    const out: Record<string, unknown> = { ok: true };
    if (extras !== null) {
      Object.assign(out, extras);
    }
    if (!this.light) {
      out["state"] = this.stateMap();
    }
    return out;
  }

  /* ── the action dispatch (service.go:314; the historical "40-action" figure
   *    corrected by §127: the count at v0.28.0 was 43 — backupNow was the
   *    43rd, not the 40th; W5's exportEntry is the 44th) ── */

  private dispatch(action: string, p: Record<string, unknown>): Record<string, unknown> {
    switch (action) {
      case "createItem": {
        const input = subMap(p, "input");
        const r = this.store.CreateItem({
          name: getStr(input, "name"),
          icon: getStr(input, "icon"), // §88
          iconName: getStr(input, "iconName"), // §135 — the icon twin
          value: getStr(input, "value"),
          key: getStr(input, "key"),
          note: getStr(input, "note"),
          categoryId: getStrPtr(input, "categoryId"),
          tags: getStrArr(input, "tags"),
          isSecret: getBool(input, "isSecret"),
          shared: deref(getBool(input, "shared")), // v1.6.0 §44
          pinned: deref(getBool(input, "pinned")),
          fields: customFieldsOf(input, "fields"), // v1.17.0 §59
          visibility: getStr(input, "visibility"), // v1.17.0 §59
        });
        if (!r.ok) {
          return FailErr(r.error);
        }
        return this.done({ id: r.item.id });
      }
      case "updateItem": {
        const patch = subMap(p, "patch");
        const r = this.store.UpdateItem(getStr(p, "id"), {
          name: strPtrOf(getStr(patch, "name"), jsonPresent(patch, "name")),
          icon: strPtrOf(getStr(patch, "icon"), jsonPresent(patch, "icon")), // §88
          iconName: strPtrOf(getStr(patch, "iconName"), jsonPresent(patch, "iconName")), // §135 — "" clears
          key: strPtrOf(getStr(patch, "key"), jsonPresent(patch, "key")),
          value: strPtrOf(getStr(patch, "value"), jsonPresent(patch, "value")),
          note: strPtrOf(getStr(patch, "note"), jsonPresent(patch, "note")),
          categoryId: catPtrOf(patch),
          tags: tagsPtrOf(patch),
          isSecret: getBool(patch, "isSecret"),
          shared: getBool(patch, "shared"), // v1.6.0 §44
          pinned: getBool(patch, "pinned"),
          fields: fieldsPtrOf(patch), // v1.17.0 §59
          visibility: strPtrOf(getStr(patch, "visibility"), jsonPresent(patch, "visibility")), // §59 — "" clears
        });
        if (!r.ok) {
          return FailErr(r.error);
        }
        return this.done(null);
      }
      case "splitItemForGroup": {
        const patch = subMap(p, "patch");
        const r = this.store.SplitItemForGroup(getStr(p, "id"), getStr(p, "groupId"), {
          name: strPtrOf(getStr(patch, "name"), jsonPresent(patch, "name")),
          icon: strPtrOf(getStr(patch, "icon"), jsonPresent(patch, "icon")), // §88
          iconName: strPtrOf(getStr(patch, "iconName"), jsonPresent(patch, "iconName")), // §135 — "" clears
          key: strPtrOf(getStr(patch, "key"), jsonPresent(patch, "key")),
          value: strPtrOf(getStr(patch, "value"), jsonPresent(patch, "value")),
          note: strPtrOf(getStr(patch, "note"), jsonPresent(patch, "note")),
          categoryId: catPtrOf(patch),
          tags: tagsPtrOf(patch),
          isSecret: getBool(patch, "isSecret"),
          shared: getBool(patch, "shared"), // v1.6.0 §44
          pinned: getBool(patch, "pinned"),
          fields: fieldsPtrOf(patch), // v1.17.0 §59
          visibility: strPtrOf(getStr(patch, "visibility"), jsonPresent(patch, "visibility")), // §59 — "" clears
        });
        if (!r.ok) {
          return FailErr(r.error);
        }
        return this.done({ id: r.item.id });
      }
      case "duplicateItem": {
        const r = this.store.DuplicateItem(getStr(p, "id"));
        if (!r.ok) {
          return FailErr(r.error);
        }
        return this.done({ id: r.item.id });
      }
      case "createGroup": {
        const input = subMap(p, "input");
        const r = this.store.CreateGroup({
          name: getStr(input, "name"),
          icon: getStr(input, "icon"), // §88
          iconName: getStr(input, "iconName"), // §135 — the icon twin
          categoryId: getStrPtr(input, "categoryId"),
          tags: getStrArr(input, "tags"),
          pinned: deref(getBool(input, "pinned")),
          itemIds: getStrArr(input, "itemIds"),
        });
        if (!r.ok) {
          return FailErr(r.error);
        }
        return this.done({ id: r.group.id });
      }
      case "createGroupFromEnv": {
        const input = subMap(p, "input");
        const r = this.store.CreateGroupFromEnv(
          {
            name: getStr(input, "name"),
            icon: getStr(input, "icon"), // §88
            iconName: getStr(input, "iconName"), // §135 — the icon twin
            categoryId: getStrPtr(input, "categoryId"),
            tags: getStrArr(input, "tags"),
            pinned: deref(getBool(input, "pinned")),
          },
          getStr(input, "text"),
        );
        if (!r.ok) {
          return FailErr(r.error);
        }
        return this.done({ id: r.group.id });
      }
      case "createGroupFromDoc": {
        // Whole-document bulk paste (§40): the text is stored VERBATIM —
        // the service layer deliberately does NOT trim it.
        const input = subMap(p, "input");
        const r = this.store.CreateGroupFromDoc(
          {
            name: getStr(input, "name"),
            icon: getStr(input, "icon"), // §88
            iconName: getStr(input, "iconName"), // §135 — the icon twin
            categoryId: getStrPtr(input, "categoryId"),
            tags: getStrArr(input, "tags"),
            pinned: deref(getBool(input, "pinned")),
            isSecret: getBool(input, "isSecret"),
          },
          getStr(input, "text"),
        );
        if (!r.ok) {
          return FailErr(r.error);
        }
        return this.done({ id: r.group.id });
      }
      case "getGroupDocument": {
        // One-group document fetch for the group editor (the state snapshot
        // is redacted; §5.4-style on-demand reveal, §40).
        const r = this.store.GroupDocument(getStr(p, "id"));
        if (!r.ok) {
          return FailErr(r.error);
        }
        return { ok: true, document: r.document };
      }
      case "setGroupDocument": {
        // Re-paste / edit the stored document (byte-exact replacement).
        const r = this.store.SetGroupDocument(getStr(p, "id"), getStr(p, "document"));
        if (!r.ok) {
          return FailErr(r.error);
        }
        return this.done(null);
      }
      case "createItemInGroup": {
        // The group view's quick "Name + Value + Add" form (§40). ONE atomic
        // action: the item is created and appended to THIS group in a single
        // save — adding an item can never create a group as a side effect.
        const input = subMap(p, "input");
        const r = this.store.CreateItemInGroup(getStr(p, "groupId"), {
          name: getStr(input, "name"),
          icon: getStr(input, "icon"), // §88
          iconName: getStr(input, "iconName"), // §135 — the icon twin
          value: getStr(input, "value"),
          key: getStr(input, "key"),
          note: getStr(input, "note"),
          categoryId: getStrPtr(input, "categoryId"),
          tags: getStrArr(input, "tags"),
          isSecret: getBool(input, "isSecret"),
          shared: deref(getBool(input, "shared")), // v1.6.0 §44
          fields: customFieldsOf(input, "fields"), // v1.17.0 §59
          visibility: getStr(input, "visibility"), // v1.17.0 §59
        });
        if (!r.ok) {
          return FailErr(r.error);
        }
        return this.done({ id: r.item.id });
      }
      case "updateGroup": {
        const patch = subMap(p, "patch");
        const r = this.store.UpdateGroup(getStr(p, "id"), {
          name: strPtrOf(getStr(patch, "name"), jsonPresent(patch, "name")),
          icon: strPtrOf(getStr(patch, "icon"), jsonPresent(patch, "icon")), // §88
          iconName: strPtrOf(getStr(patch, "iconName"), jsonPresent(patch, "iconName")), // §135 — "" clears
          categoryId: catPtrOf(patch),
          tags: tagsPtrOf(patch),
          pinned: getBool(patch, "pinned"),
          isSecret: getBool(patch, "isSecret"),
        });
        if (!r.ok) {
          return FailErr(r.error);
        }
        return this.done(null);
      }
      case "addItemsToGroup": {
        const r = this.store.AddItemsToGroup(getStr(p, "groupId"), getStrArr(p, "itemIds") ?? []);
        if (!r.ok) {
          return FailErr(r.error);
        }
        return this.done(null);
      }
      case "removeItemFromGroup": {
        const r = this.store.RemoveItemFromGroup(getStr(p, "groupId"), getStr(p, "itemId"));
        if (!r.ok) {
          return FailErr(r.error);
        }
        return this.done(null);
      }
      case "reorderGroupItems": {
        const r = this.store.ReorderGroupItems(getStr(p, "groupId"), getStrArr(p, "itemIds") ?? []);
        if (!r.ok) {
          return FailErr(r.error);
        }
        return this.done(null);
      }
      case "deleteEntry": {
        const r = this.store.DeleteEntry(getStr(p, "kind") as EntryKind, getStr(p, "id"));
        if (!r.ok) {
          return FailErr(r.error);
        }
        return this.done({ undoToken: r.token });
      }
      case "undoDelete": {
        const r = this.store.UndoDelete(getStr(p, "undoToken"));
        if (!r.ok) {
          return FailErr(r.error);
        }
        return this.done(null);
      }
      case "restoreEntry": {
        const r = this.store.RestoreEntry(getStr(p, "kind") as EntryKind, getStr(p, "id"));
        if (!r.ok) {
          return FailErr(r.error);
        }
        return this.done(null);
      }
      case "purgeEntry": {
        const r = this.store.PurgeEntry(getStr(p, "kind") as EntryKind, getStr(p, "id"));
        if (!r.ok) {
          return FailErr(r.error);
        }
        return this.done(null);
      }
      case "emptyTrash": {
        const r = this.store.EmptyTrash();
        if (!r.ok) {
          return FailErr(r.error);
        }
        return this.done(null);
      }
      case "createCategory": {
        // UX Round 17 §194 ask 4: the optional icon pair rides the create
        // ("" = none — the omitempty rule, an old vault re-saves byte-exact).
        const r = this.store.CreateCategory(getStr(p, "name"), getStrPtr(p, "parentId"), getStr(p, "icon"), getStr(p, "iconName"));
        if (!r.ok) {
          return FailErr(r.error);
        }
        return this.done({ id: r.category.id });
      }
      case "renameCategory": {
        const r = this.store.RenameCategory(getStr(p, "id"), getStr(p, "name"));
        if (!r.ok) {
          return FailErr(r.error);
        }
        return this.done(null);
      }
      case "setCategoryIcon": {
        // UX Round 17 §194 ask 4 (additive): the folder editor's icon patch —
        // both keys are always spoken by the caller ("" clears); the store's
        // own omitempty rule keeps a cleared pair out of the file.
        if (!("icon" in p) || !("iconName" in p)) {
          return Fail("setCategoryIcon needs 'icon' and 'iconName'", 400);
        }
        const r = this.store.SetCategoryIcon(getStr(p, "id"), getStr(p, "icon"), getStr(p, "iconName"));
        if (!r.ok) {
          return FailErr(r.error);
        }
        return this.done(null);
      }
      case "setCategoryParent": {
        const r = this.store.SetCategoryParent(getStr(p, "id"), getStrPtr(p, "parentId"));
        if (!r.ok) {
          return FailErr(r.error);
        }
        return this.done(null);
      }
      case "moveCategory": {
        // The desktop v1.20.0 insert-between reorder (lockstep): re-parent
        // AND position in one verb — MoveCategory renumbers the siblings.
        const idx = getInt(p, "index");
        if (idx === undefined) {
          return Fail("moveCategory needs 'index'", 400);
        }
        const r = this.store.MoveCategory(getStr(p, "id"), getStrPtr(p, "parentId"), idx);
        if (!r.ok) {
          return FailErr(r.error);
        }
        return this.done(null);
      }
      case "applyTreeOrder": {
        // §122 (the Custom-order round): the display-order freeze — one
        // atomic write of the ranks the tree currently shows. A drag
        // committed under a finding sort dispatches this BEFORE its move
        // verb, so the drop lands where the finger pointed (the post-drop
        // manual view = the screen + the move). Malformed rows are skipped
        // defensively; the ids still resolve inside the store.
        const orderOf = (key: string): Array<{ id: string; sortOrder: number }> => {
          const raw = p[key];
          if (!Array.isArray(raw)) return [];
          const out: Array<{ id: string; sortOrder: number }> = [];
          for (const x of raw) {
            if (typeof x === "object" && x !== null && !Array.isArray(x)) {
              const rec = x as Record<string, unknown>;
              const id = rec["id"];
              const sortOrder = rec["sortOrder"];
              if (typeof id === "string" && typeof sortOrder === "number") {
                out.push({ id, sortOrder });
              }
            }
          }
          return out;
        };
        const r = this.store.ApplyTreeOrder(orderOf("categories"), orderOf("entries"));
        if (!r.ok) {
          return FailErr(r.error);
        }
        return this.done(null);
      }
      case "moveEntry": {
        // Desktop v1.21.0 (lockstep): the entries' insert-between drop —
        // re-parent AND position among same-kind siblings, one atomic save.
        const kind = getStr(p, "kind");
        if (kind !== "item" && kind !== "group") {
          return Fail("moveEntry needs 'kind' (item or group)", 400);
        }
        const idx = getInt(p, "index");
        if (idx === undefined) {
          return Fail("moveEntry needs 'index'", 400);
        }
        const r = this.store.MoveEntry(kind, getStr(p, "id"), getStrPtr(p, "parentId"), idx);
        if (!r.ok) {
          return FailErr(r.error);
        }
        return this.done(null);
      }
      case "setCategoryPinned": {
        // v1.11.0 (DECISIONS.md §51): pin a folder so it rides the mini
        // palette's top list and drills into its subtree.
        const pin = getBool(p, "pinned");
        if (pin === undefined) {
          return Fail("setCategoryPinned needs 'pinned'", 400);
        }
        const r = this.store.SetCategoryPinned(getStr(p, "id"), pin);
        if (!r.ok) {
          return FailErr(r.error);
        }
        return this.done(null);
      }
      case "deleteCategory": {
        /* UX Round 15 (§157, the desktop's j.png delete rule mirror): the
         *  folder delete carries an undoToken like deleteEntry's — every
         *  deletion carries an UNDO where a verb exists. */
        const r = this.store.DeleteCategory(getStr(p, "id"));
        if (!r.ok) {
          return FailErr(r.error);
        }
        return this.done({ undoToken: r.token });
      }
      case "openUrl": {
        // A revealed item value that is a link (§40 nice-to-have: URLs
        // render as clickable). Only http/https ever reach the shell.
        const u = trimSpace(getStr(p, "url"));
        const low = u.toLowerCase();
        if (!low.startsWith("http://") && !low.startsWith("https://")) {
          return Fail("Only http and https links can be opened.", 400);
        }
        const err = this.openURL?.(u) ?? null; // unset hook = no-op success
        if (err !== null) {
          return FailErr(err);
        }
        return this.done(null);
      }
      case "updateSettings": {
        return this.updateSettings(subMap(p, "patch"));
      }
      case "getGroupCopyText": {
        // Manual-copy fallback (§40): after a failed clipboard write the UI
        // fetches the exact payload here and shows it pre-selected. The
        // success path never calls this.
        const r = this.store.GroupCopyText(getStr(p, "id"));
        if (!r.ok) {
          return FailErr(r.error);
        }
        return { ok: true, text: r.text, containsSecret: r.containsSecret };
      }
      case "copyGroupMarkdown": {
        // "Copy all as markdown" (§40): the Clavis-markdown export —
        // front-matter + NAME=value block, or the verbatim document for
        // document groups — written by THIS service so real values never
        // cross to the UI. Markdown carries real values, so the payload
        // always counts as a secret.
        const r = ExportEntryMarkdown(this.store, KindGroup, getStr(p, "id"));
        if (!r.ok) {
          return FailErr(r.error);
        }
        const copied = this.writeToClipboard(r.target.body, true);
        if (copied) {
          this.store.MarkUsed(KindGroup, getStr(p, "id")); // best-effort after success (service.go:630)
        }
        return this.done({ copied });
      }
      case "copy": {
        const kind = getStr(p, "kind") as EntryKind;
        const id = getStr(p, "id");
        const r = this.store.Copy(kind, id);
        if (!r.ok) {
          return FailErr(r.error);
        }
        // Write the clipboard HERE, with the store's privacy verdict, so a
        // secret payload always carries the §5.2 exclusion formats no
        // matter which surface asked — and the value itself never crosses
        // to the UI. The response carries metadata only.
        const copied = this.writeToClipboard(r.copy.text, r.copy.containsSecret);
        // The used counter tracks successful copies only: a failed
        // clipboard write must not bump useCount/lastUsedAt. MarkUsed is
        // deliberately best-effort AFTER a successful write (service.go:650)
        // — a stats save failure must not fail a payload already on the
        // clipboard.
        if (copied) {
          this.store.MarkUsed(kind, id);
        }
        return this.done({
          copied,
          lineCount: r.copy.lineCount,
          containsSecret: r.copy.containsSecret,
        });
      }
      case "copyText": {
        /* §137 M3 (ask 13/15, the desktop's UX Round 4 S4/U46 twin, its
         * copytext.go:798 verbatim in shape): the raw-STRING copy verb — a
         * custom field's value or an item's name — written through the
         * SAME privacy seam the entry copy uses (writeToClipboard → the
         * D19 60-second auto-clear + the sensitive verdict's §5.2 formats
         * on the native side; never a raw UI clipboard write). The caller
         * carries the verdict the entry copy itself derives from the
         * stored entry (the item's isSecret for a field value; a name is
         * never secret-class), so the privacy formatting matches the entry
         * copy exactly — the one-voice rule. Read-only: no store mutation
         * and NO useCount bump (a field/name copy is not the entry's use),
         * so the plain envelope answers, like getGroupCopyText. */
        const text = getStr(p, "text");
        if (text === "") {
          return Fail("There is nothing to copy.", 400);
        }
        const secret = getBool(p, "secret") === true;
        const copied = this.writeToClipboard(text, secret);
        // The plain envelope, the desktop's own shape (metadata only, no
        // state refresh — nothing mutated).
        return { ok: true, copied };
      }
      case "getValue": {
        // One-item value fetch for the edit form (the state snapshot is
        // redacted; §5.4 reveal/edit needs exactly this one value).
        // v1.17.0 §59: the same once-per-mount read carries the item's
        // custom fields (their values are secret-class in state, so the
        // editor fetches them here, with the value — one round trip).
        const r = this.store.ItemValueFields(getStr(p, "id"));
        if (!r.ok) {
          return FailErr(r.error);
        }
        return { ok: true, value: r.value, fields: r.fields };
      }
      case "importBackupPreview": {
        const preview: BackupPreview = ImportBackupPreview(this.store, getStr(p, "json"));
        const previewMap: Record<string, unknown> = {
          valid: preview.valid,
          // Go always puts the key in the map ("" when valid — map values
          // carry no omitempty, service.go:674).
          error: preview.error ?? "",
          incoming: { items: preview.items, groups: preview.groups, categories: preview.cats },
        };
        // UI-audit round 1 Phase 4: fragments announce their scope so the
        // import modal can explain the partial-export merge.
        if (preview.fragment !== undefined) {
          previewMap["fragment"] = preview.fragment;
        }
        return { ok: true, preview: previewMap };
      }
      case "importBackup": {
        const r = ImportBackup(this.store, getStr(p, "mode"), getStr(p, "json"));
        if (!r.ok) {
          return FailErr(r.error);
        }
        return this.done({ summary: summaryMap(r.summary) });
      }
      case "exportEntry": {
        /* W5 (A5 — the per-entry export surface, v0.29.0): the desktop's
           ExportSave (app_exports.go:23) minus the Windows dialog — the
           mobile hands body + filename to the OS Share sheet, so the verb
           writes NOTHING itself. READ-ONLY by design: no clipboard write
           (the Share sheet carries the payload, not the clipboard port),
           no MarkUsed (an export is not a use), no store mutation. Real
           values DO cross here — deliberately: the bodies are the same
           on-demand export bytes the desktop's engines emit (markdown,
           text, the backup-safe item fragment), the getValue class of
           read (§5.4), user-summoned, flowing to the OS sheet, never
           into the state envelope (G3 intact). Group + "json" is
           refused: the mobile ships the item fragment only. */
        const kind = getStr(p, "kind");
        if (kind !== KindItem && kind !== KindGroup) {
          return Fail("exportEntry needs 'kind' (item or group)", 400);
        }
        const what = getStr(p, "what");
        if (what !== "md" && what !== "txt" && what !== "json") {
          return Fail("exportEntry needs 'what' (md, txt or json)", 400);
        }
        if (kind === KindGroup && what === "json") {
          return Fail("Group JSON export is not available.", 400);
        }
        const id = getStr(p, "id");
        if (what === "json") {
          // The backup-safe clavis-fragment (fragment.go:60; the desktop's
          // "Export JSON (backup-safe)" arm, app_exports.go:44). The
          // fragment's own filename carries a clavis- prefix + timestamp
          // the Share sheet does not need; the mobile keeps the engines'
          // minimal convention — the entry's safe name + extension.
          const r = ExportEntryFragment(this.store, kind, id);
          if (!r.ok) {
            return FailErr(r.error);
          }
          const name = this.store.findItem(id)?.name ?? "";
          return { ok: true, body: r.target.body, filename: SafeFilename(name) + ".json" };
        }
        const r = what === "md" ? ExportEntryMarkdown(this.store, kind, id) : ExportEntryText(this.store, kind, id);
        if (!r.ok) {
          return FailErr(r.error);
        }
        // target.filename is already SafeFilename(entry name) + ".md"/".txt"
        // (import.go:31/77) — the Share sheet shows it as the payload title.
        return { ok: true, body: r.target.body, filename: r.target.filename };
      }
      case "importFilesPreview": {
        const preview = ImportFilesPreview(this.store, filesOf(p));
        return { ok: true, preview: { conflicts: preview.conflicts, parsedCount: preview.parsedCount } };
      }
      case "importFilesApply": {
        const res: ImportResolution = { choice: "keepBoth", applyAll: false, perFile: [] };
        const r0 = p["resolution"];
        if (typeof r0 === "object" && r0 !== null && !Array.isArray(r0)) {
          const r = r0 as Record<string, unknown>;
          res.choice = getStr(r, "choice");
          res.applyAll = r["applyAll"] === true;
          const pf = r["perFile"];
          if (Array.isArray(pf)) {
            for (const x of pf) {
              if (typeof x === "object" && x !== null && !Array.isArray(x)) {
                const m = x as Record<string, unknown>;
                res.perFile.push({ fileIndex: goInt(getFloat(m, "fileIndex")), choice: getStr(m, "choice") });
              }
            }
          }
        }
        const r = ImportFilesApply(this.store, filesOf(p), res);
        if (!r.ok) {
          return FailErr(r.error);
        }
        return this.done({ summary: summaryMap(r.summary) });
      }
      case "importFolderPreview": {
        /* The folder-import verbs (the desktop's folder_import.go, the
           whole file; markdown-import-and-preview.md §4, session S1 — the
           M1 mobile port). The engine is the store's (internal/store/
           folderimport.go — here store/folderimport.ts: the parsing, the
           limits, the duplicate rules, the one-backup-one-save apply);
           this seam only decodes the payload, calls the engine, shapes
           the answer:
             importFolderPreview  {folderId, files}               → {ok, preview}
             importFolderApply    {folderId, files, resolution?}  → done({summary})
           The files arrive already read by the app's picker (name +
           text), so neither this seam nor the engine touches the disk.
           File CONTENTS are never logged — this seam adds no logging at
           all and builds no message out of a file's text; the answers
           carry only what the engine derived (the review rows, the
           counts).
           The app lock: the DESKTOP answers both verbs with the §214/§216
           locked-gate refusal (423, "Clavis is locked. Unlock it first.")
           at the top of dispatch() (service.go:524-531), before the seam
           runs, exactly like importFilesApply. The MOBILE has no
           service-level lock gate BY ARCHITECTURE — the app drops the
           whole session on lock: the vault is not even open while masked,
           so no verb can run while the app is locked. The desktop's
           refusal is mirrored by the mobile's architecture itself.
           importFolderPreview (folder_import.go:85) — the review list
           before anything is written: one row per picked file (new /
           duplicate / can't import, with the duplicate choices on the
           row), built by the engine against the folder as it is now.
           Read-only, so it works on a read-only vault, and the answer
           carries no state — like importFilesPreview, nothing changed, so
           the UI has nothing to re-render. An unknown folder is the
           engine's error, passed on as-is. */
        const r = ImportFolderPreview(this.store, getStr(p, "folderId"), folderImportFilesOf(p));
        if (!r.ok) {
          return FailErr(r.error);
        }
        return {
          ok: true,
          preview: {
            /* Each row is rebuilt in the Go struct-declaration order with
             * the omitempty discipline (folderimport.go:76-89 — reason /
             * existingKind / existingName absent when empty, twinIsPicked
             * absent when false): the desktop's marshal omits the empty
             * keys, so the two apps' wires agree key-for-key (the parity
             * suite's TestImportFolderPreviewAnswersRowsAndCounts pins
             * the 8-key new-row shape; embedding the live row objects
             * here serializes all 12 — found by the test sub-agent's
             * run, fixed by the lead). The sheet's parser coerces the
             * missing keys back to ""/false, so both shapes read alike
             * at the UI; the wire keeps the desktop's. */
            rows: r.preview.rows.map((row) => {
              const wire: Record<string, unknown> = {
                index: row.index,
                name: row.name,
                size: row.size,
                status: row.status,
              };
              if (row.reason !== "") {
                wire.reason = row.reason;
              }
              wire.kind = row.kind;
              wire.entryName = row.entryName;
              if (row.existingKind !== "") {
                wire.existingKind = row.existingKind;
              }
              if (row.existingName !== "") {
                wire.existingName = row.existingName;
              }
              if (row.twinIsPicked) {
                wire.twinIsPicked = row.twinIsPicked;
              }
              wire.choices = row.choices;
              wire.default = row.default;
              return wire;
            }),
            new: r.preview.new,
            duplicates: r.preview.duplicates,
            cantImport: r.preview.cantImport,
          },
        };
      }
      case "importFolderApply": {
        /* importFolderApply (folder_import.go:99) — the review sheet's
           "Import N files" button: the batch goes in per the resolution as
           ONE save after ONE pre-import backup, all or nothing (the
           engine's choreography). Like every mutation, the answer rides
           done(), so the UI gets the fresh state beside the counts. The
           engine's errors (unknown folder, read-only or key-lost vault)
           pass on unchanged — the batch changed nothing in those cases. */
        const r = ImportFolderApply(this.store, getStr(p, "folderId"), folderImportFilesOf(p), folderImportResolutionOf(p));
        if (!r.ok) {
          return FailErr(r.error);
        }
        return this.done({
          summary: {
            added: r.summary.added,
            replaced: r.summary.replaced,
            skipped: r.summary.skipped,
            cantImport: r.summary.cantImport,
          },
        });
      }
      case "restoreBackup": {
        const r = this.store.RestoreBackup(getStr(p, "name"));
        if (!r.ok) {
          return FailErr(r.error);
        }
        return this.done(null);
      }
      case "backupNow": {
        /* §126 W4 (v0.28.0, the owner's "manual backup option"; the
           desktop twin's "backupNow", service.go:846 — §71 W4, v1.28.0):
           the explicit, user-triggered verb. The response carries the
           FRESH backups list beside the state (the UI re-renders from
           done()'s state embed); the payload is empty. */
        const r = this.store.BackupNow();
        if (!r.ok) {
          return FailErr(r.error);
        }
        return this.done({ backups: r.backups });
      }
      case "resetAllData": {
        /* v1.7.0 (DECISIONS.md §47): "start from scratch" — wipe the vault,
           the deletion memory AND every automatic backup back to the
           first-run state. keepSettings (default false for hand-written
           calls) keeps the app preferences; the confirmation dialog sends
           it explicitly either way. */
        let keep = false;
        const b = getBool(p, "keepSettings");
        if (b !== undefined) {
          keep = b;
        }
        const before = { ...this.store.State().data.settings };
        const r = this.store.ResetAllData(keep);
        if (!r.ok) {
          return FailErr(r.error);
        }
        if (!keep) {
          /* The hotkey and the autostart hooks must follow the fresh
             settings — the same hooks updateSettings uses. A failure rolls
             the one setting back; the data reset itself is already done and
             safe, and the next launch re-syncs either way. */
          const after = this.store.State().data.settings;
          if (after.shortcut !== before.shortcut) {
            const err = this.registerShortcut?.(after.shortcut) ?? null;
            if (err !== null) {
              const old = before.shortcut;
              this.store.UpdateSettings({ shortcut: old }); // best-effort rollback (service.go:756)
              this.registerShortcut?.(old);
            }
          }
          if (after.startWithWindows !== before.startWithWindows) {
            const err = this.syncAutostart?.(after.startWithWindows) ?? null;
            if (err !== null) {
              const old = before.startWithWindows;
              this.store.UpdateSettings({ startWithWindows: old });
            }
          }
        }
        return this.done(null);
      }
      case "detectSharedDuplicates": {
        /* v1.8.0 (DECISIONS.md §48): the intelligent half of shared
           credentials. Values never cross to the UI (§5.2), so the scan
           runs HERE on the raw snapshot; the result carries ids, names and
           group names only, plus the masked valueLast4 hint computed with
           the SAME rule the state envelope uses. Read-only: no state in
           the response (nothing changed).
           v1.11.1 (§52): the scan compares TRIMMED values (the item editor
           stores Value verbatim, so real-world copies arrive
           clipboard-padded) — and the hint is computed on the TRIMMED
           value: the credential as the tolerant parser would have stored
           it, so a padded survivor's card shows the token's tail, never
           its padding. */
        const st = this.store.State();
        const clusters = DetectSharedDuplicates(st.data);
        for (let i = 0; i < clusters.length; i++) {
          for (const it of st.data.items) {
            if (it.id === clusters[i]!.itemId) {
              /* UX Round 16 A5: the hint derives the value's PLAIN text (a
                 * rich value's last-4 is its words' tail, never the
                 * markup's — the desktop's own rule). */
              clusters[i]!.valueLast4 = last4PerRule(
                trimSpace(DocumentPlainText(it.value)),
                st.data.settings.showLast4,
              );
              break;
            }
          }
        }
        return { ok: true, clusters };
      }
      case "mergeSharedDuplicates": {
        /* v1.8.0: consolidate identical copies into one shared credential —
           the canonical survives (shared=true), groups are re-pointed at
           it, the duplicates go to the Trash with tombstones. The store
           re-validates liveness and value equality at apply time. */
        const r = MergeSharedDuplicates(this.store, getStrArr(p, "itemIds") ?? []);
        if (!r.ok) {
          return FailErr(r.error);
        }
        return this.done({ id: r.item.id });
      }
      case "clearRecoveredNotice": {
        this.store.ClearRecoveredNotice();
        return this.done(null);
      }
      case "clearRecent": {
        /* UX Round 16 A3 (§171): the Recent tab's Clear verb — every live
           entry's lastUsedAt nulls as one vault write (useCount/pinned
           untouched; read-only refuses through the store's own gate). */
        const r = this.store.ClearRecent();
        if (!r.ok) {
          return FailErr(r.error);
        }
        return this.done(null);
      }
      default:
        return Fail("Unknown action: " + action, 400);
    }
  }

  /**
   * updateSettings applies the patch then the desktop side effects (hotkey
   * re-registration, autostart) with rollback on failure (service.go:880).
   * `before` is a COPY — Go captures the Settings struct by value, and the
   * TS store mutates data.settings in place (UpdateSettings), so a live
   * reference would make every before/after comparison trivially equal.
   */
  private updateSettings(patch: Record<string, unknown>): Record<string, unknown> {
    if (Object.keys(patch).length === 0) {
      return this.done(null);
    }
    const before = { ...this.store.State().data.settings };

    const glass = getInt(patch, "glassIntensity");
    const mgr = managerBoundsOf(patch);
    let r: OkResult;
    if (mgr.set) {
      r = this.store.UpdateSettings({
        shortcut: strPtrOf(getStr(patch, "shortcut"), jsonPresent(patch, "shortcut")),
        startWithWindows: getBool(patch, "startWithWindows"),
        solidMode: getBool(patch, "solidMode"),
        glassIntensity: glass,
        showLast4: getBool(patch, "showLast4"),
        managerBounds: mgr.bounds,
        managerBoundsSet: true,
      });
    } else {
      r = this.store.UpdateSettings({
        shortcut: strPtrOf(getStr(patch, "shortcut"), jsonPresent(patch, "shortcut")),
        startWithWindows: getBool(patch, "startWithWindows"),
        solidMode: getBool(patch, "solidMode"),
        glassIntensity: glass,
        showLast4: getBool(patch, "showLast4"),
      });
    }
    if (!r.ok) {
      return FailErr(r.error);
    }
    const after = this.store.State().data.settings;

    // Shortcut changed → re-register the global hotkey (§3.3). The
    // injected hook is nil = nothing to do (service.go:958's nil-guard;
    // `?.` is it).
    if (after.shortcut !== before.shortcut) {
      const err = this.registerShortcut?.(after.shortcut) ?? null;
      if (err !== null) {
        // Roll back so the setting never points at a dead combo.
        const old = before.shortcut;
        this.store.UpdateSettings({ shortcut: old }); // best-effort (service.go:918)
        this.registerShortcut?.(old);
        return Fail(shortcutTakenMessage, 400);
      }
    }
    // Start-with-Windows changed → sync the OS (§3.1).
    if (after.startWithWindows !== before.startWithWindows) {
      const err = this.syncAutostart?.(after.startWithWindows) ?? null;
      if (err !== null) {
        // Roll back the toggle; the OS setting stays untouched.
        const old = before.startWithWindows;
        this.store.UpdateSettings({ startWithWindows: old });
        return Fail(`Clavis could not change the “Start with Windows” setting.(${err})`, 400);
      }
    }
    return this.done(null);
  }
}

/* ─────────────────────────── shared envelopes (service.go:236) ─────────── */

/**
 * Fail is the shared error envelope (service.go:236; used by the desktop
 * shell's dialog methods too — kept exported for the same consumers).
 */
export function Fail(msg: string, status: number): Record<string, unknown> {
  return { ok: false, error: msg, status };
}

/**
 * FailErr wraps an error message, mapping "newer version" to status 409
 * (service.go:241). The store's result unions carry the message text —
 * the service only ever consumes messages.
 */
export function FailErr(err: string): Record<string, unknown> {
  const status = err.includes("newer version") ? 409 : 400;
  return Fail(err, status);
}

/** shortcutTakenMessage is the §3.3 conflict message (service.go:32). */
const shortcutTakenMessage = "This shortcut is used by another app. Choose a different one.";

/* ─────────────────── payload getters (service.go:259-312) ──────────────── */

/** getStr (service.go:259): a string value or "" for anything else. */
function getStr(p: Record<string, unknown>, key: string): string {
  const v = p[key];
  return typeof v === "string" ? v : "";
}

/**
 * getStrPtr (service.go:266): Go's *string — absent/JSON-null → null (Go
 * nil); a non-string or "" also → null ("treat "" as "no category"");
 * any other string → itself.
 */
function getStrPtr(p: Record<string, unknown>, key: string): string | null {
  const v = p[key];
  if (v === undefined || v === null) {
    return null;
  }
  const s = typeof v === "string" ? v : "";
  if (s === "") {
    return null;
  }
  return s;
}

/** getBool (service.go:278): Go's *bool — only a JSON boolean matches. */
function getBool(p: Record<string, unknown>, key: string): boolean | undefined {
  const v = p[key];
  return typeof v === "boolean" ? v : undefined;
}

/** getInt (service.go:285): Go's *int — only a JSON number (Go's float64)
 *  matches; int(v) is Math.trunc (D70's Windows/amd64 truncation). */
function getInt(p: Record<string, unknown>, key: string): number | undefined {
  const v = p[key];
  return typeof v === "number" ? Math.trunc(v) : undefined;
}

/**
 * getStrArr (service.go:293): a string array with non-strings filtered
 * out; undefined ⇔ Go's nil (the key is missing or not an array — the
 * callers' `if itemIds == nil` checks).
 */
function getStrArr(p: Record<string, unknown>, key: string): string[] | undefined {
  const v = p[key];
  if (!Array.isArray(v)) {
    return undefined;
  }
  const out: string[] = [];
  for (const x of v) {
    if (typeof x === "string") {
      out.push(x);
    }
  }
  return out;
}

/** subMap (service.go:307): a nested JSON object or {} for anything else. */
function subMap(p: Record<string, unknown>, key: string): Record<string, unknown> {
  const v = p[key];
  if (typeof v === "object" && v !== null && !Array.isArray(v)) {
    return v as Record<string, unknown>;
  }
  return {};
}

/** getFloat (service.go:836): a number or 0. */
function getFloat(p: Record<string, unknown>, key: string): number {
  const v = p[key];
  return typeof v === "number" ? v : 0;
}

/** deref (service.go:843): Go's pointer-deref-to-zero — only ever applied
 *  to getBool's result here (the zero value of bool is false). */
function deref(p: boolean | undefined): boolean {
  return p ?? false;
}

/** jsonPresent: Go's `patch[key] != nil` — the key exists AND is not JSON
 *  null (absent and null are both the nil interface in Go). */
function jsonPresent(p: Record<string, unknown>, key: string): boolean {
  const v = p[key];
  return v !== undefined && v !== null;
}

/**
 * strPtrOf (service.go:853): a value only when the key was present (JSON
 * null/absent means "don't touch"; "" means "clear").
 */
function strPtrOf(v: string, present: boolean): string | undefined {
  if (!present) {
    return undefined;
  }
  return v;
}

/** catPtrOf (service.go:861): absent/null → undefined (keep); anything
 *  else → the string value, "" included (applyItemPatch clears). */
function catPtrOf(patch: Record<string, unknown>): string | undefined {
  const v = patch["categoryId"];
  if (v === undefined || v === null) {
    return undefined;
  }
  return typeof v === "string" ? v : "";
}

/** tagsPtrOf (service.go:870): absent → undefined (keep); present → the
 *  string array (a non-array or JSON-null value behaves as the empty
 *  array, Go's pointer-to-nil-slice — cleanTags([]) clears the tags). Note
 *  the PRESENCE check, not Go's `!= nil`: `{"tags": null}` clears, exactly
 *  like the comma-ok map index it mirrors. */
function tagsPtrOf(patch: Record<string, unknown>): string[] | undefined {
  if (patch["tags"] === undefined) {
    return undefined; // the key is absent (JSON never yields undefined)
  }
  return getStrArr(patch, "tags") ?? [];
}

/**
 * customFieldsOf parses an input/patch `fields` array ([]{name, value})
 * (desktop v1.17.0 §59, service.go's customFieldsOf): present-but-malformed
 * entries coerce (non-strings → ""), a non-array value yields undefined.
 */
function customFieldsOf(p: Record<string, unknown>, key: string): CustomField[] | undefined {
  const v = p[key];
  if (!Array.isArray(v)) {
    return undefined;
  }
  const out: CustomField[] = [];
  for (const x of v) {
    if (typeof x !== "object" || x === null || Array.isArray(x)) {
      continue; // Go's map-assert: junk entries are skipped
    }
    const m = x as Record<string, unknown>;
    /* §174: the optional per-field icon emoji — "" or absent stays absent
     * (the omitempty shape); any non-empty string rides verbatim. */
    const icon = getStr(m, "icon");
    out.push(icon !== "" ? { name: getStr(m, "name"), value: getStr(m, "value"), icon } : { name: getStr(m, "name"), value: getStr(m, "value") });
  }
  return out.length > 0 ? out : undefined;
}

/**
 * fieldsPtrOf is the patch convention (§59, service.go's fieldsPtrOf): the
 * key present = replace the whole list ([] included — clear), absent = keep.
 * (Go's `*[]CustomField` — `[]` must be distinguishable from nil, so the
 * returned value is never normalized to undefined when present-but-empty.)
 */
function fieldsPtrOf(patch: Record<string, unknown>): CustomField[] | undefined {
  if (patch["fields"] === undefined) {
    return undefined; // the key is absent (JSON never yields undefined)
  }
  return customFieldsOf(patch, "fields") ?? [];
}

/** managerBoundsOf (service.go:935): Go's (*ManagerBounds, bool) — absent
 *  → not set; null → clear; an object → the bounds (ints via Math.trunc). */
function managerBoundsOf(patch: Record<string, unknown>): { bounds: ManagerBounds | null; set: boolean } {
  const v = patch["managerBounds"];
  if (v === undefined) {
    return { bounds: null, set: false };
  }
  if (v === null) {
    return { bounds: null, set: true }; // clear
  }
  if (typeof v !== "object" || Array.isArray(v)) {
    return { bounds: null, set: false };
  }
  const m = v as Record<string, unknown>;
  return {
    bounds: {
      x: goInt(getFloat(m, "x")),
      y: goInt(getFloat(m, "y")),
      w: goInt(getFloat(m, "w")),
      h: goInt(getFloat(m, "h")),
    },
    set: true,
  };
}

/** summaryMap (service.go:818): the import report (§5.8A). */
function summaryMap(s: { added: number; updated: number; skipped: number }): Record<string, unknown> {
  return { added: s.added, updated: s.updated, skipped: s.skipped };
}

/** filesOf (service.go:822): the picked import files; Go's nil for a
 *  missing key is the empty array here (both iterate zero times). */
function filesOf(p: Record<string, unknown>): ImportedFile[] {
  const arr = p["files"];
  if (!Array.isArray(arr)) {
    return [];
  }
  const out: ImportedFile[] = [];
  for (const x of arr) {
    if (typeof x === "object" && x !== null && !Array.isArray(x)) {
      const m = x as Record<string, unknown>;
      out.push({ name: getStr(m, "name"), content: getStr(m, "content") });
    }
  }
  return out;
}

/** folderImportFilesOf (folder_import.go:32) — filesOf's twin for the
 *  folder import: the payload's "files" array to the engine's shape. A
 *  missing or non-array "files" yields the empty batch (Go's nil — both
 *  iterate zero times), and a non-object entry is skipped: exactly
 *  filesOf's coercions, so a malformed payload can never become a
 *  half-read file. */
function folderImportFilesOf(p: Record<string, unknown>): FolderImportFile[] {
  const arr = p["files"];
  if (!Array.isArray(arr)) {
    return [];
  }
  const out: FolderImportFile[] = [];
  for (const x of arr) {
    if (typeof x === "object" && x !== null && !Array.isArray(x)) {
      const m = x as Record<string, unknown>;
      out.push({ name: getStr(m, "name"), content: getStr(m, "content") });
    }
  }
  return out;
}

/** folderImportResolutionOf (folder_import.go:57) — the review sheet's
 *  optional answer: {applyToAll: bool, choice: string, perFile:
 *  [{index, choice}]}. A missing or malformed "resolution" is NOT an
 *  error — it means "the default choice for every row", exactly the zero
 *  resolution (subMap's {} for a non-object, a non-array perFile and a
 *  non-object entry all coerce to that; Go's nil perFile is the empty
 *  array here — the contract's required field, and both iterate zero
 *  times). The numbers arrive float64-style from the JSON decode, hence
 *  goInt(getFloat(…)) for the row index (Go's int cast). Which choices a
 *  row offers (replace only when the existing entry is a document) stays
 *  the engine's rule; this seam only forwards the answer. */
function folderImportResolutionOf(p: Record<string, unknown>): FolderImportResolution {
  const r = subMap(p, "resolution");
  const res: FolderImportResolution = {
    applyToAll: deref(getBool(r, "applyToAll")),
    choice: getStr(r, "choice"),
    perFile: [],
  };
  const pf = r["perFile"];
  if (!Array.isArray(pf)) {
    return res;
  }
  for (const x of pf) {
    if (typeof x === "object" && x !== null && !Array.isArray(x)) {
      const m = x as Record<string, unknown>;
      res.perFile.push({ index: goInt(getFloat(m, "index")), choice: getStr(m, "choice") });
    }
  }
  return res;
}

/** goInt: Go's int(float64) — truncation toward zero (D70; saturation is
 *  moot for the bounded settings/bounds values the getters feed it). */
function goInt(v: number): number {
  return Math.trunc(v);
}

/* ───────────── Go stdlib shims (the module-twin precedent, D70) ────────── */

/** Go strings.TrimSpace (unicode.IsSpace at both ends) — the GO space set,
 *  not JS trim()'s (which swaps U+0085 for U+FEFF). The store.ts /
 *  dotenv.ts / markdown.ts / normalize.ts twins carry the full rationale. */
const GO_SPACE_CLASS =
  "\\t\\n\\v\\f\\r \\u0085\\u00a0\\u1680\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000";
const LEADING_GO_SPACE = new RegExp(`^[${GO_SPACE_CLASS}]+`);
const TRAILING_GO_SPACE = new RegExp(`[${GO_SPACE_CLASS}]+$`);
function trimSpace(s: string): string {
  return s.replace(LEADING_GO_SPACE, "").replace(TRAILING_GO_SPACE, "");
}

/** Go strings.Count (service.go:119's docLines) — the store.ts countChar twin. */
function countChar(s: string, c: string): number {
  let n = 0;
  for (let i = s.indexOf(c); i !== -1; i = s.indexOf(c, i + 1)) {
    n++;
  }
  return n;
}
