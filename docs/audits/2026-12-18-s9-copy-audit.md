# S9 the copy-control audit (the MASTER-SPEC mandate: remove duplicate Copy controls only where genuinely identical)

**Date:** 2026-12-18 · **Session:** S9 (the UI/UX refinement round's Android half) · **Method:** the audit BEFORE any removal (the desktop S6/S7 discipline — S6 audited the item sidebar's pair and found NO identical pair; S7 audited the document group's pair and found one).

## The inventory (every copy affordance, by surface)

| Surface | The copy affordance | The verb dispatched |
| --- | --- | --- |
| Library/Tree/Favorites/Recent rows (EntryRow) | ONE `CopyGlyph` button per row | `copy` `{kind, id}` — the row's own kind/id |
| The same rows, long-press action card | ONE "Copy" row in the card | `copy` `{kind, id}` |
| QuickSheet item rows | TAP the row = copy (the 3-tap fast path; no visible copy button) | `copy` `{kind, id}` |
| QuickSheet group rows | the explicit "Copy group" `CopyGlyph` affordance + the drill chevron | `copy` `{kind: "group", id}` |
| QuickSheet rows, long-press action card | ONE "Copy"/"Copy group" row in the card | `copy` |
| ItemDetail | ONE primary "Copy value" button | `copy` `{kind: "item", id}` |
| GroupDetail (classic) | ONE primary "Copy all as markdown" + per-member `CopyGlyph`s | `copy` `{kind:"group", id}` / `copy` `{kind:"item", member-id}` |
| DocumentGroupDetail | ONE primary "Copy document" | `copy` `{kind: "group", id}` |
| ItemDetail / GroupDetail ShareRow | the OS Share sheet | `Share` — a DIFFERENT surface (the system share, not the clipboard) |
| EntryExportRows | md/txt/json exports | `exportEntry` — a different verb, read-only |
| EditorSheet / DocumentEditorSheet | NO copy control at all | — |

## The verdict

**No genuinely identical duplicate Copy pair exists on any single mobile surface.** Every visible surface carries exactly ONE prominent copy affordance; the neighboring copy-shaped controls are different actions (`Share` = the OS sheet, `exportEntry` = file exports, per-member copies = different targets). The long-press action card's Copy row is the mobile's hidden rare-action surface (the desktop's ⋯-overflow equivalent — S6's relocation philosophy, already native here: the card is invisible until long-pressed).

**Nothing removed.** The mobile already satisfies the MASTER-SPEC's "One prominent Copy where duplicate controls are identical" — the same audit outcome the desktop's S6 had for its item sidebar (the audit there found "Copy value" ≠ "Duplicate item" — different verbs — and relocated the duplicate; the mobile has no visible duplicate to relocate in the first place).

## The touch-map red lines honored (nothing changed)

- Tapping an item row copies IMMEDIATELY (the 3-tap fast path) — untouched.
- The QuickSheet group row's explicit Copy-group affordance — untouched.
- Every copy dispatch's privacy semantics (§5.2 formats, masking, the clipboard verdict) — untouched (this session never edits a `copy` path).
