# Handoff — Clavis Mobile (Build Session 10, 2026-12-01)

Read this first, then DECISIONS.md, then SPEC.md. The spec set is **complete**; this
file records the repo state and what the next (implementation) session should read.

## Status

- **The app is at its NINTH device gate.** Releases v0.1.0 → v0.9.0 are
  live (https://github.com/assadigit/Clavis-mobile/releases — each carries
  the APK, same signing cert, installs over the previous). The parity +
  port suite is green at **202/202** (165 core + 6 §84 + 12 §85 + 8 §86
  theme + 4 §86 backupExport); the app is the §79–§86 flows.
- **The first-run arc, all six device reports answered:** v0.4.0 (§81)
  the accessibilityRole crash; v0.5.0 (§82) the empty-vault landing;
  v0.6.0 (§83) the SAF-picker boot race; v0.7.0 (§84) the moveSync
  handle mutation; v0.8.0 (§85) the invisible 90% (toLibraryView hid
  uncategorized entries and every group); **v0.9.0 (§86, this session)
  the v0.8.0 report's three symptoms — the chip blow-up (fixed-height
  pills in a height-bounded scroller), the empty Settings (Appearance /
  Vault / Data tools / About), the missing + (the editor suite: item,
  group, folder, member; edit; delete with Undo) — plus the desktop DNA
  pass and Export backup (D7's mobile→desktop half).**
- **The vault can now GAIN content on-device** — the §86 editor suite is
  the write surface; until it, an imported vault could only shrink.
- **Biometric/lock surfaces remain OUT of Phase 1 (§80)** — the security
  options return in a later phase as a fresh design (§80.4), against a
  working MVP. Permissions exactly VIBRATE (aapt-verified at v0.9.0,
  expo-sharing added none), still NO INTERNET (D9).
- **The next slice (Build Session 11) candidates:** the owner's v0.9.0
  device report steers (as always, one variable per install, §81.3);
  otherwise in priority order: the Quick sheet (§3.3), member management
  (remove/reorder — the desktop manage-items modal), the trash view
  (undoToken's 8 s window is the only undelete today), document-group
  text editing (§40 setGroupDocument), export granularity (per-entry
  markdown/text, the desktop's ExportSave matrix).
- Sandbox history (eighth generation, all recovered via D48 — everything
  through each release lives on GitHub): the Android SDK survived; the
  gradle caches did NOT (the §78 post-APK sweep) — a from-zero fetch
  costs ~3.1 GB of disk and one 590 s round. **Push at the end of every
  session — a repo that exists only in a sandbox does not exist.**

## What shipped this session (Build Session 10)

1. `packages/app/src/ui/LibraryHome.tsx` — the §86 root fix (chips are
   fixed-height `h-11` pills; the ScrollView is height-bounded — the
   v0.8.0 min-h-11 chips stretched with the horizontal scroller's
   cross-axis layout and ballooned on filter switches), the search+New
   toolbar, EntryTile rows, the empty states with New buttons, the
   canonical search.noResults (§85's deviation resolved), the editor
   wiring, the Undo toast (8 s).
2. `packages/app/src/ui/EditorSheet.tsx` + `NewSheet.tsx` — the write
   surface (six dispatch targets; the category picker with inline
   createCategory; the desktop's field set; T3 holds — the only value in
   a sheet is the edited item's, fetched on demand).
3. `packages/app/src/ui/EntryDetail.tsx` — Edit in the header, the
   two-step Delete confirm, the group "Add member" (createItemInGroup),
   the recessed member well.
4. `packages/app/src/ui/SettingsScreen.tsx` + `core/theme.ts` +
   `core/backupExport.ts` — the four sections; the theme persists in the
   secure store (`clavis.mobile.theme`); Export backup writes the core's
   byte-exact clavis-backup payload to the cache and shares it
   (expo-sharing — the only new dependency).
5. `tailwind.config.ts` — `darkMode: "class"` + the new DNA slots
   (brandSoft/well/wellLine/success/danger/dangerText/scrim), all from
   the existing tokens.ts. **The §86 invariant: `dark:` variants are
   DESCENDANT-scoped — the `dark` class lives on a carrier View ABOVE
   the themed tree, and every RN Modal carries its own carrier.**
6. `theme.test.ts` + `backupExport.test.ts` (12 tests; the round-trip
   test re-validates the shared file through ImportBackupPreview).
7. Version stamp: 0.9.0 / versionCode 9 in all five guarded places.
8. DECISIONS §86, CHANGELOG, BUILD_LOG Session 10, this HANDOFF.

## Verification (what was checked, and how)

- Gates: typecheck (4 workspaces), ESLint, `test:core` **202/202**,
  `lint:tokens`, `check:contrast` (30/30 AA), `check:version` — all
  green (the version guard's tag arm passes at the v0.9.0 tag).
- The APK: see BUILD_LOG Session 10 (two §78 rounds, 7m36s; the disk
  was the hard constraint — the pre-build frees and the post-APK sweep
  are documented there). aapt versionCode 9 / versionName 0.9.0 /
  exactly VIBRATE / NO INTERNET / arm64-v8a / minSdk 33; apksigner the
  same cert as v0.1.0–v0.8.0.
- NOT VERIFIED: the device run — the owner's v0.9.0 install IS the test.
  Expected: pills stay pills through tab switches; the editor round-trips
  (create/edit/delete/Undo); Settings' theme switch re-skins live;
  Export backup's share sheet carries a desktop-readable backup. §3.5
  unmeasured; iOS NOT VERIFIED (§63).

## Repo state

- `main` at the Session-10 release commit, tag `v0.9.0`, pushed and
  verified; the release carries `clavis-mobile-v0.9.0.apk` (local copy:
  `/home/z/my-project/download/clavis-mobile-v0.9.0.apk`).
- Working tree clean. `packages/app/android/` is prebuild-generated
  (gitignored CNG) — regenerate with `CLAVIS_ENV=production expo prebuild
  -p android --no-install`, then RESTORE the §78 constraints (the tail
  of `android/gradle.properties`: `-Xmx768m`, single ABI, kotlin
  in-process, workers.max=1 — the prebuild resets them; Session 10 kept
  the file at /tmp/gradle.properties.s78 in the sandbox only) before
  `gradlew assembleRelease --max-workers=1 -x lintVitalRelease` with
  `CMAKE_BUILD_PARALLEL_LEVEL=1`.
- The signing keystore lives in `keys/` (committed, §73 — never lose it).

## For the next session

1. Read AGENTS.md (the desktop repo's rules govern this project too), then
   this file, then DECISIONS §79–§86 (the whole first-run arc + the write
   surface), then BUILD_LOG's build sagas before attempting a build.
2. Wait for the owner's v0.9.0 device report; one variable per install
   (§81.3). The expected report: pills stay pills; + works; edits save;
   deletes undo; the theme switch re-skins; the export round-trips to the
   desktop.
3. Build Session 11 candidates: the Quick sheet (§3.3), member
   management (remove/reorder), the trash view, document-group text
   editing (§40 setGroupDocument), per-entry export formats.
