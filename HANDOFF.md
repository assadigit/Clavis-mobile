# Handoff — Clavis Mobile (Build Session 25 — Phase 2.6: the Library tree + drag-and-drop, v0.15.0 — the lockstep pair with desktop v1.18.0, 2026-12-04)

Read this first, then DECISIONS.md §118 (this session's record — the
owner's Q1=A/Q2=A/Q3=C answers, the design decisions, the verification
ledger), then item 6 under "For the next sessions" below (the repo-structure
mirror: the two repos stay two — desktop D§63), then the spec
(`docs/specs/library-tree-drag-drop.md`) and the
audit under it (`docs/audits/2026-12-04-library-tree-drag-drop.md`), then
`docs/04-ROADMAP.md` (Phase 2.6's STATUS line — IMPLEMENTED and
RELEASED — and the re-labelled phases 3–8).

**Where the project stands: Phase 2.6 is IMPLEMENTED and RELEASED —
mobile v0.15.0 / versionCode 16 published (release id 468739871, the
APK downloaded back md5-identical), the lockstep pair with the
desktop's v1.18.0 (its Release workflow green, both artifacts live).** The Library
list is the tree now (the chips retired); drag-and-drop rides the
existing verbs with no new dependency; the nested-folder creation gap
is closed. The release ritual (the §78 build + the GitHub Release) is
recorded in BUILD_LOG's Session 25 entry.

## What Session 25 did (§118)

- **The pure half** — `packages/app/src/core/libraryTree.ts`:
  `buildTreeRows` (nesting, segment order subfolders → groups → items,
  members in `itemIds` order, reference semantics, session-only
  collapse) + `resolveDrop` (the five verbs / no-ops / the store's
  exact refusal strings) + `hitTestRow`; `libraryModel.ts` grew the
  tree's inputs additively (`categoryNodes`, row `lastUsedAt`).
- **The UI** — `ui/TreeList.tsx` (folder disclosure rows + the
  PanResponder drag engine + the drag-only top-level strip + the
  "New subfolder in …" sheet closing the gap) and `ui/EntryRow.tsx`
  (the row anatomy extracted, gaining the tree hooks); the chips are
  retired; a query keeps the flat ranked list (the query is the
  toggle). Zero vault-format change.
- **The gates:** typecheck ×4, 355/355 vitest (+16), ESLint, token
  lint, AA contrast, the D52 guard — all green on this session's
  record.

## For the next sessions

1. **The v0.15.0 device checklist rides the GitHub Release notes**
   (the tree renders + expand/collapse, each drag verb, the cycle
   refusal toast, the top-level strip, the subfolder creation). The
   owner's reply is the thread's input — same as the standing v0.14.0
   checklist.
2. **The v0.13.0 device-report thread stays the gate to Phase 3**
   (items 8–9 re-confirmations + the §3.5 numbers; a failed budget
   re-blocks per §100/§110). The phases re-labelled: Phase 3 →
   v0.16.0/versionCode 17 … Phase 8 → v0.21.0/versionCode 22 —
   done in this session's docs.
3. **The desktop repo:** `main` at its v1.18.0 (the tree + drag-and-drop
   — this feature's reference; its DECISIONS §61 + its spec
   `docs/specs/library-tree-drag-drop.md` are the design twins of
   ours).
4. **The honest ledger, carried:** the PanResponder gesture itself is
   the owner's device checklist (the node-pure rules carry the logic;
   no RN drag test harness exists here — same honest ledger as ever).
   The §103-era notes stand (Diagnostics instrumented-builds-only,
   D53; the desktop's shortcut/autostart settings ride the vault
   untouched — format parity).
5. **PUSH AT THE END OF EVERY SESSION** (D48). Never commit the PAT,
   the APK, or the android/ tree (gitignored CNG, D51).
6. **Repo structure, settled (2026-12-04 evening, recorded from the
   Clavis repo's session): the two repos stay two** — the owner's
   "for now: A" on the merge question (the desktop repo asked whether
   the two repos should merge; the record of decision is its DECISIONS
   §63). The deciding constraint is repo VISIBILITY: the desktop repo
   must stay public (free Actions minutes — its §60 going-public
   cleared the billing block that once left its v1.17.0 tagged but
   unpublished) while this repo stays private (the §73 release
   keystore lives here; the source and full history stay closed). One
   repo cannot be both. Consequences for this repo's sessions: do not
   propose merging into the desktop repo; the read-only desktop-clone
   parity reference stands. Revisit triggers: the owner open-sourcing
   the mobile app, or GitHub billing permanently resolved. A CHANGELOG
   interstitial entry for this note is deferred — the private
   changelog could not be byte-verified through this session's
   API-display tooling; add it in a PAT-enabled session (the wording
   rides the desktop repo's DECISIONS §63).

## Repo state

- `main` at Session 25's commits: the docs set (audit + spec +
  DECISIONS §118 + the roadmap slice + SPEC §3.4/§5.3 amendments),
  the implementation (libraryTree + EntryRow + TreeList + the
  LibraryHome swap), the docs+version release commit, then the tag
  `v0.15.0` on it; the six gates green on this session's record
  (suite 355/355 across 27 files).
- No `artifacts/` on a fresh clone (gitignored; the APK ships via the
  Release); `packages/app/android/` is prebuild CNG — regenerate only
  for a release build (the §78 recipe in BUILD_LOG). The Android SDK
  was freed after the release (the standing pattern; the Session-11
  recipe rebuilds it).
- The Clavis (desktop) repo: `main` at its v1.18.0 commits (released;
  its own repo's record). The parity reference for future sessions
  is **the desktop's tag `v1.18.0`**.
