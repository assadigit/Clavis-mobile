# Handoff — Clavis Mobile (Build Session 19 — Phase 2 OPENS: the report processed, the tab bar + the Trash view building, 2026-12-03)

## THIS SESSION'S GOAL (written before coding — AGENTS §2.6)

Process the owner's v0.12.0 device report (5 pass / 2 unsure / the §3.5
numbers deferred by the owner's explicit "go next" — DECISIONS §110),
disposition the six owner requests (§111: four into Phase 2's polish pack,
the vault-model pair into the new Phase 2.5 design gate), and OPEN Phase 2
per the roadmap: session 1 of ~3 builds the Library/Trash/Settings tab bar,
the tab-bar Quick-sheet affordance (§99), and the Trash view. Milestones:
M1 state verified (the third sandbox reset; both repos re-cloned) · M2 the
report + dispositions recorded (§110–§111, roadmap + audit §11) · M3
Phase-2 slice 1 built, six gates green · M4 docs + push (D48) + the desktop
direction recorded. The full HANDOFF rewrite lands at session close.

---

# (the state below is as Session 19 found it; rewritten at close)

Read this first, then DECISIONS.md (§109 is the latest — the second
empty gate; §108 the first; §105–§107 the release), then
`docs/04-ROADMAP.md` (§4's checkpoint, Phase 2's work items, §3's
release ritual). **v0.12.0 — the Quick sheet release — is OUT (tag
`v0.12.0`, GitHub Release live with
`clavis-mobile-v0.12.0.apk`). The device gate is OPEN but EMPTY —
twice now: Session 18's prompt AND its continuation both arrived as
Session 17's next-session template restating the gate, not a filled-in
report (§108–§109; the APK's download_count is STILL 1 — the §106
round-trip itself, re-checked live 2026-12-03 — so the install has
not happened yet). The report is the only thing between the project
and Phase 2.**

## The gate this project waits on (the owner's side, on the NEW v0.12.0 install)

1. The header key button opens the sheet instantly (no visible lag on the
   POCO).
2. The empty sheet shows recently-copied items FIRST — copy something,
   reopen, it is #1.
3. Tap a row → ✓, haptic tick, sheet closes, paste works.
4. Tap a folder row → subfolders then groups/items; back returns to the
   same row.
5. Long-press a row → copy / pin / edit / delete all work; delete shows
   the Undo toast.
6. Secrets never appear in full in the sheet (mask + last-4 only).
7. Everything from v0.11.1 still holds (top alignment, theme, share,
   icons).

**Plus the §3.5 numbers (the same install):** force-stop Clavis, reopen,
read Settings → Diagnostics — five times; report the median and worst.
Cold start ≤ 800 ms (App entry); Screen visible → List interactive
≤ 350 ms (§100's reinterpretation while no lock ships); Quick sheet first
frame ≤ 350 ms (readable after one summon). A failed budget blocks
Phase 2's open until fixed (§100).

**The answer format (one line per item, or "all pass" + the numbers).**
ALL PASS + budgets green → record the §3.5 numbers in BUILD_LOG (median +
worst per budget), complete the §4 checkpoint (its item 1 — the
release-notes checklist — becomes green), and **Phase 2 opens** (Data
safety & movement, v0.13.0, versionCode 14: the Library/Trash/Settings
tab bar, the tab-bar sheet affordance §99, the Trash view, in-Settings
import (Merge + Replace everything), the backups list, Start from
scratch, the dirty-close guard — per roadmap Phase 2's work items).
FAILED → withhold Phase 2, triage each failure (severity, cause, roadmap
phase; §81.3 one variable per fix), fix what is in Phase-1 scope, rebuild
under §78, re-run the ritual, and request one line of re-verification
(the only owner input to request).

## What Session 18 did (the no-report session)

1. **Verified state end to end, never assumed** (§108): the sandbox had
   reset — both repos re-cloned with the PAT (mobile at `main` 5e2968b =
   remote; the desktop reference at tag `v1.16.0`, commit 194648b,
   read-only); the tag `v0.12.0` live at 81f1678; the GitHub Release +
   asset read back intact via the API (state "uploaded", 28,312,944
   bytes, notes carrying the checklist + protocol). The six gates re-run
   green on the fresh clone at HEAD: typecheck · ESLint · `test:core`
   **247/247** · `lint:tokens` · `check:contrast` 30/30 ·
   `check:version` (v0.12.0 / versionCode 13).
2. **Determined the prompt carried no report** (§108's five pieces of
   evidence; the §102 precedent) → the gate holds, **Phase 2 stays
   blocked**, nothing built.
3. **One §8 tidy** (recorded in §108 per the session's scope guard): the
   v0.8.0 device-report screenshot filed from the repo root into
   `docs/assets/2026-12-01-v0.8.0-device-report-chip-glitch.jpg`.

## What the continuation session did (§109 — the second empty gate)

1. **Verified state again, end to end, on a second fresh re-clone**
   (the sandbox reset again): both repos re-cloned with the PAT (used
   ephemerally, never printed, never committed); `main` 3d0b817 =
   remote; tag `v0.12.0` live at 81f1678; the Release + asset read
   back intact via the API (download_count **still 1** — the §106
   round-trip; the owner's install is still pending). The six gates
   re-run green at HEAD: typecheck · ESLint · `test:core` **247/247** ·
   `lint:tokens` · `check:contrast` 30/30 · `check:version` (v0.12.0 /
   versionCode 13).
2. **Determined the continuation prompt AGAIN carried no report** (the
   §108 five-point evidence framework re-run: literal-ellipsis
   placeholders, protocol restated not measured, the branch table as
   processing rule, download_count 1, and zero report channels — 0
   issues, 0 PRs, `main` the only branch, no commits after 3d0b817) →
   **the gate holds, Phase 2 stays blocked**, nothing built.
3. **No §8 tidy available** — the root is clean (§108 filed the only
   stray file).

## For the next session (or this session's continuation — the report may arrive as a reply at any moment)

1. Read AGENTS.md (the desktop repo's rules govern this project too),
   this file, DECISIONS §105–§109, the roadmap's Phase 2 + §4. Re-clone
   both repos with the PAT (expect sandbox resets): mobile at
   github.com/assadigit/Clavis-mobile; the desktop reference at tag
   v1.16.0 (commit 194648b) — read-only. Verify state, never assume.
2. **Process the device report** (the branch table above). On ALL PASS +
   budgets green: record the §3.5 numbers in BUILD_LOG (median + worst
   per budget), mark the checkpoint's item 1 green in the audit
   addendum, then open Phase 2 per its work items (versionCode 14,
   v0.13.0, the full §3 ritual at its end). On any failure: triage
   (§81.3), fix in Phase-1 scope, rebuild under §78, patch or re-release
   per the ritual's regression rule (x.y.z+1 if mid-phase), request one
   line of re-verification.
3. **The Android SDK is GONE** (this reset ate ~/android-sdk and
   `artifacts/`). It does not matter for the release (the GitHub Release
   IS the channel — §73), only for a rebuild. If one becomes necessary
   (the failure branch): reinstall the SDK + gradle from zero per the
   Session-11 BUILD_LOG recipe (the ninth-generation sandbox saga), then
   §78 as ever (prebuild → the tail — the append guard matches the
   "CLAVIS §78 local build constraints" marker → Metro pre-warm outside
   the daemon → assembleRelease with the constraints +
   `CLAVIS_ENV=production EXPO_PUBLIC_CLAVIS_PERF=1 CLAVIS_PERF=1`
   exported). Expect the rounds pattern (OOM + the 10-minute cap; copy
   the APK out the MOMENT it exists).
4. **PUSH AT THE END OF EVERY SESSION** (D48). Never commit the PAT, the
   APK, or the android/ tree (gitignored CNG, D51).

## Repo state

- `main` at the Session-18-continuation docs commit (3d0b817 + §109 +
  this HANDOFF); tag `v0.12.0` at 81f1678 on the remote; the suite
  **247/247** re-verified twice on fresh clones (§108, §109); the
  GitHub Release live with `clavis-mobile-v0.12.0.apk`
  (download_count still 1, re-checked 2026-12-03 — the §106
  round-trip; the owner's install is pending).
- No `artifacts/` (gone with the reset, gitignored anyway); no
  ~/android-sdk; `packages/app/android/` is prebuild-generated
  (gitignored CNG) — regenerate only for a §78 rebuild.
- The audit addendum §10 stands (MISSING 21, SHIPPED 51, PARTIAL 15);
  the §4 checkpoint's open item remains its #1 — the device report; the
  §1 snapshot counts stay untouched (the §9 pattern).
