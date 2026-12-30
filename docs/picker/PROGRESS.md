# Picker progress
Read `SPEC.md` first. Do the first unchecked phase. Update this file after each one.

- [ ] Phase 1: sheet and layout (SPEC §3, §4, §9)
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

### 2026-12-30 — session start
- Pulled main at `9d3431a`. HANDOFF.md's latest entry, docs/redesign/SPEC.md and PROGRESS.md, and the picker spec read. `bun install --frozen-lockfile` a no-change check (repo + harness). Dependencies: Node 24, bun 1.5.0, no Android SDK, no device.
- **Baseline gates (all green on the untouched tree):** typecheck · test:core · lint · lint:tokens · lint:jsx · check:contrast · check:version.
- **Next:** Phase 1 — the sheet and layout.
