# The empty-state upgrade round on the phone (2026-12-26, later the same day) — the enlargement + the two replacement artworks

> Read the desktop's AGENTS.md (the shared discipline) first, and follow it for this whole task.

The owner's follow-up pack (`2026-12-26-Empty-State-and-Icon-Updates.zip`, kept
verbatim here — the same bytes the desktop's repo carries) rides on the same
day's commission: **(1)** every empty-state illustration must sit 2.5–3×
larger (the `ggg.png` complaint); **(2)** the right detail panel's
no-selection state gains its own artwork (`hhh.png`) — **desktop-only** (the
phone has no detail column; no "Nothing selected" state exists in the
single-column layout — the recorded boundary); **(3)** the artist's three
replacement artworks wire in per the pack's README/AGENT_PROMPT. The phone's
lane is this note's record; the desktop's twin is its repo's
`2026-12-26-empty-upgrade-integration.md`.

## The mapping (this round, the phone)

| What | File(s) served | The seat | Size |
| --- | --- | --- | --- |
| The corrected vault (the malformed lock/key rendering fixed) | `empty-all-1024` light/dark | the firstRun welcome hero (`LibraryHome`) | 160 → **440 px, viewport-capped** (width − 32) |
| The premium glass keys | `empty-shared-1024` light/dark | the shared art (the phone's future shared-list seat — not yet displayed; the Shared view keeps its check icon per §159's boundary) | bundled at the 1024 master |
| Recent / Favorites / Trash / the searched no-results (unchanged art) | `empty-<name>-1024` light/dark | their §159 seats | 96 → **264 px** (2.75×) |
| The quick sheet's nothing-yet + not-found (unchanged art) | `empty-all-1024` / `empty-search-1024` | the QuickSheet's two constrained states | 72 → **198 px** (2.75×) |

**The 2.75× step** sits mid-range of the owner's 2.5–3× directive. The hero
caps at the viewport: a square hero cannot be wider than the screen, so it
lands at `width − 32` on narrow phones (358 px on a 390 pt screen) — the
honest physical ceiling, recorded in §161.

## The asset switch (§159's "future large seat" clause, now fired)

The enlarged seats at 2–3× DPI ask 528–792 device px of the art — past the
384 px renders' ceiling — so the set switches to the **1024 px masters**
(`empty-<name>-1024.png`): the five unchanged states copy their masters in
from the commission's archived zip (the desktop's repo), the vault and the
two-keys seats serve the **replacement artworks**, and the retired 384 px
renders delete (14 files). Theme selection (useColorScheme), treatments,
a11y and every seat's words/layout stay the §159 contract.

## What was verified (2026-12-26, this session)

- **In situ, both themes, at a 390×844 phone viewport** (the dev harness,
  real components, FAKE data): 12 captures — the welcome hero, the three tab
  empties, the quick sheet's two states, light + dark
  (`docs/assets/2026-12-26-eu-m-*`). VLM verdict on every capture: the hero
  reads ~half the screen; every seat large and prominent; no clipping,
  overflow, or square plate; blue glass details intact.
- **The artwork's identification + the multi-hue gate** live in the
  desktop's record (the same PNG bytes serve both apps — sha256-verified
  against the pack's manifest before either repo wired them).
- **DOM-level**: both variants load through useColorScheme's pick (the
  theme seam — the §159 checks still hold; the harness's light pages load
  light/, dark pages dark/).
- Gates on the final tree: typecheck ×4, vitest **798/798**, ESLint, token
  lint, AA 34/34, the D52 guard (0.43.0 / 49).
