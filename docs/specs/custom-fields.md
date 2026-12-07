# Spec — custom fields on items (the postal-code case) — BOTH platforms

> Agents: read AGENTS.md in the repo root first, and follow it for this whole task.

Status: **DECIDED — the owner answered (§116, all five as recommended);
every open decision below is collapsed to its confirmed option.** The
implementation opens per §116.7: the desktop repo first (its own session
under its own AGENTS.md — its v1.17.0 learns `fields` + `visibility` +
the §88 `icon`), then the mobile port + UI here (v0.14.0 /
versionCode 15). Roadmap Phase 2.5 (§111.6); audit:
`docs/audits/2026-12-03-phase-2.5-vault-models.md`.

## Goal

Items gain user-defined **custom fields**: ordered `name → value` pairs the
owner adds per item, alongside the fixed Name/Value/Key/Note shape — the
postal-code case: an item whose whole point is "Postal code x" → "4656757",
where the dotenv `key` is noise the owner should not have to see, and other
items grow fields the fixed shape never had (expiry date, city, account
number, …). Works identically on the desktop and the phone; one vault file
round-trips.

## What the owner asked (verbatim intent, §111.6)

- "some items only have name: like Postal code x and value: like 4656757, so
  key is not relevant here, we need to add an option (for both desktop and
  mobile) so user can create custom fields based on it's needs."

## Scope (when answers land)

- The vault model: a fields container on Item (schema decision below).
- The D12 envelope's treatment of custom field values (decision below).
- The editor UI on both platforms; the mobile dirty-close guard's draft.
- Copy semantics (item copy / group dotenv copy / markdown export).
- Search/index treatment of field names.
- Import/export round-trips (backup, fragment, markdown/TXT).

## Out of scope

- Custom fields on **groups** (the document mode has no fields; a group's
  members are items — fields ride the items). Can be revisited later.
- A schemaVersion bump past 1 unless the owner explicitly chooses it below.
- Any new permissions, sync, or network behavior (D7/D9 untouched).
- Per-field visibility (per-item visibility is the sibling spec
  `per-item-visibility.md`; if the owner wants per-field visibility here,
  say so — it multiplies the envelope work).

## Current state (from the audit)

- `Item` (Go model.go:76 / TS model.ts:101) is a fixed 15-field struct;
  `omitempty` additions are the established growth precedent (§40/§44/§51/§88).
- Both loaders rebuild items field-by-field (Go normalize.go:108 / TS
  normalize.ts:173) — **both old readers strip unknown fields on re-save**.
- The `key` field is cosmetic-optional today (`""` is stored; the dotenv
  copy rewrites an empty key to `KEY`). A postal-code item can be stored
  today — the gap is presentation (an irrelevant Key row in the editor)
  and structure (no place for extra pairs).
- The envelope shadows `value` to "" and carries `valueLast4`; `getValue`
  is a single-value on-demand read (T3, once per editor mount).
- The desktop `uiItem` embeds `store.Item` — a slice-valued `fields` field
  crosses into state **unless the redaction copy strips it**; the mobile
  port must emit the same shape.

## Decision 1 — schema approach (DECIDED — owner Q1 = A, §116)

**The additive `omitempty` field, `schemaVersion` stays 1** —
`fields?: Array<{ name: string; value: string }>` on Item (Go:
`Fields []CustomField `json:"fields,omitempty"``; TS: optional). Precedent:
§40/§44/§51/§88. Byte rule: vaults without fields stay byte-identical.
The old-reader strip hazard is managed by release sequencing (decision 2),
never by the file; D3 keeps its letter as written. Considered and not
chosen: the `schemaVersion` 2 bump + migration (old readers would refuse
writes instead of stripping, but it is a coordinated 2.0.0 major event by
§52, a real migration path for a first growth, and a permanently heavier
format) and the A-now-B-reserved tripwire variant.

## Decision 2 — release sequencing (DECIDED — owner Q2 = A, §116)

**The lockstep window:** desktop v1.17.0 and the mobile release that
learns fields (v0.14.0 / versionCode 15, §116.6) ship before any vault
carrying fields crosses devices; both releases carry the same feature
note. The owner is the only vault-mover — "lockstep" = update both
apps, then use the feature. Considered and not chosen: desktop-first
with a gap (between the releases the phone strips desktop-written fields
on re-save — the same shape as the live §88 icon hazard, but data) and
mobile-first (rejected by the recorded direction, §111.6).

**The standing hazard, folded into v1.17.0:** the desktop at v1.16.0
does not know the mobile's §88 `icon` field and strips icons today — the
desktop release that learns `fields` learns `icon` in the same version
(one sequencing fix, not two).

## Decision 3 — the D12 envelope's treatment of custom field values (DECIDED — owner Q5 = A, §116)

**Secret-class: redact + on-demand read.** State carries NO field values;
the item's state view carries only `fieldsCount` (and the field NAMES,
which are metadata like `name`/`note` are — names cross in state unredacted,
same as the item's own `name`/`key`/`note` today). The editor's
once-per-mount read grows to return the item's value + its fields (or a
sibling on-demand read — settled at implementation). No per-field last4
hints in v1 (rows don't show fields; the hint has no consumer). D12's
letter holds. Considered and not chosen: metadata-class values crossing
in state (any leaked snapshot — logs, screenshots, JS-heap dumps — would
carry secret-shaped data; rejected on the roadmap's own threat-model
line) and the per-field secret flag (strictly more schema + more UI;
revisit only if per-field masking granularity is wanted). The +1
(visibility also governing field values) was NOT invoked — field values
follow this rule, visibility governs the item's value only.

## Decision 4 — editor UI (DECIDED — owner Q4 = A, §116)

**A "Custom fields" section in both editors** — under Note: rows of
(name input, value input, remove); "+ Add field" appends; order is the
array order (drag-to-reorder later, not v1). Considered and not chosen:
category templates (categories define field-name templates — more
structure, more sessions, later first value) and a free-form parsed
text area (cheapest, but unstructured: no per-field copy, no validation).

## Decision 5 — the postal-code presentation (DECIDED — the presented Q4-A; this spec's option C, §116)

**Custom fields make it harmless.** A postal code is "Name: Postal code",
"Value: 4656757", Key left empty, and the editor's Key row stays where
it is — no extra mechanism; the custom-fields section IS the option the
owner asked for. (Letter mapping, recorded so it is never collapsed
wrongly: the presented Q4-A folded this spec's Decision 4 A + Decision 5
**C** + the visibility spec's Decision 2 A — §116.4. This decision's own
option A was the rejected hide-the-Key-row variant.)

## Decisions settled in this spec (mine to make, cheap/reversible)

- Field names are searched like `note` (the index's name/key/note tiers
  gain the field names; **field values are never matched** — the search
  index's values-never-matched rule extends to field values, D12-adjacent).
- `fields` marshals as an array of objects in insertion order, `omitempty`
  (absent when empty) — the §88 pattern.
- Duplicate field names are allowed (the dotenv dedupe rule applies at
  copy time, not storage time — same philosophy as the key).
- The dirty-close guard (mobile) compares fields by sequence equality;
  the desktop guard compares its draft the same way.

## Copy semantics (CONFIRMED — riding owner Q5 = A, §116)

- **Item Copy** stays exactly "copy the value" (one tap, the core action —
  no change).
- **Group dotenv copy**: custom fields ride the block as extra lines after
  the item's own line — `FIELDNAME=value` (the field name uppercased +
  deduped through the existing `_2` suffix rule; an empty field name
  becomes `FIELD`).
- **Markdown export**: item `.md` gains one header line per field
  (`field.<name>: <value>`) — the byte format settled by §116.5's rider;
  import tolerates the absence (old exports keep working).

## Step-by-step plan (both platforms; the desktop repo first — Q2 = A lockstep, §116)

1. **Desktop repo (its own spec/session per its AGENTS §3):** model +
   normalize (fields, learn `icon` too) → redaction decision wiring →
   item-editor UI → search index → copy/markdown semantics → tests.
2. **Mobile core:** port the model/normalize/service changes 1:1 (the
   parity fixtures grow a fields case) → the editor draft + guard + T3
   fetch story → the dispatch surface (NewItem/ItemPatch: fields with
   `undefined = unchanged`, `[] = clear`).
3. **Mobile app UI:** EditorSheet's fields section (strings first, §8.2
   table grows), detail-surface presentation (field names visible, values
   masked per the per-item visibility spec's outcome).
4. Six gates green on mobile; the desktop's own CI green; both
   round-trip fixtures byte-verified (phone → desktop → phone with fields
   intact).
5. Version: the desktop release and the mobile release that first carry
   fields are noted as a pair in both changelogs (decision 2's answer
   rides this).

## Done-criteria checklist (to check one by one when built)

- [x] Owner's answers to Q1–Q5 recorded in DECISIONS (§116 — the spec's
      decision sections collapse to one option each).
- [ ] Desktop implementation session completed under the desktop AGENTS.md
      (its own audit/spec per its §3 if anything new surfaces).
- [ ] A vault with fields round-trips phone → desktop → phone byte-exact
      (fields intact, old vaults byte-identical when untouched).
- [ ] Old-reader behavior verified against the chosen sequencing option.
- [ ] The envelope invariant test: a state snapshot with a fields-carrying
      item contains NO field values (or exactly what decision 3 chose).
- [ ] Editor UI on both platforms; the mobile guard handles fields in
      isDraftDirty.
- [ ] Copy semantics per the confirmed decision; markdown export/import
      round-trips.
- [ ] Search: field names matched, field values never matched.
- [ ] Six gates green; the §8.2 strings table grows its rows.
- [ ] HANDOFF/CHANGELOG/DECISIONS updated; pushed (D48).
