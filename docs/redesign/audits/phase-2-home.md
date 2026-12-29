# Redesign audit — Phase 2 (Home, rows, reorder mode, "New" button, bottom bar)

Read-only audit of main on 2026-12-29 (read while Phase 1 was in flight; Phase 1's foundation + 48 floor landed as `dfcdb5f`).
**Re-check every line number and class against the live code before editing.** Stale points in the text below:
- `Phase 1 is in flight but uncommitted` — it IS committed (`dfcdb5f`); the named classes exist at
  `packages/app/tailwind.config.ts` (`text-title/section/row/body/button/detail/tab`, `min-h-touch/toolbar/cta/row/bar`,
  `h-/w-touch`, `h-/w-tile`, `h-/w-glyph`, `h-pill`, `w-pill`, `rounded-card/control/sheet`).
- every `min-h-11` / `min-w-11` below was swept to `min-h-touch` / `min-w-touch` in `dfcdb5f` (20 files; the 9 pins naming them
  re-aimed). Everything else is as audited.

Paths relative to the repo root; `ui/` means `packages/app/src/ui/`. "→" in §6 means the old string is pinned; re-aim the pin by name.

Correction to the audit brief: `EntryRowsW5.tsx` is **not** an item-row component. It holds the export rows, the "Open in browser" row and
`RecoveryBannerX` (only the last is rendered on Home).

## 1. INVENTORY (line: verbatim className)

**ui/LibraryHome.tsx** — Home root; owns the sheets and the BackHandler.
- L660 root `flex-1`; L661 content `flex-1 gap-3 px-4 py-4`; L666 header row `flex-row items-center justify-between`; L667 `<VaultChip name={vaultName} onOpen={onOpenVaultSwitcher} />` (only child).
- Search: L724 `relative min-h-12 flex-1 justify-center`; L726 icon box `absolute start-3 top-0 bottom-0 justify-center`; L739 TextInput `min-h-12 rounded-lg border border-line bg-surface pl-9 pr-3 text-base text-ink dark:border-line-night dark:bg-surface-night dark:text-ink-night`.
- Sort (L749-760, gate `dq === ""`, label `t.sortMenu.title`, L752 `setSortMenuOpen(true)`): `h-12 w-12 items-center justify-center rounded-lg border border-line bg-surface active:opacity-80 dark:border-line-night dark:bg-surface-night`; icon L756 `h-5 w-5 text-brand dark:text-brandNight`.
- Collapse-all (L768-779, gate `dq === "" && expandableIds.size > 0`, label L770 `allCollapsed ? t.collapseMenu.expandAll : t.collapseMenu.collapseAll`): same box class as sort; icon L775 same as sort.
- "+" (L780-789, gate `model.readOnly ? null : (`, label `t.newMenu.title`, L784 `setNewSheetOpen(true)`): `h-12 w-12 items-center justify-center rounded-lg bg-brand active:opacity-80`; icon L787 `h-6 w-6 text-onBrand`.
- Lists: TreeList L850-866 (props incl. `sortMode`, `collapsed`, `onToggleCollapsed`); search FlatList L868-937, L896 `contentContainerStyle={[{ gap: 8, paddingBottom: 16 }, top.contentContainerStyle]}`, EntryRow L898-907 with `match={matchMap.get(item.id)}`.
- NewSheet mount L994-1002; action card L945-991 (plain View, not a Modal).
- Sort sheet: an inline `<Modal>` at L1006-1061, not a component.
  - Scrim L1017 `absolute inset-0 bg-scrim dark:bg-scrim-night`; card L1021 `w-full max-w-sm gap-2 rounded-xl border border-line bg-surface p-4 dark:border-line-night dark:bg-surface-night`.
  - Title L1024 `text-base font-semibold text-ink dark:text-ink-night`.
  - Row L1035-1039: `min-h-11 flex-row items-center justify-between rounded-lg border px-3 active:opacity-80` + selected `border-brand bg-brandSoft dark:border-brand dark:bg-brandSoft-night` / `border-line bg-surface dark:border-line-night dark:bg-surface-night`.
  - Row label L1044-1045 `text-base font-medium text-brand` / `text-base text-ink dark:text-ink-night`; check L1052 `h-4 w-4 text-brand dark:text-brandNight`.
- BackHandler L447-475, checked in this order: `editorOpen` (return false) → `actionRow` → `sortMenuOpen` → `sortConfirm` → `newSheetOpen` → pop `detailStack` → `return false`. Deps L475.

**ui/TreeList.tsx** — folder rows plus the drag engine. No BackHandler; its three Modals use `onRequestClose` (L1214, 1265, 1318).
- Drag handles today: there is no reorder state. `DragGrip` (L210-306) returns null only when `disabled` (L288-290), and both call sites pass `disabled={readOnly}` (L423, L469). Handles therefore show in every writable vault, under every sort mode.
- `DragGrip` box L295 `min-h-11 min-w-11 items-center justify-center`, role `button`, label `t.tree.dragGrip(name)`; icon L301 `h-5 w-5 text-ink-faint dark:text-ink-faint-night`.
- Copy button: always rendered by EntryRow, no prop hides it.
- Folder row L375-428: `min-h-14 flex-row items-center gap-2 rounded-lg border px-3 active:opacity-80 dark:border-line-night dark:bg-surface-night` + highlight pair; `paddingStart: 12 + item.depth * INDENT_PER_LEVEL` (L386, `INDENT_PER_LEVEL = 16` at L79).
  - Chevron slot L395 `min-w-6 items-center justify-center`; chevrons L399/404 `h-4 w-4 text-ink-muted dark:text-ink-muted-night`.
  - `<EntryTile kind="category" isSecret={false} />` L410; text col L411 `min-w-0 flex-1 gap-1`.
  - Title L412 `text-base font-medium text-ink dark:text-ink-night`; count L415 `text-xs text-ink-muted dark:text-ink-muted-night` (`t.tree.folderCount(item.count)`).
- Group/item rows: `leading` L435-475 passed to EntryRow L481-491 with `padLeft={12 + item.depth * INDENT_PER_LEVEL}` (L488).
  - Expand Pressable L438-461: `hitSlop={{ top: 0, bottom: 0, left: 10, right: 10 }}` (L447), class L448 `min-h-11 min-w-6 items-center justify-center`.
  - Spacer L463 `min-w-6`; DragGrip L465-473.
- Row wrapper L371/L477 `className={sectionStart ? "mt-1.5" : undefined}`; FlatList L1161, L1178 `contentContainerStyle={[{ gap: 8, paddingBottom: 16 }, top.contentContainerStyle]}`.

**ui/EntryRow.tsx** — one row for tree, search, Recent and Favorites.
- Row L156: `min-h-14 flex-row items-center gap-3 rounded-lg border px-3 active:opacity-80 dark:border-line-night dark:bg-surface-night` + highlight pair; `style={padLeft ? { paddingStart: padLeft } : undefined}` (L163).
- L165 `{leading}`; L166 `<EntryTile ... />` (no `large`); text col L167 `min-w-0 flex-1 gap-1`.
- Title L170 and L179 `flex-shrink text-base font-medium text-ink dark:text-ink-night`; shared chip L191 `min-w-0 shrink flex-row items-center overflow-hidden rounded-full border border-line px-1.5 py-0.5 dark:border-line-night`, label L192 `text-xs text-ink-muted dark:text-ink-muted-night`.
- Details L198 `text-xs text-ink-muted dark:text-ink-muted-night`; secret-hit label L232 same + `font-medium`; snippet L242 same as L198.
- Copy button L246-267: `min-h-11 min-w-11 items-center justify-center rounded-lg border border-line px-2.5 active:opacity-80 dark:border-line-night`; check L258 `h-4 w-4 text-success dark:text-success-night`; `<CopyGlyph large />` L265.

**ui/NewSheet.tsx** — the "+" menu.
- Carrier L52 `dark ? "dark flex-1" : "flex-1"`; scrim L53 `flex-1 items-center justify-center bg-scrim px-8 dark:bg-scrim-night`; card L54 `w-full max-w-sm overflow-hidden rounded-xl border border-line bg-surface dark:border-line-night dark:bg-surface-night`.
- Options L37-43: `t.newMenu.item` / `.group` / `.folder` / `.login`.
- Row L61-63: `min-h-12 flex-row items-center gap-3 px-4 active:opacity-80` + `index > 0 ? "border-t border-divider dark:border-divider-night" : ""`.
- Tile L65 `<EntryTile kind={row.kind} isSecret={row.isSecret === true} />`; label L66 `flex-1 text-base text-ink dark:text-ink-night`; `›` L67.

**ui/TabShell.tsx** — shell and bar.
- BackHandler L343-360: shared/trash sub-view → home; `activeTab !== "home"` → home; else `return false` (LibraryHome's listener then runs). Root L375-378 pads `insets.top/bottom`, so the bar already respects the safe area.
- TabBar L583-609, order Home · Recent · Favorites · Settings (L588-606). Container L587 `flex-row items-center border-t border-line bg-surface dark:border-line-night dark:bg-surface-night`.
- TabButton L624-647: `min-h-14 flex-1 items-center justify-center gap-0.5 active:opacity-80`, `accessibilityState={{ selected: active }}`.
- Icon L634/635 `h-5 w-5 text-brand dark:text-brandNight` / `h-5 w-5 text-ink-muted dark:text-ink-muted-night`; label L642/643 `text-xs font-medium text-brand dark:text-brandNight` / `text-xs text-ink-muted dark:text-ink-muted-night`.

**ui/TypeGlyph.tsx**
- EntryTile L205-216: `items-center justify-center rounded-lg border border-line bg-well dark:border-line-night dark:bg-well-night` + `large ? "h-10 w-10" : "h-8 w-8"`; emoji L222 `text-xl` / `text-base`.
- Glyph size ternary `${large ? "h-5 w-5" : "h-4 w-4"}` at L132, L235 and L282 (CopyGlyph); BrandGlyph has explicit `width={large ? 20 : 16}` (L113-114).

**ui/VaultSwitcher.tsx** — VaultChip (the Home title) L62-86.
- Pressable L71 `min-h-11 flex-row items-center gap-1.5 active:opacity-80`; Text L75 `max-w-56 text-xl font-semibold text-ink dark:text-ink-night` (role `header`); chevron L81 `h-4 w-4 text-ink-muted dark:text-ink-muted-night`.
- Sheet rows L247/276/287 `min-h-12 ...`; buttons L331/343 `min-h-11 ...`.

**ui/EntryRowsW5.tsx** — `RecoveryBannerX` L223 `min-h-11 min-w-11 items-center justify-center rounded-lg active:opacity-80`; the rest is detail-screen surface.

## 2. DETAILS LINE (EntryRow)

- `meta` (L133-148, `useMemo([row])`):
  - Document group: `t.strings.doc.stats(row.docChars ?? 0, row.docLines ?? 0)` (chars · lines).
  - Classic group: `t.library.memberCount(row.memberCount ?? 0)`.
  - Item with a key: `row.key` (L141-143).
  - Any `row.categoryName` is appended (L144-146); parts are joined with `" · "`.
- The preview append (L207-224) is the masking guard. Do not touch it:
  - `row.visibility === "masked"` → ` ••••• ${row.valueLast4}` or nothing.
  - `"partial"` → last4 or ` •••••`.
  - `"full" || ""` → `shapeDigits(row.value)`, with the ` · ` separator only when `meta !== ""` (L217-222).
- `row.value` is "" for masked/partial items (`core/libraryModel.ts:71`), so full values are the only ones rendered.
- Extra lines: secret-hit label (L231-234) and snippet `shapeDigits(match.snippet)` (L235-244) appear only when `match` is passed, i.e. search.
- Safe to drop: `categoryName` and `row.key` from `meta`, and the char count for documents. Keep the two `shapeDigits(...)` calls and the `meta !== ""` expression verbatim.
- Surfaces: EntryRow has no surface prop today. Search passes `match` (LibraryHome L906); the tree, Recent (L273-279) and Favorites (L158-164) do not.
- "Under its own folder" is knowable only in TreeList: `item.memberOf === null && item.parentId !== null` (`core/libraryTree.ts:74-85, 305-315, 342-355`). A new prop on EntryRow is needed.
- Gap: `LibraryRow` has no line count for plain items (`libraryModel.ts:108-114`); only groups carry `docLines`.

## 3. PINS (`packages/app/src/core/*.test.ts`; all node-pure source scans, none render)

Class or fragment pins that a restyle breaks (re-aim by name per SPEC §7):
- `m2SpacingComponents.test.ts:211` EntryRow.tsx:156 `min-h-14 flex-row items-center gap-3 rounded-lg border px-3`
- `m2SpacingComponents.test.ts:212` and `uxRound14.test.ts:88` EntryRow.tsx:250 `min-h-11 min-w-11 items-center justify-center rounded-lg border border-line px-2.5`
- `m2SpacingComponents.test.ts:214` TreeList.tsx:380 `min-h-14 flex-row items-center gap-2 rounded-lg border px-3`
- `m2SpacingComponents.test.ts:216` TreeList.tsx:386 `paddingStart: 12 + item.depth * INDENT_PER_LEVEL`
- `m2SpacingComponents.test.ts:232` LibraryHome.tsx:896 and TreeList.tsx:1178 `{ gap: 8, paddingBottom: 16 }` (exact substring)
- `m2SpacingComponents.test.ts:203-206`, `ux174.test.ts:422-423` TreeList.tsx:371/477 `className={sectionStart ? "mt-1.5" : undefined}` (×2; never `"mt-3"`)
- `m3Accessibility.test.ts:155` VaultSwitcher.tsx:71 `className="min-h-11 flex-row items-center gap-1.5 active:opacity-80"`
- `m3Accessibility.test.ts:178` TreeList.tsx:447 `hitSlop={{ top: 0, bottom: 0, left: 10, right: 10 }}`
- `m3Accessibility.test.ts:180` TreeList.tsx:448 `className="min-h-11 min-w-6 items-center justify-center"`
- `m3Accessibility.test.ts:191-194` EntryRow.tsx:191 `className="min-w-0 shrink flex-row items-center overflow-hidden rounded-full border border-line px-1.5 py-0.5`, plus `numberOfLines={1}` before the first `</Text>`
- `m3Accessibility.test.ts:131` VaultSwitcher.tsx:343 `${busy ? "opacity-70" : ""}`
- `m1SemanticTokens.test.ts:161` TabShell.tsx:587 `border-t border-line bg-surface dark:border-line-night dark:bg-surface-night`
- `m1SemanticTokens.test.ts:165` VaultSwitcher.tsx:222 `rounded-xl border border-line bg-surface dark:border-line-night`
- `m1SemanticTokens.test.ts:181` NewSheet.tsx:62 `border-t border-divider dark:border-divider-night`
- `m1SemanticTokens.test.ts:182-184` VaultSwitcher.tsx:223/247(276)/383 `border-b border-divider px-4 py-3 dark:border-divider-night`, `border-b border-divider px-4 active:opacity-80 dark:border-divider-night`, `border-t border-divider pt-2 dark:border-divider-night`
- `elevenAsksM1.test.ts:337` EntryRow.tsx:78 `font-semibold text-brand dark:text-brandNight`
- `uxRound14.test.ts:105-106` TypeGlyph.tsx:279 `export function CopyGlyph({ large }: { large?: boolean })` and `${large ? "h-5 w-5" : "h-4 w-4"}`
- `uxRound14.test.ts:250-252` TreeList.tsx:396-397 `<View className="min-w-6 items-center justify-center">\n            {item.expandable ? (`
- `brandIcons.test.ts:245` TypeGlyph.tsx:211 `rounded-lg border border-line bg-well dark:border-line-night dark:bg-well-night`
- `brandIcons.test.ts:228-241, 250-251` TypeGlyph chain-order strings, `<TypeGlyph kind={glyph} large={large} />`, `width={large ? 20 : 16}` / `height={large ? 20 : 16}` (also `iconPack.test.ts:107-117`)
- `settingsData.test.ts:456` TypeGlyph contains `dark:text-brandNight`

Whole-directory sweeps:
- `m3Accessibility.test.ts:63-74` every `accessibilityRole` on the Android whitelist; `:82-90` the vocabulary must be exactly `["alert","button","header","radio","radiogroup"]`, so no `role="tab"`.
- `uxRound14.test.ts:56-73` no shadow prop, shadow class, `elevation:\d`, `boxShadow` or `actionShadowStyle` anywhere in `packages/app/src`.
- `carrierLayout.test.ts:42-63` every `className={dark ? "A" : "B"}` needs `flex-1` in both branches.
- `topAlign.test.ts:123-155` every vertical FlatList/ScrollView needs the `top.onLayout` + `top.contentContainerStyle` wiring.
- `m1SemanticTokens.test.ts:191-199` `border-[tb] border-line` may appear only in TabShell.tsx, count 1.
- `m2SpacingComponents.test.ts:196` no `{ gap: 2,`.
- `settingsData.test.ts:529-539` no `>‹<`, `>›<`, `>×<`, `>✓<` and similar in EntryRow, LibraryHome or TreeList.

Logic and order pins that constrain the new code:
- `quickSheet.test.ts:381` the last `model.readOnly ? null : (` in LibraryHome must be the action card's (currently L968).
- `settingsData.test.ts:509` `if (actionRow !== null) {`; `:502` `onLongPress={() => onLongPress(row)}`; `:477` `isDocument={row.isDocument}`; `:488` and `uxRound14.test.ts:85` `<CopyGlyph large />`.
- `uxRound14.test.ts:140` EntryRow must not pass `large` to EntryTile.
- `elevenAsksM4b.test.ts:231-232` `shapeDigits(row.value)` and `shapeDigits(match.snippet)`.
- `elevenAsksM1.test.ts:376-413` collapse wiring, incl. `'dq === "" && expandableIds.size > 0'` (394).
- `trashView.test.ts:273-288` the four `label={t.tabs.*}` by position, Home < Recent < Favorites < Settings; `:312-314` `hardwareBackPress`, `setActiveTab("home")`, `setTrashOpen(false)`.
- `quickSheet.test.ts:302` `icon={IcHome}`; `uxRound15.test.ts:94/96` `const UNDO_MS = 5000;`; `sessionPerf.test.ts:302-307, 332-345` (`display: "none"`, `export const LibraryHome = memo(`, `useDeferredValue(query)`); `ux174.test.ts:188-205, 349-351`.
- `loginSheet.test.ts:20-21` NewSheet row literal and tile; `:29-35` TabShell `onOpenEditor={openEditor}` ×3.
- No pin on `DragGrip`, `disabled={readOnly}`, or the `meta` composition. No test imports a value from the scoped files.

## 4. STRINGS

`packages/app/src/strings.ts` (en) and `strings-fa.ts` (fa):
- `newMenu.title` "New" (158) / "جدید" (150); `.item` "New item" (159) / "آیتم جدید" (151); `.group` "New group" (160) / "گروه جدید" (152); `.folder` "New folder" (161) / "پوشهٔ جدید" (153); `.login` "New login" (164) / "ورود جدید" (154).
- `sortMenu.title` "Sort" (491) / "مرتب‌سازی" (397); `manual` "Custom" (495) / "ترتیب دلخواه" (400); `nameAsc` "A → Z" (496) / "الف → ی" (401); `nameDesc` "Z → A" (497) / "ی → الف" (402); `recentUsed` "Recently used" (498) / "به‌تازگی استفاده‌شده" (403); `recentAdded` "Recently added" (499) / "به‌تازگی افزوده‌شده" (404); `overrideTitle` (502 / 406); `overrideConfirm` "Sort" (505) / "مرتب شود" (408); `overrideKeep` (506 / 409); `switchedToCustom` (509 / 410).
- `collapseMenu.collapseAll` "Collapse all" (520) / "جمع‌کردن همه" (416); `expandAll` "Expand all" (521) / "بازکردن همه" (417).
- `tabs.home` "Home" (692) / "خانه" (521); `favorites` "Favorites" (693) / "علاقه‌مندی‌ها" (522); `settings` "Settings" (694) / "تنظیمات" (523); `recent` "Recent" (695) / "اخیر" (524).
- `tree.dragGrip` `Drag ${name}` (208) / `کشیدن ${name}` (188); `expand` (209 / 189); `collapse` (210 / 190); `folderCount` (212 / 191); `rootDrop` (214 / 192).
- `detail.copyAction` "Copy" (100) / "کپی" (116); `detail.back` (96 / 112).
- `library.memberCount` (83 / 103); `noResultsPlain` (85 / 105); `moveFailed` (88 / 106); `dismissNotice` (91 / 107).
- `quick.matchedInSecret` (670 / 509); `actionCopy` "Copy" (675 / 511); `copyGroup` (672 / 510); `actionEdit` (678 / 514); `actionDelete` (679 / 515); `close` "Close" (681 / 516).
- `vaults.switcherAria` "Switch vault" (734 / 548); `vaults.done` "Done" (764) / "تمام" (573).
- No "Reorder" key and no line-count key exist in either dictionary.

`packages/strings/src/index.ts` (en, `t.strings.*`):
- `search.placeholder` "Search" (37), `ariaLabel` "Search Clavis" (38), `noResults` (40).
- `copy.label` "Copied" (56); `doc.stats` chars · lines (72-73); `undo.toast(...).action` "Undo" (107-110); `shared.tab` "Shared" (122); `editor.cancel` "Cancel" (129).
- fa: `locales/fa.ts` 45-47 and 86 ("لغو"); `fa-vendored.ts` 81 ("کپی شد"), 99, 511-513 ("واگردانی").

## 5. RISKS

- Bottom padding: the pinned `{ gap: 8, paddingBottom: 16 }` is on both lists. Append a third style element instead of editing it: `[{ gap: 8, paddingBottom: 16 }, { paddingBottom: 96 }, top.contentContainerStyle]`.
- `quickSheet.test.ts:381` breaks if the floating "New" button's `model.readOnly ? null : (` guard is written after the action card (after L945). Place the button between `<Toast>` (L940) and the action card, or write the guard in another form.
- Back ordering: TreeList's Modals, NewSheet and ConfirmDialog win first via `onRequestClose`. TabShell registers after LibraryHome and runs first, returning false on Home. Put the reorder check after the `detailStack` block (after L471) and add the state to the deps at L475.
- Accessibility: keep `accessibilityRole="button"` and `accessibilityState`; the "Reorder" row and "Done" button are the screen-reader path. DragGrip keeps its `button` role and `t.tree.dragGrip` label.
- Shadows: none may be used on the floating button.
- `paddingStart` (EntryRow L163, TreeList L386), `start-3` (LibraryHome L726) and `ms-1` (TreeList L1152) do the RTL mirroring; use `end-4`, not `right-4`, for the button. Keep `shapeDigits` on the value and snippet lines.
- EntryRow is memoized: new props must be primitives (`hideCopy?: boolean`), and TreeRowItem must thread `reorderMode` as a primitive.
- Animated values (`chipX/chipY/chipDock` L536-541, `dockY` L1108-1113, InsertLine L179-184) read measured rects, not class sizes, so row-height changes are safe.
- Queries: the sort button is hidden when a query is live, so reorder mode is entered only from the tree. Decide whether the mode and the "Done" button persist while a query is live.
- Harness (`harness/src/main.tsx`) mounts LibraryHome directly with fixed props and no TabShell in stages `search` (L247-262), `library` (L310-329), `notice` (L539-558) and `confirm` (L571-586, still passing a dead `setQuickOpen`).
  - The harness is outside the `typecheck` gate, so new LibraryHome props must be optional or the harness will pass `undefined` at runtime.
  - A button floating at LibraryHome's bottom sits at the screen bottom in these stages.
  - `tabbar` (L404-409) mounts `<TabBar active={"home"} onTab={() => undefined} />` alone for the D28 census; `newsheet` is at L437 and `vaults` at L373-393.
- `lint:tokens` (`tools/check-tokens.mjs`) polices `px`/`ms` literals in `packages/app`, `packages/strings/src`, `packages/tokens/src`. Write "48" or "dp", never "48px".
- fa tables are typed `Widen<typeof sortMenu>`, so a new en key must get an fa twin or typecheck fails.
- `TabShell.tsx:4` has a stale header comment on tab order; the code (L588-606) matches SPEC 4.3.

## 6. PROPOSED EDIT LIST

**LibraryHome.tsx**
- L724 `relative min-h-12 flex-1 justify-center` → `relative min-h-toolbar flex-1 justify-center`
- L739 `min-h-12 rounded-lg ... pl-9 pr-3 text-base ...` → `min-h-toolbar rounded-control border border-line bg-surface pl-10 pr-4 text-body text-ink dark:border-line-night dark:bg-surface-night dark:text-ink-night`
- L753 and L772 → `h-toolbar w-toolbar items-center justify-center rounded-control border border-line bg-surface active:opacity-80 dark:border-line-night dark:bg-surface-night`
- L756 and L775 `h-5 w-5 text-brand dark:text-brandNight` → `h-glyph w-glyph text-brand dark:text-brandNight`
- L780-789: delete the toolbar "+". Add a floating button between L940 and L945: `absolute bottom-6 end-4 min-h-cta flex-row items-center justify-center gap-2 rounded-control bg-brand px-5 active:opacity-80`, `<IcPlus className="h-glyph w-glyph text-onBrand" ... />`, `<Text className="text-button text-onBrand">{t.newMenu.title}</Text>`, label `t.newMenu.title`.
- L896 and TreeList L1178: append `{ paddingBottom: 96 }` after the pinned object.
- Sort sheet:
  - L1024 → `text-section text-ink dark:text-ink-night`
  - L1035 → `min-h-touch flex-row items-center justify-between rounded-control border px-4 active:opacity-80`
  - L1044/1045 → `text-body font-medium text-brand` / `text-body text-ink dark:text-ink-night`
  - Add a non-SortMode row after the `SORT_MODES.map` (L1057): `min-h-touch flex-row items-center gap-3 rounded-control border border-line bg-surface px-4 active:opacity-80 dark:border-line-night dark:bg-surface-night` + `<IcGripVertical className="h-glyph w-glyph text-ink-muted dark:text-ink-muted-night" />` + `t.sortMenu.reorder`, with `onPress` `setSortMenuOpen(false); setReorderMode(true)`.
- BackHandler: add the reorder exit after L471 and `reorderMode` to the deps at L475. Pass `reorderMode={reorderMode}` to TreeList (after L856).

**EntryRow.tsx**
- L156 → `min-h-row flex-row items-center gap-3 rounded-card border px-4 active:opacity-80 dark:border-line-night dark:bg-surface-night`
- L170 and L179 → `flex-shrink text-row text-ink dark:text-ink-night`
- L192 → `text-tab text-ink-muted dark:text-ink-muted-night` (L191 unchanged)
- L198, L232 (`text-detail font-medium ...`), L242 → `text-detail text-ink-muted dark:text-ink-muted-night`
- L250 → `h-touch w-touch items-center justify-center rounded-control bg-brandSoft active:opacity-80 dark:bg-brandSoft-night`, wrapped in `hideCopy ? null : (...)`
- L258 → `h-glyph w-glyph text-success dark:text-success-night`
- New optional props: `hideCopy?: boolean`; a `metaVariant`/`inOwnFolder` prop that drops `categoryName` (L144-146) and `row.key`, and swaps `doc.stats` for a lines-only string.

**TreeList.tsx**
- `TreeListProps`: add `reorderMode: boolean`. L423 and L469 → `disabled={readOnly || !reorderMode}`. Thread `reorderMode` through `RowRenderInputs` and L481-491 as `hideCopy={reorderMode}`.
- L295 → `min-h-touch w-touch items-center justify-center`; L301 → `h-glyph w-glyph text-ink-muted dark:text-ink-muted-night`
- L380 → `min-h-row flex-row items-center gap-2 rounded-card border px-3 active:opacity-80 dark:border-line-night dark:bg-surface-night` (keep `paddingStart` L386 verbatim)
- L395 → `w-touch items-center justify-center`; L399/404/452/457 → `h-5 w-5 text-ink-muted dark:text-ink-muted-night`
- L412 → `text-row text-ink dark:text-ink-night`; L415 → `text-detail text-ink-muted dark:text-ink-muted-night`; L411 `gap-1` → `gap-0.5`
- L447: delete `hitSlop`; L448 → `min-h-touch w-touch items-center justify-center`; L463 → `w-touch`

**TabShell.tsx (TabBar)**
- L587 → `min-h-bar flex-row items-center border-t border-line bg-surface dark:border-line-night dark:bg-surface-night` (pinned substring kept contiguous)
- L629 → `min-h-bar flex-1 items-center justify-center gap-1 py-2 active:opacity-80`
- Wrap the Icon in `h-pill w-pill items-center justify-center rounded-full` + active `bg-brand dark:bg-brand`.
- Icon → `h-6 w-6 text-onBrand` (active) / `h-6 w-6 text-ink-muted dark:text-ink-muted-night`
- Label → `text-tab text-brand dark:text-brandNight` / `text-tab text-ink-muted dark:text-ink-muted-night`

**TypeGlyph.tsx**
- EntryTile L211-213 → `items-center justify-center rounded-control border border-line bg-well dark:border-line-night dark:bg-well-night` + `large ? "h-10 w-10" : "h-tile w-tile"`
- Glyph ternaries L132/235/282 → `${large ? "h-6 w-6" : "h-glyph w-glyph"}` (re-aim `uxRound14:106`)
- Emoji L222 → `large ? "text-xl" : "text-title"`

**VaultSwitcher.tsx (VaultChip)**
- L71 → `min-h-touch flex-row items-center gap-1.5 active:opacity-80`
- L75 → `max-w-64 text-title text-ink dark:text-ink-night`
- L81 → `h-5 w-5 text-ink-muted dark:text-ink-muted-night`

**NewSheet.tsx**
- L61 → `min-h-14 flex-row items-center gap-4 px-4 active:opacity-80`, keeping the `index > 0 ? "border-t border-divider dark:border-divider-night" : ""` segment verbatim.
- L66 → `flex-1 text-body text-ink dark:text-ink-night`
- Card and `›`: leave for Phase 5 (sheets).

**Strings**
- `sortMenu.reorder`: en "Reorder"; fa "تغییر ترتیب". Add to `sortMenu` (after L510) and `faSortMenu` (after L411).
- "Done": reuse `t.vaults.done` ("Done" / "تمام"), so no new key. Add `sortMenu.done` only if the `vaults` namespace reads wrong to the owner.
- "New" button label: reuse `t.newMenu.title`. No new key.
- Only if items get a line count: `tree.lineCount(n)`: en `` `${n} ${n === 1 ? "line" : "lines"}` ``; fa `` `${n.toLocaleString("fa-IR")} خط` ``.

Not verified: no gate was run, nothing was checked on a device, and the fa values for `doc.stats` and `shared.tab` in `fa-vendored.ts` were not captured.

### Audit gaps to close before editing
- SPEC 4.2 asks Home rows to "keep the line count" — plain items carry NO line count today (`LibraryRow` has only groups' `docLines`); adding one is a `libraryModel.ts` change (pure derivation, not vault data) and needs an owner nod on scope.
- SPEC 4.1 "Android Back also leaves the mode": the exact insertion point in LibraryHome's BackHandler chain and the behaviour when a search query is live are undecided.
- `rounded-t-sheet` (a top-only 24 radius for sheets) is mentioned by the other audits but the config already derives it from `borderRadius.sheet` — confirm it compiles.

### Critical Files for Implementation
- `packages/app/src/ui/LibraryHome.tsx`
- `packages/app/src/ui/TreeList.tsx`
- `packages/app/src/ui/EntryRow.tsx`
- `packages/app/src/ui/TabShell.tsx`
- `packages/app/src/strings.ts` (plus `strings-fa.ts`, `ui/TypeGlyph.tsx`, `ui/VaultSwitcher.tsx`, and the pinned tests `m2SpacingComponents.test.ts`, `m3Accessibility.test.ts`, `m1SemanticTokens.test.ts`, `uxRound14.test.ts`)
