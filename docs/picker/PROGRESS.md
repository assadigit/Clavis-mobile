# Picker progress
Read `SPEC.md` first. Do the first unchecked phase. Update this file after each one.

- [x] Phase 1: sheet and layout (SPEC §3, §4, §9) — done; the device walk is the owner's
- [ ] Phase 2: search and Recently used (SPEC §5, §6)
- [ ] Phase 3: suggestions from the name (SPEC §7), then the full check

## Spec against the live code (the pre-flight audit, 2026-12-30)

The spec was checked against main at `9d3431a` (v0.46.6 + the spec's own upload) before any edit. Where the two differ, the work follows the spec's intent and the difference is recorded here.

| # | Spec says | The live code | What this round does |
|---|---|---|---|
| 1 | §3: Android Back "must be handled first" while the sheet is open | RN 0.88's Modal dialog (`ReactModalHostView.kt`) routes the BACK key straight to `onRequestClose`; a JS `BackHandler` listener never sees it while a Modal is up (the same reason `LibraryHome` defers to the editor Modal) | The sheet-open check lives in each editor Modal's `onRequestClose`: sheet open → close the sheet only; otherwise the editor's own close path, unchanged |
| 2 | §3: the sheet is 75% of the window and "grows to fill the space between the top safe area and the keyboard" | The Modal window uses `SOFT_INPUT_ADJUST_RESIZE` — the window itself shrinks when the keyboard opens | The sheet measures its own frame (the carrier) and switches to fill mode on the keyboard show/hide events; no height arithmetic that could double-count the keyboard |
| 3 | §9: the status bar icons are white on the light editor | RN's Modal copies the activity's icon colour to the dialog window ONCE, synchronously after `show()` (`updateSystemAppearance()`), before the dialog's first layout pass. RN's `StatusBarModule.setStyle` re-applies the style to the activity window AND every registered Modal window | Every full-screen editor (`EditorSheet`, `LoginSheet`, `DocumentEditorSheet`) renders its own `<StatusBar>` inside the Modal content, so the style is re-applied after the dialog is up. `LoginSheet`'s Modal gains `statusBarTranslucent` (it already used the same `pt-12` header recipe as the other two) |
| 4 | §3: the grid is 7 columns | Both pickers use `COLUMNS = 8` (pinned by `ux178Queue`) | 7 columns, fixed-width cells; the pin is re-aimed by name to the new file |
| 5 | §5: the empty result reads `No match for "{query}"` | The dictionary carries `No icon matches "{query}".` | The spec's copy lands (en + fa); the `fa.clear` pin is re-aimed to the new value |
| 6 | §4: three callers | The entry avatar (`EditorSheet`), the custom-field icon (`EditorSheet`, emoji only) and the login avatar (`LoginSheet`). `DocumentEditorSheet` has no picker | Exactly those three seats move to the one sheet |
| 7 | §3: the category chips "may stick" | Optional in the spec | Not done (the chips scroll away with the grid) — recorded, not required |

Not changed by this round: the emoji category names are the dataset's own English names (Android's picker shows the same); the spec does not ask for them to be localized.

## Session notes
(newest first: date, what was done, commit, what is unverified, what is next)

### 2026-12-30 — Phase 1: the sheet and layout (SPEC §3, §4, §9 — Phase 1 ✔)
- **Starting commit `b619a93`** (the docs commit; undo = revert of the Phase-1 commit).
- **The one sheet.** `packages/app/src/ui/IconPickerSheet.tsx` replaces both picker levels (`EmojiPicker.tsx`, `IconPickerLevel.tsx` — deleted, nothing imports them). It is an absolute overlay INSIDE the editor's Modal (never a nested Modal), so the form stays mounted under it. The scrim, `rounded-t-sheet` card and tokens follow `ActionCard`. **Measured in the harness at 393×873 and 360×740, en + fa, scale 1 and 1.3, light + dark:** the sheet is exactly **0.75 of the frame** (655px / 555px) and full width; every grid cell is one fixed width — **51×51 at 393, 46×46 at 360** (the 44dp floor holds at both); the short last row sits **exactly in line** with the rows above (offset difference 0) on all three seats; nothing clips (the structural clip audit: zero overflow, zero viewport escapes).
- **The layout (§3):** header `Choose icon` | `Remove` (only when a mark is set — it clears both marks) | ✕; ONE segmented control `Icons | Emoji` (radios with selected state; switching clears the search); the search box on both tabs, each with its own dictionary voice; the category chips ride the list header so they scroll away with the grid, with the 16dp padding on the scroll content; the selected mark is the brandSoft fill PLUS a brand border and the selected state.
- **The callers (§4):** the entry avatar (`EditorSheet`), the login avatar (`LoginSheet`) and the custom-field seat (`EditorSheet`, emoji only — no control) all open the one sheet. The opening tab follows the spec (Icons if iconName is set, Emoji if only the emoji is set, Icons if neither) — `EditorSheet`'s `iconMode` seed now matches that rule, so the tile's a11y label and the tab it opens stay one truth. The one-mark rule rides one commit seam in each caller (exactly one side receives the value, the other is cleared). The small pencil badge sits on both avatar tiles (never on folders).
- **Back, ✕, scrim (§3):** each editor Modal's `onRequestClose` checks the sheet first (the only seam that sees BACK while a Modal is up — see the audit table). **Measured:** after ✕ the typed draft reads back **intact** (`FAKE typed draft`) and the sheet is gone, in both themes.
- **The status bar (§9):** every full-screen editor (`EditorSheet`, `LoginSheet`, `DocumentEditorSheet`) mounts its own `<StatusBar>` inside its Modal; `LoginSheet`'s Modal gains `statusBarTranslucent`. Cause and mechanism in the audit table, row 3.
- **Strings (§8):** the `iconPicker` block is the sheet's voice (en + fa): `title` "Choose icon"/«انتخاب نماد», the tabs, the Remove verb, the emoji search pair, `clearSearch`, and §5's `No match for “{query}”.`; the `emojiPicker` block retired with the old files. `check:contrast` gained two rows — brand text on the sheet surface, **5.63:1 light / 7.66:1 dark** (the gate: 66 AA + 5).
- **Pins re-aimed BY NAME (19, none deleted or weakened — each supersession is written where it landed):** `brandIcons` ×2, `iconPack` ×5 (incl. the `fa.clear` copy per the spec), `editorGuard` ×1 (the back channel still funnels through `requestClose`), `elevenAsksM2` ×3, `ux174` ×3, `ux178Queue` ×1 (8 → 7 columns; the ragged-row intent kept and strengthened), `uxRound15` ×3, `uxRound16` ×1, `m3Mirrors` ×1 (the contrast row count 69 → 71). **New:** `core/pickerSheet.test.ts` — 27 pins on the sheet's own rules.
- **The harness:** the `iconpicker` stage (`&pick=icon|emoji|field`) replaces the two old picker stages; the new durable driver `harness/capture-picker.mjs` shoots the REAL seat (the editor + a click on the avatar tile, with the draft read-back) and the layout matrix, and prints the measurements.
- **Compiled-bundle proof** (`harness/verify-compiled.mjs`, the real Metro + NativeWind Android output): rem 16 · `ps-10` → paddingStart 40 · `start-4` → insetInlineStart 16 · `end-1` → insetInlineEnd 4 · `rounded-t-sheet` → 24 · `min-h-toolbar` → 52 (the logical properties are what mirror the sheet in Farsi on the device).
- **Shots (56, all non-blank, fake data):** `docs/picker/shots/phase-1/` — `p1-editor-before/sheet-icon/sheet-emoji/editor-after-{light,dark}.png` (the real seat) + `p1-stage-{icon,emoji,field}-{light,dark}.png` at 393, and the same six per combination at 360, scale 1.3 and fa (`p1-<width>-s<scale>-<locale>-…`).
- **Gates (all green):** typecheck ×4 · test:core **1005/1005** (67 files) · ESLint · lint:tokens · lint:jsx 44 files · check:contrast 66 AA + 5 · check:version 0.46.6/58.
- **Not verified on a real device:** the status-bar icon colour inside the editors (§9 — the mechanism is from the RN source, the proof is the phone); the real keyboard (the sheet's fill mode and the `ADJUST_RESIZE` resize); the scrim tap and Android Back closing the sheet only; the native RTL mirroring (the harness renders LTR — its Farsi shots verify text metrics only); the 44dp floor under Yoga; the pencil badge under a thumb.
- **Next:** Phase 2 — search and Recently used (SPEC §5, §6).

### 2026-12-30 — session start
- Pulled main at `9d3431a`. HANDOFF.md's latest entry, docs/redesign/SPEC.md and PROGRESS.md, and the picker spec read. `bun install --frozen-lockfile` a no-change check (repo + harness). Dependencies: Node 24, bun 1.5.0, no Android SDK, no device.
- **Baseline gates (all green on the untouched tree):** typecheck · test:core · lint · lint:tokens · lint:jsx · check:contrast · check:version.
- **Next:** Phase 1 — the sheet and layout.
