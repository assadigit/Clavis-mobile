> Agents: read AGENTS.md in the repo root first, and follow it for this whole task.

# Clavis Mobile UX Round 16 — the owner's ten-ask phone round (SPEC)

**Date:** 2026-12-27 · **Repo:** `assadigit/Clavis-mobile` (phone-primary; the desktop repo is out of scope)
**Provenance:** the owner's message — ten numbered asks + six device screenshots, kept out of git (the standing convention); the audit (`docs/audits/2026-12-27-owner-round-ux16.md`) carries the per-ask evidence (code seats + the VLM reads).
**Status:** spec only — the round is BUILT by its own session from this document. Audit first, then build; read `AGENTS.md` before touching anything (it lives in the desktop repo's root — the house rules).

**The build session's opening steps:** (1) read `AGENTS.md`, `HANDOFF.md`, `DECISIONS.md` §171, this spec, and the audit; (2) take BEFORE captures of every surface this spec names — the Library tree + rows, the tab bar, the item/group/document details (both themes, 390 and 360), the editors (item + document), the rich-doc toolbar, the Recent page, the pickers — via the dev harness stages; (3) build in the order below (A2 and A5 are the structural ones; A7/A8/A10's device halves ride the owner's device checklist if no device is reachable); (4) run the full gate set; (5) ledger + the flight per the release section, only on the owner's order.

---

## Round summary

| # | Ask (the owner's words, compressed) | Primary seats |
|---|---|---|
| A1 | remove ANY shadow effect, the sticky bottom bar included | `ui/shadow.ts` + 4 consumers, `TreeList` drag chip |
| A2 | remove the key icon + its menu, visually and functionally | tab bar 5th slot, Library header key, `QuickSheet` |
| A3 | a clear-recent button on the Recent page | `RecentView`, a new core verb |
| A4 | hide text beyond one paragraph behind a View-full button | the item + document detail content cards |
| A5 | edit-mode font must not change + a rich text editor for items | `contentFontStyle`, `EditorSheet`, `RichDocEditor` |
| A6 | a real boundary + spacing between header and text container | `DetailShell` |
| A7 | list-row stars go; the item-page star must actually toggle | `EntryRow`, `StarAction`, `toggleFavorite` |
| A8 | the icon/emoji picker must work when tapping the avatar | `EditorSheet` tile, `IconPickerLevel`/`EmojiPickerLevel` |
| A9 | Copy/Share consistently ABOVE the text container | `ItemDetail` action order |
| A10 | the rich-text toolbar is broken, visually and functionally | `RichDocEditor` toolbar |

---

## A1 — the phone goes shadow-free

**Today:** the census in the audit — `ui/shadow.ts` (`actionShadowStyle`, the UX Round 14 A1 mirror) consumed by the list-row copy tiles, the `CompactCopyButton`, the quick sheet's copy group, the member-row copy boxes; the drag chip's `elevation: 50` + `shadow-lg` (`TreeList.tsx:1114,1118`); the tokens `light.actionShadow`/`dark.actionShadowDark`.

**Change:** the phone renders **no shadow anywhere** — a recorded platform difference vs the desktop's shadow language (the §168 fourteen grow by one, honestly). The module `ui/shadow.ts` retires; its four consumer seats drop the `style={actionShadowStyle(...)}` prop (the tiles keep their border + fill — the flat bordered language the search/sort/collapse row already speaks); the drag chip drops `shadow-lg` and its `elevation` (z-order stays via `zIndex` + view order — verify the chip still floats over the tree on Android); the phone's shadow token entries retire with the module; `uxRound14.test.ts`'s parse pins rework per §138 (recorded supersessions, never weakened).

**Acceptance:** no `shadow*` prop, class, `elevation`, or `boxShadow` renders anywhere on the phone tree (the census pin: a source-scan gate in the uxRound14 test's own style); both themes captured for the Library rows, the details, the sheets; the device walk confirms the sticky bottom bar, the toasts, the sheets and the tiles render flat; the drag chip still visually floats above the tree while dragging.

## A2 — both key summons die; the quick sheet retires with them

**Today:** the tab bar's §99 fifth-slot key (`TabShell.tsx:569-578`) and the Library header's §103.8 key both open `QuickSheet` (§99's touch analog of the desktop hotkey). The owner: "totally redundant."

**Change:** remove BOTH summon seats — visually and functionally, the owner's words. The `QuickSheet` component retires with them (it becomes unreachable by design): `onSummonQuick`/`setQuickOpen` plumbing, the component, and its harness stages/tests. Before deleting, **relocate `onTogglePin`** (`QuickSheet.tsx:715`) — `RecentView`/`FavoritesView` import it — into a shared module (e.g. `core`'s model helpers). The Recent tab + the Library's search are the honest replacements and stay untouched. `KeyGlyph.tsx` itself STAYS — its lock-screen and app-switcher-mask seats are the D18 logo, untouched. The tab bar returns to exactly its five tabs.

**Acceptance:** no key glyph renders in the tab bar or the Library header; the quick sheet no longer mounts anywhere (the harness stages reworked per §138, recorded supersessions); Recent/Favorites/Settings/Home/Shared all behave as before; the D28 census and m3Mirrors re-aim BY NAME; back-handling unchanged; both themes captured.

## A3 — a Clear button on the Recent page

**Today:** `RecentView` renders every row with `lastUsedAt` grouped by day; no clear affordance exists.

**Change:** the Recent page's header row gains a **Clear** action (right-aligned beside the title; hidden or disabled when the list is empty), wired to a new core verb (e.g. `clearRecent`) that nulls `lastUsedAt` on every row — a vault write, so the destructive pattern applies: a `ConfirmDialog` first ("Clear the list of recently used items?" — en+fa, the house confirm copy), then the verb, then the model re-read; the empty state renders after. `useCount` and `pinned` are NOT touched (favorites and the ranking are not this ask).

**Acceptance:** Clear → confirm → the list empties (the empty state shows); Cancel leaves everything; the button never offers when the list is already empty; the vault write round-trips (relaunch: still empty); en+fa strings with the fa seam walk; pins for the confirm path and the refusal path; captures.

## A4 — one paragraph in the open, the rest behind View full

**Today:** the item detail's Content card renders the full value with no cap (`EntryDetail.tsx:889-904`); the document detail caps at 300 characters read-only with no expand (`:1434-1449`).

**Change:** BOTH content cards speak one rule: when the content exceeds **one paragraph** (plain text: the first blank-line boundary; rich documents: the first block from the existing `parseRichBlocks`), the card renders that first paragraph + a **View full** button; tapping expands the whole content in place, with a **Show less** button to collapse again. One paragraph or less renders as today, no button. The document detail's 300-character read-only cap retires into this same rule (the Edit-document button stays where it is). The truncation must never split a surrogate pair (the rune-wise discipline, the HighlightText precedent).

**Acceptance:** a two-paragraph item shows paragraph 1 + View full, expands in place, collapses back; a one-paragraph item shows no button; the 1-paragraph/2-paragraph boundary pinned both sides; the document detail behaves identically (plain + rich documents); en+fa (`detail.viewFull` / `detail.showLess`-shaped keys); captures at both themes.

## A5 — the editor speaks the reading font + the item content field gains the Plain/Rich pair

**Today:** `contentFontStyle` (`core/farsiText.ts:37-39`) renders Latin-only content in monospace across the editor seats (`EditorSheet.tsx:829,849,872,1080`) — the font visibly changes in edit mode (the owner's complaint); the item content field is a plain multiline TextInput with no formatting controls, while the document editor carries the Plain/Rich pair + `RichDocEditor`.

**Change, two halves:**
1. **The font:** every content input renders **Vazirmatn always** — the mono voice dies in the editor seats. `contentFontStyle` retires (or collapses to the Vazir constant) and its seats drop it; the reading and editing faces are identical.
2. **The rich text editor for items:** the item content field adopts the **document editor's own machinery** — the Plain/Rich mode pair + the `RichDocEditor` composer (the desktop's value-field parity; the sanitizer + `sanitizeRichHtml` guard ride the save exactly as `DocumentEditorSheet` does). Plain items keep plain bytes untouched; rich mode writes the same keeplist HTML the document editor already writes — no new format, no migration. The detail's Content card (A4's card) renders rich values with the block styling the composer already renders for idle blocks. Copy stays honest: the copy verbs paste plain text for rich values, the document copy's existing rule.

**Acceptance:** edit mode renders the same face as reading mode (the harness A/B: same family/size/leading, both themes); the item editor shows the mode pair; rich edits round-trip (save → reopen → styled); a plain item's bytes are byte-identical after an untouched open/close; the secret toggle and the save guard unchanged; pins for the round-trip + the plain-bytes guarantee; captures (light/dark, en/fa).

## A6 — a real boundary between the header and the text container

**Today:** `DetailShell` (`EntryDetail.tsx:106+`) renders the header row directly over the content column — no divider, no top separation, near-identical tints (4.jpg: the two regions read as one surface).

**Change:** `DetailShell` gains a **boundary + spacing** under its header row: a hairline divider (the §192-measured hairline family, tokens only) across the full width, plus a measured top gap before the content column begins. One shell → all three detail variants (item, group, document) get it together. The spacing is chosen by measurement at both viewports (390/360) so the first content line never crowds the divider; the divider itself must clear the AA gate's non-text line (3:1 against adjacent surfaces — the D4 §189 evaluation discipline; if the honest verdict is decorative, record it as the §192 family's third decorative row).

**Acceptance:** both themes + both viewports captured: the header reads as a closed region, the content begins below a visible boundary; no layout regression in the short-content case (the §89 top-pin still holds); the contrast gate green; captures.

## A7 — the star dies in every list row; the item-page star WORKS

**Today:** the inline title-prefix star renders on pinned rows everywhere the shared `EntryRow` anatomy renders (`EntryRow.tsx:160-165`); the detail star (`StarAction` × 3 seats) does not toggle on the owner's phone (root cause unproven — the audit's candidates: a silently-refused `pinned` patch, the detail stack's stale row objects after `refresh()`, a device-only event path).

**Change, two halves:**
1. **The list stars die:** `EntryRow` renders no star — the main menu (and every list) shows rows with title/meta/tile/copy only. The Favorites tab itself keeps working (it is the pinned filter; its rows just carry no star glyph).
2. **The detail star is FIXED, by the discipline:** reproduce first (the harness detail stage + a device build via the §41 pattern if reachable), diagnose the real cause, fix it, pin it. If the cause is the patch verb's silence, the fix may be the verb accepting `pinned` or the star's state re-resolving from the live model — whichever the reproduction proves; record the finding either way.

**Acceptance:** no star renders in any list row (Library/Recent/Favorites, both themes); the item page's star toggles and PERSISTS (tap → filled, background/relaunch → still favorited; unstar → cleared); the group + document detail stars still toggle; pins for the toggle round-trip and the persisted read; the device checklist row for the owner's own phone.

## A8 — the icon/emoji picker works when the avatar is tapped

**Today:** `EditorSheet.tsx:603-632` — tapping the identity tile should open the icon/emoji picker level; the owner reports it does not work on the phone. The harness renders these levels fine — the failure is device-side. The audit's candidates: the emoji font probe (`core/emojiProbe.ts`), the in-sheet level swap's mount, the tile's hit area.

**Change:** reproduce on a real device build FIRST (adb install the current lane; the §41 local-build path if the runner is not flying), find the root cause, fix it, and verify the fix on the device. If no device is reachable in the session, build the fix for the most probable cause, ship it flagged honestly as unverified-on-device, and make it the device checklist's first row — never claim it fixed without the run.

**Acceptance:** tapping the placeholder avatar opens the picker on a real phone; picking an emoji/lucide mark lands on the entry and renders in the editor tile, the detail header, and the rows; the one-mark invariant (§157) holds; the picker's clear works; captured on device (a photo or screenshot from the owner counts as the live check).

## A9 — Copy/Share always above the text container

**Today:** the item detail renders Copy + Share BELOW the Content card (`EntryDetail.tsx:910-938` after `:855`); the group and document details render them ABOVE their content wells.

**Change:** the item detail joins the group/document order: meta chips → **Copy → Share** → the export disclosure → the Content card → the key/note/fields cards → stats → delete. The buttons themselves, their payloads and the read-only rules are untouched — only the order moves.

**Acceptance:** all three detail variants show Copy/Share above their text containers, same order, both themes; the copy/share behavior unchanged (the same verbs); pins reworked in place where the order moved; captures of all three.

## A10 — the rich-doc toolbar: real glyphs, designed layout, working controls

**Today:** the toolbar renders text glyphs — B/I/U/S (the italic reads as a slash), "•"/"1." for lists, and the three align buttons as **the same dot seated differently** (`RichDocEditor.tsx:641-643`) — in a `flex-wrap` container that wraps into two accidental rows at phone widths (6.jpeg); the functional half (device-side flag toggling, selection, backspace-merge) is unverified and reported broken.

**Change:** rebuild the toolbar's face and layout:
1. **Real glyphs:** every control gets a real icon from the phone's lucide bridge (the `withClasses` pattern): bold/italic/underline/strikethroke, list, list-ordered, align-left/center/right, and the clear ✕ (already an icon). The text-glyph dots die. The pressed states (the selection's uniform flags) stay and must read clearly.
2. **A designed layout:** no accidental wrap. Default: ONE row at 360dp — compact visual buttons with `hitSlop` carrying the D28 44dp floors (the block-row precedent); if the row honestly does not fit, a DESIGNED two-row split (the format flags / the lists + aligns) — the owner's eye decides at acceptance.
3. **Functional verification:** every control exercised on a device build — toggle each flag over a selection and over a bare caret, both list kinds, the three aligns, clear formatting — with the honest boundary recorded for anything the software keyboard's best-effort channels cannot carry.

**Acceptance:** one designed row (or the recorded split) at 390 AND 360, no orphan wrap; every glyph distinct and readable; every control verified working (device, or flagged honestly); the pressed states read; the a11y labels stay (§81); pins for the layout + the glyph set; captures both themes.

---

## Process, gates, release

- **Audit-first:** BEFORE captures of every named surface, both themes, both viewports, before any code (the standing convention).
- **Strings:** every new word en+fa via the strings seam (`packages/app/src/strings.ts` + `strings-fa.ts`); the fa seam walk; superseded keys retired per the rules.
- **Gates (the exact stamped tree):** typecheck ×4 · vitest (849 grows with the round's pins — the A1 census pin, A3 confirm paths, A4 boundary pair, A5 round-trip + plain-bytes, A7 toggle persistence, A9 order, A10 layout/glyphs) · ESLint · lint:tokens · lint:jsx · check:contrast · check:version (0.45.0/51 until the lane is ordered).
- **Pins reworked in place, never weakened** (the §138 discipline): the uxRound14 shadow pins, the quick-sheet family, the tabbar/D28 census rows, m3Mirrors BY NAME.
- **The lane:** **v0.46.0/vc52/bn52** when the owner orders it — the D52 five-place stamp + the armed workflow + the retired trigger, per the §165/§170 ritual; never without the order.
- **Ledger:** the round's DECISIONS entries (build + flight), the HANDOFF block, the CHANGELOG entry; the device checklist rides the release notes.

## Open questions — defaults chosen, confirm at round open

1. **A5's rich-for-items depth:** default — the full Plain/Rich pair on the item content field (the desktop's value-field parity). If the owner wants rich on documents only, A5 shrinks to the font fix alone.
2. **A4's threshold:** default — one paragraph (blank-line boundary; block boundary for rich), expand-in-place with Show less. A character cap is NOT the phone's shape (the owner said paragraph).
3. **A10's layout:** default — one row via hitSlop floors; a designed two-row split only if the owner prefers it at acceptance.
4. **A2's depth:** default — the full QuickSheet retirement (component + stages + tests). Keeping the sheet reachable from the Library header alone is a one-line scope cut if the owner says so.
5. **A1's tokens:** default — the phone's `actionShadow` tokens retire with the module. (The desktop's own tokens are untouched — different repo, different language.)

The defaults are this spec's instructions to the building session; the owner's answer at round open overrides any of them — record the answer either way.
