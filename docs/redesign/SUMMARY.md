# The "Comfortable" redesign — what changed (plain language)

Last updated 2026-12-30, after Phase 7. This is the short, plain-language
summary the SPEC (§6, Phase 7) asks for. The full record is in
`PROGRESS.md` (every session note, every judgment); the pictures are in
`shots/` — the "before" set in `shots/phase-0/`, the "after" sets in
`shots/phase-1/` … `shots/phase-7/`.

## The one-line story

The app used to draw everything about 12% smaller than intended (a units
bug — fixed first), and its screens were dense and small-print. The
redesign keeps every colour and every feature exactly as they were, and
makes everything bigger, calmer and easier to hit with a thumb.

## What changed, area by area

- **The size bug (the foundation, v0.46.5).** Every text label, button and
  row was being shrunk 12.5% by a mis-set scaling constant. It is now set
  correctly and proven inside the built app file, not just on a computer.
- **Rows and lists.** Every list row is now 72 units tall (was 56), with a
  bigger title (17), a comfortable detail line (14) and a rounder card
  shape. The copy button on every row is a 48-square soft-blue button with
  a bigger tick. Nothing about hiding or showing secret values changed.
- **Home.** The search field and the sort/collapse buttons grew (52). The
  tiny "+" in the corner is gone — a big "New" button now floats above the
  bottom bar, with the word on it, and the list leaves room so it never
  covers the last row. Drag handles are hidden by default now; a
  "Reorder" row in the sort sheet turns them on, a "Done" button (or the
  Back gesture) turns them off.
- **The bottom bar.** Taller (72) with bigger icons (24); the active tab
  sits in a rounded blue pill. Same four tabs, same order.
- **Detail pages.** One big "Copy" button (56, full width) at the top;
  Edit and Share share one row beneath it; Delete and Export sit under the
  content. Fields live in rounder cards with a small label above each
  value; the per-field copy and reveal buttons are 48. (This also fixed
  the one device quirk you reported — the Copy icon now sits beside the
  word on every page, not above it.)
- **Editors and sheets.** Inputs are 52 tall, labels are 14, the Save
  button is the big green 56 one — and it stays at the top of the sheet,
  so it never disappears behind the keyboard. The pickers got bigger
  close buttons and tabs; the icon/emoji grid keeps its 8-across density
  (a recorded exception: the cells are slightly under the 48 target at
  360-wide phones, kept because you asked for full rows there).
- **Settings and the rest.** Settings is now grouped into rounded cards
  with a small grey heading per group; rows are 56. Appearance and
  Language are proper segmented switches (like the reference app's), and
  they now also tell screen readers which option is selected. The welcome
  screen, the error screens and the dialogs got the same sizes and
  rounder corners; every dialog has one filled (coloured) button and one
  plain one. There is no lock screen any more (it was removed long ago) —
  nothing needed restyling there.
- **Small print.** Nothing anywhere is smaller than 13 units any more
  (some labels were 12).

## The before/after picture set

Same screens, same fake data, same picture size (393 × 873). Open any pair
side by side:

| Screen | Before | After |
|---|---|---|
| Home | `shots/phase-0/before-home-light.png` | `shots/phase-2/after-home-light.png` |
| Home (dark) | `shots/phase-0/before-home-dark.png` | `shots/phase-2/after-home-dark.png` |
| Recent | `shots/phase-0/before-recent-light.png` | `shots/phase-3/after-recent-light.png` |
| Favorites | `shots/phase-0/before-favorites-light.png` | `shots/phase-3/after-favorites-light.png` |
| Trash | `shots/phase-0/before-trash-light.png` | `shots/phase-3/after-trash-light.png` |
| Item detail | `shots/phase-0/before-detail-light.png` | `shots/phase-4/after-detail-light.png` |
| Group detail | `shots/phase-0/before-groupdetail-light.png` | `shots/phase-4/after-groupdetail-light.png` |
| Document detail | `shots/phase-0/before-docdetail-light.png` | `shots/phase-4/after-docdetail-light.png` |
| Editor | `shots/phase-0/before-editor-light.png` | `shots/phase-5/after-editor-light.png` |
| New-item sheet | `shots/phase-0/before-newitem-light.png` | `shots/phase-5/after-newitem-light.png` |
| Settings | `shots/phase-0/before-settings-light.png` | `shots/phase-6/after-settings-light.png` |
| Shared | `shots/phase-0/before-shared-light.png` | `shots/phase-6/after-shared-light.png` |
| Vault switcher | `shots/phase-0/before-vaults-light.png` | `shots/phase-1/after-360-vaults-light.png` (or phase-2's newsheet set) |
| Bottom bar | `shots/phase-0/before-tabbar-light.png` | `shots/phase-2/after-tabbar-light.png` |

(The "before-device-*" files in `phase-0` emulate the 12.5% shrink your
phone actually showed before the fix.)

## What we could not check without a real phone

- The look of everything on the device: all pictures here come from the
  computer harness, which is close but not the same engine the phone uses.
- The keyboard over the editors: the Save button stays at the top by
  construction, but the real keyboard's behaviour with it should be
  confirmed on the phone. Moving Save to the bottom (as the design notes
  once suggested) is deliberately NOT done until that check happens.
- The drag-and-drop in the new Reorder mode (the code path is untouched,
  only when the handles show changed).
- Right-to-left mirroring: the Farsi captures prove the text fits, but
  the actual mirroring is done by the phone at a deeper level than the
  harness can show.
- The real font (Vazirmatn) at its true metrics, and font sizes at
  Android's 1.3× large-font setting were checked for overlap in the
  harness sweep (one real find fixed: the editor's field name no longer
  overflows its row) — but a phone remains the final word.

## Where the full record lives

- `PROGRESS.md` — every decision, every judgment call, every test pin that
  was re-aimed and why, phase by phase.
- `SPEC.md` — the approved design brief (unchanged).
- `audits/` — the per-phase code inventories the work was checked against
  (the Phase-5 one was completed during the work).
- `shots/` — every picture, fake data only.
