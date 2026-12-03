# Handoff — Clavis Mobile (Build Session 19 — Phase 2 OPEN and building: the tab bar + the Trash view DONE, 2026-12-03)

Read this first, then DECISIONS.md (§110–§112 are this session's: the
report, the six requests, the build), then `docs/04-ROADMAP.md` (Phase 2's
remaining work items + the §111 polish pack + Phase 2.5 + §3's release
ritual + the v0.13.0 checklist — now 14 items).

> **SESSION 20 GOAL (Phase 2, session 2 of ~3 — in progress, this file's
> header returns to the closed state when it ends):** build the roadmap's
> Phase 2 session-2 items — (M1) in-Settings **Import backup** (document
> picker → `importBackupPreview` → Replace-everything with the confirmation
> naming what is replaced + the pre-import-backup note, or Merge → the
> Added/updated/skipped summary — into a LIVE vault, both modes), (M2) the
> **backups list** with per-backup Restore (`restoreBackup` by name), (M3)
> the **§111 polish pack**: ONE share affordance on items/groups (the
> Email/Messaging buttons retire), Share backup through the same OS sheet
> (D9 INTACT), the stroke type-icon set in the brand blue + the material
> copy glyph replacing COPY text buttons, long-press row actions in the
> Library (the sheet's action-card pattern reused). New tests: import
> merge/replace summaries over fixtures; restore-by-name round-trip. NO
> version bump, NO release (session 3's ritual). Push at the end (D48).

**Where the project stands: v0.12.0 is OUT and its device report is IN**
(§110: items 1/2/5/6/7 pass; 3–4 "not sure", carried to the v0.13.0
checklist; the §3.5 numbers were NOT taken — the owner's explicit "go
next" opened Phase 2 with the debt carried: the v0.13.0 build must ship
INSTRUMENTED again and its checklist re-requests the numbers; a failed
budget then re-blocks Phase 3). **Phase 2 session 1 is BUILT and pushed**
(the tab bar, the §99 key affordance, the Trash view — commit 25679c1,
six gates green **258/258**, no release: mid-phase). Phase 2 continues
with sessions 2–3.

## What Session 19 built (§112 — the next session builds ON this)

- `ui/TabShell.tsx` — the tab shell (SPEC §3.1's bar: Library/Trash/
  Settings; the §99 key button summons the Quick sheet from ANY tab;
  the header key button stays). **The shell owns the QuickSheet and
  EditorSheet mounts** (they overlay any tab), the model re-reads, and
  the `vaultVersion` counter — the Library follows shell-side mutations
  through it (model re-read + detail-stack heal). Back: Trash/Settings →
  Library; Library root → the old handler → out.
- `ui/TrashView.tsx` — M-46: rows from `model.trashRows` (name, type,
  deleted date, the §88 icon; T3-clean), per-row Restore / Delete
  forever, header Empty trash, §8.2's exact toasts, §89 wired, read-only
  hides the writes.
- `ui/Toast.tsx` — extracted (component + `useToast`); the Library, the
  shell, and the Trash share it.
- `core/libraryModel.ts` — `trashRows` on the model. `ui/QuickSheet.tsx`
  — optional `onOpenLibrary` (the footer lands on the Library from any
  tab). Settings/LibraryHome are tab children (the Settings header
  button + App's swap-over state are GONE; LibraryHome opens the editor
  through `onOpenEditor`; its BackHandler defers via the `editorOpen`
  prop).
- Tests: `core/trashView.test.ts` (11 new — derivation, real-core
  round-trips, wiring scans); §89 census 9→10; quickSheet summon pins
  cover both buttons + the shell's mount; the §85 fixture's 30-day time
  bomb defused (far-future `deletedAt` — §112.7).

## For the next session (Phase 2, session 2 of ~3: import + backups + the polish pack)

1. Read AGENTS.md (the desktop repo's rules govern this project too),
   this file, DECISIONS §110–§112, the roadmap's Phase 2 + §111. Re-clone
   both repos with the PAT (expect sandbox resets — Session 19 survived
   THREE): mobile at github.com/assadigit/Clavis-mobile; the desktop
   reference at tag `v1.16.0` (commit 194648b) — read-only. Verify
   state, never assume; `main` should be at Session 19's docs commit.
2. **Build session 2 per the roadmap's Phase 2 work items:** in-Settings
   import (document picker → `importBackupPreview` → **Replace
   everything** confirmation with the pre-import-backup note, or
   **Merge** → the `Added/updated/skipped` summary — into a LIVE vault,
   both modes), the **backups list** (per-backup Restore, `restoreBackup`
   by name), and the **§111 polish pack**: (a) ONE share affordance on
   items/groups (RN `Share` — Android's native sheet; the Email/
   Messaging buttons retire), (b) **Share backup** through the same OS
   sheet (Save to Drive + Telegram Saved Messages as native targets —
   D9 INTACT, the OS sends, Clavis never holds the INTERNET permission),
   (c) the stroke type-icon set in the brand blue (single item / group /
   document group / folder; the §88 emoji overrides) + the material copy
   glyph replacing COPY text buttons, (d) long-press row actions in the
   Library (reuse the sheet's action-card pattern — copy/pin/edit/
   delete). New tests per the roadmap (import merge/replace summaries
   over fixtures; restore-by-name round-trip; the guard's state machine
   comes with session 3).
3. **Then session 3:** Start from scratch (keepSettings, backups erased
   first), the dirty-close guard ("Discard changes?" — the §8.2 string),
   and the FULL §3 ritual: version v0.13.0 / versionCode 14 (five
   places, D52), the six gates, the §78 INSTRUMENTED build
   (`EXPO_PUBLIC_CLAVIS_PERF=1` — §110's debt demands the Diagnostics
   card again), the GitHub Release with the 14-item checklist as notes,
   push. **The v0.13.0 checklist (roadmap Phase 2) now carries the
   carry-forwards (items 8–9), the §3.5 numbers (item 10), and the
   polish-pack checks (11–14).**
4. **Phase 2.5 waits behind Phase 2** (the vault-model design session —
   custom fields + per-item visibility, BOTH platforms; the desktop
   direction is recorded in the Clavis repo's HANDOFF/DECISIONS; no code
   before that session). Its spec mini-session produces the questions
   for the owner (A/B/C/D per AGENTS §1).
5. **The Android SDK is GONE** (every reset eats it) — needed only at
   the release session: reinstall per the Session-11 BUILD_LOG recipe,
   then §78 as ever (prebuild → the append-guard tail → Metro pre-warm
   outside the daemon → assembleRelease with the constraints +
   `CLAVIS_ENV=production EXPO_PUBLIC_CLAVIS_PERF=1 CLAVIS_PERF=1`;
   expect the OOM rounds pattern; copy the APK out the MOMENT it lands).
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

- `main` at Session 19's docs commit (25679c1 the build + §112/BUILD_LOG/
  CHANGELOG/this HANDOFF); the suite **258/258** (21 files), six gates
  green at HEAD; NO new tag (v0.12.0 remains the release; the v0.13.0 tag
  comes with the phase's final session).
- No `artifacts/`, no ~/android-sdk (reset victims, gitignored/irrelevant
  until the §78 release session); `packages/app/android/` is prebuild
  CNG, regenerate only for the release build.
- The audit addendum §11 records the v0.12.0 device report; the §4
  checkpoint is CLOSED for Phase 1 (§110) — Phase 2's own checkpoint runs
  at its release.
- The Clavis (desktop) repo carries the Phase-2.5 direction in its
  HANDOFF/DECISIONS (2026-12-03); its implementation sessions run there
  under the desktop AGENTS.md after the design session.
