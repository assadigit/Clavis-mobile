# Redesign audit — Phase 5 (editors and sheets) — re-audited 2026-12-30

Read-only audit of main on 2026-12-29, delivered PARTIAL (STRINGS/RISKS/EDIT LIST only). **The three missing sections were
re-audited live on 2026-12-30** (the tree at Phase 4's close, `8604b32`) and are §0–3 below — every line number and class was
re-verified against the live code before Phase 5's edits. The 2026-12-29 sections (STRINGS, RISKS, the PROPOSED EDIT LIST) follow
unchanged; where they say `min-h-11` the live code already reads `min-h-touch` (the `dfcdb5f` sweep), and the Phase-1-remainder
commit already raised the picker pills/close/tab strips to 48 — the EDIT LIST's picker lines are superseded by that commit
(its Session-1 note records the seats); only the remaining picker seats below still apply.

## 0–1. INVENTORY (live 2026-12-30, file:line — verbatim class)

**Sheet containers.** Every editor sheet is an RN `<Modal animationType="slide">` whose root is `<View className="flex-1">` inside
`className={dark ? "dark flex-1" : "flex-1"}`; the sheet has NO rounded top of its own — the Modal IS the full screen
(EditorSheet.tsx:628-631, DocumentEditorSheet.tsx:183-186, LoginSheet.tsx:323-326). The SPEC's "24 top radius" applies to the
BOTTOM sheets only (ActionCard done in Phase 4; NewSheet's card + VaultSwitcher's card are centered modals, Phase 6 decides).

**Headers + Save (the structural keyboard guarantee, §2).** All three editors share the shape: a header row `flex-row items-center
gap-2 border-b border-divider px-4 pb-3 pt-12 dark:border-divider-night` (EditorSheet:640 — pinned), its children Cancel →
avatar Pressable → title (`text-lg font-semibold`, EditorSheet:694 / DocumentEditorSheet:204 / LoginSheet:336) → **the Save
Pressable** (EditorSheet:707-723, DocumentEditorSheet:212-229, LoginSheet:341-349), then the flex-1 ScrollView
(EditorSheet:815-833 with `{ gap: 16, paddingHorizontal: 16, paddingTop: 16, paddingBottom: 64 }` — the 64 is pinned,
editorGuard.test.ts:364; DocumentEditorSheet:270+ with `{ gap: 12, … }`; LoginSheet:160-168).

**Inputs.** `INPUT_CLASS` is defined once per file: EditorSheet:142-143 `min-h-touch rounded-lg border border-line bg-surface px-3
text-base text-ink dark:border-line-night dark:bg-surface-night dark:text-ink-night` (48 today — SPEC wants ≥52); LoginSheet:33-34
the same string; DocumentEditorSheet's title input ~L290 rides the same shape inline; the rich editor's title input
RichDocEditor:~430 similar. The pickers' search: IconPickerLevel:180 `min-h-touch rounded-lg border border-line bg-surface px-3
text-base …`.

**Field rows / labels.** FieldLabel (EditorSheet:116-125) `text-sm font-medium text-ink dark:text-ink-night` + hint `text-xs`;
LoginSheet's labels the same pair at 170/210/254/293 + `text-sm` muted at 213/225/238; the radio/disclosure rows
(EditorSheet:969/1088/1304, DocumentEditorSheet:248) all `min-h-touch … rounded-lg border px-2|3`; the mode cards EditorSheet:863
`min-h-14 flex-1 flex-row items-start gap-2 rounded-lg border p-3`.

**Menu rows.** The pickers' none/clear rows `min-h-12 flex-row items-center gap-3 rounded-lg border px-4` (EmojiPicker:152,
IconPickerLevel:144); EditorSheet's PickerRow `min-h-12 … px-4` (:1553); ImportSheet's CancelButton :256 `min-h-12 items-center
justify-center rounded-lg px-4`; FilesImportSheet's :500 the same.

**Toolbar + cells (already partly floored).** RichDocEditor's ToolButtons are `min-h-12 flex-1 … rounded-lg border
active:opacity-80` (:420, pinned 3×) with the 20dp glyph (:426, pinned); the block rows `min-h-7` + hitSlop 10/10 (raised to the 48
floor in the Phase-1 remainder; the census script filters `min-h-7`). Picker cells stay `h-11 flex-1` (the 8-across density,
owner-nod 5's recorded recommendation — KEEP 8; the width at 360 ≈41-45 is the recorded exception).

## 2. KEYBOARD — how "Save stays reachable with the keyboard open" works today

The guarantee is STRUCTURAL: in all three editors the header (Cancel → title → **Save**) is a non-scrolling flex row ABOVE the
`flex-1` ScrollView — the Modal resizes under Android's default adjustResize and the whole header stays on screen with the
keyboard open (EditorSheet.tsx:640-723 + :815; DocumentEditorSheet.tsx:186-229 + :270; LoginSheet.tsx:326-349 + :160-168).
The §89 top-pin (`useTopAlignedScroll`, topAlign.test.ts:123-155 pins the wiring on every vertical scroller) measures the
ScrollView's own frame, so a taller header simply shrinks the frame and `minHeight` follows — nothing hard-codes header height.
The M4 "kbeditor" capture trick types into `newitem`'s name input through the real focus path (harness notes, main.tsx:58-62).
**Owner-nod 6's recorded recommendation stands: Save STAYS in the header** (raised to the 56 `min-h-cta` success CTA); the
SPEC-literal footer move waits for a real-device keyboard check — recorded in PROGRESS.

## 3. PINS (re-grepped live 2026-12-30; every pin a source-scan substring)

- **The Save fill family (must stay contiguous):** m2SpacingComponents:266 (EditorSheet's full tail `bg-successFill px-4
  active:bg-successFillStrong active:opacity-90 dark:border-line-night dark:bg-successFill-night dark:active:bg-successFillStrong-night`),
  :271 (DocumentEditorSheet `bg-successFill px-4 active:bg-successFillStrong`), :269 (`border border-line bg-brand px-4` — the
  add-folder CTA); m3Accessibility:123 (`canSave ? "" : "opacity-70"`, both editors) + the dim family :129-131.
- **EditorSheet structure:** editorGuard.test.ts (the dirty-guard wiring + :364 `paddingBottom: 64`); uxRound14:244 (the A10
  fields card `rounded-xl border border-line bg-surface p-4 …` — stays until this phase re-aims it); uxRound14:194-204 (the note
  pill + the fields block, indentation-sensitive); sessionPerf (the `display: "none"` + memo shapes); carrierLayout (the
  `dark ? "A" : "B"` flex-1 rule); topAlign:123-155 (the ScrollView wiring).
- **DocumentEditorSheet:** uxRound16:693-694/807-808 (indentation-sensitive blocks), m2SpacingComponents:271, editorGuard.
- **LoginSheet:** loginSheet.test.ts:20-21 (the NewSheet row literal + tile), :29-35 (TabShell's `onOpenEditor={openEditor}` ×3),
  the `loginSheet` string values pinned verbatim (strings.ts:67-72).
- **RichDocEditor:** m3Accessibility:169-173 + uxRound16:780-795 + ux174:349-359 (the ToolButton `min-h-12 … rounded-lg border
  active:opacity-80` + the 20dp glyph + `className="flex-row gap-1"` ×3); m3Accessibility:197-203 (the block rows' `min-h-7` +
  the 10/10 hitSlop — re-aimed to 48 in Phase 1); the census script `scripts/m3-touch-targets.mjs:63` filters `min-h-7`.
- **The pickers:** ux178Queue:176-179 (`const COLUMNS = 8` ×2 — the owner-nod 5 recorded recommendation keeps them); iconPack +
  brandIcons (the pack's shape + the label keys, :209-210/220-222/265-266); elevenAsksM2/M4/M4b (the env-paste + shapeDigits
  seats); settingsData:529-539 (no pseudo-glyph children); m3Accessibility:69-73 (the role whitelist).
- **Untouched-by-this-phase:** TokenSwitch, KeyGlyph, useTopAlignedScroll, CompactCopyButton (all done in earlier phases).



## 4. STRINGS (partial; en `packages/app/src/strings.ts` / fa `strings-fa.ts`)

- `emojiPicker` L345-349: title L346 "Pick an icon", none L347 "No icon", noneHint L348 (fa L299-306: title L300).
- `iconPicker` L361-388: title L363, pickTitle L367, pickerAria L369, searchAria L370, searchPlaceholder L371, categoriesAria L372, resultsAria L373, noMatch L374, clear L375, catFood…catSymbols L376-385, catBrands L387 (fa L308-330: title L309, pickTitle L310, pickerAria L311, searchAria L312, searchPlaceholder L313, categoriesAria L314, resultsAria L315, noMatch L316, clear L317, catBrands L330).
- `docEditor` L531-539: title L532, stats L533, richNote L537, saveFailed L538 (fa L421-427: title L422, stats L423, saveFailed L426).
- `dataTools` L548-: importTitle L555, contains L556, replaceDiscards L558, preImportNote L560, merge L561, replace L563, fragmentNote L564, fragmentKindGroup/Item L566-567, imported L568, done L570, importFailed L571 (fa L434-450: importTitle L434, merge L440, replace L442, done L449, importFailed L450).
- `editorDirty` L644-648: body L645, keepEditing L646, discard L647 (fa L494-498: keepEditing L496, discard L497).
- `quick.close` L681 (fa L516) — the pickers' ✕ a11y label.
- `groupPaste` L895-907: modeItems L896, modeDocument L897, envPasteLabel L898, envNoCredsBlocked L901, createWithCreds L903, docLabel L904, docEmptyWarning L905, createWithDoc L906 (fa L684-).
- `importFiles` L928-941: importMarkdown L929, importMarkdownTitle L930, noImportable L931, conflictsTitle L932, conflictsAria L933, importNFiles L934, forEveryConflict L935, reasonKey/Name L936-937, reuse L938, keepBoth L939, fileLabel L940 (fa L714-724: importMarkdown L714, importMarkdownTitle L715, noImportable L716, conflictsTitle L717, conflictsAria L718, forEveryConflict L720, reuse L723, keepBoth L724).
- `richDoc` L952-982: stripTitle L954, stripBody L955, stripKeep L957, stripConfirm L958, richPlaceholder L959, alignLeft/Center/Right L962-964, alignGroup L966, clearFormatting L967, toolbarAria L968, bold L969, italic L970, underline L971, strikethrough L972, highlighter L974, bulletedList L975, numberedList L976, docModeAria L979, docModePlain L980, docModeRich L981 (fa L736-765: stripTitle L738, stripKeep L741, stripConfirm L742, richPlaceholder L743, align L746-748, alignGroup L750, clearFormatting L751, toolbarAria L752, bold…strikethrough L753-756, highlighter L758, lists L759-760, docMode L763-765).
- `loginEditor` L172-198: title L173, name L174, namePlaceholder L175, iconPick L176, folder L177, noFolder L178, credentials L179, username L180, usernamePlaceholder L181, password L182, passwordPlaceholder L183, authKey L184, authKeyPlaceholder L185, authKeyNote L186, website L187, websitePlaceholder L188, addWebsite L189, removeWebsite L190, options L191, noteToggle L192, notePlaceholder L193, save L194, saved L195, saveFailed L196, savesNote L197 (fa L158-182: title L159, name L160, iconPick L162, save L180, saveFailed L182).
- Values pinned verbatim (do not reword): loginSheet L67-72; ux178Queue L128-130 (highlighter), L167-169 (alignGroup); uxRound14 L203-204 (`note`); iconPack L220-222 (pickTitle); brandIcons L292-293 (catBrands).
- No string keys are needed for the restyle itself; new strings only if the Save moves out of the header (an a11y label already exists: `strings.editor.save`).

## 5. RISKS

1. **Save placement vs keyboard.** Today's guarantee is structural (the header sits above the ScrollView, §2 — the missing section).
   Moving Save into the scroll content would hide it under the keyboard; a fixed footer below the ScrollView stays visible under Android's
   default resize, but that is device-only behaviour (no harness keyboard) — verify on a phone before committing to a footer.
2. **§89 top-pin.** `useTopAlignedScroll` measures the ScrollView frame, not the header, so a taller header/Save shrinks the frame and
   `minHeight` follows on the next whole-pixel change (L74-75). Nothing hard-codes header height. Risk only if the ScrollView stops being a
   direct `flex-1` sibling or the Modal goes `transparent`/centred.
3. **Fixed heights that clip at font scale 1.3 / after the rem fix:** picker cells are `h-11` (fixed, EmojiPicker L228, IconPickerLevel
   L249/L266), tab scrollers `h-11 shrink-0` + `height: 44` (L183-184 / L191-192), pills `h-11`. Changing cells to 48 while leaving the
   scroller at 44 clips the pills. The `height:` value must stay NUMERIC (topAlign L160-163).
4. **Picker width floor is unmeetable at 360 with 8 columns:** 8×44 + 7×4 = 380 > 360; with no side padding cells are 41.5 wide today (and
   the pickers have no side padding at all — content flush to the edge, EmojiPicker L93 / IconPickerLevel L91). `COLUMNS = 8` is pinned
   (ux178Queue L176/L179) and the icon pack's categories are 8-multiples by design (L193). No harness stage opens the pickers, so the M3
   touch census never measured them. **Needs an owner decision:** keep 8 and record the sub-44 width, or go 7 (cells ≈46 wide, ragged
   rows) with a by-name re-aim.
5. **Toolbar:** 5 flex-1 cells at 360 are ≈62 wide (row 2: 4 cells ≈78) — fine. ToolButton's `min-h-12` prefix is pinned 3× (m3Accessibility
   L171, uxRound16 L791, ux174 L358) and the 20 dp glyph at ux174 L359; `className="flex-row gap-1"` must stay exactly 3 (uxRound16
   L788-789, ux178Queue L157). The block rows' `min-h-7` + hitSlop 8/8 are the 44 floor and are pinned (m3Accessibility L199-203); the
   census script also filters on the literal `min-h-7` (scripts/m3-touch-targets.mjs L63) — do not touch those rows.
6. **Indentation-sensitive pins** (any re-format of these JSX blocks breaks them even with no class change): uxRound15 L32-33/L45-46,
   elevenAsksM2 L126-133, brandIcons L265-266, iconPack L209-210, uxRound16 L693-694/L807-808, ux178Queue L157, uxRound14 L194,
   EditorSheet L666-668. Change only the className strings inside those blocks.
7. **A11y / roles:** only alert/button/header/radio/radiogroup (m3Accessibility L69-73, L89); the RichDoc toolbar container keeps its label
   and no role (L78-79); keep the header order Cancel → avatar → title(header) → Save. The collapsed visibility row must stay unweighted
   (uxRound15 L67-72).
8. **RTL:** `ml-auto` (EmojiPicker L141, IconPickerLevel L111) and `ml-2` (LoginSheet L361) are physical margins and do not mirror in fa —
   switch to `ms-auto`/`ms-2` (not pinned). `text-left` on secret/document inputs is deliberate LTR content; keep.
9. **Harness stages** (harness/src/main.tsx, mounted at the root, not inside TabShell): `editor` = EditorSheet
   `target={{ mode: "editItem", row: rowById(EDIT_ITEM) }}` L331-338; `newitem` = `{{ mode: "newItem" }}` L339-347; `doceditor` =
   DocumentEditorSheet `row={rowById("fake-doc-group-2")}` L493-499; `newsheet` = NewSheet L432. All pass `dispatch`, `categories`/`row`,
   `dark`, `onClose={() => undefined}` (Cancel/discard is a no-op in captures), `onSaved={() => refresh()}`; no `restoreDraft`/
   `onRestoreConsumed`. `kbeditor` is not a stage: the M4 driver types into `newitem`'s name input (L58-62). **No stage mounts LoginSheet,
   ImportSheet, FilesImportSheet or the pickers** (reachable in situ only).
10. **Harness stylesheet:** the named size classes are mirrored in `harness/tailwind.config.cjs` since `dfcdb5f` (verified identical). Only
    the colour mirror is pinned (m2SpacingComponents L282-287).
11. **Contrast gates:** `onSuccess`/`successFill` pairs exist (m2SpacingComponents L277-279); the Save dim `opacity-70` is the measured
    floor (scripts/m3-disabled-dim.mjs). LoginSheet's `bg-brand/50` disabled fill is unpinned and in the 2.07:1 class — align it to
    `opacity-70`.
12. **No test renders anything** — every regression guard here is a substring; a visually wrong but substring-correct change passes
    `test:core`, so the before/after shots are the only real check.

## 6. PROPOSED EDIT LIST (file:line — old → new; assumes the named classes exist)

**Shared recipe (new `packages/app/src/ui/sheetChrome.tsx`)** — export constants, do not move JSX out of EditorSheet/DocumentEditorSheet
(their pins require the literal strings IN those files; re-aim only if you prefer the component):
- `EDITOR_INPUT` = `min-h-toolbar rounded-control border border-line bg-surface px-3 text-body text-ink dark:border-line-night dark:bg-surface-night dark:text-ink-night` (52).
- `EDITOR_SAVE` = `min-h-cta items-center justify-center rounded-control border border-line bg-successFill px-4 active:bg-successFillStrong active:opacity-90 dark:border-line-night dark:bg-successFill-night dark:active:bg-successFillStrong-night` (the pinned substring stays intact, incl. `dark:border-line-night`); label `text-button text-onSuccess dark:text-onSuccess-night`; dim stays `${canSave ? "" : "opacity-70"}`.
- `SELECTED` / `UNSELECTED` pill pair (the two border/bg strings repeated ~20×); `FieldLabel` (export EditorSheet L116-125 → `text-detail font-medium` + `text-tab` hint) for LoginSheet's labels; `SheetText`/`CancelButton` (ImportSheet L246-261, FilesImportSheet L490-505) → one export.
- Header string stays verbatim in both editors: `border-b border-divider px-4 pb-3 pt-12 dark:border-divider-night` (pinned; `pb-3`+`pt-12` may change only with a re-aim).

**EditorSheet.tsx**
- L119 `text-sm font-medium text-ink dark:text-ink-night` → `text-detail font-medium text-ink dark:text-ink-night`; L121 `text-xs` → `text-tab`.
- L142-143 INPUT_CLASS → `EDITOR_INPUT`. (16 between fields is already `gap: 16` L818; `paddingBottom: 64` is pinned — keep.)
- L643 `min-h-11 … rounded-lg px-3` → `min-h-touch … rounded-control px-3`; L645 → `text-button text-brand`.
- L680 `min-h-11 min-w-11` → `min-h-touch min-w-touch` (EntryTile `large` stays 40 — TypeGlyph is out of scope and pinned at uxRound14 L116).
- L694 title `text-lg font-semibold` → `text-section`.
- L713 Save `min-h-11 … rounded-lg` → `EDITOR_SAVE` head (`min-h-cta … rounded-control`); L717 → `text-button text-onSuccess dark:text-onSuccess-night`. Full-width: see the Save note below.
- L826/L1484 alert cards `rounded-lg` → `rounded-card`; L828/L1486 `text-sm` → `text-detail`.
- L863 mode card `min-h-14 flex-1 flex-row items-start gap-2 rounded-lg border p-3` → `min-h-row flex-1 flex-row items-start gap-2 rounded-card border p-4`; L871-887 `h-5 w-5` → `h-glyph w-glyph`; L889 `text-sm` → `text-detail`.
- L915/L934/L1000/L1064 keep the `min-h-*` bodies (already ≥ 52); `text-left` stays.
- L969 radios `min-h-11 … rounded-lg border px-3` → `min-h-touch … rounded-control border px-3`; L976 `text-sm font-medium` → `text-detail font-medium`.
- L1033 note pill **pinned (uxRound14 L196)**: `min-h-11 … rounded-lg border px-3` → `min-h-touch … rounded-control border px-3` + re-aim by name; L1040-1044 `h-4 w-4` → `h-5 w-5`; L1050-1051 `text-sm` → `text-detail`.
- L1088/L1304 disclosure rows `min-h-11 … rounded-lg … px-3` → `min-h-touch … rounded-control … px-3`; L1090/L1115 `text-base` → `text-body`; **L1306 keep `text-base`→`text-body` with NO weight** (uxRound15 L67-72); chevrons L1094/1100/1310/1316/1473 `h-4 w-4` → `h-glyph w-glyph`.
- L1158 card **pinned (uxRound14 L237)**: `rounded-xl … p-4` → `rounded-card … p-4` + re-aim; L1161 `text-sm` → `text-detail`; L1168 `rounded-lg … p-3` → `rounded-control … p-3`; L1178/L1206 seats `min-h-11 min-w-11 … rounded-lg` → `min-h-touch min-w-touch … rounded-control`; L1209 `h-5 w-5` → `h-glyph w-glyph`; L1228 drop the redundant `min-h-11` (INPUT is 52); L1237 Add field `min-h-11 … rounded-lg` → `min-h-touch … rounded-control`; L1240 → `text-button`.
- L1248/L1270 switch rows `rounded-lg` → `rounded-card` + add `min-h-touch`; L1249/L1271 → `text-body`.
- L1337 radios `min-h-11 … rounded-lg border px-2` → `min-h-touch … rounded-control border px-2`; L1344 `text-base` → `text-body`; L1356 `text-xs` → `text-tab`; L1386/L1400 dialog bodies `text-sm` → `text-detail`.
- L1470 back `min-h-11 … rounded-lg px-3` → `min-h-touch … rounded-control px-3`; L1476 → `text-button text-brand dark:text-brandNight`.
- L1553 PickerRow (menu row) `min-h-12 … rounded-lg border px-4` → `min-h-cta … rounded-control border px-4`; L1561 `flex-1 text-base` → `flex-1 text-body`; L1520 add-folder CTA `min-h-11 … rounded-lg` → `min-h-cta … rounded-control` keeping `border border-line bg-brand px-4` verbatim (m2SpacingComponents L266); L1522 → `text-button`.

**DocumentEditorSheet.tsx**
- L197 → `min-h-touch … rounded-control`; L199 → `text-button text-brand dark:text-brandNight`; L204 → `text-section`; L219 → `EDITOR_SAVE` (keeps `bg-successFill px-4 active:bg-successFillStrong`); L223 → `text-button text-onSuccess dark:text-onSuccess-night`.
- L248 radios → `min-h-touch … rounded-control border px-3`; L255 → `text-detail font-medium`.
- L274/L311 content style `{ gap: 12, … }` → `{ gap: 16, paddingHorizontal: 16, paddingTop: 16, paddingBottom: 32 }`; L281/L286/L317 `rounded-lg`/`rounded-xl` → `rounded-card`; L283/L320/L349/L365 `text-sm` → `text-detail`; L298 `text-base` → `text-body`; L301/L329 `text-xs` → `text-tab`.

**LoginSheet.tsx** (align to the sibling recipe)
- L33-34 → `EDITOR_INPUT`; L324 Modal add `statusBarTranslucent`; L326 header → `flex-row items-center justify-between gap-2 border-b border-divider px-4 pb-3 pt-12 dark:border-divider-night`.
- L332 → `min-h-touch … rounded-control`; L334 → `text-button text-brand dark:text-brandNight`; L336 → `text-section`.
- L344-346 Save → `EDITOR_SAVE` head + `${valid && !saving ? "" : "opacity-70"}` (brand/50 retired); L348 → `text-button text-onSuccess dark:text-onSuccess-night`.
- L163-167 add `keyboardShouldPersistTaps="handled"`.
- L170/L210/L254/L293 labels `text-sm font-medium` → `text-detail font-medium`; L213/L225/L238 `text-sm` → `text-detail`; L248/L318 `text-xs` → `text-tab`.
- L186 icon trigger `min-h-11 min-w-11 … rounded-lg` → `min-h-toolbar min-w-touch … rounded-control`; L196/L198 (INPUT 52) ✓, `text-body`; L203 text `›` → `<IcChevronRight … accessibilityElementsHidden />` (adds a `./icons` import; not pinned).
- L207 card `rounded-xl` → `rounded-card`; L272 remove `min-h-11 min-w-11 … rounded-lg` → `min-h-touch min-w-touch … rounded-control`; L274 `h-4 w-4` → `h-5 w-5`; L283 Add website `min-h-11 … rounded-lg … px-3` → `min-h-touch … rounded-control … px-3`; L286 → `text-button`.
- L295 row add `min-h-touch`; L296 → `text-body`; L358 footer `min-h-12` → `min-h-touch`; L361 `ml-2 text-base` → `ms-2 text-body`.

**ImportSheet.tsx**
- L216 card `rounded-xl` → `rounded-card`; L221 → `text-section`; L226/L132/L167 `text-xs` → `text-tab`; L247 SheetText `text-base` → `text-body`; L256 CancelButton `min-h-12 … rounded-lg px-4` → `min-h-cta … rounded-control px-4`; L258 → `text-button text-brand`.
- L142/L186/L196 actions `min-h-12 flex-1 … rounded-lg … px-3|px-4` → `min-h-cta flex-1 … rounded-control …`; L144/L188/L198 → `text-button`; L172/L233 `text-sm` → `text-detail`.

**FilesImportSheet.tsx**
- L458 → `rounded-card`; L462 → `text-section`; L471 → `[{ gap: 12 }, top.contentContainerStyle]`; L491 → `text-body`; L500/502 → `min-h-cta … rounded-control` / `text-button text-brand`.
- L339/L355/L437 CTAs `min-h-12 … rounded-lg` → `min-h-cta … rounded-control`; L341/L357/L439 → `text-button text-onBrand`.
- L371 `text-sm` → `text-detail`; L380 card `rounded-lg … p-3` → `rounded-control … p-3`; L384 `h-4 w-4` → `h-5 w-5`; L389/L405 `text-sm font-medium` → `text-detail font-medium`; L411 `text-xs` → `text-tab`.
- L535 ChoicePair pill `min-h-9 … rounded-full border px-3` → `min-h-touch … rounded-full border px-3` (36→48); L544/L545 `text-sm` → `text-detail`.

**EmojiPicker.tsx**
- L93 root `"flex-1"` → `flex-1 px-4` only if columns drop to 7 (else cells shrink to ≈37 wide); `COLUMNS` L55 = 8 stays unless re-aimed (ux178Queue L179).
- L104/L115 pills `min-h-9` → `min-h-touch`; L106/L117 `text-sm` → `text-detail`.
- L127 back `min-h-11 … rounded-lg px-3` → `min-h-touch … rounded-control px-3`; L129 → `text-button text-brand`; L141 `ml-auto h-11 w-11 … rounded-lg` → `ms-auto min-h-touch min-w-touch … rounded-control`; L144 `h-5 w-5` → `h-glyph w-glyph`.
- L155 none row (menu row) `min-h-12 … rounded-lg border px-4` → `min-h-cta … rounded-control border px-4`; L161-171 `text-base` → `text-body` (keep `✓`/`·` glyphs as they are — not in a pinned file).
- L183 `h-11 shrink-0` → `h-12 shrink-0`; **L184 `{ gap: 8, height: 44 }` → `{ gap: 8, height: 48 }`** (numeric); L194 pill `h-11` → `h-12`; L201 `text-sm` → `text-tab`.
- L228 cell `h-11 flex-1 … rounded-lg` → `h-12 flex-1 … rounded-control` (48 tall; width still ≈41 at 360 with 8 columns — see RISKS 4); L232 `text-xl` → `text-2xl`.

**IconPickerLevel.tsx**
- L97 → `min-h-touch … rounded-control px-3`; L99 → `text-button text-brand`; L111 → `ms-auto min-h-touch min-w-touch … rounded-control`; L114 → `h-glyph w-glyph`.
- L129/L139 pills `min-h-9` → `min-h-touch`; L131/L141 → `text-detail`; L152 clear row → `min-h-cta … rounded-control border px-4`; L158-166 `text-base` → `text-body`; L168 → `text-button`.
- L180 search → `EDITOR_INPUT` (52, toolbar/search height); L191 `h-11 shrink-0` → `h-12 shrink-0`; **L192 `height: 44` → `height: 48`**; L205 `h-11` → `h-12`; L212 `text-sm` → `text-tab`.
- L249/L266 cells → `h-12 flex-1 … rounded-control`; L271 Mark `h-5 w-5` → `h-glyph w-glyph` (not pinned).

**RichDocEditor.tsx** (re-aim 3 pins by name: m3Accessibility L171, uxRound16 L791, ux174 L358)
- L420 `` `min-h-12 flex-1 items-center justify-center rounded-lg border active:opacity-80 `` → `` `min-h-toolbar flex-1 items-center justify-center rounded-control border active:opacity-80 `` (keep the tail `border active:opacity-80 ${…}` and the L421-422 ternary indentation verbatim; `className="flex-row gap-1"` ×3 stays).
- L426 icon `h-5 w-5` → `h-glyph w-glyph` (re-aim ux174 L359).
- L750 doc card `min-h-80 rounded-xl … p-3` → `min-h-80 rounded-card … p-4`.
- L758-827 block rows: **no change** (`min-h-7`, `text-base`, hitSlop all pinned; the census filters on `min-h-7`).

**CompactCopyButton.tsx** — L66 `min-h-11 min-w-11 … rounded-lg border border-line` → `min-h-touch min-w-touch … rounded-control border border-line` (re-aim uxRound14 L99 to `rounded-control border border-line active:opacity-80 dark:border-line-night`); L71/L73 → `h-glyph w-glyph`.

**useTopAlignedScroll.ts / KeyGlyph.tsx / TokenSwitch.tsx** — no change (pins topAlign L176-182, m3Accessibility L184, m3Mirrors L102-106).

**Save note (SPEC 4.5 "full-width 56"):** two ways, owner/implementer decision. (a) Keep Save in the header at `min-h-cta` — zero pin
churn beyond the class edits, reachable with the keyboard by construction, but not full-width. (b) SPEC-literal: keep Cancel + title in
the header, move Save to a fixed row BELOW the ScrollView (a sibling, outside the scroll content) as `mx-4 pb-4 pt-2 min-h-cta` —
still reachable under Android's resize, but needs a device check with the keyboard open; apply to both editors (DocumentEditorSheet must
keep `bg-successFill px-4 active:bg-successFillStrong` and `canSave ? "" : "opacity-70"` for m2 L268 / m3Accessibility L123).

**Not verified in this audit:** whether any test imports the FilesImportSheet/RichDocEditor pure exports by name (the grep of scope
filenames found none, but the helper names were not grepped); exact fa line numbers for `strings.editor.save/cancel`, `newMenu`, and the fa
`emojiPicker.none`; and nothing was run on a device — `test:core` was not executed, so the pin list is from reading, not from a red/green
run.
