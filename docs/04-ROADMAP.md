# Clavis Mobile — 04 Roadmap: the phased parity program (Phase 2+)

**Built from:** `docs/03-PARITY-AUDIT.md` (Build Session 14, the audit of record).
**Governance:** every phase ends in a versioned device-gate release (§73); DECISIONS.md is
add-only; the D48 rule (unpushed work does not exist) applies at every session end.

## 0. Fixed constraints (every phase, non-negotiable)

1. **NO INTERNET permission** (D9) — aapt-verified per release.
2. **No OTA** (D50) — updates only via GitHub Release APKs (§62/§73).
3. **Same signing-cert lineage** — `keys/release.jks` (§73); apksigner-verified per release.
4. **Vault format identical to desktop** (D3) — `schemaVersion` stays 1; a schema break is a
   program failure. Every phase's new tests must round-trip against
   `tests/fixtures/desktop-v1.16.0-export.json` (D46).
5. **§78 build constraints** — `-Xmx768m`, single worker, `--no-daemon`,
   `-PreactNativeArchitectures=arm64-v8a`, Kotlin in-process, pre-warmed Metro cache
   outside the daemon, Kotlin daemons killed between rounds.
6. **No re-litigating non-goals** (SPEC §12.3: cloud sync, accounts, autofill, browser
   extension, wearables, multi-vault, vault format change).

## 1. Priority tiers

| Tier | Definition | Rows |
|---|---|---|
| **P0** | Breaks the core promise (3-tap copy, data integrity, vault compat) or is the mobile SPEC's own unmet Phase-1 promise | M-09, M-03 (with it), M-41, M-42, M-46, M-49, M-57*, M-20 (as the Trash's home) |
| **P1** | Owner-noticeable parity gaps — things the owner reaches for the desktop to do | M-29, M-32, M-33, M-14, M-06, M-05, M-04, M-40, M-43, M-50, M-52, M-24, M-23, M-25, M-56, M-16, M-17 |
| **P2** | Polish / consistency / robustness | M-34, M-37, M-38, M-02, M-07, M-22, M-45-resolution, M-87, M-64, M-12-haptic |
| **P3** | D58 Phase-2 board (study candidates; owner picks) | M-51/M-53 (zip), M-77 (FLAG_SECURE), M-88 (widget/tile), M-86, M-81, M-85, per-locale strings, C-13 desktop-side adoption |

*M-57 (Reset) is grouped with M-49/M-56 as one Settings-safety work item; it is P0 by
data-integrity adjacency (a clean exit beats a key-loss wipe) but ships with Phase 2
either way.

**Sequencing rule:** tier order first, then effort/dependency. Effort is S (≤ half a
session), M (one session), L (more than one session). No phase opens until the previous
phase's re-audit checkpoint (§4) is green.

## 2. The phases

Thirteen shipped versions (v0.1.0→v0.11.1) built the boot flows, the library, the read
surface, the basic write surface, and backup export. The program below closes the parity
matrix. Each phase is independently shippable and sized for 1–3 build sessions.

---

### Phase 0 — Ratify & Verify (no feature code)

**Purpose:** nothing blocks safe work in the toolchain (gates are green at 215/215), but
three verification debts and four documented contradictions stand between the project and
honest phase-gating. This phase clears them.

**Entry criteria:** owner approves this roadmap (open questions Q1–Q8 answered); the
v0.11.1 device gate is confirmed.

**Work items:**
- Owner confirms v0.11.1 on the POCO: top-pin fixed on all six scrollers; the six v0.11.0
  surfaces (theme toggle, Vazirmatn Farsi, Share/Email/Messaging, top alignment, icon
  picker round-trip, new launcher icon) hold; long lists scroll; empty states center.
- Build the D53 measurement tool (debug-only `CLAVIS_PERF=1` timestamp marks:
  `app-entry`, `lock-visible`→`boot-visible`, `list-interactive`, `quick-sheet-open`,
  `quick-first-frame`) — closes X-05.
- Measure the §3.5 budgets on the POCO, 5× each, median + worst into BUILD_LOG (cold
  start ≤ 800 ms; unlock→list ≤ 350 ms reinterpreted as boot→interactive with §80's
  no-lock posture — record the reinterpretation as a DECISIONS note, not a silent edit).
- Execute §11.4's on-device security checks that need no new UI: clipboard sensitivity
  preview, 60 s auto-clear, app-switcher mask, and the D59 mitmproxy zero-request proof
  (closes M-76's pending half).
- First TalkBack golden-path pass over unlock→search→copy→edit (records the M-82 baseline).
- Owner decisions on the four contradictions (Q3 editor masking, Q4 two-step delete,
  Q5 lock phase placement, Q7 tab shape) → DECISIONS entries.
- Docs only otherwise; version stays 0.11.1 (no release) unless a fix falls out of the
  device report — then v0.11.2 under the full ritual.

**Exit gates:** all five CI gates green (unchanged code, so trivially); the measurement
tool has its own unit test; BUILD_LOG records budgets + audit results; DECISIONS carries
the four owner answers; HANDOFF states the verdicts.

---

### Phase 1 — The Quick sheet (v0.12.0, versionCode 13)

**The flagship.** Desktop SPEC §3.3b/§5.2 ↔ mobile SPEC §3.3 (D10/D11); matrix rows
**M-09, M-10, M-03, M-71**, plus the M-12 haptic (X-08) and long-press row actions.

**Work items:**
- The sheet component: summoned from the Library header key button, opens over anything,
  first frame ≤ 350 ms (measured with the Phase 0 tool).
- Empty query = **Recent 10 + pinned/frequent top-up** via the core's `buildTopEntries`
  (already shipped, unused) — the last-used credential finally lands first.
- Rows: 28-pt-equivalent height, masked secrets, shared chip, folder glyph, group "Copy
  group"; touch map: tap = copy (items) / drill (folders, groups), chevron = drill,
  long-press = row actions (copy, pin, edit, delete), system back = pop one level.
- Drill-down stack with the path header; back lands on the row you left (M-11's
  palette half — folder drill-in comes alive here, closing the UI half of M-02).
- Copy feedback: in-row ✓ ~1.4 s, sheet auto-close 500 ms, **success haptic** (D11 —
  wires the existing VIBRATE permission), secret-note toast.
- Footer: an "Open Clavis"-equivalent affordance back to the Library.
- New tests: sheet ranking = Recent-first (pin `buildTopEntries` wiring), the source-scan
  guard extended to the sheet's scroller (§89 rule), haptic call verified.

**Owner device-gate checklist (v0.12.0):**
1. Header key button opens the sheet instantly (no visible lag on the POCO).
2. Empty sheet shows your recently-copied items first — copy something, reopen, it is #1.
3. Tap a row → ✓, haptic tick, sheet closes, paste works.
4. Tap a folder row → subfolders then groups/items; back returns to the same row.
5. Long-press a row → copy / pin / edit / delete all work; delete shows the Undo toast.
6. Secrets never appear in full in the sheet (mask + last-4 only).
7. Everything from v0.11.1 still holds (top alignment, theme, share, icons).

---

### Phase 2 — Data safety & movement (v0.13.0, versionCode 14)

**Rows: M-20 (tab bar), M-46 (Trash), M-49 (import), M-57 (Reset), M-56 (backups list),
M-25 (dirty-close guard).**

**Work items:**
- The bottom tab bar per SPEC §3.1: **Library / Trash / Settings** (Shared joins in
  Phase 3) — closes X-04's first half.
- Trash view: list soft-deleted entries (name, type, deleted-date), per-row **Restore**
  and **Delete forever**, **Empty trash**; exact strings (`Restored “{name}”.`,
  `Deleted “{name}” forever.`, `Trash emptied.`); wires `restoreEntry`/`purgeEntry`/
  `emptyTrash`.
- Settings → Data tools grows: **Import backup** (document picker → `importBackupPreview`
  → **Replace everything** confirmation with the pre-import-backup note, or **Merge** →
  full `Added/updated/skipped` summary) — import into a *live* vault, both modes.
- **Backups list** with per-backup Restore (sealed snapshots, `restoreBackup` by name).
- **Start from scratch** (reset) with keepSettings checkbox and the erase-everything
  confirmation; backups erased first (D§47 semantics).
- The **dirty-close guard** on EditorSheet ("Discard changes?" — Keep editing / Discard;
  the §8.2 string finally wired).
- New tests: import merge/replace summaries over fixtures; restore-by-name round-trip in
  the app-side core tests; trash list derivation; the guard's state machine.

**Owner device-gate checklist (v0.13.0):**
1. Delete an item, let the 8 s undo lapse, open Trash: it is there; Restore brings it
   back with its group memberships; Delete forever is final; Empty trash empties.
2. Export on desktop → Settings → Import → Merge on the phone: summary says
   Added/updated/skipped and nothing you added on the phone is lost.
3. Import → Replace everything shows the confirmation naming what is replaced; a
   pre-import backup appears in the backups list afterwards.
4. Restore an older backup from the list; the vault rolls back.
5. Start from scratch with keepSettings on: entries gone, Show-last-4 preference kept.
6. Cancel an edited item → "Discard changes?" appears; Discard loses the draft, Keep
   editing returns to it.
7. Tab bar: Library / Trash / Settings all reachable; back behavior is sane in each.

---

### Phase 3 — Shared items complete (v0.14.0, versionCode 15)

**Rows: M-40 (Shared tab), M-41/M-42 (§5.6 sheets), M-43 (scan/merge home).**

**Work items:**
- The **Shared** tab joins the bar (§3.1 complete): the shared-items list with chips.
- **Group-context editing**: editing an item from inside a group detail (member row →
  Edit) carries `groupContextId`; on save with ≥ 2 live memberships the three-choice
  sheet appears with the exact strings (`Update everywhere ({n} groups)` /
  `Only for this group` / `Cancel`); delete shows its variant — closes X-01.
- **Only for this group** = `splitItemForGroup` (new copy replaces the reference in that
  group only; stats reset); "editing within '{group}'" chip in the editor.
- The **scan/merge home** (5.10 UI, D8's Phase-2 half): the Shared tab's empty state runs
  `detectSharedDuplicates` (auto on mount + after mutations), cluster cards (name, copies,
  group names, `valueLast4`), the confirm modal, the merge, and the three exact refusal
  strings on staleness — closes §11.3 rows 5.10-D1/D2.
- New tests: the sheet's three-choice state machine; group-context plumbing; cluster-card
  derivation; refusal paths surfaced verbatim.

**Owner device-gate checklist (v0.14.0):**
1. Shared tab lists every shared item with the shared chip.
2. Edit a shared item from inside a group (≥2 groups) → the three buttons appear with
   exact wording; "Only for this group" leaves every other group untouched (verify by
   copying the other group).
3. Delete a shared item → "Delete everywhere ({n} groups)" + Cancel.
4. Duplicate the same token (padded differently) into two groups → the Shared tab offers
   the cluster; merge re-points both groups; the canonical value is untouched byte-exact.
5. A stale confirmation (edit one copy after the scan) refuses with "scan again", never
   silently resolves.
6. The scan's all-clear states the trimmed-match rule.

---

### Phase 4 — Groups & editors complete (v0.15.0, versionCode 16)

**Rows: M-29 (manage members), M-32/M-33 (document editing), M-24 (Duplicate + per-entry
copy actions), M-23 (Used-in), M-28 (member well parity), M-22 (editor masking, per the
Phase 0 owner decision).**

**Work items:**
- **Manage members** (the desktop manage-items modal, mobile-shaped): from a group
  detail — remove a member (×, remove-from-group only), reorder (up/down + drag), add
  existing items (search + multi-select + "Add N items"), create-new-here; copy-order
  footer. Wires `addItemsToGroup`/`removeItemFromGroup`/`reorderGroupItems`.
- **Document group editing**: "Edit document" opens the full-screen re-paste editor
  (byte-exact save, empty refused, live stats, dirty guard); `setGroupDocument` wired;
  **createGroupFromDoc** from the New sheet (paste a whole file → a document group).
- **Duplicate** action on item detail (`duplicateItem`, " (copy)" naming);
  **Copy group markdown** (`copyGroupMarkdown`) on group detail.
- **Used in** list on item detail (live groups containing the item; tap → jump).
- Member-well parity: shared-count badge on member cards; member tap → editor option.
- Editor masking per the owner's Phase 0 decision (if "mask": secret values start masked
  with Reveal in EditorSheet, closing X-02).
- New tests: membership mutations round-trip; document save byte-exactness at the app
  seam; duplicate naming; used-in derivation.

**Owner device-gate checklist (v0.15.0):**
1. Remove a member from a group: the item survives as a standalone entry (All view).
2. Reorder members; "Copy all as markdown" respects the new order.
3. Add existing items to a group via search; create a new item inside the group.
4. Edit a document group's content on the phone; stats update; an empty save is refused;
   the desktop import of the same vault shows the identical document.
5. Paste a whole file into New → document group; copy it back out byte-exact.
6. Duplicate an item → "Name (copy)"; Used-in shows its groups and jumps on tap.

---

### Phase 5 — Findability polish (v0.16.0, versionCode 17)

**Rows: M-06 (tags filter), M-05 (Pinned view), M-04 (Recent view), M-17 (row pin
toggle), M-07 (tap-to-create), M-16 (shared count + tags in row meta).**

**Work items:**
- Tags: a tags filter surface (chips row derived from `allTags`, or a filter level) —
  the `#tag` syntax stops being the only path.
- Pinned and Recent views (tabs-bar-adjacent segments or chips; Recent = the core's
  recency comparator, 10 rows).
- Row actions: pin toggle on rows (long-press or a row action), shared link+count badge,
  tags in the row meta line.
- "Nothing found. Tap Add to create '{query}'" becomes tappable → the editor opens with
  the name prefilled (desktop §5.1 Enter behavior).
- New tests: view derivations; prefill wiring; the pin toggle's dispatch.

**Owner device-gate checklist (v0.16.0):**
1. Filter by a tag from a list (no typing `#`); combine with a category chip.
2. Pinned view shows exactly the pinned entries; Recent shows the 10 last-used.
3. Pin/unpin straight from a row; the list re-ranks immediately.
4. Search for something absent → tap the hint → the editor opens with the name filled.

---

### Phase 6 — Rich text documents (v0.17.0, versionCode 18)

**Rows: M-34 (dual-mode editor + Copy formatted).** The engine (C-12) and the clipboard
HTML flavor (`modules/clipboard-html` `write(text, html, …)`) are already shipped — this
phase is UI only.

**Work items:**
- Plain/Rich switch above the document editors (Phase 4's surface); mode stored in the
  document itself (sentinel) — existing plain documents stay byte-identical.
- Rich mode: the toolbar (B/I/U/S, align, lists, the emoji pack via the existing
  `EmojiPicker` machinery or its dataset, undo/redo, clear formatting), sanitized
  canonical save, empty-plain-text refusal, live plain-text stats.
- Rich→plain asks "Remove formatting?" (exact §8.2 strings).
- **Copy formatted**: `text/html` + `text/plain` through the native module (the desktop
  v1.15.0 affordance); "Copy document" stays the privacy-guarded plain path.
- New tests: sanitize pins (reuse `richdoc.test.ts` rules at the UI seam), mode-switch
  round-trips, formatted-copy payload.

**Owner device-gate checklist (v0.17.0):**
1. Flip a plain document to rich; add bold + a list + an emoji; save; the desktop import
   renders the same formatting.
2. Copy formatted → paste into Gmail/Docs keeps the styling; Copy document stays plain.
3. Rich→plain asks "Remove formatting?" first.
4. An old plain document never changes on disk until you flip the switch (export and
   diff on the desktop if in doubt).

---

### Phase 7 — Files in, files out (v0.18.0, versionCode 19)

**Rows: M-50 (per-entry export), M-52 (.md/.txt import + conflicts), M-37 (paste →
group), M-87 (open link).**

**Work items:**
- Per-entry export from item/group details: Markdown / Text / fragment-JSON → OS share
  sheet, desktop filenames (`clavis-item|group-<safe>-YYYYMMDD-HHmm.md|.txt`).
- **Files import**: Settings → Data tools (multi-select document picker) →
  `importFilesPreview` → the conflict sheet (`Reuse existing` / `Keep both`, apply-all)
  → `importFilesApply` + summary. Closes §11.3 row 5.8-D2.
- **Paste → group**: the New sheet gains "Group from pasted text" (tolerant parse with
  live preview, `createGroupFromEnv`, exact refusal strings).
- Open-link affordance on revealed http(s) values (`openUrl`, scheme-validated).
- New tests: preview/apply round-trips with conflicts; the paste-preview parser wiring;
  export filename format.

**Owner device-gate checklist (v0.18.0):**
1. Export one item as .md and one group as .txt; import each on the desktop — byte-faithful.
2. Multi-select three .md files with one name conflict on the phone → Reuse/Keep both
   (with apply-all) resolves exactly as the desktop would.
3. Paste a `KEY=value` block → preview lists the parsed pairs → the group copies back
   out identically.
4. A revealed URL value shows the open-link affordance and opens the browser.

---

### Phase 8+ — The P3 board (owner-selected, one candidate per release)

**Rows: M-51/M-53 (zip import/export), M-77 (FLAG_SECURE toggle), M-88 (widget /
quick-settings tile — T8 security design first), M-86 (`clavis://import`), M-81 (full
RTL), M-85 (tablet/keyboard polish), per-locale string chunks, C-13's desktop-side icon
adoption, and the §80 lock phase if the owner schedules it (Q5 — recommended before or
around here, once the UI surface is complete).**

Each candidate gets its own spec mini-session (threat model for the widget/tile per T8;
a zip format decision for import/export) before implementation. The scan/merge and
tab-shape work above already retires the two candidates the D58 board listed as
"committed".

## 3. The per-phase release ritual (identical for every phase)

1. **Exit gates, all green:** `typecheck` (4 workspaces) · `lint` · `test:core`
   (215 + the phase's new tests) · `lint:tokens` · `check:contrast` · `check:version`.
2. **Version bump, five places** (D52): root `package.json`, `packages/core/src/version.ts`,
   `packages/app/app.config.ts` (version + versionCode), the git tag — `check:version`
   enforces.
3. **Docs, four places:** CHANGELOG session entry · DECISIONS entry (one per structural
   choice) · BUILD_LOG session entry (build saga + aapt/apksigner results) · HANDOFF
   rewritten for the next session.
4. **APK under §78** (prebuild → the gradle tail → assembleRelease with the constraints;
   aapt-verify versionCode/versionName/VIBRATE-only/arm64-v8a; apksigner-verify the cert
   against v0.1.0's).
5. **GitHub Release published** (§73) with the APK and the owner checklist as the notes,
   following the v0.11.1 pattern.
6. **Push everything** (D48). The sandbox may reset at any time.

## 4. Between phases — the re-audit checkpoint (mandatory)

Before the next phase's first work item:
1. The owner's device report is in; every checklist item from the release notes is
   confirmed (or triaged — one variable per fix, §81.3).
2. The previous phase's matrix rows are re-marked in `03-PARITY-AUDIT.md` (a short
   addendum per phase: rows moved to SHIPPED, evidence links).
3. Any new contradiction found on-device is recorded (X- list), not silently fixed.
4. CI green on `main`; the tag matches the release.
5. The next phase's entry criteria are read out loud against the repo state — if any is
   unmet, the phase does not open.

## 5. Session-to-phase mapping (guidance, not law)

- Phase 0: one session (docs + tool + measurements + owner answers).
- Phase 1: two sessions (sheet + drill/feedback, then polish + release).
- Phase 2: two to three sessions (tabs+trash; import+backups; reset+guard+release).
- Phase 3: two sessions (tab+context-editing; scan/merge + release).
- Phase 4: two to three sessions (manage members; documents; parity items + release).
- Phase 5: one session. Phase 6: two sessions. Phase 7: two sessions.

If a device report forces a regression fix mid-phase, the fix ships as a patch release
(x.y.z+1) under the full ritual, and the phase re-runs its exit gates.

— End of 04-ROADMAP.md —
