> Agents: read AGENTS.md in the repo root first, and follow it for this whole task.

# Spec — the phone's UX Round 14 mirror: the eleven asks, the phone's shapes (NO release this session)

**Date:** 2026-12-25 · **Repo:** `assadigit/Clavis-mobile` (the phone twin) · **Map:** the desktop's flown UX Round 14 — its spec `docs/specs/ux-round-14.md` (THE CONTRACT), its DECISIONS **§175–§176** (v1.47.0)
**Audit (this repo):** `docs/audits/2026-12-25-ux-round-14.md` — read it first; every seam below is located there with file:line on this tree.
**Session scope:** the phone's mirrors BUILT and verified — pins + VLM captures + the six gates + the ledger close. **NOT this session: the version stamp, the tag, the release** (the phone v0.40.0 flight is its own session per the owner's working order). The desktop's spec wins when this prompt and it disagree.

## Goal

The phone mirrors the desktop's eleven-ask round in the phone's own shapes: the copy affordances' prominence + the pale shadow, the header identity's tile treatment, the value seat's explicit Edit pencil, the note disclosure's labeled pill, the note-bearing chip on the detail's meta row, the custom-fields bordered wrapper, the chevron honesty gates. The N/A set (A6/A7/A8) is recorded with reasons — no silent skips.

## M1 — the shapes (A1 + A2)

**A1 — the copy affordance's prominence + the pale shadow.**
- `packages/tokens/src/tokens.ts` gains `actionShadow` (light: `"0 1px 2px rgba(0, 0, 0, 0.06), 0 4px 12px rgba(0, 0, 0, 0.08)"` — the desktop's `--shadow-action` verbatim) and `actionShadowDark` (dark: `"0 1px 2px rgba(0, 0, 0, 0.28), 0 4px 12px rgba(0, 0, 0, 0.35)"` — the desktop's dark `.28/.35`), beside `glassShadow`/`overlayShadow` (the shadow-string family the tokens file already carries; the token lint's hex/px rules pass by construction — the strings are not hex literals and the file is the one file they may live in).
- The three copy seats grow the glyph and gain the shadow, through a shared recipe so one class-string serves all: **`EntryRow`'s copy box** (`h-4 w-4` → `h-5 w-5` glyph + the shadow), **the group member row's copy box** (`EntryDetail.tsx`), **the QuickSheet group row's copy box** (`QuickSheet.tsx`). The boxes keep `min-h-11 min-w-11` (the 44dp platform rule — already met; the box never needs to grow). The `CompactCopyButton` (the detail card's field rows + the heading's name copy) joins the family — one recipe, every copy affordance speaks it (the desktop's own "the shadow rides the copy family" rule, its three seats mirrored onto the phone's four).
- RN has no `box-shadow` CSS class in NativeWind's default set; the recipe rides the `style` prop (`shadowColor`/`shadowOffset`/`shadowOpacity`/`shadowRadius` + `elevation`, RN's own shadow shape) derived from the token string's parsed values, or a shared `actionShadowStyle(dark)` helper in a small module (`packages/app/src/ui/shadow.ts`) reading the token. **The token is the source; the helper parses it** (never a hand-typed second value — the pin asserts the helper's output matches the token's numbers).

**A2 — the header identity's tile.** The `DetailShell` header's identity cluster (`EntryDetail.tsx:151-181`): the emoji/brand/lucide identity renders inside the **lg `EntryTile` well** (`h-10 w-10`, the phone's own lg size) with the stronger line (`border-wellLine`… no — the well's own recipe gains `border border-line` — the tile family's bordered form), so the header reads "identity tile, quiet actions". The identity branch order stays the chain's own (brand → lucide → emoji → the type glyph) through ONE new `HeaderTile` render path in DetailShell; the row-level tiles stay unchanged (rows stay compact — the desktop's own rule). The 48/34 ladder itself is the desktop's 36px-row rhythm — the phone's 40dp lg well is its recorded divergence (the audit's note).

**Acceptance (M1):** the captures (both themes) show the copy boxes at the larger glyph with the pale elevation reading visibly but quietly; the detail header's identity inside the tile well; the rows' rhythm unchanged (44dp boxes, no row growth). Pins: the token pair exists with the desktop's exact strings; the shadow helper's parsed numbers match the token; the three seats' source scans (the glyph class + the shadow helper's call); the header tile's source scan.

## M2 — the editors (A3 + A4 + A5)

**A3 — the value seat's explicit Edit pencil.** `ItemDetail`'s value card (`EntryDetail.tsx:764-802`): the card's header row gains the **Edit pencil icon-button** (a new `IcPencil` in `icons.tsx` — the lucide `pencil` mark through the same `withClasses` bridge, the IcStickyNote precedent) beside the Reveal/Hide text-button, **rendered only in the revealed state** (the masked state shows Reveal only — the desktop's rule: never an Edit that would first reveal anyway). The pencil routes to the SAME `onEdit` the header's EditAction speaks; read-only vaults never see it (the §86 rule — the header's Edit already hides there). The reveal's no-transformation contract is the phone's existing shape (the card never transforms — the audit's verified finding) — the pin asserts the card's single-node, content-swap shape (the source scan: one card, one branch, no conditional wrapper swap).

**A4 — the note pill's label.** `EditorSheet`'s note disclosure (`EditorSheet.tsx:813-851`): the icon-button grows into the **labeled pill** — the IcStickyNote glyph + the `editorFields.note` word inside the bordered box (the pill's full box stays the pressable — it already is), keeping the two-way `aria-expanded` (already true), the content-seeded open (already true), the filled brandSoft state when open-or-content (already true). Zero new strings (the key exists en+fa). The desktop's "Note · Optional" wording stays the phone's own single word ("Note"/«یادداشت» — the phone's compact pill, its own recorded shape).

**A5 — the note-bearing chip.** `ItemDetail`'s meta chips row (`EntryDetail.tsx:755-762`): a **note chip** renders when `row.note !== ""` — the IcStickyNote glyph + the `detail.note` word inside the MetaChip shape, as the row's LAST chip. Zero new strings (the key exists en+fa). The chip is a signal, not a control (the phone's detail is a read surface — the audit's recorded divergence from the desktop's live affordance).

**Acceptance (M2):** the captures (both themes) show the pencil beside the revealed value; the labeled note pill collapsed/expanded; the note chip on a noting item's meta row and its absence on a note-less one. Pins: the pencil's presence rule (revealed-only, read-only-hidden — the source scan); the pill's label + the two-way state (the source scan + the existing editorGuard pin suite stays green); the chip's `note !== ""` gate (the source scan).

## M3 — the additive seats (A10 + A11 + A9's README + the N/A records)

**A10 — the custom-fields wrapper.** `EditorSheet`'s Custom fields section (`EditorSheet.tsx:1046-1122`): the whole section (the FieldLabel header row, the empty "No custom fields" line, the field rows, the Add field button) wraps in **the bordered card family** — `rounded-xl border border-line bg-surface p-4` (the value card's own recipe), the empty line INSIDE, the Add button inside the box. Zero behavior change (the add/remove/edit flows, the a11y labels, the strip guard — byte-today).

**A11 — the chevron honesty.** Two gates:
- The tree's FOLDER rows (`TreeList.tsx:375-388`): the chevron renders **only when `item.expandable`** (the `libraryTree.ts:339` `hasContent` truth — already derived, already carried on the row, currently ignored by the render). The reserved `min-w-6` slot stays (the tree's own alignment convention — the childless folder keeps the slot, loses the icon).
- The QuickSheet's `drills` chevron (`QuickSheet.tsx:655-663`): the gate — a classic group row drills only when it carries members (the `QuickRow` gains the truth; `quickSheetModel.ts` derives `memberCount > 0` — the model already computes the count for the preview line), an EMPTY folder/category row loses the chevron (the model's `entryCount`), a folder WITH entries keeps it. Document groups keep theirs (they always have the document to drill into).

**A9 — the artist README.** `docs/assets/artist/README.md` — the desktop's Appendix A commission list mirrored verbatim (its own file, the same 11-row table + style constants), with the phone's swap-in note (the list serves both apps; the phone's empty states swap in their own later round). Zero component changes.

**The N/A records (no silent skips):** A6 (the phone's NewSheet already carries the folder create — pinned), A7 (the long-press card already carries the phone's superset of the desktop's three verbs — Copy/Edit/Delete + pin; the check recorded), A8 (the phone's detail carries no editor-footer cluster to relocate; its heading already carries the copy affordance — the audit's note, pinned). Each lands in the DECISIONS entry with its reason.

**Acceptance (M3):** the captures (both themes) show the custom-fields section as one bordered box (empty state inside); the childless folder row with NO chevron, the membered row with the working one. Pins: the wrapper's containment scan; the two chevron gates' source scans; the NewSheet folder row's pin; the A8/A7 shape pins.

## The pins suite

One new file `packages/app/src/core/uxRound14.test.ts` (the node-pure + source-scan discipline — the elevenAsks precedent), one file per cluster or one combined file with `describe` blocks per ask. Every ask's DOM pin lands as vitest pins:
- A1: the token pair's exact strings (the desktop's values verbatim); the shadow helper's parse (the numbers match the token); the three + CompactCopy seats' source scans (`h-5 w-5` + the helper call); the row's 44dp unchanged (`min-h-11 min-w-11` still present).
- A2: the header tile's source scan (the identity inside the lg well); the row tiles unchanged.
- A3: the pencil icon exists (`IcPencil` in icons.tsx); the revealed-only gate + the read-only hide + the `onEdit` route (source scans); the one-card/no-swap shape.
- A4: the pill's label + glyph + the two-way press (source scans).
- A5: the chip's `row.note !== ""` gate + the glyph + the existing key (source scans).
- A6: the NewSheet rows include `newMenu.folder` (the already-built pin).
- A7: the ActionCard verbs' presence (Copy/Edit/Delete rows — source scans on the four cards).
- A8: the detail's heading carries the name copy + the star + Edit; no footer cluster exists (the source scans of what IS).
- A10: the wrapper's containment (the label + empty line + rows + Add button inside the one box).
- A11: the two gates (the folder row's `expandable` conditional; the sheet's `drills` gate) + the pure truth derivations where extractable (`quickSheetModel`'s has-members truth — a pure pin).

## Gates + captures + the ritual

- **The six gates on every checkpoint tree**: typecheck ×4 · vitest (752 → grows with the pins) · ESLint · token lint · AA 34/34 · `check:version` 0.39.0/45 (unchanged — no stamp this session).
- **The harness captures** (the `r6-phone-capture.mjs` pattern, both themes, BEFORE at the round's open + AFTER per cluster): the detail stage (`?item=` the note-bearing + note-less fixtures), the editor stage, the library stage (the tree's chevron truth), the recent stage (the copy box). The fake-vault gains one note-bearing item (the A5 fixture) if none exists.
- **The VLM review** of the AFTER captures (the `z-ai vision` CLI, the §146 family question): the copy boxes' prominence, the header tile, the pencil, the pill, the chip, the wrapper, the chevron honesty — one review per cluster or one combined at the close.
- **Commits + pushes at every checkpoint** (the AGENTS §4 discipline). The close: DECISIONS §154 + CHANGELOG + HANDOFF + BUILD_LOG.

## Out of scope (recorded)

- The version stamp, the tag, the release workflow — the release session's own (phone v0.40.0).
- The §147/§148/§149/§151 deferred mirrors (their own lanes).
- Any Go changes (none exist on the phone — the repo is TS-only; the gofmt rule is a desktop-side artifact, N/A here).
- The desktop's A7 icon'd menu verbs (the phone's ActionCard is text-led — the phone's own idiom, recorded in the audit).

## Done-criteria checklist

- [ ] The audit committed (`docs/audits/2026-12-25-ux-round-14.md`).
- [ ] This spec committed.
- [ ] M1 built + pinned + captured + gated + committed + pushed.
- [ ] M2 built + pinned + captured + gated + committed + pushed.
- [ ] M3 built + pinned + captured + gated + committed + pushed (A9's README + the N/A records inside).
- [ ] DECISIONS §154 + CHANGELOG + HANDOFF + BUILD_LOG closed and pushed.
- [ ] NO version stamp, NO tag, NO release (the release session's own).
