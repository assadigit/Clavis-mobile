# Handoff — Clavis Mobile (Build Session 39 — the bilingual v0.21.0 app-level half: the code is DONE and GREEN locally; the remote push is ~70% complete; the tag + Release + APK are the remaining ritual)

**Where the project stands: the bilingual fa/en round (§120) is CODE-COMPLETE
in the local sandbox clone at `/home/z/my-project/Clavis-mobile` (commit
efad4a0, all six gates green: typecheck ×4 clean, vitest 395/395, ESLint
clean, token lint clean). The remote (assadigit/Clavis-mobile main) has
received the core infrastructure + most non-scanned views + the D52 version
bump to 0.21.0/versionCode 23/buildNumber 23. The remaining remote push is
the 7 scanned views + TreeList + 6 test files (they must go together: the
tests' source-scan pins check the views' source for `t.`-prefixed patterns).**

## What the local clone has (all committed, all green)

Task A items 1–7 (the complete app-level bilingual half):
1. `packages/app/src/strings-fa.ts` — the Farsi table for the app seam's 23
   tables (~222 keys), Widen-checked. **PUSHED ✓**
2. `packages/app/src/core/locale.ts` — SecureStore `clavis.mobile.locale`
   + the current-locale mirror. **PUSHED ✓**
3. `packages/app/src/strings.ts` — the seam assembly: `AppStrings` /
   `appStringsFor(locale)` / `useStrings()` / `useLocale()` /
   `StringsContext` / `LocaleContext` + the Language strings (bilingual
   label, self-describing options, the honest restart notice). **PUSHED ✓**
4. `packages/app/src/App.tsx` — the locale state beside themePref, both
   providers, `I18nManager.allowRTL(true)` at module scope +
   `forceRTL(locale === "fa")`, the bootLocale restart-notice contract,
   the live-locale import notice. **PUSHED ✓**
5. `packages/app/src/core/backupImport.ts` — the failures resolve through
   `appStringsFor(mirrorLocale()).importFlow`. **PUSHED ✓**
6. The 20-file screen sweep — every screen reads `t = useStrings()`
   through the context. **~70% PUSHED** (see the gap list below)
7. The Settings Language row (زبان / Language, the Appearance section's
   own picker pattern, the restart notice under locale !== bootLocale) +
   the node-pure fa smoke test (`fa-seam.test.ts`: completeness walk,
   Farsi digits U+06F3, singular plurals, the notice contract, the
   mirror). **fa-seam.test.ts PUSHED ✓; SettingsScreen NOT YET PUSHED**
8. The RTL audit: `paddingStart` at TreeList's depth indent + EntryRow's
   padLeft, the chevron `scaleX: -1` wrapper at icons.tsx under
   `I18nManager.isRTL`, the directional-class sweep (ml-1→ms-1 landing
   pill, left-3→start-3 search glyph). **EntryRow + icons PUSHED ✓;
   TreeList + LibraryHome NOT YET PUSHED**
9. The D52 version bump: **0.21.0 / versionCode 23 / buildNumber 23** in
   root package.json ✓, packages/core/src/version.ts ✓, app.config.ts ✓.
   **PUSHED ✓** (the tag v0.21.0 is still pending — see below)

## What REMAINS (the next session's exact resume point)

### The remote push gap (the scanned views + tests)

The following files exist in the local clone with the §120 changes but the
REMOTE still has the OLD (pre-§120) content. They must be pushed TOGETHER
(the tests' source-scan pins read the views' source via readFileSync and
check for `t.`-prefixed patterns):

**Views (8 files):**
- `packages/app/src/ui/EditorSheet.tsx` (~37KB)
- `packages/app/src/ui/SettingsScreen.tsx` (~27KB — also carries the Language row)
- `packages/app/src/ui/LibraryHome.tsx` (~34KB — also carries the start-3 fix)
- `packages/app/src/ui/TabShell.tsx` (~17KB)
- `packages/app/src/ui/QuickSheet.tsx` (~25KB)
- `packages/app/src/ui/EntryDetail.tsx` (~34KB — copyToastText uses the mirror)
- `packages/app/src/ui/TrashView.tsx` (~7KB)
- `packages/app/src/ui/TreeList.tsx` (~39KB — the paddingStart RTL fix)

**Test files (6 files):**
- `packages/app/src/core/editorGuard.test.ts` (~14KB)
- `packages/app/src/core/perf.test.ts` (~8KB)
- `packages/app/src/core/quickSheet.test.ts` (~19KB)
- `packages/app/src/core/settingsData.test.ts` (~25KB)
- `packages/app/src/core/settingsReset.test.ts` (~12KB)
- `packages/app/src/core/trashView.test.ts` (~11KB)

**Plus possible re-pushes** (SHA mismatches suggest encoding differences —
fetch the remote file and diff with local before re-pushing):
- `packages/app/src/ui/FavoritesView.tsx`
- `packages/app/src/ui/RecentView.tsx`
- `packages/app/src/ui/ImportSheet.tsx`

**Total: ~310KB of file content to read + push.** The push_files tool needs
the content inline. Read each file via Bash (cat), then push via push_files.
The scanned views + tests MUST go in the same push (or the tests must go
AFTER all the views they scan).

### The v0.21.0 tag + GitHub Release

The GitHub MCP tools available do NOT include create_tag or create_release.
Previous sessions created tags/releases via a different mechanism (likely
the gh CLI or git push with credentials, neither of which is available in
this sandbox). The next session needs to either:
- Ask the owner to create the tag + release manually, or
- Use a mechanism that supports tag/release creation

The Release should carry:
- The full fa/en glossary (regenerated from the mobile's own keys — both
  @clavis/strings' 87 keys and the app seam's ~222 keys)
- The device checklist (§78): toggle in Settings, restart notice, tree
  indents mirrored, drag still drops correctly in RTL, toasts in Farsi
  with Farsi digits, user data untouched and dir="auto", back to English
  = byte-today

### The §78 build ritual (the APK)

BUILD_LOG Session 28/29 has the walkthrough. Requires the Android SDK
(Not available in this sandbox — `no android sdk dir` was the last check).
The next session needs the Android SDK installed, or the owner builds
the APK via EAS.

### The ledger files

- `CHANGELOG.md` — the v0.21.0 entry
- `BUILD_LOG.md` — the Session 39 entry (the honest record: the sandbox
  constraints, the push_files-only channel, the encoding verification)
- `DECISIONS.md` — §120 implementation notes (the locale mirror pattern,
  the Widen discipline on the app seam, the bootLocale restart-notice
  contract)

## The remote push log (what's been pushed so far)

| Commit | Files | Milestone |
|--------|-------|-----------|
| faf9b63 | strings-fa.ts | §120 item 1: the Farsi table |
| 9dcd8f9 | locale.ts, locale.test.ts, fa-seam.test.ts | §120 items 2 + 6's test |
| a3ae5bd | strings.ts, App.tsx | §120 items 3-4: the seam + providers |
| 5ba5c33 | backupImport.ts | §120 item 4's pure half |
| 93c893d | LoadFailedScreen, NewSheet, EntryRow, KeyLossScreen | §120 items 4-5: views 1-4 |
| 97e2452 | WelcomeScreen, icons.tsx | §120 items 4-5: views 5-6 |
| 721e6a6 | FavoritesView | §120 item 4: view 7 |
| 73c40b7 | RecentView | §120 item 4: view 8 |
| 9b800b9 | EmojiPicker | §120 item 4: view 9 |
| 44720ee | ImportSheet | §120 item 4: view 10 |
| f42885c | DocumentEditorSheet | §120 item 4: view 11 |
| f22e774 | package.json, version.ts (0.21.0/23) | D52 version bump |

## The credential constraint

This sandbox has NO git credentials and NO gh CLI. The GitHub MCP tools
(push_files, create_or_update_file) are the ONLY way to push. The tool
`create_branch` can create branches but there's no `create_tag` or
`create_release` tool. Tags and releases require a different mechanism.

**PUSH AT THE END OF EVERY SESSION (D48).** Never commit the PAT, the APK,
or the android/ tree (gitignored CNG, D51). The two repos stay two (D§63).

## After v0.21.0 ships: Task B (multi-vault v0.22.0 / versionCode 24)

Per `docs/specs/multi-vault.md` (§121) and the desktop repo's v1.23.0
(the lockstep reference, already released — its repo carries the audit
+ spec + DECISIONS §67). The three tail questions are ANSWERED (A/A/A):
the one-tap dropdown on the home surface + a Manage vaults page; vault
names registry-only in v1; subfolders of the data root only. The spec is
CEMENTED. The v0.22.0 port opens AFTER the bilingual v0.21.0 ships.
