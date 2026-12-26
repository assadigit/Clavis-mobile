# Audit — Round 15's phone mirrors (the four real seats + the N/A set)

> The owner's correction round (ghj/565656/66/j.png), audited against the
> phone's own seats before any build. The desktop's round is the contract
> (its repo: docs/specs/ux-round-15.md + DECISIONS §177, flown as v1.48.0);
> this file is the phone-side applicability map's own audit — DECISIONS §157
> queued the four real mirrors; this audit locates every seam at file:line
> on the tree at ffc97fc.

## The four real mirrors — the seats

### M1 — the avatar-as-trigger (ask 3)

The desktop retired the separate Sticker trigger; the editor's own
avatar tile IS the picker trigger (`EntryTile asButton` — its
item-editor.tsx:1176). The phone's editor carries the SAME tile+trigger
pair shape, with its own divergence already recorded: the phone keeps the
§139 A10 segmented Icon|Emoji switcher (one mark per entry) which the
desktop does not carry — the phone's picker is TWO levels
(IconPickerLevel for `iconName`, EmojiPickerLevel for `icon`), so the
avatar tile opens the ACTIVE side's level.

- The trigger seat today: `packages/app/src/ui/EditorSheet.tsx:960-1015`
  — a full-width `INPUT_CLASS` pressable row (the §139 A10 trigger) with
  the chevron, inside the Advanced section (`advancedOpen`, collapsed by
  default per §122).
- The avatar seat that replaces it: the editor has NO title-row avatar
  today (the desktop's item-editor title row carries EntryTile; the
  phone's editor header is Cancel | title | Save with no tile —
  EditorSheet.tsx:577-607).
- The mirror, phone-shaped: the editor header grows the entry's own lg
  EntryTile (the identity the desktop renders in its title row — the
  phone's A2/§154 HeaderIdentityTile's own 40dp shape is the precedent),
  the tile is the picker trigger (readOnly never applies here: the editor
  only opens writable), the §139 A10 trigger row RETIRES (the
  desktop's own move — the separate trigger dies), the switcher survives
  as the PICKER's own top control (it picks which SIDE opens when the
  tile is tapped — the phone's two-level picker reality).
- What must survive: the a11y pair (the tile's label names the side it
  opens — `iconPicker.pickTitle` for icon, `iconTriggerEmoji` for emoji),
  the one-mark invariant (picking a side clears the other's state — the
  §139 A10 mutual exclusion moves into the picker level's commit paths,
  which already clear: `EditorSheet.tsx:630-655` each level's onPick/
  onClear commits its own side only... the mutual-exclusion lives in the
  switcher today, so the levels' commits must carry it now — a `brand:` or
  lucide pick writes `iconName` AND clears `icon`; an emoji pick writes
  `icon` AND clears `iconName`; either clear keeps its side's empty state).

### M2 — the un-bold (ask 5)

The desktop's find: its base `.clavis-btn` carries `weight-medium`, so
"Value visibility in the app" read BOLD; the round dropped the disclosure
to `--weight-regular`. The phone's seat: `EditorSheet.tsx:1198` — the
visibility disclosure is a plain `Pressable` whose label rides
`text-base text-ink` — **NOT bold today** (no font-medium on the row's
own Text; the phone's button family has no base weight-medium). The
audit's verdict: **N/A-checked** — the phone's disclosure already reads
regular; the mirror is a PIN (the pin asserts the seat carries no weight
class), not a change. Recorded so it cannot silently regress.

### M3 — the delete rule (ask 9b)

The desktop's shape: every deletion toast carries UNDO (where a verb
exists) + a close button + 5s (was 8s, no close). `deleteCategory` joins
the undo ring on the Go side (the snapshot + the re-parented children +
the unfiled entries restore exactly); trash purges carry close-only, NO
undo (the tombstones are gone — the trash WAS the undo: the recorded
boundary).

The phone's seats, at file:line:

- **The toast hold**: `Toast.tsx:26` `TOAST_MS = 2500`; the undo toasts
  ride `UNDO_MS = 8000` duplicated at `LibraryHome.tsx:87`,
  `FavoritesView.tsx:34`, `RecentView.tsx:32`, `TabShell.tsx:74` —
  the 8s → **5s** change lands once per surface (4 sites), riding the
  existing `undoDelete` verb.
- **The close button**: the phone's `Toast` (Toast.tsx:41-74) carries a
  text + optional action; it has NO close ✕ today. The mirror: a leading
  ✕ button (IcX, `min-w-11 min-h-11`... the toast is compact — a 44dp
  close inside a 2-line-tall toast reads wrong on the phone; the phone's
  own compact idiom: a plain icon-only Pressable `h-9 w-9` with the
  shared Close word as its a11y label, the `quick.close` string, en+fa
  already present at strings.ts:640 / strings-fa.ts:479).
- **The folder delete's undo**: the phone's `deleteCategory`
  (service.ts:886-889 → store.ts:2292) returns NO undoToken today — the
  store deletes the category directly (no snapshot, no ring). The
  desktop's own round EXTENDED its Go store's ring to categories. The
  phone mirrors: `DeleteCategory` joins the TS store's undo ring (the
  snapshot as a VALUE copy — the desktop's own find: the filter reuses
  the slice's backing array, a pointer into it gets overwritten; the
  collateral lists: CatChildIDs + CatEntries(item|group)), `UndoDelete`
  grows the KindCategory branch (the restore: the folder itself, the
  re-parented children re-filed, the unfiled entries re-filed — a
  deleted-again entry skipped, a re-created child keeps its own parent),
  the service verb returns the undoToken, and `TreeList.tsx:901`'s
  deleteFolder rides it (the plain toast becomes the undo toast).
- **The purge boundary, honestly recorded**: the phone's TrashView
  purge/empty (TrashView.tsx:77-82) is ALREADY permanent-by-design (the
  purge drops the entry for good — `PurgeEntry`/`EmptyTrash`, no undo
  verb exists, the tombstones keep it that way). The mirror: the purge
  toasts gain the close ✕ at 5s, NO undo — the recorded boundary, the
  desktop's own wording. The vault DELETE (VaultSwitcher's §139 A7 —
  deleteVaultEntry removes the registry entry AND the folder) is the
  other permanent boundary: its confirm dialog already names the
  permanence; it keeps its ConfirmDialog (a modal IS the phone's ask-
  first surface for unrecoverable deletes) and stays out of the undo
  family — recorded as the boundary, not a gap.

### M4 — the emoji tofu + the picker close (ask 9a)

The desktop: a canvas glyph probe filters unsupported codepoints at load
(measure each emoji's rendered width against a private-use baseline —
`\uE000`, no font carries it; an equal width means no glyph on THIS
machine), plus a close ✕ on both pickers.

- **The probe, phone-shaped**: RN has no canvas; the phone's mirror is a
  **Text-measure probe** — render the emoji and the PUA baseline through
  the platform's own text measurement (`onTextLayout`'s measured width /
  RNW's canvas in the harness). The honest phone answer: a module-level
  `supportsEmojiGlyph` that measures once per glyph family against the
  `\uE000` baseline width through a hidden measuring `<Text>`; the
  filter runs at the picker's dataset build (the same
  `dataByGroup → CATEGORIES` map in EmojiPicker.tsx:35-38), dropping
  unsupported cells and empty groups. The filter must be HONEST per
  machine: on Android the system emoji font carries nearly all of the
  set (the owner's tofu report was the DESKTOP's Segoe font); the probe
  stays in place so any gap on any device filters itself. The fallback:
  a probe that cannot measure (the measure returns nothing) leaves the
  dataset unfiltered — the desktop's own fallback discipline.
- **The close ✕**: both phone picker levels (EmojiPickerLevel,
  IconPickerLevel) carry only the ‹ Back row today. The mirror: a
  trailing ✕ Pressable in each level's header row (IcX + the
  `quick.close` word as a11y label — the shared Close word, en+fa
  present), wired to the sheet's own close path (the level's `onBack`
  is a one-level pop; the ✕ is the LEVEL's own dismiss — on the phone
  the pickers are in-sheet LEVELS, so ✕ = the same back-without-commit
  the Back row carries... the desktop's ✕ closes without touching the
  draft; the phone's Back row IS that verb — so the ✕ rides BESIDE the
  back row as the visible icon affordance the owner asked to see).

## The N/A set (the §157 map, re-verified — no silent skips)

1. **The heading copy twin** — the phone's detail sheet never carried the
   name-copy twin beside the title (the copy affordance lives in the
   detail's value/heading rows per §137 M3 ask 15 — one copy surface).
   N/A.
2. **The Pen launch icon** — the phone has no fullscreen editor launch
   (its editor IS the full-screen Modal). N/A.
3. (ask 4) **The shadow sweep** — the phone took `--shadow-action` on
   its whole copy family deliberately (§154 A1's one-family rule, the
   VLM-reviewed shape); the desktop's round-15 sweep is its own
   correction of ITS over-application. The phone's family is its own
   recorded shape — no mirror. N/A.
4. (ask 6) **The min-width rule** — no resizable columns on the phone.
   N/A.
5. (ask 7) **The right-click menu** — no pointer right-click on touch.
   N/A.
6. (ask 8) **The note pill border→container** — the phone's note seat is
   its own §122/§154 pill (labeled, brandSoft-filled — the recorded
   divergence from the desktop's bare pill); its round-14 shape is the
   phone's own, already VLM-reviewed. N/A.
7. (ask 9c) **The Plain/Rich compact pair** — the phone renders no
   rich/Plain toolbar pair (its own round-11 audit's N/A). N/A.

## The gates + the flight

The six gates on every checkpoint; the lane is **v0.41.0/vc47/bn47**
(the §147-151 convention; v0.40.0 has flown, the lane is clear). The
§129 conductor ritual: the D52 five-place stamp, build-all.sh's aapt
guards SAYING 47/0.41.0, `release-v0.41.0.yml` armed with the v0.40.0
copy's push trigger retired the same push, the paste-ready notes, the
six gates re-run on the stamped tree BEFORE the push, then the arming
push → the workflow → the byte-verify → releases/latest ritual, then the
ledger close (DECISIONS §158 + HANDOFF + CHANGELOG + BUILD_LOG).
