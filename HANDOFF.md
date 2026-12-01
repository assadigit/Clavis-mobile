# Handoff — Clavis Mobile (Build Session 8, 2026-12-01)

Read this first, then DECISIONS.md, then SPEC.md. The spec set is **complete**; this
file records the repo state and what the next (implementation) session should read.

## Status

- **The app is at its SEVENTH device gate.** Releases v0.1.0 → v0.7.0 are
  live (https://github.com/assadigit/Clavis-mobile/releases — each carries
  the APK, same signing cert, installs over the previous). The parity suite
  is green at **171/171** (165 core + 6 §84 port regression tests); the app
  shell is the §79/§80/§82/§83 flows.
- **The first-run arc, all five device reports answered:** v0.4.0 (§81) the
  accessibilityRole crash; v0.5.0 (§82) the empty-vault landing; v0.6.0
  (§83) the SAF-picker boot race; **v0.7.0 (§84, this session) the moveSync
  handle mutation** — expo-file-system's move REWRITES the moved object's
  uri (`FileSystemPath.move: uri = finalUri`); the port's park-and-swap
  reused the park-mutated `toFile` and moved the temp ONTO the parked keep
  ("Destination already exists"), failing EVERY data-file write after the
  first — the import's pre-import save was the first second-write. The fix
  re-resolves every handle per step; a 6-test regression suite (real port +
  real core over a faithful expo-file-system mock, hazards included) was
  verified BOTH directions: it reproduces the device's exact error against
  the pre-fix port and passes 171/171 against the fix.
- **A v0.6.0 device whose import failed self-heals under v0.7.0:** the
  failed park left the envelope missing ⇒ v0.7.0 boots to the landing; the
  next import's re-key wipe discards the leftovers.
- **Biometric/lock surfaces remain OUT of Phase 1 (§80)** — no
  expo-local-authentication anywhere; permissions exactly VIBRATE
  (aapt-verified at v0.6.0), still NO INTERNET (D9). The security options
  return in a later phase as a fresh design (§80.4), against a working MVP.
- **The next slice (Build Session 9): the copy path + editors + search UI**
  — until editors land, an empty vault can ONLY gain content by importing
  from the landing. The owner's v0.7.0 device report steers, as always.
- Sandbox history (seventh generation, all recovered via D48 — everything
  through each release lives on GitHub): the Android SDK was rebuilt from
  zero again in Session 7. **Push at the end of every session — a repo that
  exists only in a sandbox does not exist.**

## What shipped this session (Build Session 8)

1. `packages/app/src/core/persistPort.ts` — the §84 fix: rename re-resolves
   every handle per step (a File handle is only valid until its file
   moves); idempotent park (post-recovery stale keep dropped before
   parking); fresh-handle rollback; the module header documents the hazard.
2. `packages/app/src/core/persistPort.test.ts` — the 6-test §84 regression
   suite (faithful expo-file-system/next mock: uri mutation, "Destination
   already exists", throwing deletes, recursive dir delete; the full import
   flow end-to-end, crash recovery both ways, idempotent park, rollback).
3. `vitest.config.ts` — the suite now includes the app-side node-pure
   tests (D36 discipline — native seams tested through mocks).
4. Version stamp: 0.7.0 / versionCode 7 in all five guarded places
   (root package.json, `packages/core/src/version.ts`, `app.config.ts`
   version + versionCode/buildNumber, tag `v0.7.0`).
5. DECISIONS §84, CHANGELOG, BUILD_LOG Session 8, this HANDOFF.

## Verification (what was checked, and how)

- Gates: typecheck (4 workspaces), ESLint, `test:core` **171/171**
  (including the new §84 suite, verified to fail against the pre-fix
  port), `lint:tokens`, `check:contrast` (30/30 AA), `check:version` at
  tag v0.7.0 — all green.
- The APK: see BUILD_LOG Session 8 (built by the §78 protocol on a
  from-zero SDK rebuild; aapt versionCode 7 / versionName 0.7.0 / exactly
  VIBRATE / NO INTERNET / arm64-v8a; apksigner the same cert as
  v0.1.0–v0.6.0).
- NOT VERIFIED: the device run — the owner's v0.7.0 install IS the test.
  Expected: importing a desktop backup lands in the library with the
  imported entries, and every subsequent edit saves (the §84 bug also
  broke every write-after-first, not just the import). §3.5 unmeasured;
  iOS NOT VERIFIED (§63).

## Repo state

- `main` at the Session-8 release commit, tag `v0.7.0`, pushed and
  verified; the release carries `clavis-mobile-v0.7.0.apk` (local copy:
  `/home/z/my-project/download/clavis-mobile-v0.7.0.apk`).
- Working tree clean. `packages/app/android/` is prebuild-generated
  (gitignored CNG) — regenerate with `CLAVIS_ENV=production expo prebuild
  -p android --no-install`, then re-apply the §78 constraints (see
  BUILD_LOG Session 8 + gradle.properties notes) before `gradlew
  assembleRelease --max-workers=1 -x lintVitalRelease` with
  `CMAKE_BUILD_PARALLEL_LEVEL=1`.
- The signing keystore lives in `keys/` (committed, §73 — never lose it).

## For the next session

1. Read AGENTS.md (the desktop repo's rules govern this project too), then
   this file, then DECISIONS §79–§85 (the whole first-run arc), then
   BUILD_LOG's build sagas before attempting a build.
2. Wait for the owner's v0.8.0 device report; one variable per install
   (§81.3). The expected report: the imported vault opens with EVERY
   entry visible and tappable; copy works; search works.
3. Build Session 10 candidates (in priority order): the editor suite
   (create/edit/delete/pin on-device — the vault must be able to GAIN
   content; swap library.noResultsPlain for the canonical §8.2
   search.noResults when Add exists), export/share (the mobile→desktop
   half of D7), the Quick sheet (§3.3), the trash view.
