# The illustration commission landed (2026-12-26) — the phone's seat-to-filename mapping, the theme contract, and the verification record

> Agents: read the desktop repo's AGENTS.md first (the shared discipline), and follow it for this whole task.

The artist's delivered pack (the December 2026 brief; the source zip lives in
the DESKTOP repo at `docs/assets/artist/2026-12-26-Clavis-Illustrations.zip`)
is wired into the phone. The runtime assets live at
`packages/app/assets/illustrations/{light,dark}/`. The desktop's own record
(the same commission's other lane) is the desktop repo's
`docs/assets/artist/2026-12-26-illustration-integration.md`.

## The mapping (UI state → filename → seat)

| State | Art file | The seat (phone) | Size |
| --- | --- | --- | --- |
| All — the first-run welcome | `empty-all` **1024 px master** | `LibraryHome.tsx` the `model.firstRun` branch — "Welcome to Clavis" + hint + the two creates (the art above the title) | 160 px |
| All — the tree's plain empty | `empty-all-384` | `TreeList.tsx` ListEmptyComponent (defensive — see the reachability note) | 96 px |
| Recent — the unstarted clock | `empty-recent-384` | `RecentView.tsx` ListEmptyComponent | 96 px |
| Favorites — the unlit star | `empty-favorites-384` | `FavoritesView.tsx` ListEmptyComponent | 96 px |
| Shared — the two keys apart | `empty-shared-384` | NO seat today — the phone's Shared view is the duplicates-merge tool whose clean state keeps its check icon (the brief's recorded boundary); the art ships in the map for the future shared-entries list | — |
| Folder — the waiting folder | `empty-folder-384` | NO reachable phone seat today — the tree never drills into a lone folder (folders are rows); the art ships for the desktop's branch + any future drill view | — |
| Trash — the resting bin | `empty-trash-384` | `TrashView.tsx` ListEmptyComponent | 96 px |
| Search — the honest magnifier | `empty-search-384` | `LibraryHome.tsx` the queried flat list's no-results + `QuickSheet.tsx` not-found | 96 px / 72 px |
| All — the quick sheet's nothing-yet | `empty-all-384` | `QuickSheet.tsx` nothing-yet (the sheet-constrained seat — the 384 render at 72 px, per the brief) | 72 px |

Every seat keeps its words, layout and spacing exactly (the brief's rule: the
art sits above the hint text and changes nothing about it). The phone had NO
empty-state art before this round (text-only) — this is the first art.

## The theme contract

- **Selection by the app's theme STATE**: `useColorScheme()` — the same
  source every `dark:` class in the app rides (NativeWind's Appearance
  override, App.tsx's setColorScheme). Never a surface-color sniff; a live
  system-theme flip swaps the art. The web harness's `?theme=dark` rides the
  same seam (harness/src/theme-media.ts).
- **No treatments**: `resizeMode: "contain"` (RN's default is cover — set
  explicitly), transparent background, original aspect ratio, no tint, no
  filter, no opacity, no blend.
- **Decorative a11y** (the brief's contract + the LogoMark's own house
  pattern): `accessibilityElementsHidden` + `importantForAccessibility=
  "no-hide-descendants"` — the hint line next to every seat carries the words.
- **Sizes**: the 384 px renders everywhere (72-96 CSS px seats; 3x phones ask
  at most 288 device px), plus the vault's 1024 px master pair for the ONE
  large seat (the 160 px welcome hero — 3x screens ask 480 device px, past
  the 384 ceiling; the brief's "large/high-DPI context").

## What was verified (2026-12-26, this session)

- **In situ, both themes, at the rendered size** (the dev harness — the REAL
  components over the REAL core, `?empty=1` for the clean-slate vault): 14
  captures — the welcome hero, the library search no-results, the Recent /
  Favorites / Trash tab empties (three new harness stages:
  `recentview|favoritesview|trashview`), and the quick sheet's nothing-yet +
  not-found, light + dark (`docs/assets/2026-12-26-ill-1-*` …
  `2026-12-26-ill-7-*`). VLM verdict on every capture: illustration visible,
  edges and blue details intact, art above the text, no breakage, crop or
  overlap.
- **The variant the app actually loads**: DOM-checked in the harness — light
  pages load `light/empty-*-384.png`, dark pages `dark/empty-*-384.png`
  (the theme seam verified both directions).
- **The multi-hue gate** (the owner's ask, run on the pack as a whole): the
  desktop lane's 42-cell compositing gate covers the same PNG files — every
  state over four dark hues + two light surfaces, objective metrics + VLM.
  The honest artist-level finding rides the desktop's record: on saturated
  blue-gray the folder/trash/search dark bodies soften (accents survive);
  the phone's real surfaces (canvas #121A27, panels #202733) all pass.
- **Gates on the final tree**: typecheck ×4, vitest 798/798 (the UI carries
  no vitest pins by the house rule — §84: the suite is node-pure), ESLint,
  token lint, AA contrast 34/34.
- **Reachability (honest)**: the TreeList plain-empty is defensive on the
  phone (`firstRun` covers every empty vault — rows=0 implies firstRun), the
  same way the desktop's folder branch is; both keep their art for the day
  the branch fires. The human device smoke test is the owner's.
