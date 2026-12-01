# Handoff — Clavis Mobile (Build Session 11, 2026-12-01)

Read this first, then DECISIONS.md, then SPEC.md. The spec set is **complete**; this
file records the repo state and what the next (implementation) session should read.

## Status

- **The app is at its TENTH device gate.** Releases v0.1.0 → v0.10.0 are
  live (https://github.com/assadigit/Clavis-mobile/releases — each carries
  the APK, same signing cert, installs over the previous). The suite is
  green at **205/205** (165 core + 6 §84 + 12 §85/§86 + 3 §87 carrier
  guard); the app is the §79–§87 flows.
- **v0.9.0 regressed and v0.10.0 repairs it (§87).** The owner's v0.9.0
  report: "a blank dark page with offsetted chips and no data showing" —
  the §86 theme carriers shipped without flex-1, so the registered root
  measured at content height and every flex-1 below it (the screens'
  SafeAreaViews, the Library's FlatList) collapsed: zero-height list,
  toolbar and chips shoved under the status bar, header row off-screen.
  The chip counts matched the working v0.8.0 screenshot — the data was
  intact the whole time. The fix: the three carriers (App root, NewSheet,
  EditorSheet Modal roots) now carry `flex-1` in both branches; a new
  structural guard (`carrierLayout.test.ts`) fails the build if any
  carrier ever loses it again.
- **What v0.10.0's install actually gates:** the v0.8.0 geometry (header,
  inset-padded toolbar, list with all rows) RETURNING WITH the §86
  surface — the pills-through-tab-switches fix, the + button + editor
  suite (create/edit/delete/Undo), the four Settings sections, Export
  backup. The §86 features never had a device gate: v0.9.0 was broken at
  the root before any of them could render.
- **Biometric/lock surfaces remain OUT of Phase 1 (§80).** Permissions
  exactly VIBRATE (aapt-verified at v0.10.0), still NO INTERNET (D9).
- **The next slice (Build Session 12) candidates:** the owner's v0.10.0
  device report steers (one variable per install, §81.3); otherwise in
  priority order: the Quick sheet (§3.3), member management
  (remove/reorder — the desktop manage-items modal), the trash view
  (undoToken's 8 s window is the only undelete today), document-group
  text editing (§40 setGroupDocument), export granularity (per-entry
  markdown/text, the desktop's ExportSave matrix).
- Sandbox history (ninth generation, all recovered via D48 — everything
  through each release lives on GitHub): this session's sandbox was
  FRESH — the Android SDK AND gradle caches were rebuilt from zero (the
  §78 post-APK sweep now also runs between sessions). **Push at the end
  of every session — a repo that exists only in a sandbox does not
  exist.**

## What shipped this session (Build Session 11)

1. `packages/app/src/App.tsx` — the root carrier carries `flex-1`
   (`className={dark ? "dark flex-1" : "flex-1"}`); the §86 invariant
   note extended with §87's (a carrier is the LAYOUT ROOT of its host —
   the app root or a Modal's own native root — and must fill it).
2. `packages/app/src/ui/NewSheet.tsx` + `EditorSheet.tsx` — the two
   Modal carriers carry `flex-1` (a content-sized carrier collapses the
   scrim/centering and the full-screen sheet below it).
3. `packages/app/src/core/carrierLayout.test.ts` — the §87 structural
   guard: scans packages/app/src for every `className={dark ? … : …}`
   carrier and fails on any branch missing `flex-1` (or a dark branch
   missing `dark`). Node-pure source scan (D36 — no render tests).
4. Version stamp: 0.10.0 / versionCode 10 in all five guarded places
   (root package.json, core version.ts, app.config.ts version +
   versionCode/buildNumber) + packages/app/package.json (stale at 0.8.0
   since Session 9 — aligned).
5. DECISIONS §87, CHANGELOG, BUILD_LOG Session 11, this HANDOFF.

## Verification (what was checked, and how)

- Gates: typecheck (4 workspaces), ESLint, `test:core` **205/205** (202 +
  3 carrier guard), `lint:tokens`, `check:contrast` (30/30 AA),
  `check:version` (passes at the v0.10.0 tag) — all green.
- The APK: see BUILD_LOG Session 11. aapt versionCode 10 / versionName
  0.10.0 / exactly VIBRATE / NO INTERNET / arm64-v8a / minSdk 33;
  apksigner the same cert as v0.1.0–v0.9.0.
- NOT VERIFIED: the device run — the owner's v0.10.0 install IS the test.
  Expected: the v0.8.0 layout returns intact plus the §86 surface works.
  §3.5 unmeasured; iOS NOT VERIFIED (§63).

## Repo state

- `main` at the Session-11 release commit, tag `v0.10.0`, pushed and
  verified; the release carries `clavis-mobile-v0.10.0.apk`.
- Working tree clean. `packages/app/android/` is prebuild-generated
  (gitignored CNG) — regenerate with `CLAVIS_ENV=production expo prebuild
  -p android --no-install`, then RESTORE the §78 constraints (the tail
  of `android/gradle.properties`: `-Xmx768m`, single ABI, kotlin
  in-process, workers.max=1 — the prebuild resets them) before
  `gradlew assembleRelease --max-workers=1 -x lintVitalRelease` with
  `CMAKE_BUILD_PARALLEL_LEVEL=1`.
- The signing keystore lives in `keys/` (committed, §73 — never lose it).

## For the next session

1. Read AGENTS.md (the desktop repo's rules govern this project too), then
   this file, then DECISIONS §79–§87 (the whole first-run arc + the write
   surface + the carrier fix), then BUILD_LOG's build sagas before
   attempting a build.
2. Wait for the owner's v0.10.0 device report; one variable per install
   (§81.3). The expected report: the v0.8.0 layout back (header row,
   search toolbar, pills, the 11 rows) with the + button working end to
   end. If the chips misbehave on filter switches, that is §86's own
   device gate now unmasked — diagnose fresh.
3. Build Session 12 candidates: the Quick sheet (§3.3), member
   management (remove/reorder), the trash view, document-group text
   editing (§40 setGroupDocument), per-entry export formats.
