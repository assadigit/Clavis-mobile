# Handoff — Clavis Mobile

## ⏳ IN PROGRESS — Build Session 21 (Phase 2, session 3 of 3): Start from scratch + the dirty-close guard + the FULL v0.13.0 release ritual

**Goal:** close Phase 2 — (a) Start from scratch (resetAllData UI: the
keepSettings checkbox, the §8.2 erase-everything confirmation, backups
erased first per desktop D§47); (b) the dirty-close guard on EditorSheet
("Discard changes?" — Keep editing / Discard; the state machine gets its
tests); (c) the FULL §3 ritual: v0.13.0 / versionCode 14 in the five
places (D52), six gates, the §78 INSTRUMENTED build
(EXPO_PUBLIC_CLAVIS_PERF=1 — §110's debt: the Diagnostics card ships
again), the GitHub Release with the 14-item checklist as notes, push.
Plus the two "reported, not fixed" ledger decisions: the read-only
action card, the dead §88 strings. The SDK is reinstalled per the
Session-11 BUILD_LOG recipe before the build. Milestones: M1 reset →
M2 guard → M3 ledger decisions → M4 gates+version+docs → M5 build →
M6 release. Push after each verified milestone (D48).

---

# Handoff — Clavis Mobile (Build Session 20 — Phase 2 session 2 DONE: import + backups + the §111 pack, 2026-12-03)

Read this first, then DECISIONS.md (§110–§113 are the live context: the
report, the six requests, the tab bar, this session's build), then
`docs/04-ROADMAP.md` (Phase 2's remaining work items + §3's release
ritual + the v0.13.0 checklist — 14 items).

**Where the project stands: Phase 2 is two sessions in** (the tab bar +
the Trash view, §112; the in-Settings import + the backups list + the
§111 polish pack, §113 — commit 6e0dd73, six gates green **278/278**, no
release: mid-phase). **Session 3 closes the phase**: Start from scratch,
the dirty-close guard, then the FULL release ritual.

## What Session 20 built (§113 — the next session builds ON this)

- `ui/ImportSheet.tsx` + the App-held `ImportDraft`
  (`core/backupImport.ts`): Settings → Data tools → **Import backup** →
  the document picker → the preview sheet (the counts, "Replacing
  discards your current N items and N groups. Merging keeps both
  sides.", the pre-import-backup note) → **Merge** or **Replace
  everything** → the "Imported — added N, updated N, skipped N."
  summary. The picked file lives at App (§83: the picker backgrounds
  the app; the flow reopens the session itself via `reopenAfterPicker`,
  the mask→active boot suppressed while `settingsImportBusyRef` holds);
  the applied summary rides the draft (a remount can never resurrect
  the choice). Fragments merge only; the core's errors surface
  verbatim.
- `ui/SettingsScreen.tsx`: Data tools grew the Import row (read-only
  hides it) and the **Share backup** rename (§111.2 — the OS sheet
  carries the file; Save to Drive / Telegram Saved Messages are native
  targets, **D9 INTACT**); the **Backups** section lists the sealed
  snapshots (name · date · size) with per-backup **Restore**
  (`restoreBackup` by name, the desktop's toast, `onVaultMutation`
  heals every surface). A flat column — no new scroller, the §89 census
  stays 10.
- The **§111 polish pack**: (a) ONE share affordance per item/group
  (Android's own sheet — the Email/Messaging buttons + their strings
  retired), (b) Share backup through the same sheet (the rename), (c)
  the brand-blue stroke type set in `ui/TypeGlyph.tsx` (secret / text /
  group / **document** / folder, the new `brandNight` slot for dark,
  §88's emoji still overrides) + the material **CopyGlyph** replacing
  the COPY text buttons (Library rows, member rows, the sheet's group
  rows — the primary Copy-value CTAs keep their labels), (d)
  **long-press row actions in the Library** (`ui/ActionCard.tsx`,
  extracted from the sheet's card — copy / pin / edit / delete, back
  closes the card first).
- Tests: `core/settingsData.test.ts` (20 new — the wire readers, the
  merge/replace summaries over collision fixtures, the pre-import
  backup's round-trip, restore-by-name, the §111 wiring scans);
  **278/278** across 22 files.

## For the next session (Phase 2, session 3 of 3: reset + guard + the release ritual)

1. Read AGENTS.md (the desktop repo's rules govern this project too),
   this file, DECISIONS §110–§113, the roadmap's Phase 2 + §3. Re-clone
   both repos with the PAT (expect sandbox resets — Session 19 survived
   THREE, Session 20 opened on a fresh one): mobile at
   github.com/assadigit/Clavis-mobile; the desktop reference at tag
   `v1.16.0` (commit 194648b) — read-only. Verify state, never assume;
   `main` should be at Session 20's docs commit.
2. **Build the last two work items per the roadmap's Phase 2 list:**
   - **Start from scratch** (reset): the keepSettings checkbox + the
     erase-everything confirmation (§8.2: "This cannot be undone. If you
     might want anything back, export a backup first."), backups erased
     first (D§47 semantics — the core's `resetAllData` already exists in
     the service; the UI is the work).
   - **The dirty-close guard** on EditorSheet ("Discard changes?" —
     Keep editing / Discard; the §8.2 string `editor.dirtyCloseTitle`
     finally wired). The guard's state machine gets its tests (the
     roadmap's line).
3. **Then the FULL §3 ritual:** version **v0.13.0 / versionCode 14**
   (five places, D52), the six gates, the §78 **INSTRUMENTED** build
   (`EXPO_PUBLIC_CLAVIS_PERF=1` — §110's debt demands the Diagnostics
   card again; a failed budget re-blocks Phase 3), the GitHub Release
   with the **14-item checklist as the release notes** (roadmap Phase 2
   — items 1–7 built across the phase, 8–9 the re-confirmations, 10 the
   §3.5 numbers, 11–14 this session's pack), push. **The Android SDK is
   GONE** (every reset eats it): reinstall per the Session-11 BUILD_LOG
   recipe, then §78 as ever (prebuild → the append-guard tail → Metro
   pre-warm outside the daemon → assembleRelease with the constraints;
   expect the OOM rounds; copy the APK out the MOMENT it lands).
4. **Phase 2.5 waits behind Phase 2** (the vault-model design session —
   custom fields + per-item visibility, BOTH platforms; the desktop
   direction is in the Clavis repo's HANDOFF/DECISIONS; no code before
   that session). Its spec mini-session produces the owner's questions
   (A/B/C/D per AGENTS §1).
5. **Reported, not fixed (the honest ledger):** the Quick sheet's
   action card does not hide its write actions in read-only vaults
   (pre-existing §103 behavior; the Library's new card mirrors it for
   parity — the dispatches refuse with the banner's error). A candidate
   fix rides a later session if the owner notices; also
   `detail.shareItem`/`shareGroup` are dead §88 strings (unreferenced
   before this session too).
6. **PUSH AT THE END OF EVERY SESSION** (D48), after each verified
   milestone where possible. Never commit the PAT, the APK, or the
   android/ tree (gitignored CNG, D51).

## The v0.13.0 owner checklist (rides the release notes — roadmap Phase 2, 14 items)

1. Delete an item, let the 8 s undo lapse, open Trash: it is there;
   Restore brings it back with its group memberships; Delete forever is
   final; Empty trash empties.
2. Export on desktop → Settings → Import → Merge on the phone: summary
   says Added/updated/skipped; nothing added on the phone is lost.
3. Import → Replace everything shows the confirmation naming what is
   replaced; a pre-import backup appears in the backups list afterwards.
4. Restore an older backup from the list; the vault rolls back.
5. Start from scratch with keepSettings on: entries gone, Show-last-4
   preference kept.
6. Cancel an edited item → "Discard changes?" appears; Discard loses the
   draft, Keep editing returns to it.
7. Tab bar: Library / Trash / Settings all reachable; back behavior is
   sane in each.
8. Quick sheet re-confirmed (uncertain at v0.12.0): tap a row → ✓, haptic
   tick, sheet closes, paste works.
9. Folder drill re-confirmed (uncertain at v0.12.0): subfolders then
   groups/items; back returns to the same row.
10. The §3.5 numbers (the v0.12.0 debt): Settings → Diagnostics — median
    + worst of 5 runs: cold start ≤ 800 ms; visible → list interactive
    ≤ 350 ms; quick sheet first frame ≤ 350 ms.
11. One share button on an item and on a group opens Android's own share
    menu (WhatsApp / Gmail / Bluetooth / Telegram there); the old
    separate Email / Messaging buttons are gone.
12. Share a backup through the same menu: Save to Drive and Telegram
    (Saved Messages) both receive the file.
13. COPY text buttons are now the familiar Android copy icon; group /
    item / folder rows show distinct blue stroke icons.
14. Long-press a row in the Library itself (not only in the sheet):
    copy / pin / edit / delete work there too.

## Repo state

- `main` at Session 20's commits (6e0dd73 the build + §113/CHANGELOG/
  BUILD_LOG/this HANDOFF); the suite **278/278** (22 files), six gates
  green at HEAD; NO new tag (v0.12.0 remains the release; the v0.13.0
  tag comes with the phase's final session).
- No `artifacts/`, no ~/android-sdk (reset victims, gitignored/irrelevant
  until the §78 release session); `packages/app/android/` is prebuild
  CNG, regenerate only for the release build.
- The audit addendum §11 records the v0.12.0 device report; the §4
  checkpoint is CLOSED for Phase 1 (§110) — Phase 2's own checkpoint runs
  at its release.
- The Clavis (desktop) repo carries the Phase-2.5 direction in its
  HANDOFF/DECISIONS (2026-12-03); its implementation sessions run there
  under the desktop AGENTS.md after the design session.
