# Handoff — Clavis Mobile (Build Session 14 — the audit session, 2026-12-02)

Read this first, then DECISIONS.md, then SPEC.md, then `docs/03-PARITY-AUDIT.md` and
`docs/04-ROADMAP.md` (this session's deliverables). **Phase 2 of the parity program
begins with Roadmap Phase 0 (Ratify & Verify), then Phase 1 (the Quick sheet) — not
with arbitrary feature code.**

## Status

- **The app is unchanged at its TWELFTH device gate:** v0.11.1 (versionCode 12),
  215/215 green, releases v0.1.0 → v0.11.1 live. This session wrote docs only —
  no code, no dependencies, no APK (the audit-session rule).
- **The parity program now has its map:** `docs/03-PARITY-AUDIT.md` is the
  evidence-cited matrix of Desktop v1.16.0 vs Mobile v0.11.1 — **103 matrix
  rows: 46 SHIPPED · 15 PARTIAL · 27 MISSING · 8 DEFERRED · 1 NON-GOAL ·
  6 N/A-NATIVE**, plus the 15-row desktop-shell N/A-NATIVE batch (14 of the
  27 MISSING have the core engine already green and tested — they are
  UI-only work). Every row cites both sides; nothing is from memory.
- **`docs/04-ROADMAP.md`** turns the matrix into Phase 0 + Phases 1–7 + the P3
  board, each ending in a versioned device-gate release under the full ritual
  (six exit gates, five-place version bump, §78 build, GitHub release, owner
  checklist), with a mandatory between-phase re-audit checkpoint.
- **Eight contradictions (X-01…X-08) were recorded, not fixed** — the audit's
  honesty obligation. Four need owner decisions (see the questions below); the
  rest are dispositioned inside the roadmap (perf tool → Phase 0, haptic →
  Phase 1, tab bar → Phases 2–3, §5.6 sheets → Phase 3 promoted to P0).
- **The §80 no-lock posture was re-validated with one recommendation:** its
  original reason (the v0.1.0 crash class) has expired; the audit recommends
  scheduling the opt-in lock phase once the UI surface is complete (Phase 8
  board). The owner decides — it was his instruction that removed it.
- **PUSH AT THE END OF EVERY SESSION** (D48). The sandbox was wiped before this
  session; both repos were re-cloned with the PAT. Expect the same next time.

## What shipped this session (Build Session 14 — docs only)

1. `docs/03-PARITY-AUDIT.md` — the matrix, the contradiction ledger, the
   deferral re-validation, the top-10 gaps by owner impact.
2. `docs/04-ROADMAP.md` — P0–P3 tiers; Phase 0 (Ratify & Verify) + Phases 1–7
   (Quick sheet → data safety & movement → shared items → groups & editors →
   findability → rich text → files in/out) + the P3 board; per-phase entry
   criteria, work items by matrix row ID, exit gates, the release ritual, and
   the owner device-gate checklists (v0.11.1 release-notes pattern).
3. DECISIONS §90–§94 (matrix format, tier rules, the X-01 promotion of the
   §5.6 shared sheets to P0, the deferral re-validations, session rules).
4. CHANGELOG + BUILD_LOG Session-14 entries + this HANDOFF.

## Verification (what was checked, and how)

- Both repos re-cloned and pinned: desktop `v1.16.0` (194648b, +1 docs commit),
  mobile `v0.11.1` (7a7316d); working trees clean; the mobile remote pushes with
  the PAT.
- The audit's evidence is all static-source citation: desktop SPEC §3–§11,
  CHANGELOG v1.12.0→v1.16.0 (+ BUILD_LOG/DECISIONS for v1.0.0→v1.11.1),
  `app.go`/`app_exports.go`, `internal/service/service.go` (39 actions),
  `frontend/src/components/clavis/**`; mobile `packages/core/src/**` (all 39
  dispatch cases verified present), `packages/app/src/**` (every screen/sheet),
  and the governance docs. Cross-checked specifics include: folder search
  results being dropped by `filterAndRank` (M-02), zero haptic code anywhere
  (X-08), zero CLAVIS_PERF instrumentation (X-05), the EditorSheet plaintext
  value field (X-02), and `buildTopEntries` shipped-but-unused (M-03).
- **NOT VERIFIED (unchanged from Session 13):** the owner's v0.11.1 device
  report (the top-pin fix + the six v0.11.0 surfaces); §3.5 budgets (never
  measured — the D53 tool does not exist yet, X-05); the §11.4 on-device
  a11y/security passes incl. the D59 proxy proof; iOS (§63). All are Roadmap
  Phase 0 work items.

## Repo state

- `main` at the Session-13 release commit plus this session's docs commits;
  tag `v0.11.1` unchanged; the suite is untouched at 215/215.
- `packages/app/android/` remains prebuild-generated (gitignored CNG) —
  regenerate with `CLAVIS_ENV=production expo prebuild -p android --no-install`,
  then APPEND the §78 tail to android/gradle.properties before
  `gradlew assembleRelease -x lintVitalRelease --no-daemon --max-workers=1
  -Dorg.gradle.parallel=false -Dkotlin.compiler.execution.strategy=in-process
  -PreactNativeArchitectures=arm64-v8a` with `LANG=C.UTF-8 LC_ALL=C.UTF-8` and
  `CLAVIS_ENV=production` exported; pre-warm the Metro cache OUTSIDE the daemon
  (`export:embed` with the gradle task's own args,
  NODE_OPTIONS=--max-old-space-size=2048); kill the Kotlin compile daemons
  between rounds (`pkill -f KotlinCompileDaemon`). The signing keystore lives
  in `keys/` (committed, §73 — never lose it).

## For the next session (Phase 2 of the program = Roadmap Phase 0, then Phase 1)

1. Read AGENTS.md (the desktop repo's rules govern this project too), this
   file, DECISIONS §90–§94, then `docs/03-PARITY-AUDIT.md` (the whole matrix)
   and `docs/04-ROADMAP.md` (Phase 0's work items are the session plan).
2. **Do not open Phase 1 until Phase 0's owner questions are answered** (below)
   and the v0.11.1 device gate is confirmed. Phase 0 = the D53 measurement
   tool + the first real §3.5 numbers + the on-device security/a11y passes +
   the D59 proxy proof + the four contradiction decisions into DECISIONS. It
   is docs/tooling only unless the owner's v0.11.1 report forces a fix release
   (then v0.11.2 under the full ritual).
3. Phase 1 (the Quick sheet, v0.12.0) then follows the roadmap's work items
   and checklist verbatim; the haptic (X-08) wires there.
4. The between-phase re-audit checkpoint (roadmap §4) is mandatory before
   every phase open: owner report in, previous rows re-marked, CI green,
   entry criteria read against the repo.

## Owner questions to answer before Phase 2 starts (the audit's open questions)

1. **v0.11.1 device gate:** confirm the top-pin fix on all six scrollers and
   that the six v0.11.0 surfaces hold (this unblocks Phase 0's sign-off).
2. **Roadmap approval:** approve the phase sequence (or reorder — e.g. data
   safety before the Quick sheet if you prefer).
3. **X-02, editor masking:** mask secret values inside the editor with a
   Reveal toggle (SPEC §5.4's promise) or keep the current always-visible
   field (faster editing, weaker shoulder-surfacing posture)?
4. **X-03, two-step delete:** keep the confirm step (safer on touch, amends
   SPEC §5.7 via a deviation row) or remove it for desktop parity?
5. **The lock (§80):** schedule the opt-in lock phase (recommended once the UI
   surface is complete), keep the no-lock posture indefinitely, or earlier?
6. **Quick sheet summon point:** header key button as spec'd (§3.3), or also a
   bottom-bar affordance once the tab bar exists (Phase 2)?
7. **Tab shape:** Library / Shared / Trash / Settings as §3.1 promises
   (delivered across Phases 2–3) — confirmed?
8. **Scan/merge timing:** Phase 3 as planned, or pull it earlier than member
   management (Phase 4) if shared-credential hygiene matters more to you?
