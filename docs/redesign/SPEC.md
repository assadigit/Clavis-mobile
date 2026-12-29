# Clavis Mobile redesign spec: "Comfortable"

Owner-approved direction, 2026-12-29. Baseline: v0.46.4 (main at 6a61531).
Progress lives in `PROGRESS.md` next to this file.

## 1. Goal
Make the app bigger, calmer, more polished and easier to use with one thumb.

Owner's decisions:
- Restyle **and** improve layouts. No new navigation model, no features removed.
- Keep the Clavis colours in both light and dark. No palette change.
- Comfortable density: about 7 rows visible on Home on a 393 x 873 dp phone.

References (in `reference/`):
- `inspiration-dark.jpg`: another app. Borrow its **shape language only**: large full-width
  primary button, large rounded cards, generous padding, segmented control, pill behind the
  active tab. Do not copy its colours, content or features.
- `current-home-light.jpg`: the owner's phone. It still shows the Shared tab, so it is older
  than v0.46.4. The v0.46.4 code is the truth for behaviour and tabs.

## 2. Root cause to fix first
`packages/app/metro.config.js` calls `withNativeWind` without `inlineRem`. NativeWind 4.2.7
defaults it to **14**, so on the phone every rem class is 12.5% smaller than intended:

| Class | Intended (dp) | On phone now (dp) |
|---|---|---|
| text-xs | 12 | 10.5 |
| text-base | 16 | 14 |
| min-h-11 (touch target) | 44 | 38.5 |
| min-h-14 (row) | 56 | 49 |

The last two break the SPEC's 44 dp touch floor (D28). The owner's screenshot matches the
"now" column. The web harness uses a 16 px rem, so its captures and measurements have not
matched the device.

Fix: `withNativeWind(config, { input: "./global.css", inlineRem: 16 })`.
Verify in the compiled native style output (not only the web harness) that `text-base` is 16.
`react-native-css-interop` also has a runtime rem (default 14): check whether any runtime-resolved
class still uses it, and set it to match if so. Then check every screen at 360 dp width, in Farsi
too, especially the rich editor toolbar and icon picker grids.

## 3. Design values (all dp, after the rem fix)
Add these to `packages/tokens/src/tokens.ts` and expose them as named Tailwind classes in
`tailwind.config.ts`. No size literals in app code (`lint:tokens` stays green).

### Type (Vazirmatn; line height about 1.4)
| Role | Size / weight |
|---|---|
| Screen title | 24 / 600 |
| Section or card title | 20 / 600 |
| Row title | 17 / 500 |
| Body, inputs, buttons | 16 / 400 (buttons 600) |
| Row details, hints | 14 / 400 |
| Tab label | 13 / 500 |

Nothing below 13. Never disable Android font scaling. Use min-heights, never fixed heights on
anything holding text.

### Sizes
| Element | Value |
|---|---|
| Screen side padding | 16 |
| Card padding | 16 |
| Gap between rows / between sections | 8 / 16 |
| Row min height | 72 |
| Icon tile | 44, glyph 22 |
| Row copy button | 48 x 48 |
| Any touch target | at least 48 |
| Search field and toolbar buttons | 52 |
| Primary button | 56, full width |
| Secondary button | 52 |
| Card radius / control radius / sheet top radius | 16 / 14 / 24 |
| Bottom bar | 72, icon 24 inside a 64 x 32 pill |

### Colour
Use existing tokens only. Primary actions: brand fill with `onBrand` text. Save: the existing
success fill `#00873C` with white text. Flat and bordered: no new shadows or gradients.
`check:contrast` must pass in both themes; add rows for any new text/background pair.

## 4. Screens

### 4.1 Home
- Vault switcher title at screen-title size, with a 48 touch height.
- Toolbar row: search (fills the space), sort, collapse-all, all 52.
- Replace the small "+" in the toolbar with an extended "New" button (icon + label, 56 high),
  floating above the bottom bar at the end side (mirrors in RTL). The list gets bottom padding
  so the last row is never covered. It opens the same sheet with the same options.
- Folder rows: 72, 44 tile, title + count with a 2 to 4 gap, chevron in a fixed 48 slot.
- Child rows: indented 16 per level.
- Drag handles are hidden by default. The sort sheet gets a "Reorder" row (en + fa). It switches
  to reorder mode: handles appear, copy buttons hide, a "Done" button replaces the "New" button.
  Android Back also leaves the mode. Drag behaviour and the sort-override confirmation are
  unchanged. Screen readers must still be able to reach the mode.

### 4.2 Item rows (Home, Recent, Favorites, search)
- Title 17; one details line at 14.
- On Home, under its own folder: drop the folder name and the character count; keep the line
  count and the value preview. Recent, Favorites and search keep the folder name.
- **Visibility and masking rules for values do not change at all.**
- Copy button: 48, soft brand fill, 22 glyph; the check mark uses the success colour.

### 4.3 Bottom bar
Home, Recent, Favorites, Settings (same order). Active tab: solid brand pill behind the icon,
`onBrand` icon, brand-coloured label (`brandNight` in dark). Respect the bottom safe area.

### 4.4 Item, group and document detail
- 48 back button; title 20.
- Keep the owner's action order: Copy, Edit, Share above the content; Delete and Export under it.
- Copy is the one primary button (56, full width). Edit and Share share one row (52). If Share
  is not available, Edit takes the full row.
- Fields in 16-radius cards with a 14 label above a 16 value; per-field copy and reveal are 48.

### 4.5 Editors and sheets (new/edit item, document, login, import, pickers)
- 24 top radius, 20 title, inputs at least 52, 14 labels, 16 between fields.
- Save is a full-width 56 success button. It must stay reachable with the keyboard open.
- Keep the existing top-alignment behaviour and unsaved-change guards.
- Menu rows 56.

### 4.6 Settings, Trash, Shared
- Group related settings into 16-radius cards with a 14 muted heading. Rows 56.
- Mutually exclusive choices of 2 or 3 (such as Appearance) use a segmented control like the
  reference's Password / Passphrase switch. Longer lists stay as rows.

### 4.7 Welcome, lock, error screens, dialogs, toasts, empty states
Apply the same type, sizes and radii. One primary button per screen. Empty states: one icon or
illustration, one sentence, one button.

## 5. Must not change
- Vault format, encryption, key handling (`packages/core`), and the four invariants in
  `docs/SPEC.md` (D3, D6, D7, D12).
- Clipboard behaviour, masking/visibility rules, no network permission.
- No new dependencies. No colour changes. Farsi/RTL, both themes and reduced motion keep working.
- No version stamp, tag or release without the owner saying so. Do not touch `scripts/**` or
  `.github/workflows/**` (pushing them can start a release).

## 6. Phases (each one ends committed, pushed and recorded)
| # | Work | Done when |
|---|---|---|
| 0 | Run all gates; capture "before" screens with the harness in both themes | Results noted in PROGRESS.md |
| 1 | Rem fix, new tokens and classes, shared button/card/row styles | Compiled `text-base` = 16; no touch target under 48; nothing clipped at 360 |
| 2 | Home, rows, reorder mode, "New" button, bottom bar | About 7 rows visible at 393 x 873; section 4.1 to 4.3 met |
| 3 | Recent, Favorites, search, Trash | Same row style everywhere |
| 4 | Detail screens | 4.4 met for item, group, document |
| 5 | Editors and sheets | 4.5 met with keyboard open |
| 6 | Settings, Shared, welcome, lock, errors, dialogs, toasts, empty states | 4.6 and 4.7 met |
| 7 | Full sweep: both themes, en + fa, 360 and 393 wide, font scale 1.3 | Before/after set + short plain-language summary in this folder |

## 7. Checks for every phase
- Gates: `typecheck`, `test:core`, `lint`, `lint:tokens`, `lint:jsx`, `check:contrast`,
  `check:version`.
- Many tests pin exact class names. When the spec changes one, re-aim the pin **by name**,
  keep its intent, and record it. Never delete or weaken a test just to pass.
- Screenshots go in `docs/redesign/shots/phase-N/`, made with fake data only.
- Say plainly what was not verified on a real device.

## 8. Defaults chosen by the spec writer (owner may override)
Floating "New" button; reorder mode for drag handles; shorter row details; 72 row height.
