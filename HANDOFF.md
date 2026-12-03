# Handoff — Clavis Mobile (Build Session 22 — Phase 2.5 design session: the vault-grows specs + the owner's five questions, 2026-12-03 late)

Read this first, then DECISIONS.md §115 (this session — the design record
and the honest ledger), then the two specs it wrote
(`docs/specs/custom-fields.md`, `docs/specs/per-item-visibility.md`) and
the audit under them (`docs/audits/2026-12-03-phase-2.5-vault-models.md`),
then `docs/04-ROADMAP.md` (Phase 2.5's STATUS line + Phase 3's gate).

**Where the project stands: Phase 2 is CLOSED and released (v0.13.0 /
versionCode 14); Phase 2.5's DESIGN half is DONE — its IMPLEMENTATION half
is gated on the owner's answers.** No code was written this session (docs
only), and none may be until the answers land (the roadmap's own lock).

## What Session 22 did (§115 — the next session builds FROM this)

- **The audit** (`docs/audits/2026-12-03-phase-2.5-vault-models.md`): both
  vault models read at their sources (desktop Go at tag `v1.16.0` commit
  `194648b`, read-only; the phone's TS port at Session 21's HEAD). Key
  findings: **both readers strip unknown fields on re-save** (the Go
  rebuild and the TS `NormalizeVault` rebuild are equally lossy,
  import-merge included); the **§88 icon hazard is live** (the desktop at
  v1.16.0 has no `icon` field — it silently strips the phone's icons
  today); the D12 envelope's four structural facts (the Go `uiItem`
  embedding, the explicit TS spreads, the single-valued `getValue`, the
  global `showLast4` gate); `isSecret` drives both display masking and
  the clipboard-privacy verdict.
- **The two specs**, option-first with recommendations marked:
  `custom-fields.md` (schema approach, sequencing, envelope treatment,
  editor UI, copy/markdown semantics — five open decisions) and
  `per-item-visibility.md` (vault-stored vs app-local, the three levels
  and the global setting's role, the `full` level's envelope exception —
  three open decisions).
- **The five owner questions** (A/B/C/D forms in the specs + the closing
  report): schema approach (additive vs version bump, and D3's letter),
  release sequencing (both apps learn the fields — and the desktop
  learns `icon` — before any fields-carrying vault crosses), where the
  visibility preference lives, the editor UI for custom fields, and the
  D12 treatment of the new secret-bearing fields.

## For the next session (implementation opens on the owner's answers)

1. Read AGENTS.md (the desktop repo's rules govern this project too),
   this file, DECISIONS §115, both specs, the audit, and the roadmap's
   Phase 2.5 STATUS. Re-clone both repos with the PAT (expect sandbox
   resets): mobile at github.com/assadigit/Clavis-mobile; the desktop
   reference at tag `v1.16.0` (commit `194648b`) — read-only for parity,
   but the desktop IMPLEMENTATION sessions run in THAT repo under its own
   AGENTS.md after the design lands (its HANDOFF carries the direction,
   commit `c77cf3b`).
2. **The owner's answers to the five questions are the gate.** When they
   land: record them in DECISIONS (a new §), collapse each spec's open
   decisions to one option, name the phase's version numbers, and open the
   implementation slices. The recommended sequencing per the specs:
   the desktop repo's implementation FIRST or lockstep (the desktop owns
   the vault format; its release should also learn §88's `icon`), then
   the mobile port + UI in this repo. NO code before the answers — if
   they are missing, stop and ask.
3. **The v0.13.0 device report thread stays open** (items 8–9
   re-confirmations + the §3.5 numbers, median + worst of 5 — the build is
   instrumented, Settings → Diagnostics). A failed budget re-blocks
   Phase 3 per §100/§110; Phase 2.5's implementation is NOT gated on it,
   but Phase 3 is.
4. **The honest ledger, carried:** the §103-era notes stand (the
   Diagnostics card exists only in instrumented builds, D53; the
   desktop's shortcut/autostart settings ride the vault untouched —
   format parity). Nothing new reported-not-fixed this session (docs
   only).
5. **PUSH AT THE END OF EVERY SESSION** (D48), after each verified
   milestone where possible. Never commit the PAT, the APK, or the
   android/ tree (gitignored CNG, D51).

## Repo state

- `main` at Session 22's commits — the goal commit, the audit+specs
  commit, and this docs close (`§115` + CHANGELOG + roadmap STATUS +
  this HANDOFF). Six gates were green at Session 21's HEAD before this
  docs-only session; nothing code-side moved (suite 311/311 across 24
  files unchanged). The tag `v0.13.0` and its Release (APK + the
  14-item checklist notes) stand as Session 21 left them.
- No `artifacts/` on a fresh clone (gitignored; the APK ships via the
  Release); `packages/app/android/` is prebuild CNG — regenerate only
  for a release build. The Android SDK stays uninstalled until the next
  release session (the Session-11 recipe in BUILD_LOG rebuilds it).
- **The sandbox's disk janitor** (~80-85%+ disk usage eats
  `node_modules`-shaped trees anywhere, mid-build or mid-idle, and
  truncates large tarballs — BUILD_LOG's Session-21 saga): keep usage
  below the trigger; free caches after builds; reinstall and resume if a
  tree is eaten — gradle's task outputs persist.
- The Clavis (desktop) repo: untouched by this session (working tree at
  v1.16.0 the whole time; its Phase-2.5 direction was read from its main
  via `git show c77cf3b`). Its implementation sessions open there after
  the owner's answers.
- Phase 2's §4 checkpoint runs on the v0.13.0 device report; the
  roadmap's STATUS lines record phase standing. **The stale re-send note
  from Session 21's close is dispositioned** (BUILD_LOG's appended block
  has the evidence); the open inputs are the owner's five answers and the
  v0.13.0 device report.
