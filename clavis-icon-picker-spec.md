# Clavis Mobile: icon and emoji picker spec

Repo: `assadigit/Clavis-mobile` · Written against v0.46.6 (main at `9ba629b`)

## 1. Problem

The picker replaces the editor's body instead of sitting in its own container.

- The form has 16dp side padding; the picker levels have none, so controls touch the screen edges.
- "Remove icon", the search box and the category chips touch each other.
- The Emoji/Icon switcher and the Back row swap order between the two views.
- The group's Cancel and Save stay visible while only an icon is being chosen.
- The emoji grid runs under the Android navigation bar.
- Grid cells use `flex-1`, so a short last row stretches out of line with the rows above.

Files: `packages/app/src/ui/EmojiPicker.tsx`, `IconPickerLevel.tsx`, `EditorSheet.tsx`, `LoginSheet.tsx`.

## 2. Decisions (owner approved)

- Container: a bottom sheet.
- Sets: the built-in emoji, lucide icons and brand marks only. No image upload, no custom entry.
- Extras: emoji search, a Recently used row, suggestions from the name.
- One tap applies the choice and closes the sheet.

## 3. The sheet

Build one component, `IconPickerSheet`, that replaces both picker levels.

**Where it lives.** An absolute overlay inside the editor's existing Modal, drawn on top of the form. Do not nest a second Modal. The form stays mounted, so typed text and scroll position survive. `ActionCard.tsx` is the visual reference (scrim, `rounded-t-sheet`, tokens).

**Size.** Fixed at 75% of the window height, so it does not jump when switching tabs or searching. While the keyboard is open it grows to fill the space between the top safe area and the keyboard. Bottom padding includes the bottom safe-area inset.

**Layout, top to bottom.** 16dp side padding everywhere, 12dp between blocks.

```
┌──────────────────────────────────────┐
│ Choose icon              Remove   ✕  │  header
│ [     Icons     |     Emoji       ]  │  one segmented control
│ [ 🔍 Search icons…                ]  │  search, both tabs
│ Suggested   ▢ ▢ ▢ ▢ ▢ ▢ ▢            │  from the name
│ Recent      ▢ ▢ ▢ ▢ ▢ ▢ ▢            │  last used
│ (Food & drink) (Tech) (Work) …       │  category chips
│ ▢ ▢ ▢ ▢ ▢ ▢ ▢                       │  grid, scrolls
│ ▢ ▢ ▢ ▢ ▢ ▢ ▢                       │
└──────────────────────────────────────┘
```

- **Header, search and tabs stay fixed.** Suggested, Recent and the chips scroll away with the grid (use the list header), and the chips may stick.
- **Remove** is a plain text button, shown only when a mark is set. It clears both `icon` and `iconName`. It replaces the large "Remove icon" / "No icon" rows.
- **Grid:** 7 columns, every cell the same fixed width (list width ÷ 7), at least 44dp by 44dp. Short rows align to the start.
- **Selected mark:** `brandSoft` fill plus a brand border, so it does not rely on colour alone.
- **Chips:** 16dp side padding on the scroll content, at least 44dp touch height, the row scrolls sideways.
- **Opening tab:** Icons if `iconName` is set, Emoji if only `icon` is set, Icons if neither. Switching tabs clears the search.

**Closing.** Scrim tap, ✕ and Android Back close the sheet only, with no change. Android Back must be handled first: today `onRequestClose` in `LoginSheet` closes the whole editor, and in `EditorSheet` runs `requestClose`. With the sheet open, neither may happen.

## 4. Where it is used

| Caller | Tabs | Recent shows |
|---|---|---|
| Item and group editor avatar | Icons, Emoji | both kinds |
| Login editor avatar | Icons, Emoji | both kinds |
| Custom field icon | Emoji only, no segmented control | emoji only |

Keep the one-mark rule: picking an emoji clears `iconName`, picking an icon clears `icon`. The vault format does not change. Folders still have no picker.

Add a small pencil badge to the avatar tile in the editor header so it reads as tappable. No badge on folders.

## 5. Search

- **Emoji:** match the dataset `name`, across all categories. Case does not matter; every typed word must match.
- **Icons:** keep the current behaviour (lucide names plus brand labels and aliases).
- While searching, hide Suggested, Recent and the chips.
- Empty result: "No match for “{query}”" and a "Clear search" button.
- Farsi: dataset names are English. Add the small Farsi alias table from section 7 to search too.

## 6. Recently used

- Store the last 7 picks, newest first, no duplicates.
- Store it like `core/sortPref.ts` does (SecureStore, parse-defended, never crashes), in a new `core/recentMarks.ts`. Never in the vault.
- Values: the emoji itself, the lucide name, or `brand:<slug>`. Drop unknown values when loading.
- Hide the row when empty. Check the settings reset path and clear this key there if it clears the other preference keys.

## 7. Suggestions from the name

New pure function in `core/suggestMarks.ts`: `suggestMarks(name, mode)` returns up to 7 marks.

- Input is the entry's or field's **name only**. Never read the value, password or notes.
- Offline, no model, no network.
- Split the name into words; ignore words under 3 letters; match whole words, not fragments.
- Order: brand match, then the alias table, then lucide and emoji name matches.
- Alias table (extend as sensible), English and Farsi: mail/email/ایمیل, bank/بانک, card/کارت, password/رمز, key/token/api, server/hosting/سرور, wifi/وای‌فای, phone/تلفن, work/کار, home/خانه, shop/store/فروشگاه, money/finance/پول, currency/ارز, prompt, note/یادداشت, travel/سفر.
- Update when the name changes. Hide the row when there is no match.
- Suggestions are never applied automatically.

## 8. Strings and accessibility

- All new text goes through the strings dictionary in English and Farsi.
- Right-to-left layout must mirror correctly.
- Every button has a role and a label; tabs and the selected cell expose selected state.
- Colours and sizes come from tokens only. Check light and dark.

## 9. One related fix

In the owner's screenshots, the status bar clock and icons are white on the light editor background and nearly invisible. Find the cause in the editor Modals (`statusBarTranslucent`) and make status bar icons dark in light theme and light in dark theme, for every full-screen editor.

## 10. Phases

1. **Sheet and layout:** sections 3, 4 and 9. Delete the old picker files once nothing imports them.
2. **Search and Recent:** sections 5 and 6.
3. **Suggestions:** section 7, then the full check.

After each phase: run all seven gates (`typecheck`, `test:core`, `lint`, `lint:tokens`, `lint:jsx`, `check:contrast`, `check:version`), save screenshots with fake data to `docs/picker/shots/phase-N/` using the harness, commit and push.

Several tests pin the old picker source (`brandIcons`, `iconPack`, `topAlign`, `ux174`, `ux178Queue`, `uxRound15` in `core/*.test.ts`). Re-point each pin by name, keep what it checks, and record it. Never delete or weaken a test. Add unit tests for `suggestMarks`, emoji search and the recent list.

## 11. Done when

- [ ] At 360dp and 393dp wide, text scale 1.0 and 1.3, English and Farsi, light and dark: nothing is clipped or touching an edge.
- [ ] Nothing sits under the navigation bar or the keyboard.
- [ ] Back, ✕ and scrim close only the sheet, and the typed draft is intact.
- [ ] Last grid rows line up with the rows above.
- [ ] All three callers use the new sheet.
- [ ] All seven gates pass.

## 12. Do not

- Release, tag, or change the version.
- Touch `scripts/**` or `.github/workflows/**` (the release workflow is armed).
- Add new dependencies.
- Change the vault format.
