# UI-scale round PROGRESS — the interface scale (Small/Normal/Large) + the four fixes

Spec: `docs/ui-scale/SPEC.md` (the owner's `clavis-ui-scale-spec.md`, saved verbatim).
Baseline: v0.47.0 (main at `0088826`), the M1 import round flown. This file is
the round's live record — every phase note, audit find, re-aimed pin and
measurement lands here.

## Phase 0 — the audit (before any change)

The spec's §0 table re-verified at file:line on the live tree (main at
`0088826`, 2026-12-31). The house rule: audit-first.

| # | The spec's row (spec line refs) | The live tree says | Drift |
|---|---|---|---|
| A | One size only — the single Comfortable set | `packages/tokens/src/tokens.ts` — `typography` roles (title 24 / section 20 / row 17 / body 16 / detail 14 / tab 13, lines ~383-387) + `layout` (touch 48 / row 72 / tile 44 / glyph 22 / toolbar 52 / primary 56 / menu 56 / bottomBar 72, lines ~406-425). No scale exists | none |
| B | The back chevron renders in code yet the owner's v0.46.7 photo shows none | `EntryDetail.tsx` — the `DetailShell` back Pressable (48dp `min-h-touch min-w-touch` box) with `IcChevronLeft` `h-6 w-6` brand ink + the unusual `strokeWidth={2.5}` prop, now at lines 169-181 | +3 lines only (the M1 round landed between the spec's writing and now) — no substantive drift |
| C | The search field stretches to the row's end; sort + collapse fixed squares after it | `LibraryHome.tsx:747` — `<View className="relative min-h-toolbar flex-1">` (flex-1, uncapped); the sort + collapse controls `h-toolbar w-toolbar` (the toolbar token = 52dp) follow it in the row | +5 lines — no substantive drift |
| D | The reserved blank band + the gated grip | `TreeList.tsx:481` — the blank `<View className="w-touch" />` on non-expandable rows; `DragGrip` (line 219) returns `null` when disabled (line 296), drawn only under `reorderMode`; when drawn it is `IcGripVertical` `h-glyph w-glyph` in `text-ink-muted` (the whisper) | +2 lines — no substantive drift |
| E | About = counts + version, no link | `SettingsScreen.tsx:710` — the About card: entries/groups/folders counts + `appName APP_VERSION`, nothing links out | exact |

**Drift verdict: line-number drift only** (the M1 folder-import round, commits
75feb67→0088826, landed between the spec's writing and this session). Every
§0 finding holds on the live tree; the audit table is accurate.

The seven gates on the clean tree before any change: **typecheck ×4 · vitest
1123/1123 (77 files) · ESLint · lint:tokens clean · lint:jsx 45 files ·
contrast 66 AA + 5 · check:version v0.47.0/60** — all green.

## Phase 1 — the four fixes (one commit each)

Status: **not started**.

- [ ] Fix B (§5) — the back chevron on every detail page (find the truth on
      the compiled bundle; mirror RTL; the §180 ask-1 fallback)
- [ ] Fix C (§6) — the toolbar: `searchMax` 208, the sort/collapse anchored
- [ ] Fix D (§7) — the grips always on, the Reorder mode retires
- [ ] Fix E (§8) — the GitHub row in About (the `<queries>` manifest check)
- [ ] Gates ×7 · shots into `docs/ui-scale/shots/phase-1/` · this note · commit · push

## Phase 2 — the scale foundation

Status: **not started**.

- [ ] `tokens.scales` (three full records) · per-scale classes in the config
- [ ] `core/uiScale.ts` (SecureStore, parse-defended, default "normal")
- [ ] `sc()` + the provider (app root + every Modal root)
- [ ] The Settings → Appearance "Interface size" segmented control (a11y =
      the Theme switch's shape)
- [ ] Large ≡ today proven (compiled bundle + full suite, zero visual change)
- [ ] Gates ×7 · shots · note · commit · push

## Phase 3 — the sweep + the matrix

Status: **not started**.

- [ ] Every sized named-class seat through `sc()`
- [ ] The full matrix {360, 393} × {font 1, 1.3} × {en, fa} × {light, dark} ×
      {small, normal, large} — zero clipping
- [ ] The floor pins (no text under 13, no touch under 48, per preset)
- [ ] The Small-exceeds-v0.46.4 pin + the side-by-side shot
- [ ] `lint:tokens` rule: sized seats ride `sc()`
- [ ] Gates ×7 · shots · the PROGRESS close · commit · push

## Session notes

- 2026-12-31 (session 1): repo cloned, the §0 audit re-verified (the table
  above), the spec saved to `docs/ui-scale/SPEC.md`, this PROGRESS opened.
  The seven gates green on the untouched tree.
