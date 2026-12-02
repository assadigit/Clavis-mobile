# Handoff — Clavis Mobile (Build Session 12, 2026-12-02)

Read this first, then DECISIONS.md, then SPEC.md. The spec set is **complete**; this
file records the repo state and what the next (implementation) session should read.

## Status

- **The app is at its ELEVENTH device gate.** Releases v0.1.0 → v0.11.0 are
  live (https://github.com/assadigit/Clavis-mobile/releases — each carries
  the APK, same signing cert, installs over the previous). The suite is
  green at **211/211** (165 core + 6 §84 + 12 §85/§86 + 3 §87 carrier
  guard + 6 §88 icon); the app is the §79–§88 flows.
- **v0.10.0's report was a PASS** — "It works now." — and carried five new
  asks; v0.11.0 ships all five plus the theme bug (§88): Vazirmatn as the
  default family (Farsi text, English numerals), share per item AND group
  (the OS sheet + Email + Messaging), top-aligned short lists, an emoji
  icon per item/group (the full Android set), and the generated icon +
  logo. The theme fix is the one repair: §86's dark CLASS was inert on
  native (the compiled stylesheet has no `.dark` rule — dark: variants
  resolve against the colorScheme observable), so the stored preference
  now drives NativeWind's setColorScheme (an Appearance override).
- **The icon field is forward-compatible:** optional `icon` on Item and
  Group, omitempty — vaults written without icons stay byte-identical;
  older builds (desktop included) ignore the unknown key (§4.2, the §44
  `shared` precedent). Desktop can adopt the field verbatim later.
- **The tenth-generation sandbox reset ate a verified build.** v0.11.0 was
  built and aapt/apksigner-verified, the environment reset BEFORE the
  push, and everything existed only inside it — D48 realized. All §88
  changes were re-applied from the conversation record; the rebuild took
  three rounds, the last two OOMs caused by ZOMBIE KOTLIN COMPILE DAEMONS
  surviving killed builds (740MB each, 2h autoshutdown) — §78 now says:
  `pkill -f KotlinCompileDaemon` between rounds, and copy the APK out of
  the build tree the MOMENT it exists. **PUSH AT THE END OF EVERY
  SESSION.**
- **Biometric/lock surfaces remain OUT of Phase 1 (§80).** Permissions
  exactly VIBRATE (aapt-verified at v0.11.0), still NO INTERNET (D9).
- **The next slice (Build Session 13) candidates:** the owner's v0.11.0
  device report steers (one variable per install, §81.3 — but this
  release carries six surfaces; expect the report to triage them);
  otherwise in priority order: the Quick sheet (§3.3), member management
  (remove/reorder — the desktop manage-items modal), the trash view,
  document-group text editing (§40 setGroupDocument), export granularity
  (per-entry markdown/text), desktop-side adoption of the icon field.

## What shipped this session (Build Session 12)

1. `packages/core` — the `icon` field end to end: model.ts (Item/Group),
   normalize.ts (lenient pass-through), store.ts (NewItem/ItemPatch/
   NewGroup/GroupPatch + all five constructors + both patch appliers),
   service.ts (redactState pass-through + all eight write dispatch
   cases), store/icon.test.ts (6 cases: normalize keep/drop, file-byte
   omitempty, set/clear, group variants, close→reopen).
2. `packages/app` — AppText/AppTextInput wrappers (Vazirmatn default;
   RN 0.88 has no inheritable default font) with the 9-file codemod;
   App.tsx's setColorScheme effect (the §88 theme fix); ui/EmojiPicker
   (in-sheet level, unicode-emoji-json by-group, 8-across grid);
   EditorSheet's Icon field + picker level; EntryDetail's ShareRow
   (Share.share + mailto: + sms:, bodies on demand — T3) on all three
   detail screens + icon in headers and member tiles; LibraryHome's
   flexGrow+flex-start top-alignment and row icons; TypeGlyph's EntryTile
   icon; WelcomeScreen's LogoMark; the `text-onBrand` fix in three files.
3. app.config.ts — the expo-font plugin (Vazirmatn 400/500/600 as an
   Android font-family XML resource; verified in MainApplication and as
   three res/*.ttf inside the APK) + version 0.11.0 / versionCode 11.
4. The generated icon set (icon, adaptive fg/bg/mono, splash, favicon)
   and assets/logo.png — a clean geometric key, white on brand #175DDC,
   VLM-verified.
5. DECISIONS §88, CHANGELOG, BUILD_LOG Session 12, this HANDOFF.

## Verification (what was checked, and how)

- Gates: typecheck (4 workspaces), ESLint, `test:core` **211/211** (205 +
  6 icon), `lint:tokens`, `check:contrast` (30/30 AA), `check:version`
  (green at the v0.11.0 tag) — all green before the build.
- The APK: see BUILD_LOG Session 12. aapt versionCode 11 / versionName
  0.11.0 / exactly VIBRATE / NO INTERNET / arm64-v8a / minSdk 33; the
  three Vazirmatn TTFs inside; apksigner the same cert as v0.1.0–v0.10.0.
- NOT VERIFIED: the device run — the owner's v0.11.0 install IS the test.
  Expected: the theme toggle switches live; Farsi renders in Vazirmatn
  with Latin digits; Share/Email/Messaging on every detail; 1-2-row
  lists top-aligned; the editor's Icon picker round-trips into rows and
  headers; the launcher shows the new key. §3.5 unmeasured; iOS NOT
  VERIFIED (§63).

## Repo state

- `main` at the Session-12 release commit, tag `v0.11.0`, pushed and
  verified; the release carries `clavis-mobile-v0.11.0.apk`.
- Working tree clean. `packages/app/android/` is prebuild-generated
  (gitignored CNG) — regenerate with `CLAVIS_ENV=production expo prebuild
  -p android --no-install`, then APPEND the §78 tail to android/
  gradle.properties (the template's own `reactNativeArchitectures` line
  sits at the top — properties last-wins, so the tail's arm64-v8a
  overrides it) before `gradlew assembleRelease -x lintVitalRelease
  --no-daemon --max-workers=1 -Dorg.gradle.parallel=false
  -Dkotlin.compiler.execution.strategy=in-process
  -PreactNativeArchitectures=arm64-v8a` with `LANG=C.UTF-8 LC_ALL=C.UTF-8`
  and `CLAVIS_ENV=production` exported. **Kill the Kotlin compile daemons
  between rounds** (`pkill -f KotlinCompileDaemon`) — they survive killed
  builds for two hours at ~740MB each and OOM the next round.
- The signing keystore lives in `keys/` (committed, §73 — never lose it).

## For the next session

1. Read AGENTS.md (the desktop repo's rules govern this project too), then
   this file, then DECISIONS §79–§88 (the whole first-run arc + the write
   surface + the carrier fix + this session's five features), then
   BUILD_LOG's build sagas before attempting a build.
2. Wait for the owner's v0.11.0 device report. This release carries SIX
   surfaces (theme, Farsi font, share, alignment, emoji icons, the new
   app icon) — if something regressed, triage against §88's five
   sub-items before changing anything; one variable per fix (§81.3).
3. Build Session 13 candidates: the Quick sheet (§3.3), member
   management, the trash view, document-group text editing (§40
   setGroupDocument), per-entry export formats, desktop-side adoption of
   the `icon` field (it rides every backup export already).
