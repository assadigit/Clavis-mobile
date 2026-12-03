# Spec — custom fields on items (the postal-code case) — BOTH platforms

> Agents: read AGENTS.md in the repo root first, and follow it for this whole task.

Status: **DESIGN — awaiting the owner's answers (§115).** No implementation
before they land. Roadmap Phase 2.5 (§111.6); audit:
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

## Decision 1 — schema approach (OPEN; owner Q1)

- **A) Additive `omitempty` field, `schemaVersion` stays 1** —
  `fields?: Array<{ name: string; value: string }> ` on Item (Go:
  `Fields []CustomField `json:"fields,omitempty"``; TS: optional). Precedent:
  §40/§44/§51/§88. Byte rule: vaults without fields stay byte-identical.
  Cost: an **old reader silently strips the field on re-save** — the hazard
  is managed by release sequencing (decision 2), never by the file. D3 keeps
  its letter as written. **(Recommended: the established pattern; the cost is
  process, not format, and the only users are the owner's two devices.)**
- **B) `schemaVersion` 2 + migration** — old readers refuse writes (their
  read-only guard fires: "This data was created by a newer version…"), so
  nothing strips silently. Cost: a coordinated major event (§52: mobile
  2.0.0, import-only migration, D3 amendment, both repos' version gates, the
  parity fixtures `desktop-v1.16.0-export.json`), a real migration code path
  for a first growth, and a permanently heavier format.
- **C) A now, B reserved** — additive today with an explicit note in
  DECISIONS that a second format growth (or any per-field security need)
  triggers the version-bump conversation. (A with a named tripwire.)

## Decision 2 — release sequencing (OPEN; owner Q2)

Both readers strip (audit §7); the field is data, not paint.

- **A) Lockstep window** — desktop v1.17.0 and the mobile release that
  learns fields ship before any vault carrying fields crosses devices;
  both releases carry the same feature note. The owner simply updates both
  before using the feature. **(Recommended: the owner is the only
  vault-mover; "lockstep" = update both apps, then use the feature.)**
- **B) Desktop-first, mobile right behind** — the desktop owns the format;
  its release lands, the mobile follows in its next release. Between the
  two, the phone strips desktop-written fields on re-save (same shape as
  the live §88 icon hazard, but data).
- **C) Mobile-first** — rejected by the recorded direction (§111.6: "the
  desktop must learn new fields before or lockstep with the mobile") —
  listed for completeness.
- Standing hazard to surface with whichever choice: **the desktop at
  v1.16.0 does not know the mobile's §88 `icon` field and strips icons
  today**. The desktop release that learns `fields` should learn `icon` in
  the same version (one sequencing fix, not two).

## Decision 3 — the D12 envelope's treatment of custom field values (OPEN; owner Q5)

Custom field values may hold secrets (an account number is a credential).

- **A) Secret-class: redact + on-demand read** — state carries NO field
  values; the item's state view carries only `fieldsCount` (and the field
  NAMES, which are metadata like `name`/`note` are — names cross in state
  unredacted, same as the item's own `name`/`key`/`note` today). The
  editor's once-per-mount read grows to return the item's value + its
  fields (or a sibling on-demand read). No per-field last4 hints in v1
  (rows don't show fields; the hint has no consumer). **(Recommended:
  D12's letter holds — the envelope invariant survives untouched.)**
- **B) Metadata-class: values cross in state** — simpler UI (detail rows
  could show field values without fetches), but any state snapshot that
  leaks (logs, screenshots, memory dumps of the JS heap) carries secret-
  shaped data the envelope exists to keep out. Rejected on the
  threat-model line the roadmap itself draws ("the threat model for new
  secret-bearing fields against the D12 redaction envelope").
- **C) Per-field secret flag** — `{name, value, isSecret}` with mixed
  redaction; strictly more schema + more UI; revisit only if the owner
  wants per-field masking granularity.

## Decision 4 — editor UI (OPEN; owner Q4)

- **A) A "Custom fields" section in both editors** — under Note: rows of
  (name input, value input, remove); "+ Add field" appends; order is the
  array order (drag-to-reorder later, not v1); the Key row becomes
  collapsible/hidden per item? — no: the Key row STAYS (it has real copy
  semantics), but see decision 5 for the postal-code presentation.
  **(Recommended.)**
- **B) Category templates** — categories define field-name templates;
  items inherit. More structure, more sessions, first value is later.
- **C) A free-form "fields" text area** (`Name: value` lines, parsed) —
  cheapest, but unstructured (no per-field copy, no validation, the quick
  parser already exists in the paste box).

## Decision 5 — the postal-code presentation, separately (OPEN; owner Q4's second half)

"Key is not relevant here" is a **UI-clutter complaint**, not a format gap.

- **A) Keep Key in the model; the desktop inline editor hides the Key row
  when the item has none and no group uses it** (too clever — no; see C).
- **B) Do nothing** — Key already tolerates `""`; the row is one small
  field.
- **C) Custom fields make it harmless** — with fields in place, a postal
  code is "Name: Postal code", "Value: 4656757", Key left empty, and the
  editor's Key row stays where it is. **(Recommended: no extra mechanism;
  the custom-fields section IS the option the owner asked for.)**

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

## Copy semantics (recommendation, rides owner Q5's answer)

- **Item Copy** stays exactly "copy the value" (one tap, the core action —
  no change).
- **Group dotenv copy**: custom fields ride the block as extra lines after
  the item's own line — `FIELDNAME=value` (the field name uppercased +
  deduped through the existing `_2` suffix rule; an empty field name
  becomes `FIELD`). *(This is a recommendation, not yet owner-confirmed —
  flagged in Q4/Q5.)*
- **Markdown export**: item `.md` gains one header line per field
  (`field.<name>: <value>`) or a fields section — needs a byte-format
  decision when implementation opens; import tolerates the absence (old
  exports keep working).

## Step-by-step plan (post-answers; both platforms, desktop repo first per decision 2)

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

- [ ] Owner's answers to Q1–Q5 recorded in DECISIONS (the spec's decision
      sections collapse to one option each).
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
