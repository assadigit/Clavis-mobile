# Handoff — Clavis Mobile (Build Session 6, 2026-12-01)

Read this first, then DECISIONS.md, then SPEC.md. The spec set is **complete**; this
file records the repo state and what the next (implementation) session should read.

## Status

- **The app is at its FIFTH device gate.** Releases v0.1.0 → v0.5.0 are live
  (https://github.com/assadigit/Clavis-mobile/releases — each carries the APK,
  same signing cert, installs over the previous). The core parity suite is
  complete and green (165/165); the app shell is the §79/§80/§82 flows.
- **v0.4.0 (§81) fixed the real crash** — `accessibilityRole="list"/"listitem"`
  on LibraryHome hard-crashed Android's ReactAccessibilityDelegate at mount;
  all three earlier "biometric" crash reports were this. The owner confirmed:
  v0.4.0 opens, no crash.
- **v0.5.0 (§82, this session) answered the v0.4.0 device report:** the app
  opened on the empty Library home (the device holds the untouched starter
  vault the v0.2.0 tap-then-crash wrote) instead of the landing. The owner's
  instruction: "the landing should be 'create a new vault' 'import from
  backup'". Shipped: **an EMPTY vault (no items, no groups) boots to the
  Welcome landing exactly like no vault** (silent open → firstRun probe →
  dispose → landing); `explicitSetupRef` never re-asks within a process that
  just created/imported; the landing labels are the owner's exact new words
  ("Create a new vault" / "Import from backup"). Key-loss/load-failed routes
  unchanged. No other behavior moved (§81.3 discipline).
- **Biometric/lock surfaces remain OUT of Phase 1 (§80)** — no
  expo-local-authentication anywhere; permissions exactly VIBRATE
  (aapt-verified at v0.5.0), still NO INTERNET (D9). The security options
  return in a later phase as a fresh design (§80.4), against a working MVP.
- **The next slice (Build Session 7): the copy path + editors + search UI**
  — until editors land, an empty vault can ONLY gain content by importing
  from the landing (which is exactly why §82 routes empty vaults there).
  The owner's v0.5.0 device report steers, as always.
- Sandbox history (five generations, all recovered via D48 — everything
  through each release lives on GitHub): the Android SDK at
  `/home/z/android-sdk` survived this generation; only `~/.gradle` was
  rebuilt (two §78 rounds, BUILD_LOG Session 6). **Push at the end of every
  session — a repo that exists only in a sandbox does not exist.**

## What shipped this session (Build Session 6)

1. `App.tsx` — the §82 boot rule (empty vault ⇒ Welcome landing;
   `explicitSetupRef` process-lifetime guard) + the state-diagram comment.
2. `strings.ts` — landing labels reworded to the owner's exact new words;
   stale label references updated in `session.ts`/`WelcomeScreen.tsx` docs.
3. Version stamp: 0.5.0 / versionCode 5 in all five guarded places
   (root package.json, `packages/core/src/version.ts`, `app.config.ts`
   version + versionCode/buildNumber, tag `v0.5.0`).
4. DECISIONS §82, CHANGELOG, BUILD_LOG Session 6, this HANDOFF.

## Verification (what was checked, and how)

- Gates: typecheck (4 workspaces), ESLint, `test:core` **165/165**,
  `lint:tokens`, `check:contrast` (30/30 AA), `check:version` at tag
  v0.5.0 — all green.
- The APK: BUILD SUCCESSFUL (two §78 foreground rounds, 5m 57s round 2);
  aapt-verified versionCode 5 / versionName 0.5.0 / exactly VIBRATE / NO
  INTERNET / arm64-v8a; apksigner-verified the same cert as v0.1.0–v0.4.0
  (`71c9add…f1359`).
- NOT VERIFIED: the device run — the owner's v0.5.0 install IS the test.
  Expected: opens on the landing; Create → the empty library (starter
  categories, Settings); import → the imported entries; background→return
  after create/import stays in the app (no re-asking). §3.5 unmeasured;
  iOS NOT VERIFIED (§63).

## Repo state

- `main` at the Session-6 release commit, tag `v0.5.0`, pushed and
  verified; the release carries `clavis-mobile-v0.5.0.apk` (local copy:
  `/home/z/my-project/download/clavis-mobile-v0.5.0.apk`).
- Working tree clean. `packages/app/android/` is prebuild-generated
  (gitignored CNG) — regenerate with `CLAVIS_ENV=production expo prebuild
  -p android --no-install`, then re-apply the §78 constraints (see
  BUILD_LOG Session 6 + gradle.properties notes) before `gradlew
  assembleRelease --max-workers=1 -x lintVitalRelease` with
  `CMAKE_BUILD_PARALLEL_LEVEL=1`.
- The signing keystore lives in `keys/` (committed, §73 — never lose it).

## For the next session

1. Read AGENTS.md (the desktop repo's rules govern this project too), then
   this file, then DECISIONS §79–§82 (the whole first-run arc), then
   BUILD_LOG's six build sagas before attempting a build.
2. Wait for the owner's v0.5.0 device report; one variable per install
   (§81.3).
3. Build Session 7 candidates (in priority order): the copy path
   (modules/clipboard-html + the Quick sheet), the item/group editors (the
   vault must be able to GAIN content on-device — §82's landing is the
   bridge until then), search UI, export/share.
