> Agents: read AGENTS.md in the repo root first, and follow it for this whole task.

# UX Round 16 audit — the owner's ten asks, mapped to the phone's seats (2026-12-27)

**Provenance:** the owner's 2026-12-27 message — ten numbered asks + six device screenshots (`1.jpg`, `2.jpg`, `3.jpg`, `4.jpg`, `5.jpg`, `6.jpeg`). The screenshots stay OUT of git (the standing convention — they carry the owner's real data); each was read this session by the house VLM under the M4 protocol's no-transcription preamble (describe the UI, never the data). What the pictures show is recorded below beside the code's own truth; the build session takes its own BEFORE captures on the harness before touching anything (the audit-first convention).

**Round identity:** UX Round 16 — the owner's phone-primary round. The desktop repo is out of scope; where a phone change diverges from the desktop twin it becomes a recorded platform difference (the §168 fourteen grow by one — A1's shadow-free phone).

## A1 — every shadow effect (3.jpg; the sticky bottom bar included)

The full census of shadow sources on the phone's tree:

1. **`ui/shadow.ts`** — `actionShadowStyle(dark)` (UX Round 14 A1, the desktop's `--shadow-action` mirror): parsed RN shadow props + `elevation: 4`. Four consumers:
   - `ui/EntryRow.tsx:250` — every list row's trailing copy tile. 3.jpg/5.jpg: the "most elevated element... a soft gray halo that visibly surrounds the entire rounded-square tile... floats above the card surface" (the row cards' faint ambient read is this halo bleeding over the card's border).
   - `ui/CompactCopyButton.tsx:18` — the detail headers' copy affordance (1.jpg/4.jpg: the white square that reads pressed/embossed beside the title).
   - `ui/QuickSheet.tsx:669` — the quick sheet's copy group.
   - `ui/EntryDetail.tsx:1280` — the group detail's member-row copy boxes.
2. **`ui/TreeList.tsx:1114,1118`** — the drag chip's `elevation: 50` + the `shadow-lg` class.
3. **The sticky bottom bar:** the tab bar itself carries NO shadow in code (VLM on 1.jpg: "no shadow on the bar's top edge" — `border-t` hairline only); the "raised" read at its right edge is the §99 key affordance's prominent 48dp glyph, which A2 removes. The Toast, the ActionCard and the sheets carry no shadow source either (the census: no other `shadow*` class, no other `elevation`, no `boxShadow` anywhere in `packages/app/src`).
4. **The tokens:** `tokens.light.actionShadow` / `tokens.dark.actionShadowDark` feed the module; the module's pins live at `core/uxRound14.test.ts:15,35-45`.

**Verdict:** a single-module retirement (plus the drag chip's two lines) removes every code-level shadow; the acceptance is a device walk that confirms NO surface — bars, sheets, toasts, tiles, cards — renders any shadow.

## A2 — the key icons and the menu they summon

- **`ui/TabShell.tsx:569-578`** — the tab bar's fifth-slot key Pressable (§99, `onSummonQuick`), beside the five real tabs. 1.jpg/4.jpg: "a floating blue key-shaped FAB overlaps the right edge of the tab bar, slightly raised."
- **The Library header's own key** (§103.8): `TabShell.tsx:372` passes `setQuickOpen` into `LibraryHome`; the header button summons the same sheet (3.jpg: the owner's annotation circle sits on THIS one).
- **What they open:** `ui/QuickSheet.tsx` — §99's quick sheet (search + recent-first rows + copy + the action card), the touch analog of the desktop's summon-from-anywhere hotkey. The owner's verdict: **totally redundant** — the Recent tab (`RecentView`, the same lastUsedAt rows) and the Library's own search cover it.
- **What must survive:** `KeyGlyph.tsx` stays (the lock screen + the app-switcher mask, D18: "logo, nothing else") — only the two summon seats die. `onTogglePin` (`QuickSheet.tsx:715`) is imported by `RecentView`/`FavoritesView` and must relocate before the sheet retires.
- **The rework seats:** the harness's quick/tabbar stages + the M3 D28 census rows + `core/quickSheet*.test.ts` + the uxRound14/15 pins that reference the sheet (the §138 rework-in-place discipline).

## A3 — a Clear button for the Recent page

`ui/RecentView.tsx` — the Recent tab renders every row with `lastUsedAt !== null` (§5.1: the core bumps it on every copy and every open riding MarkUsed), grouped Today/Yesterday/This week/Earlier. There is no clear affordance anywhere. The verb is a new core dispatch (e.g. `clearRecent`) that nulls `lastUsedAt` across all rows — a vault write, so the destructive pattern applies (confirm dialog first, the §5.7 family). After the clear, the empty state (the IL-02 illustration + `recentView.emptyHint`) is the honest view.

## A4 — long content behind a View-full button (1.jpg)

- **The item detail's Content card** (`ui/EntryDetail.tsx:889-904`): the FULL value renders, selectable, no cap — 1.jpg shows it running under the tab bar, clipped mid-sentence, "no read-more affordance, no fade, the card simply scrolls" (the owner's "lots of scrolling").
- **The document detail already caps** at 300 plain-text characters (`EntryDetail.tsx:1434-1449`, the UX6 A8 mirror) — but read-only, with the Edit-document button as the only way to see the rest.
- **The gap:** items have no cap at all; documents cap without an expand. The owner's rule covers both: **one paragraph in the open, the rest behind a View full button.**

## A5 — the edit-mode font + the missing rich text editor (2.jpg)

- **`core/farsiText.ts:37-39`** — `contentFontStyle`: Latin-only content renders **monospace** in every content input (the eleven-asks A8 "secret/key Latin voice"); Farsi renders Vazirmatn. The owner's 2.jpg (Latin content): the editor visibly switches to mono while the reading view renders Vazirmatn — "the font changes which i dont like." Seats: `EditorSheet.tsx:829` (env paste), `:849` (doc paste), `:872` (the item value field), `:1080` (the field values).
- **No rich text for items:** the item content field is a plain multiline TextInput (2.jpg: "a raw text-only editor; formatting depends entirely on typing markdown manually"). The document editor already carries the Plain/Rich pair + `RichDocEditor` (`DocumentEditorSheet` + `RichDocEditor.tsx`); the desktop's value field carries rich (the `valueField.richHint` family) — the phone is behind its twin.

## A6 — the header/text boundary (4.jpg)

`ui/EntryDetail.tsx:106+` — `DetailShell` renders the header row (`px-4 pt-4`, back + identity tile + actions) directly over the content column with **no divider and no top separation**; the header surface and the page canvas are near-identical tints. 4.jpg's read: "0–4px of vertical gap... nothing visually closes the header region... the two regions read as one continuous surface." All three detail variants (item/group/document) share the shell, so one boundary fix covers them all.

## A7 — favorites: the list stars go, the detail star must work (5.jpg)

- **The list star:** `ui/EntryRow.tsx:160-165` — a small blue outline star inline BEFORE the title on every pinned row (5.jpg), rendered wherever the shared row anatomy renders (the Library tree, Recent, Favorites).
- **The detail star:** `StarAction` (`EntryDetail.tsx:301-329`) at three seats (ItemDetail `:813-815`, GroupDetail `:1170-1172`, DocumentGroupDetail `:1362-1364`), wired through `LibraryHome.tsx:483-497` (`toggleFavorite` — the `updateItem`/`updateGroup` patch `{pinned}` + `refresh()`).
- **The bug:** the owner reports the item-page star does not toggle on the phone. Root cause unknown at audit time; the recorded candidates: (a) the patch verb silently refusing `pinned` (the `catch {}` swallows refusals — the vault's read-only banners are the only voice), (b) the detail stack holding stale row objects after the model re-read (`favorite={top.row.pinned}` — `LibraryHome.tsx:571,588` — the stack rows may not re-resolve when the model does), (c) a device-only event path. The §139 A7 discipline applies: reproduce → diagnose → fix; a star that works in the harness but not on the device is exactly what the device checklist must catch.

## A8 — the icon/emoji picker does not work on the phone

`ui/EditorSheet.tsx:603-632` — the header's identity tile (the "avatar placeholder") is a Pressable: tap → `IconPickerLevel` (`:690-702`, the §135 lucide pack) or `EmojiPickerLevel` (`:708-720`, the §88 emoji level) as in-sheet swaps (the CategoryPicker pattern). The harness renders these seats fine (the M2 "editor-switcher-emoji" captures) — the owner's failure is device-side. Recorded candidates: the emoji font probe (`core/emojiProbe.ts` + `EmojiProbeText.tsx` — the system-glyph availability check misbehaving on Android, an empty picker), the in-sheet level swap's mount, the tile's hit area. Reproduce on a real device before touching anything.

## A9 — Copy/Share placement: consistently above the text

- **ItemDetail** (`EntryDetail.tsx:855-938`): the Content card renders FIRST; the value Copy (`:910-918`) and the ShareRow (`:922-938`) come AFTER the text — **below**.
- **GroupDetail** (`:1184-1198`): Copy + Share sit ABOVE the members well. **DocumentGroupDetail** (`:1380-1410`): Copy + Edit-document + Share sit ABOVE the document card (`:1430`).

The inconsistency is in the code, exactly as the owner observed. The owner's rule decides it: **above the text field** — the item detail joins the group/document order.

## A10 — the rich-doc toolbar is broken (6.jpeg)

`ui/RichDocEditor.tsx:629-645` — the toolbar container is `flex-row flex-wrap gap-2`: at phone widths the ten `ToolButton`s wrap into two accidental rows (6.jpeg: 8 + 2, the orphan row left-aligned with empty space to its right). The glyphs are TEXT characters:

- B / I / U / S with font classes — the italic "I" under its `italic` class reads as a bare slash;
- "•" (bulleted) and "1." (numbered);
- **the three align buttons render the same dot seated left/center/right in a `w-8` box** (`:641-643`) — 6.jpeg's "tiny, faint dots... visually near-identical and functionally indistinguishable... a button containing only a tiny dot pushed to the right edge."

The functional half of the complaint is credible in the code's own words: the composer rides per-block TextInputs and `onKeyPress` — "the software keyboards' best-effort channel" (`:530-531`) — so device-side behavior (selection, backspace-merge, flag toggling) must be reproduced and verified control by control.

## The VLM evidence, one line per picture

1.jpg — the item detail: the full-length Content card clipped under the tab bar, no expand affordance; the raised header copy square; the key glyph at the tab bar's right. · 2.jpg — the edit screen: a clearly monospace body editor, no formatting toolbar, the content scrolling under the system nav bar. · 3.jpg — the shadow inventory: the copy tiles' halo, the cards' ambient read, the header key (the owner's circle), the flat search/sort/add row as the contrast case. · 4.jpg — the header/text junction: no gap, no divider, near-identical tints. · 5.jpg — the inline title-prefix stars (2 of the rows), the embossed copy tiles. · 6.jpeg — the toolbar: two wrapped rows, the dot-cluster, the clipped right-align dot, the slash-italic.

## What this round does NOT touch

The desktop repo (its shadow language and its editor are its own design); the reading view's raw-markdown rendering visible in 1.jpg (not asked — a markdown renderer is a product decision, recorded as out of scope); `KeyGlyph`'s lock-screen/mask seats (D18); the vault format (A3 is a verb over `lastUsedAt`; A5 stores only the keeplist HTML the document editor already writes today).
