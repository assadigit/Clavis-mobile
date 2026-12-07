# Spec — per-item visibility (masked / partial / full reveal in-app) — BOTH platforms

> Agents: read AGENTS.md in the repo root first, and follow it for this whole task.

Status: **DECIDED — the owner answered (§116, all as recommended);
every open decision below is collapsed to its confirmed option.** The
implementation opens per §116.7: the desktop repo first (its v1.17.0
learns `visibility` + `fields` + the §88 `icon`), then the mobile port +
UI here (v0.14.0 / versionCode 15). Roadmap Phase 2.5 (§111.6); audit:
`docs/audits/2026-12-03-phase-2.5-vault-models.md`. Sibling spec:
`custom-fields.md` (same release window, same envelope questions).

## Goal

Each item carries the owner's choice of how visible its value is **inside
the app**: masked (today's default for secrets), **partial** (the last-4
hint always), or **full** (the value shown in the open) — because "not all
data are sensitive". The choice is per item, on both platforms, and the
same vault file round-trips.

## What the owner asked (verbatim intent, §111.6)

- "Not all things must be default secreted-out, it must have a checkbox
  which user can opt to show only part of it in app or full. not all data
  are sensitive (do the same for clavis desktop)."

## Scope (when answers land)

- A per-item visibility preference (`masked | partial | full`, names TBD at
  implementation; the owner said "checkbox" — a three-way control is the
  honest shape, confirmed in Q3/Q4).
- Where the preference lives (vault vs app-local — the core question, Q3).
- The surfaces it drives: list rows, detail previews, the Quick sheet /
  popup rows, and the mobile group-detail member rows.
- The envelope's computation of the hint (or the full value) per level.
- The editor's control on both platforms.

## Out of scope

- Copy behavior, clipboard privacy, the isSecret flag's copy semantics —
  visibility is a **display** preference; `isSecret` keeps driving the
  clipboard-privacy verdict (a full-visible item still gets the sensitive-
  clipboard treatment if it is a secret — decoupled on purpose).
- Per-field visibility (sibling spec; revisit only if the owner asks).
- Group documents (they have their own hint story, docChars/docLines).

## Current state (from the audit)

- Display rule today: `isSecret ? masked last-4 hint (only when the global
  `showLast4` is on AND value ≥ 12 UTF-16 units) : nothing` — desktop
  derive.ts:221 + its popup rows; mobile libraryModel/LibraryHome/
  EntryDetail/QuickSheet mirror it. Non-secrets show **nothing** today,
  not even a hint (no lying dots).
- The hint is computed in the SERVICE (last4PerRule), gated by the one
  global setting `settings.showLast4`; the state envelope carries only the
  result. A "full" level would carry the value itself — a new envelope
  decision (below).
- Editors: desktop masks + eye-reveal (resets); mobile shows plaintext
  always (owner-ratified §96, deviation 5.4-D1). Per-item visibility does
  not change the editor story (the owner already decided editors show
  values; the quick-editor on desktop keeps its masked create mode).
- The vault's settings block already carries display-affecting state
  (`showLast4`) — a vault-stored per-item preference would be the first
  PER-ENTRY display state (the pinned boolean is the structural precedent
  for per-entry presentation flags).

## Decision 1 — where the preference lives (DECIDED — owner Q3 = A, §116)

**Vault-stored, per item** — e.g. `visibility?: "partial" | "full"`
(omitempty; absent = today's behavior = masked-with-showLast4 rules).
Syncs with the vault file: set once, both platforms honor it; the schema
work rides the same additive pattern and the same lockstep release window
as custom fields (§116.1–2). Considered and not chosen: app-local (no
sync — an item can be full on the phone, masked on the desktop — plus a
brand-new desktop-side persistence surface; even the desktop's window
bounds live in the vault's settings block today) and global-default +
per-item-override (most flexible, more UI than the owner asked for;
revisit later if wanted).

## Decision 2 — the levels and the global setting's role (DECIDED — owner Q4 = A, §116)

**Three levels: masked / partial / full; `showLast4` stays the global
master gate for the partial hint** — off = no hints anywhere (the existing
privacy switch keeps its meaning); on + item `partial` = the hint; item
`full` = the value itself (per decision 3's envelope exception). One new
concept, the per-item level; the global keeps its job. Considered and not
chosen: demoting/renaming `showLast4` (cleaner matrix, more churn than the
ask — a settings migration question the owner did not raise) and
two-levels-only (the owner's own words put "show only part of it" IN the
ask).

## Decision 3 — the envelope's treatment of `full` (DECIDED — owner Q5 = A, §116)

**The envelope carries the value for `full` items only** — a deliberate,
per-item, owner-chosen exception to D12's letter, spelled into SPEC §0.9.4
as an amendment: "values never cross in state, except items the owner
marked full-visibility." The invariant stays testable (state values are
`""` OR the item is visibility-full). Considered and not chosen:
editor+detail-only "full" (weaker than the owner's words — "show… full"
in the app, not just in the editor; on mobile, where the editor already
shows everything per §96, it would mean almost nothing changes) and
per-row on-demand fetch on desktop (two different mechanisms for one
feature — rejected as two implementations of one rule).

## Decisions settled in this spec (mine to make, cheap/reversible)

- The default for every existing and new item is **masked** (today's
  behavior) — no migration of behavior, only an optional new preference.
  Nothing changes for any item until the owner flips it.
- The visibility levels never change WHAT is copied, only what is shown.
- Group members' rows (mobile group detail; desktop member lists) honor
  the item's level exactly like list rows.
- The Quick sheet / popup rows honor it too ("in app" means every in-app
  surface; the desktop popup is an in-app surface; the OS clipboard is
  not in-app and stays governed by isSecret).
- Mobile §96 stays: the mobile editor shows values plaintext regardless of
  the level; the desktop editor keeps its masked+reveal default for
  secrets unless the level says partial/full (the level relaxes the
  editor's masking on desktop, matching the mobile behavior — one rule).

## Interaction with custom fields (sibling spec — settled by §116.5)

Custom fields land in the same window; the visibility level applies to
the **item's value** only. Custom field values follow the custom-fields
spec's own envelope decision (secret-class: redacted, fetched on demand
in the editor). The +1 — visibility also governing field values — was not
invoked.

## Step-by-step plan (post-answers; both platforms, desktop repo first per the sequencing answer)

1. **Desktop repo (its own session):** model/normalize (learn
   `visibility` + `icon` in the same release) → `last4PerRule` grows the
   level switch (or the envelope exception per decision 3) → editor
   control → rows/popup/detail consumers → tests.
2. **Mobile core:** the 1:1 port (model, normalize, service envelope) +
   the parity fixtures grow a visibility case.
3. **Mobile app UI:** the editor's three-way control (strings first), the
   row/detail/sheet consumers, the group-detail member rows.
4. Six gates green; the envelope invariant test extended to the chosen
   decision-3 rule.
5. Both changelogs note the paired releases (same as custom fields).

## Done-criteria checklist (to check one by one when built)

- [x] Owner's answers to Q3–Q5 recorded in DECISIONS (§116); the decision
      sections collapse to one option each.
- [ ] Desktop implementation session completed under the desktop
      AGENTS.md.
- [ ] Vault round-trips with visibility preferences intact; untouched
      vaults byte-identical.
- [ ] The envelope invariant per decision 3 holds, tested (the state
      snapshot contains a value ONLY under the rules chosen).
- [ ] Every in-app surface honors the level on both platforms (rows,
      detail, popup/Quick sheet, member rows).
- [ ] Copy behavior unchanged (the level never leaks into copy semantics).
- [ ] The mobile editor story stays coherent (§96 unchanged or the
      one-rule relaxation on desktop).
- [ ] Six gates green; the §8.2 strings table grows its rows.
- [ ] HANDOFF/CHANGELOG/DECISIONS updated; pushed (D48).
