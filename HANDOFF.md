# Handoff — Clavis Mobile (Build Session 38 — the multi-vault spec DECIDED, 2026-12-08; Phase 2.9 queued BEHIND the bilingual half)

Read this first. **The ACTIVE next step is UNCHANGED: finish the
bilingual mobile v0.21.0 per the Build Session 37 entry below (its
resume list) — the vault round does not cut in line.** Then open
`docs/specs/multi-vault.md` (Phase 2.9, DECISIONS §121 — the owner's
new mandate: many vaults per setup on BOTH platforms, one-tap
switching, per-vault backups; desktop v1.23.0 first as the lockstep
reference, then our v0.22.0/versionCode 24). The three tail questions
are ANSWERED (2026-12-08, the owner, each as recommended — A/A/A): the
switcher is the one-tap dropdown on the home surface of both apps + a
Manage vaults page; vault names are registry-only in v1 (zero format
change, instant rename); and v1 vaults live in subfolders of the data
root only (the registry's reserved `path` field keeps any-folder-on-disk
a purely additive v2). The spec is CEMENTED — the desktop repo carries
its own audit + spec + DECISIONS §67 as of 2026-12-08 (docs-only, pushed;
its spec's tail section is the answered record — this repo's spec file
keeps its DRAFT letter with the standing recommendations, which the
answers confirm exactly). The desktop v1.23.0 build session opens next;
this repo's v0.22.0 port follows the bilingual v0.21.0 per "The order".


Read this first, then `docs/specs/bilingual-fa-en.md` (the phase's spec —
DECISIONS §120), then the pending list below. The desktop's v1.22.0 IS
RELEASED (its repo's Session (c) record — the lockstep reference this
phase builds against; its Release notes carry the full 583-row fa/en
glossary, the owner's review surface).

**Where the project stands: the desktop half of the bilingual round is
DONE AND RELEASED. The mobile half (v0.21.0 / versionCode 23) has its
FIRST milestone landed and green: the shared dictionary + the strings
package's own Farsi table.** Gates at the boundary: typecheck ×4 clean,
vitest **375/375** (+5 — the §7.1 completeness walk), ESLint clean.

## What Session 37 (this one) landed

- `tools/vendor-fa-shared.py` + `packages/strings/src/locales/fa-vendored.ts`
  — the desktop's fa.ts at its **v1.22.0 tag**, vendored with the §119
  fetch-back SHA check (git show == the GitHub API's bytes; sha256
  `722fa98b…`). The file is DATA: `@ts-nocheck` + a one-line
  `eslint-disable @typescript-eslint/ban-ts-comment` (the ban-ts-comment
  rule flags the directive; the file is sha-verified, not compiler-verified
  — the note in the file says so).
- `packages/strings/src/locales/fa.ts` — the Farsi table for
  @clavis/strings' 87 keys, **Widen<typeof strings>**-type-checked (the
  `as const` literals widened; missing/extra key = compile error). The
  shared voice imports from the vendored file (copy/doc/item/group/trash
  + export's 3 + manualCopy's 2 — the messages.ts descent, zero drift);
  the mobile-only keys are translated in the app's voice, Farsi digits
  via `toLocaleString("fa-IR")`.
- `index.ts` gains `Locale` + `locales { en, fa }` (appended AFTER the
  strings const — the circular import is safe in that order).
- `locales.test.ts` — the §7.1 completeness gate (key-tree walk + shape
  match + no empty leaves + the «۳ گروه» digit pin — **U+06F3**, the
  Extended Arabic-Indic set; U+0663 is the Arabic digit, not Farsi).
  vitest.config.ts includes the strings package.

## What REMAINS (the next session, in order — the app-level half)

1. `packages/app/src/strings-fa.ts` — the Farsi table for strings.ts's own
   23 tables (the §79 surface, ~222 keys), same Widen discipline (Widen is
   exported from @clavis/strings). Desktop-parity keys exist in the
   vendored file to lift (editorFields' labels/visibility notes, dataTools,
   resetData, editorDirty, quick, sortMenu, trashView...) — but the SHAPES
   differ from the desktop's sections (the mobile's tables are its own);
   translate the mobile-only voice fresh.
2. `packages/app/src/core/locale.ts` — the SecureStore module beside
   theme.ts (`clavis.mobile.locale`, parse defensively, default "en",
   never crash boot) + the current-locale mirror for the pure
   libraryTree.ts toasts (the desktop's i18n-core shape; the mirror
   defaults to en so the 375-test suite stays green).
3. The `LocaleContext` in App.tsx beside themePref (locale state +
   setLocale + rtl), `I18nManager.allowRTL(true)` at boot +
   `forceRTL(locale === "fa")`, and the HONEST restart notice on the
   Settings row (Android applies RTL at process start).
4. The 20-file screen sweep: `import { library } from "../strings"` →
   `const t = useStrings()` through the context (strings.ts grows the
   hook — the spec's §2 mechanical migration). The tree toasts resolve
   through the locale mirror.
5. The RTL audit, exactly two named fixes + the sweep: `paddingLeft →
   paddingStart` at TreeList.tsx:683 (the depth indent) and EntryRow.tsx:85
   (padLeft) — the spec's own "two-line change"; the chevron direction
   wrapper at ui/icons.tsx (IcChevronLeft/IcChevronRight gain a
   `scaleX: -1` under I18nManager.isRTL — one wrapper, both exports);
   then sweep the clearly-directional Tailwind classes (pl-/pr-/ml-/mr-/
   left-/right-) to logical (ps-/pe-/ms-/me-/start-/end-) in the row and
   search surfaces. The drag engine stays UNTOUCHED.
6. The Settings Language row (زبان / Language — the Appearance section's
   own picker pattern) + the fa smoke test — NODE-PURE (this repo has no
   component-test infra; assert the seam's Farsi tables + digits + the
   restart-notice contract, and say so in the ledger — the device
   checklist carries the visual check, the §110 discipline).
7. The six gates, the D52 bump to **0.21.0 / versionCode 23 / buildNumber
   23** in the five places (root package.json, packages/core/src/version.ts,
   app.config.ts version+versionCode/buildNumber, the tag), the §78 build
   ritual (BUILD_LOG Session 28/29's entries are the freshest
   walkthroughs), and the GitHub Release carrying the full glossary (the
   desktop's notes' glossary shape; regenerate for the mobile's own keys).

**PUSH AT THE END OF EVERY SESSION (D48).** Never commit the PAT, the APK,
or the android/ tree (gitignored CNG, D51). Byte-safe python for Go files.
The two repos stay two (desktop D§63).
