# Clavis Mobile: UX Round 17 spec — the owner's twelve asks, the mobile half

Repo: `assadigit/Clavis-mobile` · Written against v0.50.0 (main at `f41c175`)

**The program (the owner's order):** this round is specced for BOTH apps; it builds in **at least two sessions — MOBILE FIRST with its release, desktop after** ("when mobile released and everything done we do desktop"). This file is the mobile contract. The desktop twin lives in the desktop repo (`docs/specs/ux-round-17.md`, its own conventions).

**The round's eleven mobile asks:** (1) the toolbar row rebuilt `[Search][sort][collapse][New]` with the deadspace gone; (2) creating lands you on the created thing's page; (3) the drag-and-drop overhaul (offset fixed, smooth feel); (4) folders carry icons/emoji like every other kind — ITEM, LOGIN, GROUP, FOLDER, SUBFOLDER — plus an **Edit** action on the folder long-press card; (5) pin = always-on-top of the main view (up to 5), working; (6) the picker's icon pictures render as big as their emoji counterparts; (7) the intelligent white-space trim (logos-on-white fill their containers); (8) the editor's icon container bigger + a visible tappable affordance; (9) the first hold on an editor field opens the native menu (Select All on empty space). The desktop-only asks (the 98×98 seat, the desktop pin button) live in the desktop spec.

---

## 1. The toolbar row — `[Search][sort][collapse][New]`, no deadspace

**The finding (measured).** `LibraryHome.tsx:749-842`. The row is `justify-between`; the field is `flex-1` but **capped at `max-w-searchMax` = 208dp** (`tokens.layout.searchMax`, the 2026-12-30 "shorter search bar" round's deliberate cap), and the sort + collapse squares (52×52, `h-toolbar w-toolbar`) ride one wrapper at the end edge. The gap the owner sees is the capped field's leftover — nothing is missing from it; the row-level `gap-2` only applies inside the two halves. The design comment at 735-748 records that the small "+" that used to sit here was retired for the floating FAB. While a search is live (`dq !== ""`) the whole button group unmounts.

**The build.**
- The field's `max-w-searchMax` cap is **retired on this row**: the field flexes to fill the space the buttons leave (`flex-1` uncapped). The 2026-12-30 cap is superseded by this round's owner order (record in DECISIONS; the token itself stays — any other seat keeps reading it).
- A **New button** joins the button group after collapse, same square family (`h-toolbar w-toolbar`, `rounded-control`, `border-line`, `bg-surface`, brand glyph): `IcPlus`, a11y `t.newMenu.title`. It opens the same `NewSheet` the FAB opens today (`setNewSheetOpen(true)`).
- **The FAB retires** (`LibraryHome.tsx:1001-1011`): the owner's drawn row puts New in the toolbar; one creation entry point on the main screen. (Decision D-1 below.)
- The `dq === ""` gate keeps hiding all three squares + New while a search is live (the field owns the row then).
- فارسی mirrors by construction (logical classes only).

**The acceptance.** A capture at rest: no gap wider than `gap-2` anywhere in the row; the four controls read as one contiguous bar; the New tap opens the four-row sheet; no FAB on the screen; the ✕ lane from v0.50.0 still works.

## 2. Creating lands you on the created thing's page

**The finding.** There is **no post-create navigation anywhere**: `EditorSheet.save()` → `runSave()` dispatch → `onSaved(message)` → `TabShell.handleEditorSaved` (`TabShell.tsx:323-330`) = `setEditor(null); refresh(); show(message)` — the sheet closes, the list re-reads, a toast shows, you stay on the list. Same for `LoginSheet.save()` (`TabShell.tsx:485-488`), subfolder creation (`TreeList.tsx:911-916`), and inline folder creation inside the editors. The only detail-page hand-off that exists (`pendingOpen` / `openRowAtHome`, `TabShell.tsx:344-348`) serves Favorites/Recent row taps — never creation.

**The build.**
- The create dispatches (`createItem`, `createItemInGroup`, `createGroup`, `createGroupFromEnv`, `createGroupFromDoc`, the login sheet's `createItem`) **return the created entity's id** (additive; the reducers know it).
- `TabShell.handleEditorSaved` (and the login twin) accepts the created identity and routes it through the existing `openRowAtHome` seam: **item / login / group → the created row's detail page opens**, the toast still shows. Creating a **member** lands on the member's detail inside its group; creating a **folder** stays on the tree (folders have no detail page) — the tree reveals the new folder (its parent expanded, the row visible).
- The editor's "Save + new"-style flows, if any repeat-create path exists, keep their own behavior (repeat stays in the sheet).

**The acceptance.** Pins: create an item/login/group from every entry point (NewSheet rows, first-run empty state, group's Add member) → the detail page of the created thing is what's on screen after the sheet closes; create a folder/subfolder → the tree shows it expanded-into-view. The capture driver walks one of each.

## 3. The drag-and-drop overhaul — the offset fixed, the feel smoothed

**The finding (the two offsets, measured).** The mechanism is fully custom (`TreeList.tsx`: `PanResponder` per row's `DragGrip` 215-318, RN `Animated` for the chip; no library). (a) **The chip's top-left corner lands at the raw finger point** — `chipX.setValue(pageX); chipY.setValue(pageY)` (761-762) with no compensation; the outer layer applies them verbatim (1148-1151). The comment at 1109-1110 promises *"translateY(-28) so the finger never covers it"* — **no −28 exists in the code**. The finger covers the chip. (b) **The insertion line parks at the hovered row's top/bottom edge** (`InsertLine`, 176-194) while the hit-test uses **thirds** (`libraryTree.ts:1080-1099`: rel < 1/3 top, > 2/3 bottom): rows are `min-h-row` 72dp at Large, so the line can sit ~24dp from the finger with nothing visual bridging the two. Auto-scroll (64dp edge bands, 20dp/60ms), folder body-drop, and hover-to-expand (600ms) all exist and work.

**The build (polish the custom system; no new dependency).**
- **Grab-offset compensation:** the chip centers on the grab point — translate by `−chipW/2` and the promised `−28dp` lift (the finger never covers it; the stale comment becomes true). The offset is captured at grab-arm time from the grip's position in the row, so the chip visually "lifts from where you grabbed".
- **The line tracks the finger's gap:** the tri-zone hit-test keeps folder-body drop (middle third → into-folder), but the **gap line follows halves** — the finger's row-relative position above 1/2 shows the top gap, below shows the bottom gap. The line never sits more than half a row from the finger, and it moves the moment the finger crosses mid-row.
- **Smoothed motion:** the chip and the line animate with short springs (`Animated.spring`, stiffness ~400, damping ~35) instead of hard sets; the line's knob settles, the chip tracks with a slight lag that reads as weight.
- **Haptic ticks:** `Vibration.vibrate(10)` (RN built-in, no dependency) on drag-arm and on every landing-zone change (gap → folder → gap). One tick per change, never per frame.
- Auto-scroll, folder-drop, hover-expand, the GapShade, the dimmed source row: all keep today's behavior (the measured-rects design stays; no layout reflow is introduced).
- `ROOT_VOID_HEIGHT` and every existing drag pin stay green; the offset pins are **re-aimed to the new geometry by name** (the −28 lift, the halves rule), never deleted.

**The acceptance.** The capture driver: arm a drag, move across three rows — the line's y position in each frame is ≤ half a row from the touch point (measured from the screenshot, not the chip); the chip's top edge is 28dp above the touch point in every frame; ticks fire on zone changes (assert via the driver's event log). The owner's device walk is the feel's final judge — the harness proves geometry, not feel.

## 4. Folders carry icons — every kind gets an icon/emoji

**The finding.** `Category` (folders AND subfolders — one type, `model.ts:152-166`) has **no icon fields at all** (`id, name, sortOrder, parentId?, pinned?` — that's everything). Items and groups have `icon?`/`iconName?`. The folder row renders a fixed glyph (`TreeList.tsx:425`, `<EntryTile kind="category">` with no icon props), and the editor seat is explicit about it: `EditorSheet.tsx:683-700` — the picker trigger is a **no-op for folders** (*"Folders carry no picker (kind=category's glyph is the fixed identity)"*). The folder long-press card (`TreeList.tsx:1290-1348`) has four actions — Import files…, New subfolder, Rename, Delete — and **no Edit**; there is no folder editor to open.

**The build.**
- **Schema (additive):** `Category` gains `icon?: string` and `iconName?: string` (the same pair Items/Groups carry; old vaults upgrade silently). The library model's `LibraryCategory`/`LibraryCategoryNode` carry them through (`libraryModel.ts:129-150`).
- **The folder row renders them:** `TreeList.tsx:425` passes the category's `icon`/`iconName` to its `EntryTile`; a folder with neither keeps today's fixed folder glyph (the default identity, unchanged for every existing folder).
- **The folder editor:** `EditorSheet` gains an `editCategory` mode — the header tile (now pressable, the same picker trigger items use), the name field, nothing else — saving through the existing `renameCategory` verb **plus a `setCategoryIcon` patch** (new dispatch verb, additive). The `newFolder`/subfolder-create paths gain the same pressable tile (pick while creating).
- **The long-press card gains Edit:** a fifth action with the pencil icon, first in the list, opening the `editCategory` sheet prefilled. Rename stays (the quick path); the card keeps Import/New subfolder/Rename/Delete below it.
- The render chain needs nothing new: `EntryTile` already resolves `iran:` → `brand:` → lucide → emoji → the kind glyph; a folder with `iconName: "iran:bank-melli"` just works, and `kind="category"` remains the fallback.

**The acceptance.** Pins: the schema round-trip (a category with `iconName` survives save/load); the folder row renders a picked Iran mark and a picked emoji; the editor's tile opens `IconPickerSheet` in folder mode; the long-press card lists five actions with Edit first. The capture driver: long-press a folder → Edit → pick «بانک ملت» → save → the row carries the mark (both themes).

## 5. Pin = always on top, working, up to 5

**The finding.** Mobile **has** `pinned` — but as the *favorites* mechanism: `Item.pinned`/`Group.pinned`/`Category.pinned` (the star, the "Add to favorites" switch, the Favorites tab). Ordering: `byRank` sorts pinned first, but in the manual tree **explicitly-dragged entries (`sortOrder > 0`) outrank pins** (`manualEntryCmp`, `libraryTree.ts:225-233`) — so pinning does NOT stick anything to the top today, matching the owner's "pin does nothing". Desktop has the same field behind its own pin button (its twin spec wires its side).

**The build (one field, both apps — a vault must mean the same thing on both).**
- **The semantics change, the field doesn't:** `pinned` becomes **always-on-top** on the main view. A pinned entry (item, login, group, folder — any kind) sorts **first within its own level of the tree, above `sortOrder`** (sticky beats manual drag). The Favorites view keeps listing every pinned entry (it's the same field; the star toggle, the long-press Favorite row, and the editor switch all keep working unchanged — the label wording stays "favorites" on mobile).
- **The cap:** at most **5 pinned entries** may ride the top per view level. Toggling a sixth pin shows the existing toast pattern: unpin one first. Existing vaults already holding more than 5 pinned entries (favorites from before this round): **all of them stay in the Favorites view; the top 5 by `byRank` get the sticky placement** — the cap only guards new pins (no data is ever un-pinned by the app).
- Folder pins: a pinned folder rides the top of its level (the owner's "up to 5 pin folder always stays on top of the main view"); its children keep their own order inside.
- `PinGlyph` (`TypeGlyph.tsx:341-351`, currently consumer-less after Round 16 A7) returns: **pinned rows on the main view draw the pin mark** at `h-3.5` — the visible "why is this on top" affordance.

**The acceptance.** Pins: with 3 manual-sorted entries and 1 pinned entry at the same level, the pinned one renders first; the sixth pin toggle is refused with the toast; a vault with 7 favorites loads with the top 5 sticky and all 7 in Favorites. The capture driver walks both.

## 6. The picker's icon pictures = the emoji's size

**The finding.** The grid **cells are identical** for every category (inline `cellW = max(44, (listW−32)/7)`), but the **glyph inside** differs: emoji cells render `text-2xl` = **24**, brand and Iran cells render `large` = **24**, and lucide cells render `h-5 w-5` = **20** (`IconPickerSheet.tsx:376`). That 4dp shortfall on the biggest category is the "icons look smaller than emoji" the owner sees — amplified on the Iran marks by ask 7's white padding.

**The build.** The lucide cell's mark goes `h-5` → `h-6` (24 — the emoji/brand/Iran lane's size). One class change; the cell size, the COLUMNS math, and the SELECTED ring are untouched.

**The acceptance.** A pin walks every category tab asserting the same rendered mark height (24) on emoji, lucide, brand, and Iran cells; the capture driver shoots the four grids side by side.

## 7. The intelligent white-space trim — logos fill their containers

**The finding (measured, all 8 rasters).** The generator **copies the 512px PNGs verbatim** (`generate-iran-pack.mjs:689-697`, `copyFileSync` — no trim, no resize). Content coverage: `mci` **69%×44%** (the owner's screenshot: a small cyan mark lost in white), `cafebazaar` 66%×69%, `bank-sepah` 69%×75%, `mobinnet` 86%×86% **and not square (800×514 — it letterboxes inside a square well)**, `bank-keshavarzi` 94%×62%, `dolateman` 95%×62%, while `bank-tejarat` and `tapsi` are **100%×100% full-bleed** (their colored background IS the mark — a blind crop would cut into the design). The vector marks don't have this problem (the normalizer bbox-scales to 24×24); it's the raster lane only.

**The build (a generator pass, so it can never drift).**
- **Content-aware trim:** decode each PNG; a pixel is whitespace iff alpha < 10 **or** (r,g,b all ≥ 245) — the "white is whitespace" rule; crop to the content bbox + a **2% margin**; resize the crop to a square **512×512** canvas (letterbox-centered only when the content is non-square after margin — mobinnet's case).
- **Full-bleed guard:** if content covers ≥ 99% of both axes (tejarat, tapsi), the file passes through **untouched** — the design's own background is the mark.
- The trimmed files replace the assets (`packages/app/assets/iran-icons/`), the generator emits the same imports, `iran-pack.ts` regenerates identically (the raster slugs don't change), and **the pin extends**: the generator refuses any raster whose post-trim content coverage is < 96% — an untrimmed or wrongly-cropped file can never ship again.
- The manifest and `tools/iran-icons/README.md` gain one line recording the pass (provenance unchanged — same sources, trimmed).

**The acceptance.** The measured table becomes the pin's fixture: all 8 rasters re-measured post-trim ≥ 96% coverage, tejarat/tapsi byte-identical to today, mobinnet square. The harness `?stage=irancontact` re-shot in both themes: the mci mark visibly fills its well (the VLM reads the pair — the before/after is the round's demo shot). The vector marks are untouched (byte-diff zero on `iran-pack.ts` if the sources didn't change).

## 8. The editor's icon container — bigger, and obviously tappable

**The finding.** The editor's picker trigger is the **`large` 40dp tier** (`EditorSheet.tsx:703` — `EntryTile large`; the detail header's tile got 56/xl in v0.50.0, the editor's didn't). It has the pencil badge (items/groups; not folders) but **no border** (the LoginSheet twin at `LoginSheet.tsx:160-175` has one). The owner: *"still so small… add some visibility emphasis, so user could actually get a hint that by clicking that container they can access custom icon/emoji."*

**The build.** The editor + login trigger tiles ride the **xl 56dp tier** (the detail header's ladder); the trigger gains the LoginSheet border (`border-line`, `bg-surface`, `rounded-control`) on both sheets; the pencil badge stays (now on folders too — ask 4 makes it live); the a11y labels stay ("Pick an icon"/"Pick an emoji"). A short hint line joins the tile row in the editor header: the muted `text-detail` string "Tap the picture to pick an icon or emoji" (en + fa, `strings.ts` + `strings-fa.ts`) — the hint the owner asked for, in words, not just a badge.

**The acceptance.** Pins assert the 56dp classes + the border on both sheets; the capture driver shoots the editor header with a mark, an emoji, and a bare tile (the hint + badge visible in all three).

## 9. The first hold opens the native menu — Select All on empty space

**The finding.** v0.50.0 set `contextMenuHidden={false}` on all seven multiline seats and the suppression pin guards the whole `ui/` directory — the menu is never suppressed. What remains is the **unfocused-field path**: an unfocused TextInput's first long-press is the known RN defect (react/react-native#57470), and in the rich composer an unfocused block is a `Pressable` whose `onLongPress` only spawn-focuses (`RichDocEditor.tsx:841-844`) — the menu appears on the *second* hold. The owner: *"holding on an empty space doesn't let you select all."*

**The build.**
- The **spawn-focus pattern generalizes to every editor seat**: EditorSheet's five fields, DocumentEditorSheet's draft, and the rich composer's blocks all answer a first hold on an unfocused/empty field with `focus() + selection = {0, length}` — on Android a programmatic selection on a just-focused field raises the native selection toolbar (Paste on an empty field; Paste/Select All/Copy with text). The rich composer's blocks additionally select the block's full text, so **hold anywhere → Select All is one tap away on the first hold**, empty or not.
- The `selection` prop stays spawn-scoped (undefined while typing — the #33697 discipline from v0.50.0 holds; the pins stay).
- The honest boundary, recorded at the seat: the native menu is Android's to draw; the harness cannot assert it. The device walk is the closing check — if the first hold still answers nothing on the shipping engine (the #57470 fix is on RN main, post-0.88), the second hold remains the guaranteed path and the round records it, as before.

**The acceptance.** Pins: every multiline seat carries the spawn-focus handler + `contextMenuHidden={false}` (the editorMenu pin walks the directory); the spawn-selection is set only at spawn time. The device walk step: hold an empty editor field once → the native toolbar shows.

---

## Out of scope (the desktop half's asks, recorded so nothing is lost)

- The desktop's **98×98 icon seat** and its picker/row sizes — the desktop spec's own ask, on the desktop's tokens.
- The desktop pin button's wiring (the SAME `pinned` semantics land here first; the desktop half mirrors the field, the cap, and the sticky sort in its own views).
- The drag overhaul is mobile-only (the desktop's tree drag is its own mechanism, specced there only if its walk shows the same offsets).

## Milestones

- **M1 — the model + the generator (asks 4, 5, 7):** the Category icon fields + verbs, the pin semantics + cap + PinGlyph return, the white-space trim pass + the regenerated assets + the coverage pin. All core-package tests + the new pins green.
- **M2 — the seats (asks 1, 2, 6, 8):** the toolbar row + New + the FAB retirement, the post-create landing through `openRowAtHome`, the lucide cell parity, the editor tile tier + border + hint. The capture driver re-aimed.
- **M3 — the feel (asks 3, 9) + the close:** the drag geometry + springs + ticks, the first-hold spawn-focus, then the full gate run (typecheck ×4 · vitest · ESLint · lint:tokens · lint:jsx · contrast · check:version 0.50.0/63 — **no stamp; the lane is the owner's word**), the real Android bundle build (the §190 lesson), the VLM contact-sheet pass on the trimmed rasters, the DECISIONS §-entry + the HANDOFF FLOWN record.

## The release lane (on the owner's exact word only)

v0.51.0 / vc64 / bn64 — a FEATURE round (the minor bump). The arming push retires release-v0.50.0.yml's trigger per the standing rule; the keystore secrets are already set (§192/§193 — nothing new to configure). Until that push: **keep every commit off `scripts/**` and `.github/workflows/**`** (the v0.50.0 lane is armed; this spec touches neither).

## The device walk (the round's closing event)

(1) The toolbar: no deadspace, New opens the sheet, no FAB; (2) create an item → its page opens; create a folder → the tree reveals it; (3) drag: the chip floats above the finger, the line hugs the finger across rows, a tick on zone change, drop into a folder; (4) long-press a folder → Edit → pick «بانک ملت» → the row carries it; (5) pin an entry → it rides the top with the pin mark; the sixth pin refuses; (6) the picker: lucide cells as big as emoji; the mci mark fills its well; (7) the editor: the 56dp bordered tile + the hint; (8) hold an empty editor field once → the native menu.

## Decision D-1 (recorded for the owner's veto)

The **FAB retires** — the owner's drawn toolbar row puts New beside sort/collapse, and two creation buttons on one screen would duplicate. If the owner wants the FAB kept, it is a one-hunk revert at build time.
