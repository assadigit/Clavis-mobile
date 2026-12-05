# Handoff — Clavis Mobile (Build Session 28 — v0.16.0 released, 2026-12-06)

Read this first, then the pending list below (Session 26's record is its
git-log block + DECISIONS §119; Session 27's record is the stray-restore
commits of 2026-12-05; this session closed the PAT-gated half and shipped
the release the owner ordered), then `docs/04-ROADMAP.md` (the Phase 2.7
slice recorded, Phase 3–8 relabelled +1 — Phase 3 "Shared items complete"
is next at v0.17.0/versionCode 18).

**Where the project stands: THE LUCIDE SWAP IS RELEASED — v0.16.0 /
versionCode 17, the lockstep pair with the desktop's v1.19.0.** Both
clients speak one icon language now (the desktop's own official pack
since its v1.11.0; this app's marks through `ui/icons.tsx` —
lucide-react-native 0.525.0 + react-native-svg 15.16.0, the fifteen
marks deep-imported and cssInterop-bridged, the §119 wiring pin green).
The owner's verdict that started it — "poorly designed hand-made svg
icons" — is fully answered: the drawn-View families and every text
pseudo-glyph stand-in are retired, and the release carries the swap as
an app-UI-only polish release (zero vault-format change, zero core
change, zero new permissions; installs over v0.15.0 with the same
signing key).

## What Session 28 did

- **The PAT-gated half, closed in full** (the Session-27 HANDOFF's
  remaining list): the big docs (DECISIONS §119, the CHANGELOG's three
  session entries + the repo-structure interstitial, BUILD_LOG, this
  HANDOFF, the roadmap relabel) — pushed from a **full clone with git**,
  byte-exact by construction; the **bun.lock refresh** — a real
  `bun install` (a clean +30-line diff, exactly the two packs); the
  **six gates on the full clone** — typecheck ×4, 356/356 vitest,
  ESLint, token lint, AA contrast 30/30, the D52 guard, all green.
- **The release:** v0.16.0 / versionCode 17 / buildNumber 17 stamped in
  the D52 five places; the tag follows the docs+version commit; the §78
  APK build (three rounds — a NEW §78 finding: this sandbox's system
  Java was a JRE, the JDK unpacked locally; then the documented
  disk-full round; BUILD SUCCESSFUL in 5m 58s), the aapt/apksigner
  verification (VIBRATE only, NO INTERNET, arm64-v8a only, V2 same
  cert lineage), and the GitHub Release (id 470716933) with the APK
  asset downloaded back **md5-identical** — the ledger in BUILD_LOG's
  Session 28 entry, the v0.15.0 ritual step by step. The desktop's
  v1.19.0 published the same session (its Release workflow green, both
  artifacts live) — the lockstep pair is live.

## What REMAINS

1. **The v0.16.0 device checklist rides the GitHub Release notes** (the
   icons: every mark the same official strokes both clients, the brand
   pair visible in BOTH themes, the drag grip and disclosure chevrons in
   the tree). The owner's install is the device test, as ever.
2. **The v0.13.0 device-report thread stays the Phase 3 gate**
   (§100/§110) — unchanged by this polish release. Phase 3 "Shared
   items complete" is next: v0.17.0 / versionCode 18 (the relabel),
   the desktop's lockstep twin to follow its own session.
3. **PUSH AT THE END OF EVERY SESSION** (D48). Never commit the PAT,
   the APK, or the android/ tree (gitignored CNG, D51). Prefer git
   pushes from the clone over API contents pushes — git's content
   addressing is the byte-verification (Session 27's stray-restore
   cost is the lesson; the a31d1fe precedent is retired).
4. **Repo structure, settled (2026-12-04): the two repos stay two**
   (desktop D§63 — the visibility constraint). The CHANGELOG
   interstitial for that note is in (this session); do not propose
   merging.

## Repo state

- `main` at Session 28's docs+version commit (the tag `v0.16.0`) with
  the release-verification docs commit on top (the v0.15.0 pattern:
  d26ad4e then daeeb7c — this pair: b7b8ec4 then this commit). The
  release is live and verified (id 470716933, the asset md5-checked
  back); the lock refreshed; the tree otherwise exactly Session 27's
  restore state (every intended blob stood clean).
- No `artifacts/` on a fresh clone (gitignored; the APK ships via the
  Release); `packages/app/android/` is prebuild CNG — regenerate only
  for a release build (the §78 recipe in BUILD_LOG, Session 25/28's
  entries are the freshest walkthroughs).
- The Clavis (desktop) repo: `main` at its v1.19.0 (the lockstep pair,
  its Release workflow builds both Windows artifacts). The parity
  reference stays the desktop's latest tag; its `lucide-react` is the
  icon-language twin of our seam.
