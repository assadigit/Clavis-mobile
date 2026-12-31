# The ui-scale session's finalization report — 2026-12-31

## The round's state at close: BUILT (NO release — the owner's word only)

The interface scale (Small / Normal / Large, Normal the new default, Large ≡ v0.47.0's look kept exactly) + the four fixes (the back chevron, the toolbar, the always-on grips, the GitHub row) are **built, gated, shot and pushed** — all three phases of docs/ui-scale/SPEC.md on main. The round's records: DECISIONS §187, the CHANGELOG entry, the HANDOFF entry, and docs/ui-scale/PROGRESS.md (every phase note, find, judgment and re-aimed pin).

## 1. The session's identity and state at finalization

- **Repo:** `assadigit/clavis-mobile` (this clone: `/home/z/…/clavis-mobile`, an isolated sandbox clone — no other agent worked here; no subagents were spawned this session; all work was done directly by the lead).
- **Branch:** `main` (the house rule — commits directly on main, staged by name).
- **HEAD at finalization:** `2308c863d29b7a3b1dfc5eba29b8bc4c47c16771` (short `2308c86`) — the records close commit.
- **Session commits (9, all on main, all pushed):** `25cec92` (the spec saved + the audit) · `ae54e0e` (Fix B) · `d018028` (Fix C) · `7f3ce7e` (Fix D) · `d2bad5d` (Fix E) · `161b1a6` (the Phase-1 close) · `4f3ab94` (Phase 2) · `bfb2b82` (Phase 3) · `2308c86` (the records).
- **Standing limits honored:** NO release, NO tag, NO version change; the armed v0.47.0 lane's paths (`scripts/**`, `.github/workflows/**`) untouched by every session commit (verified per-commit); NO new dependencies; the vault/format/encryption/masking untouched.

## 2. The preservation audit (what exists where)

- **On main, green, verified pushed:** all nine commits; `git log origin/main..main` is EMPTY and `origin/main` == `2308c86` (the fetch-verified rev-parse match). The working tree is CLEAN (no tracked/staged/untracked changes); no stashes; no extra branches or worktrees created by this session.
- **The round's evidence, all committed:** docs/ui-scale/SPEC.md (the owner's spec verbatim) + PROGRESS.md (the live record) · 39 shots in docs/ui-scale/shots/phase-{1,2,3}/ (en+fa × light+dark × the stages, fake data, all non-blank) · the harness drivers committed (measure-toolbar.mjs, clip-audit-scale.mjs, the RTL-fidelity stub upgrade, the ?scale= param, the scalesample side-by-side stage) · the test pins (uiScale.test.ts 17 + uiScaleFixes.test.ts 17; 26 existing pins re-aimed BY NAME with every supersession recorded in place — never deleted, never weakened).
- **The seven gates on the final tree:** typecheck ×4 · vitest **1157/1157** (79 files) · ESLint · `lint:tokens` (now carrying the ui-scale rule) · `lint:jsx` 45 files · contrast 66 AA + 5 · check:version 0.47.0/60 — all green.
- **Ignored files (all regenerable, none are deliverables):** `node_modules/` (the frozen-lockfile installs), `packages/app/android/` (the CNG prebuild output from the §8 manifest verification — regenerable via `expo prebuild`, never committed by design), `packages/app/.expo/`, `/tmp/clavis-bundle/verify/` (the verify-compiled output — regenerable).
- **Outside the repo, deliberately — the session's codemods:** three one-shot migration scripts (`ui-scale-sweep.mjs`, `ui-scale-sweep2.mjs`, `ui-scale-repair.mjs`) live in the SESSION WORKSPACE at `/home/z/projects/draft-0af959fe-4567-4595-846b-d68f1a8303ba/scripts/`, NOT in the repo — deliberate: the repo's `scripts/**` is an ARMED path (a push touching it fires the v0.47.0 release lane). Their OUTPUT is fully preserved (522 swept seats, committed + pinned); their DESIGN is recorded in the Phase-3 commit message and PROGRESS. If the environment is recycled, they are lost — they are reproducible tooling, not deliverables, and re-running them against a swept tree is a no-op (idempotent by construction; the pins hold the result).
- **Credentials:** the owner's PAT was used ONLY in the local git remote URL of this clone (never in any tracked file — `git grep` over the tree finds only the repo's own pre-existing safety-sweep REGEX in scripts/m4-safety-sweep.py, a detection pattern, not a token). The owner revokes it when development ends.

## 3. The requirement-by-requirement status (docs/ui-scale/SPEC.md)

| § | Requirement | Status |
|---|---|---|
| §0 | Audit-first — the §0 table re-verified at file:line before any change | **DONE** (drift: line numbers only — the M1 round landed between the spec's writing and this session; every finding held; recorded in PROGRESS Phase 0) |
| §2 | The three presets (the §2 table), the every-preset rules (touch ≥ 48, text ≥ 13, radii never scale), Small > v0.46.4 | **DONE + pinned** (the table verbatim pin, the floors pin, the Small-exceeds pin, the side-by-side shot) |
| §3 | The setting in Settings → Appearance, the segmented control with the Theme switch's a11y, instant apply, SecureStore, "Start from scratch" leaves it alone | **DONE + pinned** (the control renders + measures in the harness; the radiogroup/radio/selected seats pinned; the SecureStore round-trip + parse-defend + never-crash pinned; the reset-path posture pinned) |
| §4 | tokens.scales, the per-scale config classes (all literals), the provider + sc(), the sweep, lint:tokens rule | **DONE** (Large ≡ today three ways: the compiled bundle byte-equal, the suite green, MD5-identical shots; the safelist is the compile guarantee, proven in the real Android bundle; 522 seats swept; the lint rule live and it caught 3 real seats) |
| §5 (Fix B) | The back chevron on every detail page — find the truth on the compiled bundle, mirror RTL, keep the 48dp box + label | **DONE** (root cause found: the RTL branch's style ARRAY defeated the cssInterop bridge — probed against the installed library; the fix heals every RTL chevron; the phone's render is the owner's walk, honestly recorded) |
| §6 (Fix C) | The toolbar — searchMax cap, the pair anchored, measured at 360/393 en+fa | **DONE + measured** (field 208.0, true squares, anchored + mirrored, at every preset; two phantom classes found and made real on the way) |
| §7 (Fix D) | The grips always on, full ink, the blank band dies, the Reorder mode retires, drag untouched, a11y kept | **DONE + pinned** (19 grips at 48×48 in the harness; the drag seams pinned untouched; no prior test had pinned the reorder mode — the coverage gap closed) |
| §8 (Fix E) | The GitHub row in About, Linking, the manifest queries verified, both languages | **DONE + pinned** (the manifest's https `<queries>` entry verified on a local production prebuild — no permission change; the browser open on the phone is the owner's walk) |
| §9 | Strings through both tables, RTL mirrors, a11y on every new control | **DONE** (all new words en+fa; the locales key-tree parity suite green) |
| §10 | The three phases, each gated + shot + committed + pushed | **DONE** (nine commits, all pushed) |
| §11 | Test discipline — re-point pins by name, keep intent, record supersessions; the round's new tests | **DONE** (26 re-aimed BY NAME, every supersession recorded; +34 new pins; 1157/1157) |
| §12 | Done-when checklist | **8 of 9 DONE and verified**; the device-half items (the chevron on the phone, the browser open, the grips' drag feel) are **the owner's device walk — the round's closing event by the house convention**; all seven gates pass |
| §13 | Do not release/tag/version; do not touch scripts/** or .github/**; no dependencies; no vault/encryption/masking changes | **HELD throughout** (verified per-commit) |
| §14 | The spec writer's defaults (Normal default, the §2 first pass, searchMax 208, grips always on, the clavis-mobile URL, the Farsi wording) | **ALL built as written; §2's "tuned in Phase 3" arm: the table stood as-drawn — no seat needed re-tuning after the matrix (432 clean runs) |

**The desktop half of the program: DONE AND RELEASED before this session** — assadigit/Clavis v1.56.0 (Small 90% / Normal 100% = its today / Large 110%, default Normal; DECISIONS §226–§227 in that repo are its record). Nothing desktop remains. (The stale lines in this session's early records implying otherwise were corrected in the finalization commit.)

## 4. What is genuinely remaining

1. **The owner's device walk** (~5 minutes, the round's closing event — the OWNER's event, not agent work): (1) Settings → Appearance → Interface size — flip all three, restart, the choice survives; (2) Farsi + light — the back chevron at the top corner, mirrored; (3) the shorter search field + the anchored squares; (4) the grips on every row, drag still works; (5) About → GitHub opens the browser. Clean → the round CLOSES; anything off → the v0.47.1 patch channel.
2. **The release flight** — on the owner's exact word only ("Release."). Until then nothing moves: no stamp, no tag, no version change.
3. **Conditionally:** the v0.47.1 patch channel if the walk finds anything off.

**No remaining BUILD work.** No dependencies, no blockers, no unpreserved artifacts.

## 5. The continuation decision

**The assigned work of this session (the three phases of docs/ui-scale/SPEC.md) is COMPLETE and verified to the limit of the harness.** The remaining events are the owner's (the walk, then the release order). Per the house convention the release flight — when the owner says the word — is its own session with its own standing ritual; the patch channel likewise exists only if the walk finds issues. M2 (the styled Markdown view) is a SEPARATE queued round with its paste-ready prompt already carried in the HANDOFF M1 entry.

**Verdict: NO further BUILD session is required for this spec.** The next agent session exists only in these owner-triggered forms: (a) the release flight on the owner's exact word, (b) the v0.47.1 patch channel on walk findings. No vague follow-up work exists; none is invented.

## 6. The verdicts

- **Session result:** the ui-scale round BUILT — all three phases, nine commits, pushed, gated 1157/1157, 39 shots, the records written (DECISIONS §187 + CHANGELOG + HANDOFF + PROGRESS).
- **Current session:** COMPLETE.
- **Overall program (the mobile ui-scale round):** COMPLETE in build; ACCEPTANCE pending the owner's device walk (the phone-half checklist items — by design, the house convention's closing event). The desktop half: COMPLETE and RELEASED (v1.56.0).
- **Preservation:** all work on `main` at `2308c86` on `origin/main` at `github.com/assadigit/clavis-mobile` — fetch-verified identical; the tree clean; nothing unpreserved except the deliberately-external one-shot codemods (regenerable tooling, their output fully pinned).

**PRESERVED — SAFE TO CLOSE** (the round's acceptance awaits the owner's walk; that does not affect preservation).
