# Handoff — Clavis Mobile (Build Session 24 — Phase 2.5 mobile: custom fields + per-item visibility, v0.14.0 released — the lockstep pair, 2026-12-03 night)

Read this first, then DECISIONS.md §115–§117 (the design record, the
answers record, this session's record), then the two collapsed specs
(`docs/specs/custom-fields.md`, `docs/specs/per-item-visibility.md`) and
the audit under them (`docs/audits/2026-12-03-phase-2.5-vault-models.md`),
then `docs/04-ROADMAP.md` (Phase 2.5's STATUS line — IMPLEMENTED and
RELEASED — and Phase 3's gate).

**Where the project stands: Phase 2.5 is CLOSED — the mobile half is
implemented, tested (339/339), and RELEASED as v0.14.0 / versionCode 15,
the lockstep pair with the desktop's v1.17.0 (also released and verified
on its side). Both apps now know `fields` + `visibility` + `icon`; both
releases are live before any fields-carrying vault crosses devices.**
v0.13.0's device-report thread stays open (items 8–9 re-confirmations +
the §3.5 numbers — Phase 3's gate, not Phase 2.5's).

## What Session 24 did (the mobile slice, §117)

- **The 1:1 core port from the desktop's tag `v1.17.0` (commit
  `02b1d0a`)**: model/normalize (CustomField, Item `fields`/
  `visibility`; the JSON key order `shared < fields < visibility <
  pinned` pinned by the mirrored tests — the D3 contract), the
  redaction envelope (name-only fields shadow + fieldsCount; field
  values never in state; the one owner-chosen exception —
  visibility-full items carry their value; getValue grows to
  value+fields), the copy/markdown/search semantics (FieldKey + the
  field-bearing copy block; `field.<name>: <value>` .md lines; field
  NAMES in the search index, values never), all mirrored from the
  desktop's own implementation commits and tests.
- **The app UI**: EditorSheet's Custom fields section + the three-way
  visibility control (strings first); the row/detail/Quick-sheet/
  group-member consumers honor the levels; the guard's isDraftDirty
  compares fields by sequence equality + the level; the detail gains a
  Custom-fields card (names always, values through the on-demand read).
- **The release ritual**: six gates green; the five D52 places stamped;
  the §78 build (four rounds, BUILD_LOG's Session 24 entry); aapt +
  apksigner verified (same §73 cert lineage, versionCode 15, NO
  INTERNET, arm64-v8a, instrumented); tag `v0.14.0` + the GitHub
  Release with the APK (the checklist notes below).
- Docs: SPEC §4/§5.2/§5.4/§5.8 amended (the desktop §59 amendments,
  mobile-voiced), DECISIONS §117 (incl. the no-new-audit finding —
  nothing surfaced that changed the design; the mobile's own
  presentation decisions recorded), CHANGELOG, the roadmap STATUS.

## For the next sessions

1. **The v0.13.0 device report thread is the gate to Phase 3** (items
   8–9 re-confirmations + the §3.5 numbers, median + worst of 5 — the
   instrumented build ships in v0.14.0 too; Settings → Diagnostics).
   A failed budget re-blocks Phase 3 per §100/§110.
2. **The v0.14.0 device checklist rides the GitHub Release notes** —
   the Phase 2.5 smoke test (fields + visibility + the group copy + a
   cross-device vault move while both apps are current). The owner's
   reply is the thread's input.
3. **Phase 3 opens on the device report** per the roadmap (the
   re-labelled phases: Phase 3 → v0.15.0/16 … Phase 8 → v0.20.0/21,
   §116.6). Read its roadmap section + the relevant DECISIONS before
   planning.
4. **The honest ledger, carried:** the §103-era notes stand (the
   Diagnostics card exists only in instrumented builds, D53; the
   desktop's shortcut/autostart settings ride the vault untouched —
   format parity). New this session: a live cross-repo
   phone→desktop→phone byte-execution was NOT run (no Go toolchain in
   this sandbox — the mirrored canonical-vault tests on both sides are
   the proof; the first real cross-device move happens on the owner's
   machines through the release checklist).
5. **PUSH AT THE END OF EVERY SESSION** (D48). Never commit the PAT,
   the APK, or the android/ tree (gitignored CNG, D51).

## Repo state

- `main` at Session 24's commits: the core port (M1-M4, `4949771`),
  the app UI (M5, `96c2f10`), the docs+version release commit, then
  the tag `v0.14.0` on it; the six gates green on this session's record
  (suite 339/339 across 26 files). The GitHub Release carries the APK
  (`clavis-mobile-v0.14.0.apk`, 28,352,436 bytes, md5
  `6378481ed0a90ecad370e98e6219d9c6`) + the device checklist.
- No `artifacts/` on a fresh clone (gitignored; the APK ships via the
  Release); `packages/app/android/` is prebuild CNG — regenerate only
  for a release build. The Android SDK was freed after the release
  (the Session-21 pattern; the Session-11 recipe in BUILD_LOG rebuilds
  it). The host (my-project node_modules + the dev server on 3000) is
  restored after the release publishes.
- The Clavis (desktop) repo: `main` at its v1.17.0+ docs commits
  (released, public, CI green — its own repo's record). The parity
  reference for future sessions stays **the desktop's tag `v1.17.0`**
  until a desktop session supersedes it.
- Phase 2's §4 checkpoint runs on the v0.13.0 device report; the
  roadmap's STATUS lines record phase standing.
