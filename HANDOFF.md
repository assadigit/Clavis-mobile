# Handoff — Clavis Mobile (Build Session 16 — Phase 1 BUILT, v0.12.0 WITHHELD, 2026-12-02 evening)

Read this first, then DECISIONS.md (§101–§104 are this session's; §95–§100
Phase 0's), then SPEC.md (§3.3 is the sheet's letter), then
`docs/04-ROADMAP.md` (Phase 1 + §3's release ritual + §4's re-audit
checkpoint). **The Quick sheet is built, the instrumented v0.12.0 APK
exists (aapt/apksigner-verified), and the release is WITHHELD: the owner's
Phase-0 checklist answer — which was NOT attached to this session's prompt
(§102) — is the only key. The next session's first input is that answer.**

## The gate this release waits on (the owner's side, ~10 min, on the CURRENT v0.11.1 install)

1. **Clipboard privacy:** copy a SECRET item → the Android copy
   toast/preview shows the app label or nothing — never the value.
2. **60-second auto-clear:** copy anything → wait a full minute without
   pasting → paste into any other app → nothing pastes.
3. **App-switcher mask:** check the recents snapshot in three states —
   library open; an editor open with a value visible; right after a
   copy. Only the Clavis mask/logo should ever show.
4. **Background clearing:** open an editor, type a draft, background the
   app, return — the app reopens silently with NO draft left behind.
5. **TalkBack golden path:** enable TalkBack → open Clavis → search →
   copy an item → open and save an edit — labels sensible, focus
   top-to-bottom.

**The answer format (one line is enough):** "all pass", or which item(s)
failed. ALL PASS → the release session marks the §11.4 gate
owner-verified (new DECISIONS § + BUILD_LOG/CHANGELOG entries), tags
**v0.12.0**, pushes, and publishes the GitHub Release (§73) with
`artifacts/Clavis-v0.12.0-rc1.apk` — its notes carry the Phase-1 device
checklist + the §3.5 measurement protocol below. FAILED → withhold,
triage each failure (severity, cause, roadmap phase; §81.3 one variable
per fix), fix what is in Phase-0 scope, rebuild under §78, and request
one line of re-verification (the only owner input to request). The
optional D59 mitmproxy proof (a PC on the same Wi-Fi, zero requests from
the app) can be skipped — the static aapt proof (VIBRATE only, no
INTERNET) stands, re-verified on this session's APK.

## What shipped this session (Build Session 16 — the code + the artifact)

1. **The Quick sheet end to end** (§103): `core/quickSheetModel.ts` +
   `ui/QuickSheet.tsx` + `ui/haptic.ts` — Recent-first via the core's
   `buildTopEntries` (M-03 closed), the drill stack (subfolders first;
   group members keyed), the touch map (tap copy/drill, "Copy group",
   long-press action card), ✓ + 500 ms auto-close + the success haptic
   (X-08 closed) + the in-sheet secret-note toast, the header key-button
   summon, §3.2 back semantics, the §89 top-pin on the sheet's list
   (guard census 8 → 9), M-71's empty states, masked previews only
   (never full values — 5.4-D1's letter).
2. **The instrumented §78 APK** (§104): three rounds (OOM signature →
   10-min foreground reaper → BUILD SUCCESSFUL 4m 55s); aapt: versionCode
   13 / 0.12.0, VIBRATE-only (NO INTERNET, D9), arm64-v8a only,
   28,312,944 bytes; apksigner: the same cert as v0.1.0–v0.11.1
   (`71c9add3…f1359`); the perf flags were exported at bundle time —
   Diagnostics + the §3.5 protocol ride in the bundle. The artifact:
   `artifacts/Clavis-v0.12.0-rc1.apk` (gitignored; also at
   /tmp/Clavis-v0.12.0-rc1.apk while the sandbox lives).
3. Tooling: `searchIndex` on the LibraryModel (folders included); the
   Diagnostics card's quick-sheet rows; `quick`/`perf` strings; §101–§104;
   CHANGELOG/BUILD_LOG/HANDOFF entries; the suite 227 → **247/247**.

## Verification (what was checked, and how)

- Gates all green at HEAD: typecheck (4 workspaces) · ESLint · `test:core`
  **247/247** (20 new quickSheet cases: the M-03 Recent-first pins, drill
  semantics, member-key mapping, headers/path/masking, T3 redaction, the
  D36 source-scan wiring guard) · `lint:tokens` · `check:contrast` 30/30
  AA · `check:version` (0.12.0 / versionCode 13; HEAD not the tag —
  expected between releases).
- The APK verified per §78/§73 (aapt + apksigner, above); the
  instrumentation confirmed in the Hermes bundle (mark names present;
  the bundle task ran with `EXPO_PUBLIC_CLAVIS_PERF=1`).
- **NOT VERIFIED:** the sheet on a device — the Phase-1 device-gate
  checklist below is its verification, taken with the §3.5 numbers at
  the v0.12.0 gate; the owner-side Phase-0 checklist (above); iOS (§63).

## The v0.12.0 device-gate checklist (the sheet's own verification, at the release)

1. The header key button opens the sheet instantly (no visible lag on
   the POCO — §3.5's quick-first-frame ≤ 350 ms reads in Diagnostics).
2. The empty sheet shows recently-copied items FIRST — copy something,
   reopen, it is #1.
3. Tap a row → ✓, haptic tick, sheet closes, paste works.
4. Tap a folder row → subfolders then groups/items; back returns to the
   same view.
5. Long-press a row → copy / pin / edit / delete all work; delete shows
   the Undo toast.
6. Secrets never appear in full in the sheet (mask + last-4 only).
7. Everything from v0.11.1 still holds (top alignment, theme, share,
   icons).

**The §3.5 measurement protocol (release notes):** force-stop Clavis,
reopen, read Settings → Diagnostics — five times; report the median and
worst. Cold start ≤ 800 ms (App entry); Screen visible → List interactive
≤ 350 ms; Quick sheet first frame ≤ 350 ms (after one summon). A failed
budget blocks Phase 2's open until fixed (§100).

## For the next session (the release session — the owner's answer is the input)

1. Read AGENTS.md (the desktop repo's rules govern this project too), this
   file, DECISIONS §101–§104, the roadmap's Phase 1 + §3 ritual. Re-clone
   both repos with the PAT (expect sandbox resets): mobile at
   github.com/assadigit/Clavis-mobile; the desktop reference at tag
   v1.16.0 (commit 194648b) — read-only.
2. **Process the answer** (the branch table at the top of this file). On
   ALL PASS: mark the gate (DECISIONS §, BUILD_LOG/CHANGELOG), re-run the
   six gates, `git tag v0.12.0 && git push --tags` (check:version
   --require-tag), publish the GitHub Release via the REST API with the
   PAT (§73 — no release tool in the plugin) with the APK + the two
   checklists + the §3.5 protocol as notes, then re-mark Phase 1's rows
   in the audit addendum (M-03/M-09/M-10/M-12/M-71 → SHIPPED,
   X-08 closed) and run the §4 re-audit checkpoint before Phase 2 opens.
3. If the sandbox reset ate the artifact: the SDK lives at ~/android-sdk
   (kept); rebuild per §78 (prebuild → the tail — the append guard
   matches the "CLAVIS §78 local build constraints" marker → Metro
   pre-warm outside the daemon → assembleRelease with the constraints +
   `CLAVIS_ENV=production EXPO_PUBLIC_CLAVIS_PERF=1 CLAVIS_PERF=1`
   exported). Expect the rounds pattern (OOM + the 10-minute cap; Kotlin
   daemons die between rounds; copy the APK out the MOMENT it exists).
4. Phase 1's own polish backlog (none forced; the roadmap sizes Phase 1
   two sessions — the second is the release + any fix the answer
   forces): sheet polish rides the device report.
5. **PUSH AT THE END OF EVERY SESSION** (D48). Never commit the PAT, the
   APK, or the android/ tree (gitignored CNG, D51).

## Repo state

- `main` at the Session-16 commits (sheet + docs + §104); tag `v0.11.1`
  unchanged; **no v0.12.0 tag** (the gate); the suite is 247/247 at HEAD.
- `artifacts/Clavis-v0.12.0-rc1.apk` (gitignored) is the verified,
  withheld candidate; the Android SDK (2.7 GB) survives at ~/android-sdk.
- `packages/app/android/` is prebuild-generated (gitignored CNG) —
  regenerate with `CLAVIS_ENV=production expo prebuild -p android
  --no-install`, then APPEND the §78 tail (the marker comment) before the
  gradle command in DECISIONS §78 (plus the §100 perf flags).
