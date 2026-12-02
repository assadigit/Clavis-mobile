# Handoff — Clavis Mobile (Build Session 16 — Phase 1 BUILDS, in progress, 2026-12-02 evening)

**Session goal (AGENTS §2.6):** Phase 1 (the Quick sheet, v0.12.0) per the
roadmap's work items — sheet + drill/feedback + tests + the instrumented
§78 APK artifact; the five-place stamp moves to 0.12.0 / versionCode 13.
**The v0.12.0 RELEASE stays WITHHELD (DECISIONS §101–§102): no owner
answer to the Phase-0 checklist is attached to this session's prompt, so
no tag and no GitHub Release until the one-line answer arrives.** The
Session-15 state below is the verified starting point (gates re-run green
227/227 on the fresh clone before any edit).

---

# Session 15's closing handoff (superseded by the entries above as Session 16 lands)

Read this first, then DECISIONS.md (§95–§100 are this session's; §90–§94 the
audit's), then SPEC.md (note the Phase-0 amendments: 5.4-D1, 5.7-D1, §11.2),
then `docs/03-PARITY-AUDIT.md` (§9 addendum) and `docs/04-ROADMAP.md` (Phase 0
status header + Phase 8). **The program is ratified: Phase 1 (the Quick sheet,
v0.12.0) BUILDS next session; its RELEASE waits on the owner's Phase-0
checklist below.**

## Status

- **The owner confirmed the v0.11.1 device gate** ("Yes those are fixed") — no
  v0.11.2 fix release; the app on his phone is the current release.
- **All eight audit questions are answered** (DECISIONS §95–§99): roadmap
  ratified; editor values always visible (5.4-D1); two-step delete kept
  (5.7-D1); **the lock is scheduled for BOTH platforms — Roadmap Phase 8**
  (§98; a direction note is recorded in the desktop repo's docs/HANDOFF.md);
  Q6/Q8 delegated and dispositioned (§99: Phase-2 tab-bar summon affordance;
  scan/merge stays Phase 3).
- **The D53 measurement tool is built** (§100, X-05 closed):
  `packages/app/src/core/perf.ts` + `perf.test.ts`; marks wired
  (app-entry / boot-visible / list-interactive); the quick-sheet marks are
  name-reserved for Phase 1; Settings → Diagnostics card renders only in
  instrumented builds (`EXPO_PUBLIC_CLAVIS_PERF=1` at bundle time). Suite
  215 → **227/227**.
- **No release this session** (Phase 0's own rule): version stays
  **0.11.1 / versionCode 12**; the tool ships inside Phase 1's v0.12.0.
- Phase 0 remains open on two owner-side halves: the checklist below (runnable
  NOW on the current install) and the §3.5 numbers (taken at the v0.12.0 gate
  with the Diagnostics card — §100).
- **PUSH AT THE END OF EVERY SESSION** (D48). Both repos re-cloned with the
  PAT at Session 14; expect sandbox resets — commit and push early.

## What shipped this session (Build Session 15 — Phase 0, docs + tooling)

1. DECISIONS §95–§100 (the owner's verdicts + the tool's two honest amendments
   to D53's letter: the EXPO_PUBLIC flag channel; the Diagnostics card as the
   mobile "printed table"; the §3.5 budget reinterpretation recorded).
2. SPEC amendments: §3.3 reveal line; §5.4 + §5.7 deviation tables
   (5.4-D1 / 5.7-D1) with §11.3 mirrors (18 → 20 rows, §12.4 note); §6.1
   scheduling note; §11.2 rewritten for the built instrument.
3. Roadmap: Phase 0 status header (per-item DONE markers, exit-gate status);
   Phase 1 instrumented-build note; Phase 2 tab-bar Quick-sheet affordance;
   Phase 4 masking resolved out; Phase 8 = the lock, both platforms; P3 board
   → Phase 9+; session mapping.
4. Audit §9 addendum (v0.11.1 confirmed; X-02/X-03/X-04 resolved; X-05 closed;
   M-72 scheduled; deltas stated against the frozen v0.11.1 counts).
5. The tool: `core/perf.ts`, `core/perf.test.ts` (12 cases), App.tsx +
   LibraryHome.tsx mark wiring, SettingsScreen Diagnostics card, the `perf`
   strings candidate; §89's topAlign guard letter widened for the §100
   onLayout wrapper (invariant unchanged — both forms still enforced).
6. CHANGELOG + BUILD_LOG Session-15 entries + this HANDOFF.

## Verification (what was checked, and how)

- Gates all green at HEAD: typecheck (4 workspaces) · ESLint · `test:core`
  **227/227** · `lint:tokens` · `check:contrast` 30/30 AA · `check:version`
  (v0.11.1 / versionCode 12 consistent across the four places; HEAD is not the
  tag — expected between releases).
- The perf suite covers: flag gating on both channels, first-wins, delta math,
  null-delta guards, the table format, and a D36 source scan pinning the three
  wiring seams + the card's flag gate + the strings seam + §0.5 (no vault
  field can reach the module).
- **NOT VERIFIED (owner-side — the checklist below):** §11.4 security checks
  1–4, the TalkBack golden path, the D59 proxy proof, and (at v0.12.0) the
  §3.5 numbers. iOS stays unverified (§63, one-device fleet).

## The Phase-0 owner checklist — run on your CURRENT v0.11.1 install (~10 minutes, no new install)

1. **Clipboard privacy:** copy a SECRET item → the Android copy toast/preview
   shows the app label or nothing — never the value. (Android 13+.)
2. **60-second auto-clear:** copy anything → wait a full minute without
   pasting → paste into any other app → nothing pastes.
3. **App-switcher mask:** check the recents/app-switcher snapshot in three
   states — library open; an editor open with a value visible; right after a
   copy. Only the Clavis mask/logo should ever show.
4. **Background clearing:** open an editor, type a draft, background the app,
   return — the app reopens silently with NO draft left behind.
5. **TalkBack golden path:** enable TalkBack (Settings → Accessibility) →
   open Clavis → search → copy an item → open and save an edit. Every control
   should announce a sensible label; focus order should run top-to-bottom.
6. *(Optional, needs a PC on the same Wi-Fi)* **The no-network proof:** run
   mitmproxy on the PC, point the phone's Wi-Fi proxy at it, use Clavis for a
   few minutes → zero requests from the app. If this is not practical, skip it
   — the static proof (manifest: VIBRATE only, no INTERNET) already stands.

Report pass/fail per item (a one-line reply is enough). Failures become fixes
that ride into v0.12.0 (or an immediate v0.11.2 if data is at risk).

## For the next session (Phase 1 — the Quick sheet, v0.12.0, versionCode 13)

1. Read AGENTS.md (the desktop repo's rules govern this project too), this
   file, DECISIONS §95–§100, `docs/03-PARITY-AUDIT.md` (with the §9 addendum),
   and the roadmap's Phase 1 work items — they are the session plan, verbatim.
2. The re-audit checkpoint (roadmap §4) is green for Phase 1's OPEN: v0.11.1
   owner report in ✓; rows re-marked ✓; no unrecorded contradictions ✓; CI
   green on main ✓; entry criteria read ✓.
3. Build the sheet (M-09/M-10/M-03/M-71 + the M-12 haptic, X-08): header key
   button; Recent-10 default via `buildTopEntries`; masked rows; drill-down
   stack; copy feedback (✓ 1.4 s, auto-close 500 ms, haptic); wire
   `quick-sheet-open` + `quick-first-frame` marks; the §89 top-pin on the
   sheet's scroller (extend the source-scan guard); sheet tests per the
   roadmap.
4. Version bump five places to **0.12.0 / versionCode 13** (check:version
   --require-tag at release). The §78 build is INSTRUMENTED this time: export
   `EXPO_PUBLIC_CLAVIS_PERF=1` and `CLAVIS_PERF=1` alongside
   `CLAVIS_ENV=production` (§100). Release notes = the Phase-1 owner checklist
   (roadmap) + the §3.5 measurement protocol (force-stop, 5×, read Settings →
   Diagnostics, report median + worst).
5. **The v0.12.0 release waits for the owner's Phase-0 checklist (above).**
   Fold any failures in first. After the gate report: record the §3.5 numbers
   in BUILD_LOG, re-mark the Phase-1 rows in the audit, run the checkpoint
   before Phase 2 — a failed budget blocks Phase 2's open (§100).

## Repo state

- `main` at the Session-15 commits (docs + the tool); tag `v0.11.1` unchanged;
  the suite is 227/227 at HEAD.
- `packages/app/android/` remains prebuild-generated (gitignored CNG) —
  regenerate with `CLAVIS_ENV=production expo prebuild -p android --no-install`,
  then APPEND the §78 tail to android/gradle.properties before
  `gradlew assembleRelease -x lintVitalRelease --no-daemon --max-workers=1
  -Dorg.gradle.parallel=false -Dkotlin.compiler.execution.strategy=in-process
  -PreactNativeArchitectures=arm64-v8a` with `LANG=C.UTF-8 LC_ALL=C.UTF-8` and
  `CLAVIS_ENV=production` exported (plus the §100 perf flags from v0.12.0 on);
  pre-warm the Metro cache OUTSIDE the daemon (`export:embed` with the gradle
  task's own args, NODE_OPTIONS=--max-old-space-size=2048); kill the Kotlin
  compile daemons between rounds (`pkill -f KotlinCompileDaemon`). The signing
  keystore lives in `keys/` (committed, §73 — never lose it).
- This sandbox had no Android SDK at session start (fresh generation); the
  next build session must budget the SDK-from-zero install (~2.6 GB, Session-11
  profile) or inherit a warmer sandbox — check `df -h` before starting.
