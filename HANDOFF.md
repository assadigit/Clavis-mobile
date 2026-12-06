# Handoff — Clavis Mobile (Build Session 29 — v0.17.0 released, 2026-12-07)

Read this first, then the pending list below (Sessions 26–28's records live
in the git log, DECISIONS §119 and the CHANGELOG entries — the LUCIDE swap
line and its release), then `docs/04-ROADMAP.md` (Phase 3 "Shared items
complete" is next at v0.18.0/versionCode 19).

**Where the project stands: THE LIBRARY-UX OVERHAUL IS RELEASED — v0.17.0 /
versionCode 18, the lockstep pair with the desktop's v1.20.0.** The owner's
11-point pass over both clients (answered 2026-12-06) is fully live: the
bar reads Home / Favorites / Settings / Recent (icon-above-label, the
pack's marks), the Trash tab retired into Settings' "Trash & recovery"
row; the Favorites and Recent tabs (the pinned flag as a collection;
used+opened grouped Today/Yesterday/This week/Earlier); the tree's touch
repairs (depth indent, the faint grip, the 600 ms rest-to-expand, the
edge auto-scroll); the five-mode sort picker (per-device in SecureStore,
never the vault; LibraryRow gained createdAt); in-app copy ✓ on every
toast; document notes editable at last (the DocumentEditorSheet, §40's
promise kept); the favorite star everywhere; and the pastel delete fill.
Zero vault-format change, zero core change, zero new permissions —
installs over v0.16.0 with the same signing key.

## What Session 29 did

- **The gates ran on a full clone before the merge** (the PR's own
  verification ask): typecheck ×4, **356/356 vitest**, ESLint, token lint,
  AA contrast 30/30, the D52 guard — green after the round's finds were
  fixed on the branch: the §89 measured top-pin wired into FavoritesView +
  RecentView (the topAlign gate's catch), DocumentEditorSheet's dead
  ScrollView ref removed (RN's new instance typing had rejected it — the
  typecheck gate's catch), the trash-view wiring scan re-pinned to the
  four-tab bar, and a stray react-hooks disable dropped (the lint gate's
  catch).
- **The pre-warm's catch, fixed before anything consumed the tag**: the
  library-UX round's Home tab imported lucide's renamed mark by its old
  deep path (dist/esm/icons/home — 0.525.0 ships house.js); the type
  shim's wildcard had papered over the dead path. Fixed on main
  (db01101) with the tag v0.17.0 moved to the fix — the bundler's
  resolution is the only gate that sees the real files.
- **The release:** v0.17.0 / versionCode 18 / buildNumber 18 stamped in
  the D52 five places; the tag follows the docs+version commit; the §78
  APK build, the aapt/apksigner verification, and the GitHub Release with
  the APK ride this session's ledger (BUILD_LOG's Session 29 entry, the
  verification append — the v0.16.0 precedent). The desktop's v1.20.0
  released the same session (its PR #2 squash-merged with CI green; its
  Release workflow on the tag push builds both Windows artifacts) — the
  lockstep pair. **Verified live: this repo's release id 471576111 (the
  APK asset's server-side sha256 byte-identical to the built artifact,
  8c498f06…), the desktop's release id 471556157 with both artifacts
  up.**

## What REMAINS

1. **The v0.17.0 device checklist rides the GitHub Release notes** (the
   bar, the Favorites/Recent tabs, the sort picker, the copy ✓, the
   tree's indent + grip + rest-to-expand, the pastel delete). The owner's
   install is the device test, as ever.
2. **The insert-between gap reorder (`moveCategory` in the TS core)** is
   the documented follow-up — the recipe rides PR #1's body; the desktop's
   `internal/store/reorder.go` is the reference; TreeFolderRow's
   parentId/siblingIndex anchors are already in. Phase 3 "Shared items
   complete" follows at v0.18.0/versionCode 19.
3. **PUSH AT THE END OF EVERY SESSION** (D48). Never commit the PAT, the
   APK, or the android/ tree (gitignored CNG, D51). Prefer git pushes from
   the clone over API contents pushes — git's content addressing is the
   byte-verification. Do not let tab-expanding editors touch Go files (the
   desktop's service.go and app.go incidents are the lesson — byte-safe
   python patches for Go).
4. **Repo structure, settled (2026-12-04): the two repos stay two**
   (desktop D§63 — the visibility constraint). Do not propose merging.

## Repo state

- `main` at Session 29's docs+version commit (the tag `v0.17.0`) with the
  release-verification docs commit on top (the v0.16.0 pattern: b7b8ec4
  then fd479a2 — this pair: this commit then the verification append).
  PR #1's squash-merge (3aa6e29) carries the overhaul; the gate-fix
  commits rode the branch before it.
- No `artifacts/` on a fresh clone (gitignored; the APK ships via the
  Release); `packages/app/android/` is prebuild CNG — regenerate only for
  a release build (the §78 recipe in BUILD_LOG, Session 28/29's entries
  are the freshest walkthroughs).
- The Clavis (desktop) repo: `main` at its v1.20.0 (the lockstep pair —
  its library-UX half: MoveCategory + the gap line + the sort picker +
  Favorites + pastel delete + the faint grip). The parity reference stays
  the desktop's latest tag.
