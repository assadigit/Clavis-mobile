# Clavis Mobile — 01 Analysis: the parity baseline

**Baseline of record:** desktop repo at tag `v1.16.0`, commit
`194648bec8eb023ba5c6aa613f63a72cd11bc99d`, read-only. Everything in this file was
re-verified against those sources during the Session-4 reconstruction (*(rc2)*, see
DECISIONS.md header); error strings are quoted **verbatim** — capitalization, punctuation,
curly quotes (`“ ”`), em dashes (`—`), and ellipses (`…`) included. They are parity-pinned
by the core test suite (SPEC §9.4) and must never be reworded.

Sections: §1 the 41-row inventory · §2 constants to preserve · §3 the 39-action dispatch
surface · §4 redaction invariants · §5 the Go→TS porting map.

---

## §1 The 41-row inventory

Rows 1–15 are the Windows shell — they do **not** port (each has a mobile replacement or an
explicit refusal, noted). Rows 16–41 are the **ported core** — they port completely, with
semantics, strings, and byte formats unchanged (deviations only via SPEC §0.3, mirrored by
SPEC §11).

| Row | Desktop piece (v1.16.0) | Mobile disposition |
|---|---|---|
| 1 | Tray icon + menu (Open / Quick search / Check for updates / Pause shortcut / Quit) | Not ported — the app icon is the tray; no updates in-app (D9) |
| 2 | Global hotkey (`RegisterHotKey`, default `Ctrl+Shift+Space`) | Not ported — no global hotkeys on mobile |
| 3 | Popup window (always-on-top, tool-window, centered on cursor, 440×148 DIP) | Replaced by the Quick sheet (SPEC §3.3) |
| 4 | Manager window chrome (frameless, DWM corners, drag region) | Replaced by the OS app frame |
| 5 | Single-instance mutex + second-launch signal | Not needed — the OS app model is single-instance (D35) |
| 6 | Start-with-Windows (HKCU Run + `--hidden`) | Not ported — no autostart setting (D15) |
| 7 | Self-update from GitHub (updater, D§34/D§54) | **Refused** — D9/D50; stores deliver updates |
| 8 | NSIS installer + WebView2 bootstrapper | Replaced by EAS + stores (SPEC §10) |
| 9 | Portable build + `tools/syso` resources | Replaced by EAS profiles (SPEC §10) |
| 10 | Win32 clipboard (CF_UNICODETEXT + 3 privacy formats, fail-closed) | Replaced by `modules/clipboard-html` per-OS equivalents (D31/D41, SPEC §6.3) |
| 11 | `clavis.lock` file lock (flock/LockFileEx, 5 s retry) | Not ported — single-instance OS model; tmp-sweep + atomic rename remain (D35) |
| 12 | Registry sync (autostart self-heal) | Not ported |
| 13 | Force-foreground (`AttachThreadInput` recipe) | Not ported — foreground is the user's tap |
| 14 | DWM corner rounding / window effects | Not ported |
| 15 | `%APPDATA%\Clavis` data folder | Replaced by the app sandbox `vault/` folder (D35) |
| 16 | `VaultData` model — `clavis-data.json` shape, `schemaVersion` 1, `appVersion` | **Ported** (byte-exact, D3) |
| 17 | `normalize.go` lenient load (isSecret default true, category tree sanitize, depth ≤ 8) | **Ported** |
| 18 | Atomic write (`clavis-data.json.tmp-<pid>-<seq>` → fsync → rename; sweep at open) | **Ported** (seq per store instance; pid → process id via port) |
| 19 | Backup system (daily/pre-migration/pre-import/pre-restore, `index.json`, retention 10 daily / 30-day pre-*) | **Ported** (backups sealed, D35) |
| 20 | Migration (schemaVersion < current → pre-migration backup + bump; > current → read-only + 409) | **Ported** |
| 21 | Corrupt-file recovery (broken file kept, newest valid backup, starter-fresh fallback, banners) | **Ported** |
| 22 | Tombstones (`deletions.json`, cap 10000, apply at load + on import, clear rules) | **Ported** |
| 23 | Trash lifecycle (soft delete, 30-day purge, purge/emptyTrash final) | **Ported** |
| 24 | Undo ring (RAM, cap 50, opaque tokens) | **Ported** (cleared on lock, D18) |
| 25 | Starter vault (Credentials / Prompts / Notes, defaults) | **Ported** (D22) |
| 26 | Copy semantics (item / group block / document, `lineCount`, `containsSecret`) | **Ported** |
| 27 | `MarkUsed` (useCount/lastUsedAt, only after clipboard success) | **Ported** |
| 28 | Shared detection (`sharedValueKey` = TrimSpace matrix, canonical ranking, clusters) | **Ported** |
| 29 | Shared merge (apply-time re-validation, in-place re-pointing, tombstones, stats merge) | **Ported** |
| 30 | Fragment export/import (`clavis-fragment`, lossless, newer-version guard, merge rules) | **Ported** |
| 31 | Backup import preview/apply (replace/merge, newer-schema refusals, summary) | **Ported** |
| 32 | Files import (`.md`/`.txt` parse, conflicts, reuse/keepBoth) | **Ported** (single files + multi-select; zip is Phase 2, D58) |
| 33 | Restore backup by name (regex `^clavis-data-(\d{8})-(\d{6})\.json$`, pre-restore backup) | **Ported** |
| 34 | Reset all data (keepSettings, backups erased first, no pre-reset backup) | **Ported** |
| 35 | Exchange: dotenv (quoting/escaping/dedupe/autoKey, tolerant paste parser) | **Ported** |
| 36 | Exchange: markdown (front-matter, byte-exact bodies, document groups), `.txt`, `SafeFilename` | **Ported** |
| 37 | Search engine (tiers, `#tag`/`@category`, fuzzy subsequence, ranking, folders, Recent) | **Ported** (D14) |
| 38 | Richdoc (`<!--clavis-rich-->` sentinel, plain conversion, sanitize) | **Ported** |
| 39 | Service dispatch (39 actions, `ok`/`error`/`status` envelopes, 409 on "newer version") | **Ported** (§3 below) |
| 40 | Redaction invariants (`last4PerRule`, shadowed `value`/`document`, 3 on-demand reads) | **Ported** (D12) |
| 41 | State envelope (data + backups + readOnly/Reason + recoveredNotice + appVersion) | **Ported** |

## §2 Constants to preserve

Values are the desktop's; every one is test-pinned. (D = mobile decision where the mobile
side differs.)

| Constant | Value | Use |
|---|---|---|
| `CurrentSchemaVersion` | `1` | vault schema; newer ⇒ read-only, older ⇒ pre-migration backup + bump |
| `TrashDays` | `30` | 30-day trash purge on load |
| `DailyKeep` | `10` | newest 10 daily backups kept |
| `PreKeepDays` | `30` | pre-* backups kept 30 days |
| `MaxCategoryDepth` | `8` | category nesting cap ("categories cannot nest more than 8 levels deep") |
| `GroupModeDocument` | `"document"` | the only document-mode value |
| `maxUndoRecords` | `50` | undo ring cap (RAM) |
| `tombstoneMax` | `10000` | tombstone log bound (count, no age-out) |
| `CurrentFragmentVersion` | `1` | fragment shape version |
| `fragmentKind` | `"clavis-fragment"` | fragment discriminator |
| `RichSentinel` | `<!--clavis-rich-->` | rich-document prefix marker |
| Backup name pattern | `clavis-data-YYYYMMDD-HHMMSS.json` | `^clavis-data-(\d{8})-(\d{6})\.json$` |
| Temp pattern | `<base>.tmp-<pid>-<seq>` | atomic writes; swept at open |
| Broken-file pattern | `clavis-data.broken-YYYYMMDD-HHMMSS.json` | corrupt recovery keeps the damaged bytes |
| ISO format | `2006-01-02T15:04:05.000Z` | `NowISO` — UTC, ms precision, lexicographic = chronological |
| Serialization | 2-space indent, no HTML escaping, no trailing newline | `marshalVault` byte-parity |
| Starter categories | `Credentials`, `Prompts`, `Notes` | first-run vault |
| Default shortcut (desktop-only row) | `Ctrl+Shift+Space` | not a mobile setting; appears only in imported desktop settings, ignored |
| Duplicate suffix | `" (copy)"` | `DuplicateItem` |
| Keep-both group naming | `Name (2)`, `Name (3)`, … | import conflict resolution |
| Import folder caps (desktop) | 200 files / 10 MB | desktop folder import; mobile single-file + multi-select (zip Phase 2, D58) |
| `RECENT_LIMIT` | `10` | empty-query Quick sheet / list recent block (code wins over the Go comment's 8) |
| Clipboard open retry (desktop) | 10 × 10 ms | subsumed by the native module (D41) |
| Copy feedback beats | ✓ 1400 ms; sheet auto-close 500 ms; copied state 1600 ms; toasts 2500/4000 ms; undo toast 8000 ms | UI parity |
| **Mobile: clipboard auto-clear** | `60000 ms` | D19 — mobile-only addition |
| **Mobile: envelope** | `clavis-mobile-envelope`, `envelopeVersion: 1`, 96-bit nonce, AAD `format\|envelopeVersion\|schemaVersion` | D32 |
| **Mobile: budgets** | cold start ≤ 800 ms; unlock→list ≤ 350 ms; Quick sheet first frame ≤ 350 ms | D25 / SPEC §3.5 |
| **Mobile: touch targets** | ≥ 44 dp | D28 |

## §3 The 39-action dispatch surface

Transport on desktop: Wails `Call.ByName("main.Clavis.Dispatch", action, payloadJSON)`.
On mobile: the same `(action, payloadJSON) → result map` call shape against
`packages/core`'s `service.dispatch` (02-ARCHITECTURE §2). Payloads are JSON objects;
missing keys are zero values.

**Common envelopes** (identical on both platforms):

- Success: `{ok: true, …extras, state: <redacted snapshot>}` — `state` present on every
  mutation and on `GetState`, absent on the three on-demand reads and on `detectSharedDuplicates`.
- Failure: `{ok: false, error: <string>, status: <number>}`; payload-JSON parse failure →
  `Invalid request body.` (400); unknown action → `Unknown action: <action>` (400).
- Any store error whose message contains `newer version` surfaces with **status 409**.
- Read-only store (newer schema on disk): every mutation →
  `This data was created by a newer version of Clavis. Please update the app.` (409).
- Not-found: `<What> <shortID> not found` where `What` ∈ `Item`/`Group`/`Category`/`Entry`
  and `shortID` = first 8 chars + `…` (e.g. `Item a1b2c3d4… not found`).
- Atomic-save IO failures: `cannot create data folder: …`, `cannot read data file: …`,
  `cannot open temp file: …`, `cannot write temp file: …`, `cannot flush temp file: …`,
  `cannot replace data file: …`, `cannot read the backups folder: …`,
  `cannot erase the backup <name>: …`.

| # | Action | Payload → result | Verbatim error strings (condition) |
|---|---|---|---|
| 1 | `createItem` | `{input:{name,value,key,note,categoryId?,tags[],isSecret?,shared?,pinned?}}` → `{ok,id,state}` | store errors; `isSecret` absent ⇒ derived `true` iff category name is `Credentials` |
| 2 | `updateItem` | `{id,patch:{name?,key?,value?,note?,categoryId?,tags?,isSecret?,shared?,pinned?}}` (absent = keep, `""` = clear) → `{ok,state}` | `Item <id8>… not found`; read-only 409; IO |
| 3 | `splitItemForGroup` | `{id,groupId,patch}` → `{ok,id,state}` | `Item/Group … not found`; read-only; IO |
| 4 | `duplicateItem` | `{id}` → `{ok,id,state}` (name = `<name> (copy)`) | `Item … not found`; read-only; IO |
| 5 | `createGroup` | `{input:{name,categoryId?,tags[],pinned?,itemIds[]}}` → `{ok,id,state}` | read-only; IO |
| 6 | `createGroupFromEnv` | `{input:{name,categoryId?,tags[],pinned?,text}}` (`text` inside `input`) → `{ok,id,state}` | `give the group a name first` (empty name); `no credentials found in the pasted text; paste one per line, like DATABASE_URL=postgres://… or GitHub token: ghp_…` (nothing parsable); read-only; IO |
| 7 | `createGroupFromDoc` | `{input:{name,categoryId?,tags[],pinned?,isSecret?,text}}` → `{ok,id,state}` (document verbatim, never trimmed) | `give the group a name first`; read-only; IO |
| 8 | `getGroupDocument` | `{id}` → `{ok,document}` (no state) | `Group … not found`; `this group stores items, not a document` |
| 9 | `setGroupDocument` | `{id,document}` (byte-exact replace) → `{ok,state}` | `Group … not found`; `this group stores items, not a document`; read-only; IO |
| 10 | `createItemInGroup` | `{groupId,input:{…}}` (one atomic save) → `{ok,id,state}` | `Group … not found`; `this group stores a whole document and takes no items`; `give the item a name first`; read-only; IO |
| 11 | `updateGroup` | `{id,patch:{name?,categoryId?,tags?,pinned?,isSecret?}}` (`isSecret` = document groups only) → `{ok,state}` | `Group … not found`; read-only; IO |
| 12 | `addItemsToGroup` | `{groupId,itemIds[]}` → `{ok,state}` | `Group … not found`; read-only; IO |
| 13 | `removeItemFromGroup` | `{groupId,itemId}` → `{ok,state}` | `Group … not found`; read-only; IO |
| 14 | `reorderGroupItems` | `{groupId,itemIds[]}` (unknown ids keep position, at end) → `{ok,state}` | `Group … not found`; read-only; IO |
| 15 | `deleteEntry` | `{kind:"item"\|"group",id}` → `{ok,undoToken,state}` (soft delete) | `Item/Group … not found`; read-only; IO |
| 16 | `undoDelete` | `{undoToken}` → `{ok,state}` | `Nothing to undo` (unknown/consumed/evicted token — capital N, no period); read-only; IO |
| 17 | `restoreEntry` | `{kind,id}` → `{ok,state}` | `Item/Group … not found`; read-only; IO |
| 18 | `purgeEntry` | `{kind,id}` → `{ok,state}` (final; missing id silently succeeds) | read-only; IO |
| 19 | `emptyTrash` | `{}` → `{ok,state}` | read-only; IO |
| 20 | `createCategory` | `{name,parentId?}` → `{ok,id,state}` | `Category <parent8>… not found` (bad parent); `categories cannot nest more than 8 levels deep`; read-only; IO |
| 21 | `renameCategory` | `{id,name}` → `{ok,state}` | `Category … not found`; read-only; IO |
| 22 | `setCategoryParent` | `{id,parentId?}` (`""`/null = top) → `{ok,state}` | `Category … not found` (id or parent); `a category cannot be its own parent`; `cannot move a category under one of its own subcategories`; `categories cannot nest more than 8 levels deep`; read-only; IO |
| 23 | `setCategoryPinned` | `{id,pinned:boolean}` → `{ok,state}` | `setCategoryPinned needs 'pinned'` (missing/non-bool — 400); `Category … not found`; read-only; IO |
| 24 | `deleteCategory` | `{id}` (items kept & uncategorized; children lifted one level) → `{ok,state}` | `Category … not found`; read-only; IO |
| 25 | `openUrl` | `{url}` → `{ok,state}` | `Only http and https links can be opened.` (400); `could not open the link: …` (via OS) |
| 26 | `updateSettings` | `{patch:{shortcut?,startWithWindows?,solidMode?,glassIntensity?(0–100),showLast4?,managerBounds?}}` → `{ok,state}` | `This shortcut is used by another app. Choose a different one.` (400, rolled back); `Clavis could not change the “Start with Windows” setting.(<err>)` (400, curly quotes, no space before `(`, rolled back); store errors. **Mobile:** only `solidMode`(dark override), `showLast4` apply; the rest ignored for round-trip tolerance (SPEC §5.9) |
| 27 | `getGroupCopyText` | `{id}` → `{ok,text,containsSecret}` (no state; manual-copy fallback only) | `Group … not found` |
| 28 | `copyGroupMarkdown` | `{id}` → `{ok,copied,state}` (clipboard written with secret=true) | `Group … not found`; export/IO errors |
| 29 | `copy` | `{kind,id}` → `{ok,copied,lineCount,containsSecret,state}` (**value never in response**; MarkUsed only when copied) | `Item/Group … not found` (no state on failure); clipboard failure does **not** fail the action (`ok:true, copied:false`) |
| 30 | `getValue` | `{id}` → `{ok,value}` (no state) | `Item <id8>… not found` (missing or soft-deleted) |
| 31 | `importBackupPreview` | `{json}` → `{ok,preview:{valid,error?,incoming:{items,groups,categories},fragment?}}` | preview errors ride in `preview.error`: `Not a valid Clavis backup file.`; `This partial export was created by a newer version of Clavis. Please update the app.` |
| 32 | `importBackup` | `{mode:"replace"\|"merge",json}` (fragments always merge) → `{ok,summary:{added,updated,skipped},state}` | `Not a valid Clavis backup file.`; `This backup was created by a newer version of Clavis. Please update the app.` (409); `This partial export was created by a newer version of Clavis. Please update the app.` (409); read-only 409; IO |
| 33 | `importFilesPreview` | `{files:[{name,content}]}` → `{ok,preview:{conflicts[],parsedCount}}` | never fails top-level (unparseable files skipped) |
| 34 | `importFilesApply` | `{files,resolution:{choice:"reuse"\|"keepBoth",applyAll,perFile[]}}` → `{ok,summary,state}` | read-only 409; IO |
| 35 | `restoreBackup` | `{name}` (must match the backup regex) → `{ok,state}` | `Invalid backup name`; `This backup could not be read.`; `This backup is not valid.`; read-only 409; IO |
| 36 | `resetAllData` | `{keepSettings?}` (default false) → `{ok,state}` | read-only 409; `cannot read the backups folder: …` / `cannot erase the backup <name>: …` (abort untouched); IO |
| 37 | `detectSharedDuplicates` | `{}` → `{ok,clusters[]}` (no state; read-only) | never fails |
| 38 | `mergeSharedDuplicates` | `{itemIds[]}` (≥2 distinct) → `{ok,id,state}` (canonical survivor, shared=true) | `select at least two identical items to merge`; `one of these items no longer exists — scan again`; `these items no longer hold the same value — scan again`; read-only 409; IO |
| 39 | `clearRecoveredNotice` | `{}` → `{ok,state}` | none |

**Count note (D45):** 39 case labels in `internal/service/service.go` (v1.16.0). The
desktop additionally exports shell methods (`GetState`, window/tray/dialog/update
methods); on mobile, `GetState` folds into the same core and the shell is replaced by the
app (SPEC §9.2). The stale `WriteClipboard` in `app.go`'s header comment does not exist at
v1.16.0 — do not port a phantom.

## §4 Redaction invariants (D12)

1. State snapshots **never** contain item values — `value` is shadowed to `""` for every
   item, secret or not.
2. Masked hint `valueLast4`: last 4 **UTF-16 code units** of the value, only when
   `settings.showLast4 == true` **and** the value has ≥ 12 UTF-16 code units; otherwise
   `""`.
3. State snapshots never contain group documents — `document` shadowed to `""`; only
   `docChars` (rune count of plain text), `docLines` (plain newline count + 1, only when
   non-empty), `docRich` (sentinel prefix present) cross.
4. Every mutation response embeds the same memoized redacted state (memo key: store
   version; on mobile also invalidated on lock).
5. Full values cross the boundary only via three on-demand actions: `getValue`,
   `getGroupDocument`, `getGroupCopyText` (manual-copy fallback after a failed clipboard
   write).
6. `copy`/`copyGroupMarkdown` write the clipboard **behind the port** and return metadata
   only (`copied`, `lineCount`, `containsSecret`) — the text never crosses to UI state.
7. Group privacy verdict: items-group ⇒ `containsSecret` if **any** live member `isSecret`;
   document group ⇒ the group's own `isSecret` (default true on creation — never under-mask).
8. `detectSharedDuplicates` runs on raw vault data inside the core; clusters carry
   ids/names/groupNames + the `valueLast4` hint computed on the **trimmed** value — never
   the value.
9. Not-found errors embed only the short id (first 8 chars + `…`), never values.
10. Logging is value-free at every layer ("item values are never logged").
11. The undo ring holds full snapshots (values included) in RAM only, capped at 50, never
    serialized to the UI beyond the opaque token. **Mobile:** the ring is also cleared on
    lock (D18).
12. Exports/imports are deliberate plaintext bridges (user-initiated); file dialogs carry
    file names only.

## §5 Go→TS porting map

| Go (v1.16.0) | TS (packages/core/src/…) | Notes |
|---|---|---|
| `internal/store/model.go` | `store/model.ts` | structs → interfaces with exact JSON keys; `NowISO`, `StarterVault`, `DefaultSettings` |
| `internal/store/normalize.go` | `store/normalize.ts` | lenient load; isSecret default true; `sanitizeCategoryTree`, depth lift |
| `internal/store/store.go` | `store/store.ts` (+ `persist` port) | atomic write, backups, migration, recovery, copy, MarkUsed, CRUD; temp name via `PersistPort` |
| `internal/store/tombstones.go` | `store/tombstones.ts` | cap 10000, apply/clear rules |
| `internal/store/fragment.go` | `store/fragment.ts` | detect + lossless export/merge |
| `internal/store/shared.go` | `store/shared.ts` | `sharedValueKey` matrix + merge |
| `internal/store/richdoc.go` | `store/richdoc.ts` | sentinel, `DocumentPlainText` rules |
| `internal/store/import.go` | `store/import.ts` | backup/files preview+apply, restore |
| `internal/exchange/dotenv.go` | `exchange/dotenv.ts` | quoting/escaping, `AutoKey`, `DedupeKeys`, tolerant paste |
| `internal/exchange/markdown.go` | `exchange/markdown.ts` | front-matter, byte-exact bodies |
| `internal/exchange/safe.go` | `exchange/safe.ts` | `SafeFilename` |
| `internal/search/search.go` | `search/search.ts` | tiers/filters/ranking; folders + Recent from the desktop frontend |
| `internal/service/service.go` | `service/service.ts` | 39-action dispatch, envelopes, `redactState`, `stateMap` memo |
| `frontend/src/lib/clavis/types.ts` | `types.ts` | `ClavisState`, `ApiResult`, `APP_VERSION` mirror |
| `frontend/src/lib/clavis/{search,dotenv,derive,messages}.ts` | folded into the files above + `packages/strings` | pure/isomorphic; `messages.ts` seeds §8.2 |
| `frontend/vitest.config.ts` | root `vitest.config.ts` | jsdom only where needed; core tests run in Node |
| `frontend/scripts/check-tokens.mjs`, `check-contrast.mjs` | `packages/tokens/scripts/` | D26 — same rules, mobile token file |
| `internal/clipboard/*` (Win32) | `modules/clipboard-html` (native) + `ClipboardPort` | per-OS equivalents, D31/D41 |

**Test map (SPEC §9.4 names these one-to-one):** `store_test.go`→`store.test.ts`,
`fragment_test.go`→`fragment.test.ts`, `shared_test.go`→`shared.test.ts`,
`richdoc_test.go`→`richdoc.test.ts`, `exchange_test.go`→`exchange.test.ts`,
`search_test.go`→`search.test.ts`, `service_test.go`→`service.test.ts`, plus the
Session-3 addition `envelope.test.ts`. Go test names are kept verbatim (snake_case) as
Vitest case names so every pin is auditable against the Go source.
