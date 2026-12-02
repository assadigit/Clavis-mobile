# Handoff — Clavis Mobile (Build Session 17 — v0.12.0 RELEASED, 2026-12-02 late)

Read this first, then DECISIONS.md (§105–§107 are this session's; §101–§104
the Quick sheet + artifact), then `docs/04-ROADMAP.md` (§4's checkpoint,
Phase 2's work items, §3's release ritual). **v0.12.0 — the Quick sheet
release — is OUT: tag `v0.12.0`, GitHub Release published per §73 with
`clavis-mobile-v0.12.0.apk` (§106). The next session's first input is the
owner's v0.12.0 device report: the 7-item checklist below + the §3.5
numbers. A green report completes Phase 1's re-audit checkpoint (§4) and
opens Phase 2; a red one triages per §81.3.**

## The gate this session waits on (the owner's side, on the NEW v0.12.0 install)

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
ALL PASS + budgets green → record the §3.5 numbers in BUILD_LOG, complete
the §4 checkpoint (its item 1 — the release-notes checklist — becomes
green), and **Phase 2 opens** (Data safety & movement, v0.13.0,
versionCode 14: the Library/Trash/Settings tab bar, the tab-bar sheet
affordance §99, the Trash view, in-Settings import (Merge + Replace
everything), the backups list, Start from scratch, the dirty-close
guard — per roadmap Phase 2's work items). FAILED → withhold Phase 2,
triage each failure (severity, cause, roadmap phase; §81.3 one variable
per fix), fix what is in Phase-1 scope, rebuild under §78, re-run the
ritual, and request one line of re-verification (the only owner input to
request).

## What shipped this session (Build Session 17 — the release)

1. **The owner's Phase-0 answer processed: ALL PASS** (§105) — the §11.4
   on-device security gate is owner-verified on the v0.11.1 install (the
   answer was phrased "Lets assume, they all work" — recorded honestly as
   the owner's ALL-PASS directive); Phase 0's owner-side items close; the
   D59 mitmproxy proof stays skipped (the static aapt proof — VIBRATE
   only, NO INTERNET — re-verified on the release artifact); Phase 0's
   last open item is the §3.5 numbers at this device gate.
2. **v0.12.0 tagged + released** (§106): the six gates re-run green
   (`test:core` **247/247**); the §104 instrumented artifact re-verified
   (aapt: versionCode 13 / 0.12.0, VIBRATE-only, arm64-v8a only;
   apksigner: the v0.1.0–v0.11.1 lineage cert `71c9add3…f1359`; md5
   `a1fcf179bad13841d03fe8429c671140`); tag on the Session-17 release
   commit; the GitHub Release published via the REST API (PAT ephemeral)
   with the APK as `clavis-mobile-v0.12.0.apk` and the notes carrying
   this checklist + the §3.5 protocol.
3. **The §4 checkpoint run** (§107): Phase 1's matrix rows re-marked in
   the audit addendum §10 (M-03/M-09/M-10/M-71 → SHIPPED, M-12 →
   SHIPPED, X-08 closed, M-82 → PARTIAL — the first TalkBack pass,
   owner-run); no new contradictions (the owner's answer reported zero
   failures); CI green on `main`, the tag matches the release. **The
   checkpoint's open item is its #1 — the owner's v0.12.0 device report —
   which is exactly this file's gate. Phase 2 does not open until it is
   green** (roadmap §1's sequencing rule + §100's budget rule).

## For the next session (the v0.12.0 device-gate session — the owner's report is the input)

1. Read AGENTS.md (the desktop repo's rules govern this project too),
   this file, DECISIONS §105–§107, the roadmap's Phase 2 + §4. Re-clone
   both repos with the PAT (expect sandbox resets): mobile at
   github.com/assadigit/Clavis-mobile; the desktop reference at tag
   v1.16.0 (commit 194648b) — read-only. Verify state, never assume.
2. **Process the device report** (the branch table above). On ALL PASS +
   budgets green: record the §3.5 numbers in BUILD_LOG (median + worst
   per budget), mark the checkpoint's item 1 green in the addendum, then
   open Phase 2 per its work items (versionCode 14, v0.13.0, the full
   §3 ritual at its end). On any failure: triage (§81.3), fix in
   Phase-1 scope, rebuild under §78, patch or re-release per the
   ritual's regression rule (x.y.z+1 if mid-phase), request one line of
   re-verification.
3. If the sandbox reset ate the released artifact: it does not matter for
   the release (the GitHub Release is the channel — §73), only for a
   rebuild. The SDK lives at ~/android-sdk (kept); rebuild per §78
   (prebuild → the tail — the append guard matches the "CLAVIS §78
   local build constraints" marker → Metro pre-warm outside the daemon →
   assembleRelease with the constraints + `CLAVIS_ENV=production
   EXPO_PUBLIC_CLAVIS_PERF=1 CLAVIS_PERF=1` exported). Expect the
   rounds pattern (OOM + the 10-minute cap; copy the APK out the MOMENT
   it exists).
4. **PUSH AT THE END OF EVERY SESSION** (D48). Never commit the PAT, the
   APK, or the android/ tree (gitignored CNG, D51).

## Repo state

- `main` at the Session-17 commits (the release commit carries
  §105 + the four docs; the post-release commit carries §106–§107 + the
  audit addendum §10 + the roadmap status updates); tag `v0.12.0` on the
  release commit; the suite **247/247** at HEAD; the GitHub Release live
  with `clavis-mobile-v0.12.0.apk`.
- `artifacts/Clavis-v0.12.0-rc1.apk` (gitignored) is the released build
  (md5 `a1fcf179bad13841d03fe8429c671140`); the Android SDK survives at
  ~/android-sdk.
- `packages/app/android/` is prebuild-generated (gitignored CNG) —
  regenerate with `CLAVIS_ENV=production expo prebuild -p android
  --no-install`, then APPEND the §78 tail (the marker comment) before the
  gradle command in DECISIONS §78 (plus the §100 perf flags).
- The audit addendum §10 records Phase 1's deltas: MISSING 26 → 21,
  SHIPPED 46 → 51, PARTIAL 15 → 15 (M-82 in, M-12 out). The §1 snapshot
  counts stay untouched (the §9 pattern).
