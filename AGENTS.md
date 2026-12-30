# AGENTS.md — Clavis Mobile

*Created 2026-12-30 by the owner's instruction, as the routing entry point for AI coding
agents in this repository. This file routes you; it adds nothing except pointers. The
desktop repo's `AGENTS.md` (`assadigit/Clavis`) remains the shared discipline for repo
mechanics; this repo's `docs/SPEC.md` §0 wins for product intent.*

## Read this first

1. **The standing prompt at the top of `HANDOFF.md`** — the current session order
   (pull main; read the redesign SPEC + PROGRESS + audits + latest HANDOFF entries;
   re-verify every fact you rely on against the live code at file:line).
2. **`docs/SPEC.md` §0** — the fixed rules (the four invariants D3/D6/D7/D12, tokens
   only, audit-first, decide-don't-ask-and-log).
3. `DECISIONS.md` tail, `BUILD_LOG.md`, `CHANGELOG.md` top as relevant.

## House rules that stay in force

- Commit **directly on `main`** for product work (no branches, no draft commits),
  staging files by name; run the seven gates after each phase; never delete or weaken
  a test (re-aim pins BY NAME); tokens only for visual values.
- **Release-safety:** an armed release workflow fires on pushes touching `scripts/**`
  or `.github/workflows/release-*.yml`. Never touch those paths without the owner's
  order. Releases happen only on the owner's exact word "Release." — never change the
  version stamp on your own.
- Every session ends with an updated `HANDOFF.md` carrying a paste-ready
  next-session prompt.
- Parity: the desktop repo at its pinned tag is the read-only baseline; the vault is
  byte-exact `clavis-data.json`; never print or commit passwords, tokens or signing
  keys (`keys/` holds the release keystore — never lose it).

## Multi-agent workflow kit (owner-authorized)

Two owner-authorized folders were installed 2026-12-30 — do not remove, relocate, or tidy
them away:

- **`.agent-workflow/`** — the Multi-Agent Git Workflow Kit: `README.md` (start
  there), `QUICK_REFERENCE_FLASHCARD.md`, `prompts/` (seven protocol prompts) and
  `templates/` (session tracker, agent handoff report).
- **`coordination/`** — `trackers/` (one tracker per development programme),
  `reports/` (finalization / handoff / integration / tidy-up reports), `templates/`.

What every session does with it: after the reading order above, read
`.agent-workflow/README.md`; follow
`.agent-workflow/prompts/PARALLEL_AGENT_PROTOCOL.md` throughout (one agent = one
assignment = one isolated writable workspace = one dedicated branch; separate browser
sessions are NOT separate workspaces; never assume the sandbox persists); follow
`.agent-workflow/prompts/SESSION_FINALIZATION_PROTOCOL.md` before ending any session —
it wraps the HANDOFF/DECISIONS/BUILD_LOG/CHANGELOG close-out (which stays in force)
with the full pre-close inspection (staged/unstaged/untracked changes, relevant
ignored files, local commits, stashes, worktrees, subagent outputs, deliverables
outside the repository) and requires commit + push + remote verification with full
SHAs in the report. Use `SESSION_CONTINUATION_PROMPT.md` only when concrete
unfinished work remains; `INTEGRATION_PROMPT.md` when combining completed work;
`REPOSITORY_TIDY_UP_PROMPT.md` for maintenance; `PROMPT_LIBRARY_MAINTENANCE.md` to
improve the kit.

**Precedence:** where this file or the kit conflicts with `docs/SPEC.md`, the
HANDOFF standing prompt, or the desktop repo's AGENTS.md (repo mechanics), those win;
the kit governs coordination and preservation only.
