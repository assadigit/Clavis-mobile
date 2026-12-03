# Handoff — Clavis Mobile (Build Session 23 — the implementation-opening prompt arrived with its answers slot unfilled: the gate held, 2026-12-03 late)

Read this first, then DECISIONS.md §115 (the design record and the honest
ledger), then the two specs it wrote (`docs/specs/custom-fields.md`,
`docs/specs/per-item-visibility.md`) and the audit under them
(`docs/audits/2026-12-03-phase-2.5-vault-models.md`), then `docs/04-ROADMAP.md`
(Phase 2.5's STATUS line + Phase 3's gate).

**Where the project stands: Phase 2 is CLOSED and released (v0.13.0 /
versionCode 14); Phase 2.5's DESIGN half is DONE — its IMPLEMENTATION half
is STILL gated on the owner's answers.** The implementation-opening prompt
arrived 2026-12-03 (late) announcing "the owner answered the design
questions" — but its answers paste slot held the literal placeholder
`<PASTE ANSWERS HERE>`. Per the phase's own lock (§115 and Session 22's
close: "NO code before the answers — if they are missing, stop and ask"),
the placeholder was dispositioned as **answers not given**: nothing was
recorded in DECISIONS, no spec collapsed, no version numbers named, no
code opened — and NOT even the marked recommendations were assumed.

## What Session 23 did (the disposition the next session builds from)

- **State re-verified on fresh re-clones** (the PAT — used, not stored,
  never printed, never committed): mobile `main` at `f637948` (Session
  22's close, clean tree), tag `v0.13.0` at `01e89a6`; the desktop `main`
  at `c77cf3b` (the vault-grows direction note), tag `v1.16.0` at
  `194648b` — the read-only parity reference, unchanged.
- **The answers exist nowhere in the record:** no DECISIONS entry after
  §115, no commits after Session 22's close, no issues or PRs in either
  repo carry them. The five questions stand exactly as Session 22
  specced them (A/B/C/D forms in the two specs; recommendations marked).
- **The five questions were re-presented to the owner** (same forms as
  Session 22's closing report). Docs only this session — a CHANGELOG
  entry + this rewrite; no code, no version bump, no release; v0.13.0
  stands.

## For the next session (implementation still opens on the owner's answers)

1. Read AGENTS.md (the desktop repo's rules govern this project too), this
   file, DECISIONS §115, both specs, the audit, and the roadmap's Phase
   2.5 STATUS. Re-clone both repos with the PAT (expect sandbox resets):
   mobile at github.com/assadigit/Clavis-mobile; the desktop reference at
   tag `v1.16.0` (commit `194648b`) — read-only for parity, but the
   desktop IMPLEMENTATION sessions run in THAT repo under its own
   AGENTS.md after the answers land (its HANDOFF carries the direction,
   commit `c77cf3b`).
2. **The owner's answers to the five questions are STILL the gate.** When
   they land — the prompt's paste slot filled this time (five letters or
   words are enough; "all as recommended" is a valid answer) — record them
   in DECISIONS (a new §), collapse each spec's open decisions to one
   option, name the phase's version numbers, and open the implementation
   slices. The recommended sequencing per the specs: the desktop repo's
   implementation FIRST or lockstep (the desktop owns the vault format;
   its release should also learn §88's `icon`), then the mobile port +
   UI in this repo. **If the slot is empty again: stop and ask — Session
   23's disposition is the precedent; never assume the recommendations.**
3. **The v0.13.0 device report thread stays open** (items 8–9
   re-confirmations + the §3.5 numbers, median + worst of 5 — the build is
   instrumented, Settings → Diagnostics). A failed budget re-blocks
   Phase 3 per §100/§110; Phase 2.5's implementation is NOT gated on it,
   but Phase 3 is.
4. **The honest ledger, carried:** the §103-era notes stand (the
   Diagnostics card exists only in instrumented builds, D53; the
   desktop's shortcut/autostart settings ride the vault untouched —
   format parity). Session 23 adds nothing new reported-not-fixed (docs
   only — nothing was built, so nothing was run).
5. **PUSH AT THE END OF EVERY SESSION** (D48), after each verified
   milestone where possible. Never commit the PAT, the APK, or the
   android/ tree (gitignored CNG, D51).

## What Session 22 delivered (the design half the implementation builds FROM)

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
  report): Q1 the schema approach for custom fields (additive omitempty +
  `schemaVersion` stays 1 — the §40/§44/§51/§88 precedent, recommended —
  vs. a `schemaVersion` 2 bump that flips old readers to their read-only
  guard but is a coordinated 2.0.0 major event by §52/D3); Q2 the release
  sequencing (both apps learn the fields — and the desktop learns §88's
  `icon` in the same release — before any fields-carrying vault crosses
  devices); Q3 where the per-item visibility preference lives
  (vault-stored: syncs, schema work — recommended; app-local: neither,
  but the desktop has NO app-local store today — even its window bounds
  ride the vault's settings block); Q4 the editor UI for custom fields +
  the postal-code presentation; Q5 the D12 treatment (custom field
  values as secret-class: redacted, fetched once per editor mount —
  recommended; and the "full" visibility level's own envelope exception as
  a deliberate owner-chosen amendment to D12's letter).

## Repo state

- `main` at Session 23's docs commits (the disposition: a CHANGELOG entry
  + this HANDOFF rewrite) on top of Session 22's close (`f637948` — the
  goal commit, the audit+specs commit, and the docs close). The tree was
  clean at `f637948` before this session's docs-only commits; no code
  moved. The six gates stand green on Session 21's record (suite 311/311
  across 24 files) — not re-run this session (docs only, nothing code-side
  changed to re-run them on). The tag `v0.13.0` and its Release (APK +
  the 14-item checklist notes) stand as Session 21 left them.
- No `artifacts/` on a fresh clone (gitignored; the APK ships via the
  Release); `packages/app/android/` is prebuild CNG — regenerate only
  for a release build. The Android SDK stays uninstalled until the next
  release session (the Session-11 recipe in BUILD_LOG rebuilds it).
- **The sandbox's disk janitor** (~80-85%+ disk usage eats
  `node_modules`-shaped trees anywhere, mid-build or mid-idle, and
  truncates large tarballs — BUILD_LOG's Session-21 saga): keep usage
  below the trigger; free caches after builds; reinstall and resume if a
  tree is eaten — gradle's task outputs persist.
- The Clavis (desktop) repo: untouched again this session (re-cloned
  read-only for verification; `main` at `c77cf3b`, tag `v1.16.0` commit
  `194648b` — the parity reference). Its implementation sessions open
  there after the owner's answers.
- Phase 2's §4 checkpoint runs on the v0.13.0 device report; the
  roadmap's STATUS lines record phase standing. The open inputs are
  unchanged, and there are two: **the owner's five answers** (Session
  23's disposition makes the empty-slot case explicit) and **the v0.13.0
  device report**.
