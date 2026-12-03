# Clavis Mobile — 03 Parity Audit: Desktop v1.16.0 vs Mobile v0.11.1

**Audit session:** Build Session 14 (audit-only, 2026-12-02). No app code was changed.

| | |
|---|---|
| **Reference (audited against)** | Desktop Clavis, tag `v1.16.0`, commit `194648b` (re-cloned read-only; SPEC §3–§11, DECISIONS §1–§58, CHANGELOG v1.12.0→v1.16.0 + BUILD_LOG/DECISIONS for v1.0.0→v1.11.1, `app.go`/`app_exports.go`/`app_update.go`, `frontend/src/components/clavis/**`) |
| **Audited system** | Clavis Mobile `v0.11.1` (versionCode 12), commit `7a7316d`; suite 215/215 green; 12 device gates (v0.1.0→v0.11.1) |
| **Method** | Every row below carries evidence on BOTH sides: desktop file/§/decision, mobile file/§/decision. Nothing is claimed from memory (SPEC §0 honesty rule; desktop AGENTS.md §1). |
| **Companions** | `docs/04-ROADMAP.md` (the phased plan built from this matrix) · DECISIONS §90–§94 (audit structural decisions) |

## 0. Status taxonomy (exact)

| Status | Meaning |
|---|---|
| **SHIPPED** | Mobile has it; evidence cited (behavioral differences noted inline) |
| **PARTIAL** | Exists but measurably weaker — the weakness is stated precisely |
| **MISSING** | No mobile counterpart at all (core support may exist; UI does not) |
| **DEFERRED** | Consciously deferred with a recorded reason (re-validated in §5) |
| **NON-GOAL** | Permanent non-goal (SPEC §12.3) — not a gap |
| **N/A-NATIVE** | Desktop-only by nature; closest mobile analog noted where one exists |

## 1. Summary statistics

| Status | Rows | Notes |
|---|---|---|
| SHIPPED | **46** | 13 core rows + 33 UI rows (3 of them mobile-stronger or mobile-only) |
| PARTIAL | **15** | each with the precise weakness named |
| MISSING | **27** | 14 of the 27 have the core engine/derivation already shipped and tested (UI-only work) |
| DEFERRED | **8** | all re-validated in §5; one recommended for promotion |
| NON-GOAL | **1** | self-update card (D9/D50) |
| N/A-NATIVE | **6** | UI rows desktop-only by nature (§3.2/§3.4/§3.9/§3.10) |
| **Total matrix rows** | **103** | C-01…C-13 + M-01…M-90 |
| + §6 shell batch | **15** | 01-ANALYSIS rows 1–15 (N/A-NATIVE, batched) |

**The one-line verdict:** the *data engine* is at full parity (every 01-ANALYSIS row 16–41 ported and test-pinned); the *UI surface* is roughly half of the desktop's — the library, the read surface, the basic write surface, backup export and the boot flows are real, while the quick sheet, trash, shared-item flows, member management, document editing, and every per-file import/export surface are not yet reachable from the phone.

## 2. Group C — the ported core (data layer)

All 13 rows SHIPPED. Primary evidence: `packages/core/src/**` + the 215-test suite (`bun run test:core`), mirrored one-to-one from the Go files (SPEC §9.4; 01-ANALYSIS §5). Desktop evidence: `internal/**` + `docs/SPEC.md` §4.

| Row | Capability | Desktop evidence | Mobile evidence | Status |
|---|---|---|---|---|
| C-01 | Vault format byte-parity: `clavis-data.json`, `schemaVersion: 1`, omitempty discipline, 2-space indent, no trailing newline; old-version tolerance both directions (older ⇒ pre-migration backup + bump; newer ⇒ read-only, file untouched) | SPEC §4.2, §4.4; `internal/store/store.go` | `packages/core/src/store/json.ts`, `store.ts`; `store.test.ts` migration/read-only cases; fixture D46 round-trip pins | **SHIPPED** |
| C-02 | Load path: tombstones → migration → read-only → corrupt recovery (broken file kept, newest valid backup, starter fallback, exact banners) | SPEC §4.4 | `store.ts` + `tombstones.ts`; banners surface verbatim in `LibraryHome.tsx` (readOnly/recovered) | **SHIPPED** |
| C-03 | Atomic write (tmp+rename, sweep), no lock file | SPEC §4.4; `clavis.lock` (flock) | deviation 4-D5; `store.ts` atomic write; lock-absence assertions | **SHIPPED** |
| C-04 | Backup system (daily/pre-migration/pre-import/pre-restore, retention 10 daily + 30-day pre-*, `index.json`) | SPEC §4.4 | deviation 4-D3: backups are sealed envelope snapshots, same naming/kinds/retention; `store.test.ts` backup cases | **SHIPPED** (sealed — mobile-stronger per D6/D32) |
| C-05 | Trash lifecycle: soft delete, 30-day purge, tombstones final | SPEC §4.4, §5.7 | `store.ts` purge-on-load; `store.test.ts` deletions-stick suite | **SHIPPED** |
| C-06 | Undo ring, cap 50, opaque tokens, membership restore | SPEC §5.7; `store_test.go` | `store.ts` undo ring; `LibraryHome.tsx` 8s Undo toast (M-42) | **SHIPPED** |
| C-07 | 39-action dispatch with verbatim error strings, `ok`/`error`/`status` envelopes, 409 on newer-version | `internal/service/service.go` (39 `case` labels) | `packages/core/src/service/service.ts` — all 39 cases (verified: 39 `case "` labels at v0.11.1); `service.test.ts` dispatch matrix | **SHIPPED** |
| C-08 | Redaction envelope (values/documents never in state; `valueLast4` rule; 3 on-demand reads; copy returns metadata only) | 01-ANALYSIS §4; D12 | `service.ts` `redactState`; UI honors it (`EntryDetail.tsx` getValue/`EditorSheet.tsx` one-mount fetch) | **SHIPPED** |
| C-09 | Search engine: tiers, `#tag`/`@category`, fuzzy subsequence, ranking, folders indexed, Recent-10, values never matched | `internal/search/search.go` + `frontend/src/lib/clavis/search.ts` | `packages/core/src/search/search.ts` (+ `search-frontend.test.ts`); `libraryModel.ts` consumes it | **SHIPPED** |
| C-10 | Exchange: dotenv quoting/escaping/dedupe/autoKey, tolerant paste parser, markdown front-matter byte-exact, `.txt`, `SafeFilename` | SPEC §5.8; `internal/exchange/` | `packages/core/src/exchange/{dotenv,markdown,safe}.ts`; `exchange.test.ts` (incl. `سلام دنیا` fixtures) | **SHIPPED** |
| C-11 | Shared detection (trimmed-value matrix, canonical ranking) + atomic merge with apply-time re-validation and exact refusal strings | SPEC §5.6b (v1.11.1 rule); `internal/store/shared.go` | `packages/core/src/store/shared.ts`; `shared.test.ts`; `service.ts` cases 37/38 | **SHIPPED** |
| C-12 | Richdoc engine: `<!--clavis-rich-->` sentinel, plain-text conversion, sanitize | SPEC §5.5 (v1.15.0); `internal/store/richdoc.go` | `packages/core/src/store/richdoc.ts`; `richdoc.test.ts` | **SHIPPED** |
| C-13 | `icon` field forward-compat (optional, omitempty; unknown-key tolerance on older readers) | — (desktop does NOT have it; mobile spec'd it as forward-compatible addition) | mobile DECISIONS §88; `store/model.ts` Item/Group `icon`; `icon.test.ts`; HANDOFF: "Desktop can adopt the field verbatim later" | **SHIPPED** (mobile-only; desktop adoption is an open offer, P3) |

## 3. Group M — the UI capability matrix

### 3.1 Search & findability (desktop SPEC §5.1)

| Row | Capability | Desktop evidence | Mobile evidence | Status |
|---|---|---|---|---|
| M-01 | Instant search (no debounce) over name/key/note/category/tags; tiers exact→prefix→subsequence; `#tag`/`@category` filters; values never matched | SPEC §5.1; `frontend/src/lib/clavis/search.ts` | `LibraryHome.tsx` search box (no debounce) + `libraryModel.ts` `filterAndRank` → core `Search` (M-01's engine is C-09) | **SHIPPED** |
| M-02 | Folders searchable by name, results walk into the tree; folders excluded by `#`/`@` filters | SPEC §5.1 (v1.11.0); popup §3.3b drill | Core indexes folders (`search.ts` `BuildEntries`), but `filterAndRank` maps results through `rowOf` (items+groups only) — **folder hits are silently dropped**; folders are chips (M-14), not drill-able rows | **PARTIAL** — folder results dropped in the list; no search→folder navigation exists |
| M-03 | Empty-query palette = Recent 10 + pinned/frequent top-up (folders included) | SPEC §5.1; `search.ts` `buildTopEntries`/`homeEntries`; popup | Core ships `buildTopEntries` (`search.ts`, RECENT_LIMIT 10) — **unused by any UI**; the list's empty-query default is pinned→most-used (the desktop *manager All view* ordering, `libraryModel.ts` header cites `entry-list.tsx`) — the most-recently-used credential is NOT first | **MISSING** (UI; engine ready) |
| M-04 | Sidebar "Recent" view (10 most recently used/copied) | SPEC §5.1; `sidebar.tsx` `NavRow … label="Recent"` | No counterpart — no views beyond All/category/uncategorized chips (`LibraryHome.tsx`) | **MISSING** |
| M-05 | Sidebar "Pinned" view | `sidebar.tsx` `label="Pinned"` | No pinned view; pinned rows merely rank first in All (core ranking) | **MISSING** |
| M-06 | Tags list in sidebar, click to filter | SPEC §5.3; `sidebar.tsx` `SectionTitle Tags` + `allTags` (`derive.ts`) | `#tag` query syntax works (C-09); tag chips render on details (`EntryDetail.tsx`); **no tag list/filter UI** | **MISSING** (UI; `allTags` derivable from the model) |
| M-07 | No-results → "Nothing found. Press Enter to create '<query>'" and Enter opens a prefilled new-item form | SPEC §5.1, §5.10 | String adapted + shown (`strings.search.noResults`); the Add button beside it opens a **blank** editor — no query prefill | **PARTIAL** — text shipped, prefill-create not wired |
| M-08 | Search box a11y (aria-label) | SPEC §5.3 | `LibraryHome.tsx` `accessibilityLabel={strings.search.ariaLabel}` | **SHIPPED** |

### 3.2 The quick-search surface (desktop SPEC §3.3b/§5.2 — the popup)

| Row | Capability | Desktop evidence | Mobile evidence | Status |
|---|---|---|---|---|
| M-09 | Quick sheet: summoned from the home header, opens over anything, first frame ≤ 350 ms | mobile SPEC §3.3 (D10/D11); desktop SPEC §3.3b (pre-created popup) | No component exists (`packages/app/src/ui/` has no sheet for it); named first candidate in HANDOFF "next slice" | **MISSING** — the flagship surface; every §3.3 behavior rides on it |
| M-10 | Sheet rows + touch map: tap=copy/drill, chevron=drill, long-press=row actions, masked secrets, shared chip, folder glyph, "Copy group" | mobile SPEC §3.3 | Detail rows have masked previews + shared chip; long-press actions absent; no sheet rows | **MISSING** (rides with M-09) |
| M-11 | Drill-down stack (folder→subfolders→groups→members), path header, back lands on the row you left | desktop SPEC §3.3b (v1.11.0) | Library detail stack (`detailStack`, `LibraryHome.tsx`) covers group→member only; no folder drill, no path header | **PARTIAL** — library-side drill exists; the palette-shaped stack does not |
| M-12 | Copy feedback: in-row ✓ ~1.4 s, sheet auto-close 500 ms, success haptic, secret-note toast | mobile SPEC §3.3 (D11); desktop SPEC §5.2 | ✓ 1.4 s + toasts shipped (`LibraryHome.tsx` COPIED_FEEDBACK_MS/TOAST_MS, `copyToastText`); **haptic never implemented** (no `Vibration`/`Haptics` anywhere in `packages/`/`modules/` — see X-08); sheet auto-close rides with M-09 | **PARTIAL** — visual feedback shipped; haptic missing |
| M-13 | Popup keyboard model (↑↓/Enter/→/Esc, Ctrl+N/Ctrl+E) + footer keycaps | desktop SPEC §5.2; `hotkey.ts` | Keyboard-first; mobile equivalents = the + button (shipped) and detail drill (shipped); hardware-keyboard pass deferred (M-83) | **N/A-NATIVE** (touch map is M-09/M-10) |

### 3.3 Library layout & navigation (desktop SPEC §5.3)

| Row | Capability | Desktop evidence | Mobile evidence | Status |
|---|---|---|---|---|
| M-14 | Sidebar categories: counts, `+` add, rename, delete, subcategory creation, collapsible tree, folder pin | SPEC §5.3; `sidebar.tsx` (rename/delete/pin calls at lines 164/235/270); v1.4.0 hierarchical §41 | Chips with desktop-parity subtree counts (`libraryModel.ts` §41 walk); create = NewSheet folder + inline picker create (`EditorSheet.tsx` CategoryPicker); `createCategory` wired; **`renameCategory`/`deleteCategory`/`setCategoryParent`/`setCategoryPinned` all unwired; no tree display; no subcategory creation (parentId never passed)** | **PARTIAL** — 1 of 5 category actions reachable (create, top-level only) |
| M-15 | List "New" button → New item / New group | SPEC §5.3 | `NewSheet.tsx` (item/group/folder — folder is a mobile addition) | **SHIPPED** |
| M-16 | Row anatomy: type icon, bold name, muted "category · tags", shared link icon **with count** (`🔗 5`), masked preview, group count, folder entry count | SPEC §5.3, §5.2; `entry-list-row.tsx` | `EntryRow` (`LibraryHome.tsx`): EntryTile, name, pin glyph, meta (key·category·mask / member count / doc stats); shared chip is a text pill **without the group count**; tags not in row meta | **PARTIAL** — shared count and tags missing from rows |
| M-17 | Row inline actions: instant copy, pin toggle, expand button (v1.13.0 §55) | SPEC §5.3; `entry-list-row.tsx` | Instant copy + ✓ shipped; **no pin toggle on rows** (pin only via editor); expand button N/A — the mobile editor is already full-screen (D13) | **PARTIAL** — pin toggle missing |
| M-18 | Detail/editor column for the selected entry | SPEC §5.3 | Detail stack: `ItemDetail`/`GroupDetail`/`DocumentGroupDetail` (`EntryDetail.tsx`) | **SHIPPED** |
| M-19 | Three-column manager ↔ one-stack mobile shape | SPEC §3.4/§5.3 | mobile SPEC §3.1 (D5); `App.tsx` single stack + sheets | **SHIPPED** (planned adaptation) |
| M-20 | Bottom tabs Library / Shared / Trash / Settings | mobile SPEC §3.1 | **No tab bar exists** — Settings is a header button; Shared/Trash absent (X-04) | **MISSING** (mobile SPEC's own §3.1 shape, unshipped) |

### 3.4 Item editor (desktop SPEC §5.4)

| Row | Capability | Desktop evidence | Mobile evidence | Status |
|---|---|---|---|---|
| M-21 | Field set: name, key, value (multi-line), category (inline create), tags, note, secret, pinned | SPEC §5.4; `item-editor.tsx` | `EditorSheet.tsx`: all fields present; **tags as comma text input** (no chips/autocomplete); key always visible (desktop: in-group or Advanced) | **SHIPPED** (tags input is a plain-text variant) |
| M-22 | Masked secret in the editor + eye reveal; reveal resets | SPEC §5.4; `editors/value-field.tsx` (mask + Eye) | mobile SPEC §5.4 promises "masked secret + on-demand reveal"; **`EditorSheet.tsx` renders the fetched value plaintext** (no mask, no `secureTextEntry`) — contradiction X-02 | **MISSING** (contradicts mobile SPEC §5.4) |
| M-23 | "Used in" list (groups containing the item; click to jump) | SPEC §5.4; `derive.ts` `groupsContaining` | No counterpart on `ItemDetail` | **MISSING** |
| M-24 | Action bar: Save/Cancel + Copy + Duplicate + ⋯ (Export Markdown, Export Text, Delete) | SPEC §5.4 | Save/Cancel in sheet header; Copy + Delete (two-step) on the detail; **`duplicateItem` unwired; per-entry exports unwired; `copyGroupMarkdown` unwired** | **PARTIAL** — 3 of 6 actions |
| M-25 | Full editor modal (D§53): manager-owned state, dirty-close guard "Discard changes?", Enter-saves | SPEC §5.4; `item-editor.tsx`/manager | The sheet IS the full editor (D13); **no dirty-close guard — Cancel discards silently**; `editor.dirtyCloseTitle` string exists in §8.2 but is unwired | **PARTIAL** — full-screen editor shipped, guard missing |
| M-26 | Full-editor launch buttons on rows/member rows (D§55) | SPEC §5.4 (v1.13.0) | Concept collapses: every edit is already full-screen | **N/A-NATIVE** (subsumed by the mobile editor shape) |

### 3.5 Group editor & documents (desktop SPEC §5.5)

| Row | Capability | Desktop evidence | Mobile evidence | Status |
|---|---|---|---|---|
| M-27 | Group fields: name, category, tags, pinned | SPEC §5.5 | `EditorSheet.tsx` editGroup | **SHIPPED** |
| M-28 | Member well: raised cards, `KEY · masked` mono, shared-count badge, chevron→item editor, ~6 rows + internal scroll | SPEC §5.5; `group-editor.tsx`, `group-member-row.tsx` | `GroupDetail` well: recessed container, live members, key·mask, tap→detail, per-member copy; **no shared-count badge; tap opens the read view, not the editor** | **PARTIAL** |
| M-29 | Manage items modal: drag reorder + move up/down, × remove (from group only), search multi-select add, "Add N items", create-new-here, copy order + Done | SPEC §5.5; `manage-items-modal.tsx` | Only quick-add (`createItemInGroup`, `EditorSheet` newMember). **`addItemsToGroup`/`removeItemFromGroup`/`reorderGroupItems` all unwired** — a group's membership can grow (new items) but never shrink or reorder on the phone | **MISSING** (3 core actions ready) |
| M-30 | Copy group (`KEY=value` block) | SPEC §5.5 | `GroupDetail` "Copy all as markdown" → `copy` action (§8.2 string) | **SHIPPED** |
| M-31 | Group delete keeps items (standalone survivors) | SPEC §5.5 | Core semantics (`store.ts`); `GroupDetail` delete | **SHIPPED** |
| M-32 | Whole-document group: inline re-paste editor ("Edit document" pencil), byte-exact save, empty refused | SPEC §5.5 (§40); `group-editor/document-panel.tsx` | `DocumentGroupDetail` is **read-only** (stats + view + copy + share); **`setGroupDocument` unwired** — a document group cannot be created or edited on the phone at all | **MISSING** (core ready) |
| M-33 | Document full editor (D§56): ~24-row editor, live draft stats, draft carry, dirty guard | SPEC §5.5 (v1.14.0); `document-full-editor.tsx` | No counterpart (M-32's surface would host it; the mobile full-screen sheet is the natural shape) | **MISSING** |
| M-34 | Rich-text dual mode (D§57): Plain/Rich switch, WYSIWYG toolbar (B/I/U/S, align, lists, full emoji pack, undo/redo, clear), sanitize on save, strip-formatting confirm, "Copy formatted" (text/html) | SPEC §5.5 (v1.15.0); `editors/rich-text-editor.tsx`, `doc-mode-toggle.tsx` | Engine shipped (C-12); `docRich` renders the hint on detail; **no editor**; the native module already accepts an `html` argument (`modules/clipboard-html/index.ts`) — only UI is missing | **MISSING** (engine + clipboard HTML flavor ready) |
| M-35 | Document stats (chars · lines, plain-text rule) | SPEC §5.5 | Row meta + `DocumentGroupDetail` stats (`strings.doc.stats`) | **SHIPPED** |
| M-36 | Copy document (backend, plain text for rich docs) | SPEC §5.5 | `copy` action on `DocumentGroupDetail` — core strips markup (`DocumentPlainText`) | **SHIPPED** |
| M-37 | Tolerant paste box with live parse preview → `createGroupFromEnv` (D§33/D§45) | SPEC §5.5; `quick-add-form.tsx` | `createGroupFromEnv` shipped in core (C-07 case 6, exact refusal strings); **no paste surface** | **MISSING** (core ready) |
| M-38 | Create group from a whole document (`createGroupFromDoc`) | SPEC §5.5 (§43); CHANGELOG v1.5.0 | Core case 7 shipped; **no UI** (no document-group creation path at all) | **MISSING** (core ready) |

### 3.6 Shared items (desktop SPEC §5.6/§5.6b)

| Row | Capability | Desktop evidence | Mobile evidence | Status |
|---|---|---|---|---|
| M-39 | Shared flag + chip on rows + detail | SPEC §5.6; `derive.ts` `sharedItems` | `EntryRow` shared pill + `ItemDetail` MetaChip (`LibraryHome.tsx`, `EntryDetail.tsx`) | **SHIPPED** |
| M-40 | Shared tab (lists shared items) | mobile SPEC §3.1/§5.6; desktop Shared view (`shared-duplicates.tsx` home) | No tab (M-20); no shared-items list screen | **MISSING** |
| M-41 | Shared edit three-choice sheet — `Update everywhere ({n} groups)` / `Only for this group` / `Cancel` — exact strings, from group context | SPEC §5.6; `shared-modals.tsx` | `splitItemForGroup` shipped in core (C-07 case 3); **no group-context editing surface exists, so the modal cannot appear**; edits from item detail always update everywhere (single implicit path) | **MISSING** — mobile SPEC §12.1 marked this "Phase 1 ✅" (contradiction X-01); promoted to P0 |
| M-42 | Shared delete modal — `Delete everywhere ({n} groups)` / `Cancel` | SPEC §5.6 | Same: no group context exists; delete always deletes everywhere | **MISSING** (rides with M-41) |
| M-43 | §5.6b scan panel: cluster cards (`name`/`copies`/groups/`valueLast4`), merge confirm, exact refusals, auto-run on mount/mutation | SPEC §5.6b; `shared-duplicates.tsx` | Engine shipped (C-11); **no UI** — this one is a *recorded* deferral (5.10-D1: Phase 2), still valid | **DEFERRED** (engine ready; Phase 2 by D8) |

### 3.7 Delete, undo, trash (desktop SPEC §5.7)

| Row | Capability | Desktop evidence | Mobile evidence | Status |
|---|---|---|---|---|
| M-44 | Soft delete + toast with Undo (8 s), membership restored exactly | SPEC §5.7 | `LibraryHome.tsx` `deleteEntry` → `undoToken` → 8 s toast (UNDO_MS 8000); exact strings | **SHIPPED** |
| M-45 | "No are-you-sure" philosophy (except §5.6 modals + Replace-everything) | SPEC §5.7 | `DeleteZone` two-step inline confirm (`EntryDetail.tsx`) — a §86 mobile addition that **contradicts SPEC §5.7** (X-03); owner decision requested | **PARTIAL/DEVIATION** — safer but off-spec |
| M-46 | Trash view: list, Restore, Delete forever, Empty trash | SPEC §5.7; `trash-view.tsx` | **No trash UI**; `trashCount` is computed in `libraryModel.ts` and never rendered; `restoreEntry`/`purgeEntry`/`emptyTrash` unwired — after the 8 s undo window, deleted data is unreachable from the phone | **MISSING** (core ready) — data-safety gap, P0 |
| M-47 | 30-day purge final | SPEC §4.4/§5.7 | Core purge-on-load (C-05) | **SHIPPED** |

### 3.8 Import / export (desktop SPEC §5.8)

| Row | Capability | Desktop evidence | Mobile evidence | Status |
|---|---|---|---|---|
| M-48 | Export full backup — exact filename `clavis-backup-YYYYMMDD-HHmm.json`, byte-exact body | SPEC §5.8A; `app_exports.go` ExportSave | `backupExport.ts` — same filename pattern, `ExportBackupString`, OS share sheet | **SHIPPED** |
| M-49 | Import backup: **Replace everything (with pre-import backup + confirmation) or Merge**, result summary "Added/updated/skipped" | SPEC §5.8A; `settings/import-flows.tsx` | Import exists **only at the Welcome/Key-loss landing** (`session.ts` `importFromBackup` — replace mode only, `applied.summary.added` as the §85 notice); **no in-Settings import into a live vault; merge mode unreachable; no full summary UI** | **PARTIAL** — bootstrap-only, replace-only |
| M-50 | Per-item/group export: Markdown (.md) and Text (.txt), from the editor's ⋯ menu | SPEC §5.8B; `app_exports.go` item-md/group-md/item-txt/group-txt | `ExportItemMarkdown`/`ExportItemText`/`ExportGroupMarkdown`/`ExportGroupText` ported (C-10); **no UI path** | **MISSING** (core ready) |
| M-51 | Export all as Markdown (folder picker, one .md per entry) | SPEC §5.8B; `app_exports.go` ExportAllMarkdown | Deferred with reason (5.8-D2 / SPEC §12.2: no folder-write surface on phones; zip is the D58 successor) | **DEFERRED** (valid; zip = P3) |
| M-52 | Import `.md`/`.txt` files: preview, per-conflict `Reuse existing`/`Keep both` + apply-all, multi-file | SPEC §5.8B; `settings/import-flows.tsx` | `importFilesPreview`/`importFilesApply` shipped in core (C-07 cases 33/34); **no picker UI** — §11.3 row 5.8-D2 ("multi-select document-picker import … runs the full preview → conflict → apply flow") is **not green** (X-06) | **MISSING** (core ready; was Phase-1-scope per §5.8.2) |
| M-53 | Folder import (≤200 files / ≤10 MB) | SPEC §5.8B; `app_exports.go` PickImportFolder | Deferred (5.8-D2: no folder-with-contents picker; zip successor) | **DEFERRED** (valid) |
| M-54 | Plaintext warning before/under exports | SPEC §5.8 | `SettingsScreen.tsx` renders `strings.export.plaintextWarning` under Data tools | **SHIPPED** |
| M-55 | Vault move desktop↔phone (backup round-trip, both directions) | SPEC §5.8A | Landing import (§79) + Settings export (§86); fixture-pinned (D46); device-proven across v0.2.0→v0.11.1 owner reports (BUILD_LOG) | **SHIPPED** |
| M-56 | Backups list with per-backup Restore (Settings → Data) | SPEC §5.9; `settings-view.tsx` (Restore buttons) | `restoreBackup` + sealed backups exist (C-04); **no list UI** | **MISSING** (core ready) |
| M-57 | Reset — "Start from scratch", keepSettings checkbox, erase-everything confirmation, backups erased first | SPEC §5.9 (D§47); `settings/reset-data.tsx` | `resetAllData` shipped in core (C-07 case 36); **no Settings entry** | **MISSING** (core ready) |

### 3.9 Settings (desktop SPEC §5.9)

| Row | Capability | Desktop evidence | Mobile evidence | Status |
|---|---|---|---|---|
| M-58 | Dark mode toggle | SPEC §5.9 | Appearance System/Light/Dark, persisted, §88 `setColorScheme` fix — exceeds the desktop's binary toggle | **SHIPPED** (mobile-stronger) |
| M-59 | Show last 4 characters | SPEC §5.9 | `SettingsScreen.tsx` → `updateSettings` | **SHIPPED** |
| M-60 | Shortcut capture + conflict message | SPEC §5.9; `hotkey.ts` | No global shortcuts on mobile (D15) | **N/A-NATIVE** |
| M-61 | Start with Windows | SPEC §5.9 | No autostart (D15) | **N/A-NATIVE** |
| M-62 | Glass intensity + Solid mode (+ OS transparency detection) | SPEC §5.9 | No translucent windows (D27); dark mode is the survivor | **N/A-NATIVE** |
| M-63 | Data tools section: Export, Import, Open data folder, backups list | SPEC §5.9 | Export only (M-48); import/backups missing (M-49/M-56); open-folder is N/A-native (sandbox) | **PARTIAL** |
| M-64 | About: version + where data lives + `clavis://` scheme note | mobile SPEC §5.9 | Version + counts shipped; **no data-location line, no scheme note** (deep link M-86 unbuilt) | **PARTIAL** |
| M-65 | Self-update card in Settings→About | SPEC §5.9; `settings/update-card.tsx` | Refused by design (D9/D50; deviation 5.8-D3) | **NON-GOAL** |

### 3.10 Empty & error states (desktop SPEC §5.10 / mobile §5.11)

| Row | Capability | Desktop evidence | Mobile evidence | Status |
|---|---|---|---|---|
| M-66 | First-run welcome + empty-vault state with create affordances | SPEC §5.10 | Welcome landing (§79/§82) + in-app empty vault state (`LibraryHome.tsx` firstRun branch) | **SHIPPED** |
| M-67 | "Nothing selected" calm empty (detail column, once entries exist) | SPEC §5.10 | No persistent detail column on mobile (stack model) — the closest analog (empty list / empty group well) ships with adapted strings | **N/A-NATIVE** (subsumed) |
| M-68 | Load-failure retry panel ("Try again", exact strings) | SPEC §5.10 | `LoadFailedScreen.tsx` + App retry (`boot()`) | **SHIPPED** |
| M-69 | Read-only banner / recovered banner (newer-version / corrupt-recovery) | SPEC §4.4/§5.10 | `LibraryHome.tsx` banners pass the core constants through unwrapped | **SHIPPED** |
| M-70 | Key-loss screen (never the recovered banner; envelope kept) | mobile SPEC §6.2 (D21) | `KeyLossScreen.tsx` + both exits wired (`App.tsx`) | **SHIPPED** |
| M-71 | Popup empty state ("Nothing here yet. Press Ctrl+N…") | SPEC §5.10 | Rides with M-09; the library's empty states cover the rest | **MISSING** (rides with the sheet) |

### 3.11 Security posture (mobile SPEC §6 / desktop SPEC §6)

| Row | Capability | Desktop evidence | Mobile evidence | Status |
|---|---|---|---|---|
| M-72 | Lock screen (cold start + background re-lock; biometric/passcode) | — (desktop has NO lock — SPEC §6 "no master password in v1") | Designed (SPEC §6.1, D17/D18/D20) but **removed from Phase 1 by owner instruction §80** (the v0.1.0 crash); re-validated in §5 — recommend scheduling the security phase mid-roadmap | **DEFERRED** (owner instruction; promotion recommended) |
| M-73 | Background → mask + session drop (key zeroed, drafts/reveals/undo die) | desktop: hide-to-tray | `App.tsx` AppState listener → `dropSession()` + `MaskScreen` (D18); lock-clears-undo is moot without a lock but the mask itself is verified in code | **SHIPPED** |
| M-74 | Clipboard privacy: sensitivity flags, fail-closed | desktop SPEC §5.2 (3 Win32 formats); SC-10 | `modules/clipboard-html` (`EXTRA_IS_SENSITIVE`, fail-closed per §6.3); on-device §11.4 verification still pending (HANDOFF NOT VERIFIED items) | **SHIPPED** (device audit pending) |
| M-75 | 60-second clipboard auto-clear (mobile-only, D19) | — (desktop none) | Native-side `AUTO_CLEAR_MS = 60_000` (`modules/clipboard-html/index.ts`); on-device check pending | **SHIPPED** (device audit pending) |
| M-76 | No network at runtime, proven | desktop SPEC §2 (asserted) | Manifest proof at every release (aapt: exactly VIBRATE, NO INTERNET — BUILD_LOG); **the D59 mitmproxy scripted-session proof has never been executed** | **PARTIAL** — manifest-proven, proxy-proof pending |
| M-77 | Block screenshots (FLAG_SECURE toggle) | — | SPEC §6.4: Phase-2 candidate, off by default (D58) | **DEFERRED** (valid) |
| M-78 | AES-256-GCM envelope at rest | — (desktop plaintext by owner choice) | `envelope.ts` + `envelope.test.ts` (AAD tamper, nonce freshness); 4-D1 | **SHIPPED** (mobile-stronger) |
| M-79 | Redaction honored end-to-end in UI (T3) | 01-ANALYSIS §4 | Values only via `getValue`/`getGroupDocument`/`getGroupCopyText`; copy returns metadata (`runCopy`); share bodies built on demand | **SHIPPED** |

### 3.12 i18n, a11y, quality debts

| Row | Capability | Desktop evidence | Mobile evidence | Status |
|---|---|---|---|---|
| M-80 | Farsi rendering (font, mixed-direction text) | `--font-mono`/`dir="auto"` per value (SPEC §7) | Vazirmatn default family, Farsi with Latin digits (§88, `AppText`); RN Text applies Unicode bidi automatically; explicit `dir` attribute is web-only | **SHIPPED** (rendering); full UI mirroring is M-81 |
| M-81 | Full RTL mirroring of the UI | — (desktop is LTR chrome + auto values) | SPEC §12.1 candidate; not built | **DEFERRED** (valid; owner uses EN UI chrome) |
| M-82 | TalkBack/VoiceOver golden-path passes | desktop axe pattern (§11.4 analog) | **Never executed**; roles are whitelist-limited (§81) but the §11.4 manual passes are a pending release debt | **MISSING** (process debt) |
| M-83 | 44 dp touch targets | — (desktop: mouse) | min-h-11/min-w-11 convention across every Pressable; debug-overlay verification pending | **SHIPPED** (by construction; overlay check pending) |
| M-84 | Contrast AA + tokens-only CI | design-tokens + check scripts | `lint:tokens` + `check:contrast` 30/30 green at every release (CHANGELOG) | **SHIPPED** |
| M-85 | Hardware-keyboard / tablet pass | desktop keyboard-first | SPEC §12.1 candidate (tablet polish) | **DEFERRED** (valid) |
| M-86 | `clavis://import` deep link (D51) | — | SPEC §3.2 promised; scheme never registered in `app.config.ts` | **MISSING** (small; P3) |
| M-87 | Open http(s) links found in values/notes (openUrl) | `group-member-row.tsx` ExternalLink button → `openUrl` | `openUrl` shipped in core (case 25, scheme-validated); **no UI caller** | **MISSING** (core ready; P3) |
| M-88 | Home-screen widget / quick-settings tile | — | D58 study candidates; T8 security design prerequisite (value on screen outside the app) | **DEFERRED** (valid — the study, not the build) |
| M-89 | Share row (OS sheet + Email + Messaging) per item/group | — (no desktop counterpart) | `ShareRow` on all three details (§88, owner ask) | **SHIPPED** (mobile-only addition) |
| M-90 | Emoji icon picker for entries | — (desktop has no icon field) | `EmojiPicker` + editor Icon field + row/header rendering (§88) | **SHIPPED** (mobile-only addition; inverse of C-13) |

## 4. Contradictions (mobile repo vs its own docs) — recorded, not fixed

The instruction for this audit: record contradictions; do not fix silently.

| ID | Contradiction | Evidence | Disposition |
|---|---|---|---|
| X-01 | Mobile SPEC §12.1 marks "Shared-item edit/delete sheets (§5.6) — Phase 1 ✅" — **v0.11.1 does not ship them** (no group-context editing surface exists; M-41/M-42) | SPEC §12.1 table vs `packages/app/src/ui/` (no shared modal; `splitItemForGroup` has no caller) | Recorded as DECISIONS §92; sheets promoted to P0 in the roadmap (they are the mobile SPEC's own Phase-1 promise) |
| X-02 | Mobile SPEC §5.4 promises "masked secret + on-demand reveal via `getValue`" in the item editor — the implementation shows the fetched value **plaintext** in the field | SPEC §5.4 vs `EditorSheet.tsx` value field (no mask/`secureTextEntry`) | Owner decision requested (Q3); candidate fix in Roadmap Phase 4 (editors) |
| X-03 | Mobile SPEC §5.7: "no are-you-sure dialogs, except the §5.6 shared modals and Replace-everything imports" — §86 shipped a **two-step delete confirm** on every detail | SPEC §5.7 vs `EntryDetail.tsx` DeleteZone | Owner decision requested (Q4): keep + amend SPEC via a deviation row (recommended — touch safety), or remove for parity |
| X-04 | Mobile SPEC §3.1 promises bottom tabs "Library / Shared / Trash / Settings" — **no tab bar exists** | SPEC §3.1 vs `LibraryHome.tsx` (Settings header button only) | Roadmap Phase 2 delivers the tab bar with Trash; Phase 3 adds Shared |
| X-05 | D53 specifies the CLAVIS_PERF timestamp instrumentation for the §3.5 budgets — **it was never built** (no `perf.mark`/`CLAVIS_PERF` anywhere in `packages/app/src`) | DECISIONS §53/SPEC §11.2 vs source grep (zero hits) | Roadmap Phase 0 builds the tool and takes the first real measurements |
| X-06 | SPEC §11.3's 18 acceptance rows are presented as the release gate; rows 5.6-D1, 5.6-D2 and 5.10-D2 are **not green** at v0.11.1 (they describe UI that does not exist) | SPEC §11.3 vs M-41/M-52/M-43 | The roadmap's per-phase exit gates reference these rows explicitly; they close phase by phase |
| X-07 | HANDOFF's "NOT VERIFIED until the owner installs" ledger accumulates: v0.11.1's top-pin fix (§89) and the six v0.11.0 surfaces are pending the owner's device report; §3.5 never measured; iOS never verified (§63) | HANDOFF.md Verification section | Phase 0's owner checklist closes the v0.11.1 gate; §63 stays (one-device fleet) |
| X-08 | SPEC §3.3/D11 promise a success haptic; the VIBRATE permission ships in every APK (aapt-verified) but **no haptic code exists** (no `Vibration`/`Haptics` in `packages/` or `modules/`) | SPEC §3.3, D11 vs source grep (zero hits) | Wire the haptic when the Quick sheet lands (it is the sheet's feedback beat); note the permission is currently dead weight |

## 5. Deferral re-validation (post-v0.11.1)

| Deferral | Original reason | Still true? | Verdict |
|---|---|---|---|
| Lock/biometric out of Phase 1 (§80) | Owner instruction after the v0.1.0 crash: working MVP first | The MVP works (12 gates), and the vault now holds real data the owner adds on the phone — the original *reason* (instability) has expired | **Recommend promotion** — schedule the security phase (opt-in lock per §79's design) mid-roadmap; owner question Q5 |
| Zip import/export (5.8-D2 → D58) | No folder picker on mobile; zip is the neutral carrier | Yes | Keep (P3) |
| Folder export (ExportAllMarkdown) | No folder-write surface | Yes | Keep (P3, folded into zip) |
| Scan/merge UI Phase 2 (5.10-D1/D8) | Scope split; engine ships early | Yes — engine shipped and green | Keep (Roadmap Phase 3) |
| Screenshot blocking (D58/§6.4) | Off-by-default FLAG_SECURE toggle | Yes | Keep (P3) |
| Per-locale strings / full RTL / tablet polish (§12.1) | EN-first, phone-first | Yes | Keep (P3) |
| Widget / quick-settings tile (D58) | Needs a T8 security design first | Yes | Keep as **study** candidates (P3); the Quick sheet (Phase 1) reduces the pressure |
| iOS not verified (§63) | One-device fleet (POCO M2012K11AG, D62) | Yes | Keep |

## 6. N/A-NATIVE batch — the Windows shell (01-ANALYSIS rows 1–15)

Not gaps. Desktop evidence: `docs/SPEC.md` §3, `app.go`, `app_update.go`, `main.go`. Mobile disposition: 01-ANALYSIS §1 (rows 1–15), each with its replacement or refusal. Closest mobile analogs worth noting: the popup's instant summon → the Quick sheet (Phase 1) and later the widget/tile studies (D58); tray → the app icon; self-update → GitHub releases (§73).

## 7. Top 10 gaps by owner impact

Ranked by "how often the owner reaches for the desktop because the phone cannot do it."

1. **M-46 Trash view** — after the 8-second undo window a mistaken delete is unrecoverable *from the phone* (restore exists only in the desktop UI). Data-safety, P0.
2. **M-09/M-03 Quick sheet with Recent-10 default** — the core promise's flagship surface; today's list default is pinned→most-used, so the *last-used* credential is not first. P0.
3. **M-41/M-42 Shared edit/delete three-choice sheets** — editing a shared item from a group is desktop-only; the mobile SPEC itself marked these Phase 1 (X-01). P0.
4. **M-29 Member management** — groups can gain members but never lose or reorder them on the phone. P1.
5. **M-49 In-Settings import (replace/merge + summary)** — refreshing the vault from the desktop today requires the key-loss/start-fresh path, risking phone-side additions. P0.
6. **M-32/M-33 Document group editing** — whole-document groups (a core desktop §40/§43 flow) are read-only on the phone. P1.
7. **M-52/M-50 File import/export (.md/.txt)** — the desktop's per-entry portability and merge-friendly file flow has no phone half (engines ready). P1.
8. **M-20/M-40 Shared tab + scan/merge home** — the shared-credential hygiene loop (view → scan → merge) is desktop-only. P1.
9. **M-14 Category management (rename/delete/subfolder/pin)** — folders can be created but never renamed, deleted, nested, or pinned on the phone. P1.
10. **M-57/M-56 Reset + backups list** — the two Settings safety nets (start-from-scratch with confirmation; restore a named backup) are core-ready but unreachable. P1.

*Honorable mentions:* M-25 dirty-close guard (silent draft loss), M-22 masked editor value (X-02), M-06 tags filter, M-05 pinned view, M-24 Duplicate action.

## 8. What this audit did NOT do

- No app code, dependency, or config changes; no APK build (audit session rule).
- The matrix describes the *phone UI* reachability of capabilities; the core's 215-test suite is the evidence layer for everything under §2.
- Device-side truths (§3.5 budgets, §11.4 a11y/security passes, the v0.11.1 top-pin fix) remain owner-verifiable only — they are listed as Phase 0 work, not asserted here.

## 9. Phase 0 addendum (Build Session 15, 2026-12-02) — the owner's verdicts

Recorded per the re-audit protocol (04-ROADMAP §4). The counts in §1 above are the
v0.11.1 snapshot and stay untouched; this addendum states the deltas.

- **The v0.11.1 device gate is CONFIRMED by the owner** ("Yes those are fixed") —
  X-07's device-report half closes (§3.5 and iOS remain open, per §100 and §63).
- **X-02 RESOLVED (owner: "In editor mode, data are always visible")** — M-22
  leaves MISSING, re-marked **DEVIATION (owner-ratified)**: the editor shows its
  value plaintext; SPEC §5.4 deviation row 5.4-D1 + §11.3 mirror (DECISIONS §96).
  MISSING drops 27 → 26.
- **X-03 RESOLVED (owner: "Keep")** — M-45's two-step delete is owner-ratified as
  a deliberate deviation; SPEC §5.7 deviation row 5.7-D1 + §11.3 mirror
  (DECISIONS §97). It stays PARTIAL/DEVIATION in classification but is no longer
  a contradiction.
- **X-04 CONFIRMED (owner: "confirm" on Q7)** — the tab shape stands; delivery
  unchanged (Phase 2 bar + Trash, Phase 3 Shared).
- **X-05 CLOSED — the D53 tool is built** (`packages/app/src/core/perf.ts` +
  perf.test.ts, 12 cases; marks wired; Diagnostics card in instrumented builds;
  DECISIONS §100). §3.5 measurement re-scoped to the v0.12.0 gate, recorded.
- **M-72 SCHEDULED (owner: "No lock, then create a lock for both desktop and
  mobile")** — leaves DEFERRED, promoted to Roadmap Phase 8, BOTH platforms
  (DECISIONS §98); §80 formally expired. DEFERRED drops 8 → 7.
- **Delegated dispositions (owner: "as you wish", DECISIONS §99):** the Quick
  sheet's Phase-2 tab-bar summon affordance added to Phase 2's work items;
  scan/merge timing stays Phase 3.
- **Roadmap ratified as proposed** (owner: "confirm" on Q2) — the phase sequence
  is the plan of record. Phase 1's BUILD opens the next session (the v0.11.1
  checkpoint is green on all five items); the v0.12.0 RELEASE waits for the
  owner's Phase-0 checklist (§11.4 + TalkBack on the current install — see
  HANDOFF), and Phase 0's full closure waits for the §3.5 numbers at the
  v0.12.0 gate (§100).

## 10. Phase 1 addendum (Build Session 17, 2026-12-02) — v0.12.0 released

Recorded per the re-audit protocol (04-ROADMAP §4). The §1 counts above are the
v0.11.1 snapshot and stay untouched (§9's pattern); this addendum states the
deltas.

- **v0.12.0 is RELEASED** (DECISIONS §105–§106): the owner's Phase-0 checklist
  answer came back ALL PASS (§105 — the §11.4 gate owner-verified); tag
  `v0.12.0` at `81f1678`, the GitHub Release live with
  `clavis-mobile-v0.12.0.apk` (aapt/apksigner/md5-verified — §104's
  instrumented §78 build, re-verified before release).
- **M-09, M-10, M-03, M-71 → SHIPPED** — the Quick sheet end to end (built in
  Session 16 §102–§103, released here): the sheet summoned from the Library
  header, its rows + touch map (tap copy/drill, long-press row actions,
  masked secrets, shared chip, "Copy group"), the Recent-first empty query
  (M-03's gap — `buildTopEntries` finally wired, the most-recently-used
  credential is #1), and the popup's empty-state voices (M-71). Evidence: the
  v0.12.0 tag + Release; the 247/247 suite (20 quickSheet cases). On-device
  confirmation rides the release-notes checklist — the §4 checkpoint's item 1,
  still open until the owner's report.
- **M-12 → SHIPPED, X-08 CLOSED** — the success haptic landed (`ui/haptic.ts`,
  react-native `Vibration`; §103.1): copy feedback now carries the ✓ + the
  500 ms auto-close + the haptic tick + the in-sheet toast.
- **M-82 → PARTIAL** (from MISSING): the first TalkBack golden-path pass is
  EXECUTED and PASSING — owner-run on the v0.11.1 install (search → copy →
  edit, labels sensible, focus top-to-bottom; §105). The per-release
  repetition, the fuller §11.4 path list (import), and VoiceOver/iOS (§63)
  remain pending.
- **M-76 unchanged** (PARTIAL — manifest-proven, proxy-proof pending): the
  §11.4 items 1–4 are owner-verified (§105); the D59 mitmproxy proof stays
  skipped per the standing HANDOFF disposition (the static aapt proof —
  VIBRATE only, NO INTERNET — re-verified on the release artifact).
- **Deltas:** SHIPPED 46 → **51** (M-03, M-09, M-10, M-71, M-12); MISSING
  26 → **21** (those four SHIPPED + M-82 to PARTIAL); PARTIAL 15 → **15**
  (M-12 leaves, M-82 enters); DEFERRED / NON-GOAL / N/A-NATIVE unchanged.
- **No new contradictions** — the X-list is unchanged (the owner's Phase-0
  answer reported zero failures).

## 11. Phase 1 device-report addendum (Build Session 19, 2026-12-03) — the v0.12.0 report

Recorded per the re-audit protocol (04-ROADMAP §4, item 1 dispositioned in
DECISIONS §110). The §1 counts and §10's deltas stand untouched; this
addendum records the owner's on-device confirmation.

- **The v0.12.0 report confirms the sheet's core rows**: items 1–2 confirm
  M-09 (the header summon) and M-03 (Recent-first ranking) on the device;
  item 6 confirms masking in the sheet; item 7 confirms the v0.11.1 surfaces
  hold (M-80's Vazirmatn rendering among them).
- **Two items came back "not sure"** (3: the copy path's ✓/haptic/paste;
  4: folder drill + back-to-row) — uncertain, not failed; they ride the
  v0.13.0 checklist (roadmap Phase 2, items 8–9). **M-12's haptic half and
  M-10's drill half are therefore device-confirmed only indirectly** (item 5
  confirms long-press actions in the sheet; the copy haptic and the drill
  path await items 8–9) — an honesty note, not a re-marking; both rows stay
  SHIPPED per §10.
- **One new requirement recorded** (the report's item 5 extension): long-press
  row actions in the Library — §111.5, Phase 2's polish pack.
- **No new contradictions** — the X-list is unchanged.

— End of 03-PARITY-AUDIT.md —
