# Audit — the eleven asks round (the owner's 2026-12-22 message), on the v0.33.0 tree

> Tree: `ab31768` (main, clean; v0.33.0/vc39/bn39 flown — Release 492038416, the
> annotated tag on abc068a). Every seam below was walked live on this tree; nothing is
> guessed. Companion spec: `docs/specs/eleven-asks.md`. The round's defaults are
> DECISIONS §139.

## Version sequencing (the hard rule, resolved)

The order sequenced this round AFTER the pending clean-slate round
(v0.33.0/vc39/bn39). **v0.33.0 HAS FLOWN** — the annotated tag `v0.33.0` exists, the
Release 492038416 is live, releases/latest → v0.33.0, and the tree at `ab31768` carries
the closed ledgers. The version lane is clear: this round owns **v0.34.0 / versionCode
40 / buildNumber 40**. No collision exists and none is created.

## The asks, seam by seam (the owner's numbering is A1–A11 in the order asked)

### A1 — the collapse-all button (the desktop's U3 pattern)

The phone already ships the sort picker; the deliverable is the collapse-all trigger.

- `packages/app/src/ui/LibraryHome.tsx:611-657` — the header row: the search field
  (`min-h-12 flex-1`), then the §126 scope hint (`:631`), then the sort trigger
  (`:633-644`, rendered only `query === ""`), then the New button (`:645-654`). The
  collapse-all trigger lands in this row, between sort and New, with the desktop's
  semantics.
- `packages/app/src/ui/TreeList.tsx:465-467` — the session-only `collapsed` Set lives
  INSIDE TreeList today; the row toggles at `:402-414` (the chevron's
  `onPress`); the tree's rows derive via `buildTreeRows(model, collapsed, sortMode)`
  (`:519`).
- `packages/app/src/core/libraryTree.ts:68/:87` — `TreeRow.expandable` (folders:
  `hasContent`, `:339`; groups: `!isDocument && memberCount > 0`, `:289`).
- The desktop's mechanism (ported shape): the `collapsed` Set must be LIFTED to
  LibraryHome (the desktop lifted it into EntryList the same way —
  `clavis-desktop/frontend/src/components/clavis/entry-list.tsx:123/127/295-341`),
  a `preCollapseRef` snapshot, a derived `expandableIds`, the two-tap verb
  (tap 1 = snapshot + collapse every expandable id; tap 2 = restore the snapshot),
  the live-state a11y pair ("Collapse all" / "Expand all", en+fa — the desktop's
  `entryList.collapseAll`/`expandAll`, en.ts:528-529 / fa.ts:472-473), and the
  visibility gate `treeMode && expandableIds.size > 0` (hidden when a query is live,
  when nothing can expand, and in trash).
- Strings: `packages/app/src/strings.ts` (the `sortMenu` block pattern at `:406` is
  the app-local precedent for a new app-local `collapseAll`/`expandAll` pair) + the
  fa twin in `strings-fa.ts`.

### A2 — remove the scope sentence, lengthen the search field

- The sentence renders on TWO surfaces: `packages/app/src/ui/LibraryHome.tsx:626-632`
  and `packages/app/src/ui/QuickSheet.tsx:333-337` — both read
  `t.strings.search.scopeFull` / `scopeMetadata`.
- The strings live in the SHARED package:
  `packages/strings/src/index.ts:40-41` (en) and
  `packages/strings/src/locales/fa.ts:48-49` (fa) — plus the script-generated vendor
  snapshot `packages/strings/src/locales/fa-vendored.ts` (generated, inert sections
  left alone per the §134 rule; if its generator re-runs it inherits the change).
- The settings copy stays: `packages/app/src/ui/SettingsScreen.tsx:408-421` — the
  scope sentence beside its own toggle is `settingsContent.searchRedact` +
  `searchRedactNote` (app-local strings, NOT the scope keys) — untouched.
- Removal is paired: the two render sites retire; the `scopeFull`/`scopeMetadata`
  keys are REMOVED from `@clavis/strings` (en + fa) — removals are also paired. The
  search field reflows: LibraryHome's box is already `flex-1` (the hint's row-sibling
  is what squeezed it); removing the hint frees the full row width for the box; the
  truncated placeholder ("Search Clavis…") then shows completely.

### A3 — exports behind a toggle; the action set becomes Copy / Share / Delete

- The item detail's action rows: `packages/app/src/ui/EntryDetail.tsx:740-795` —
  the primary Copy (`:742-749`), ShareRow (`:753-773`), OpenInBrowserRow (`:777-783`),
  EntryExportRows (`:785-794`, the md/txt/json rows), DuplicateRow (`:796`).
- The group detail's rows mirror them (`:1000-1210` region — `sheetTitle` at
  `:1006/:1200`; the export rows render through the same components).
- The owner's target action set: **Copy (relabeled to just "Copy") / (share) /
  Delete** — with all export options behind a toggle. Concretely: the
  `EntryExportRows` block (and DuplicateRow, OpenInBrowserRow stay per this audit's
  reading — the owner's sentence names the row set; the honest reading is the three
  always-on actions + a disclosure hiding everything else. The wording "keep all
  export options behind a toggle" hides the export rows behind an expandable
  disclosure; Copy relabels `copyValue` → "Copy").
- `copyValue` today: `packages/app/src/strings.ts:101` `"Copy value"` (the fa twin at
  `strings-fa.ts`), rendered `EntryDetail.tsx:744/:748`.

### A5 — icons on the copy/share buttons

- The primary Copy: `EntryDetail.tsx:742-749` (text-only today). ShareRow:
  `EntryDetail.tsx:337-380` (text-only, `:376`).
- The icon family: `packages/app/src/ui/icons.tsx` — `IcCopy` (`:99`) exists;
  a share icon needs to be added (lucide `Share2` — the repo's `withClasses`
  pattern) or an existing glyph reused.
- The delete row already carries its icon idiom (the DeleteZone pastel voice,
  `EntryDetail.tsx:259-321`).

### A6 — the search-match snippet (the desktop's derivation, ported)

- The search engine: `packages/core/src/search/search.ts` — `SearchEntry.content?`
  (`:118-131`, present only under `BuildOptions.content` — the §126 W2 pair),
  `tokenMatch` (`:460`), the tier ranking (`compareEntries`, `:595`). The engine
  today answers a ranked id list; rows are looked up in the redacted row map —
  "a hit reveals the ROW (name), never the matched text" (libraryModel.ts:529-540).
- `packages/app/src/core/libraryModel.ts:529-575` — `filterAndRank` is the seam: it
  returns `LibraryRow[]`; the match info must ride BESIDE it (a parallel map or a
  widened return), so the row can render the name highlight + the snippet line.
- `packages/app/src/ui/EntryRow.tsx:29-77` — the row anatomy today: EntryTile, name,
  meta line (key + masked hint / member counts + category), the copy glyph. The
  second line (the snippet) renders here, plus the keyword accent in the name.
- The desktop's derivation (the port target): `clavis-desktop` Go
  `internal/search/snippet.go` (±32-rune radius, no word-walk, first-segment needle,
  fold-case rune-safe, merged clamped ranges, single `…` per flank) + the TS
  `matchInfo` (name ranges + note snippet WITH word-boundary expansion) + the
  `<mark>`-style accent via rune ranges (never string splicing).
- **THE MOBILE DIVERGENCE (the order's own words):** secret/redacted content hits
  keep the neutral "Matched in secret value" label — never a snippet (the desktop's
  S4 widening does NOT ride; recorded in DECISIONS §139). The label renders in the
  row's second line in place of the snippet; the neutral chip voice is the
  desktop's `matchedIn.content` string, en + fa («در مقدار راز تطبیق شد»).
- Redact-gate parity: when `searchRedact` is ON the content index is never built
  (`model.contentEntries` null, libraryModel.ts:558) — snippets never derive, and
  the row's meta keeps today's behavior. The red-line stays: a hit never reveals
  matched text; the W2 amendment (DECISIONS §139) permits the snippet ONLY for
  displayable content (non-secret items and non-masked values under the full-content
  scope).
- Strings: the neutral label rides the shared package or the app-local seam per
  where the desktop's strings live; en+fa pairs, per the standing rule.

### A7 — the vault remove bug + a real Delete vault (reproduce FIRST)

**The silent-refusal bug, confirmed at the seam:**

- `packages/app/src/ui/VaultSwitcher.tsx:472-496` — the REMOVE confirm
  (`ConfirmDialog`) calls `onRemove(targetId)`; a refusal lands
  `refuse(outcome.error)` (`:486-490`)… but `refusalText()` renders ONLY at
  `:301/:355/:435` — the manage/create/rename surfaces. **The remove confirm
  surface never renders the refusal sentence: the ConfirmDialog stays open,
  wordless.** The owner's path — removing the ACTIVE vault — hits
  `removeVaultEntry`'s `id === activeId` refusal (`vaults.ts:639-643`, error
  `"active"`), routed by `writeRefusal` to `switchAwayFirst`
  (vaultSwitcherModel.ts:33-45)… into a surface that never shows it.
- The owner's exact path is reproducible in the harness (the plan below).
- **Reproduce → diagnose → fix, never a blind fix:** M5 opens with the harness
  reproduction (a vaults stage that mounts the switcher, the remove tapped on the
  active vault, the wordless refusal captured), THEN the fix: render the refusal
  inside the ConfirmDialog (the dialog's own inline line), keeping the
  one-table routing (`writeRefusal`).
- **The real Delete vault:** the registry verbs live in
  `packages/app/src/core/vaults.ts` — `removeVaultEntry` (`:639-658`) is
  list-only. A new `deleteVaultEntry(id, activeId)` verb: refuses the active
  vault (same `switchAwayFirst` sentence — one cannot delete the vault one is
  standing in) and the last one (the `lastOneRefusal` sentence), then removes the
  registry entry AND deletes the folder (`vaultDirOf(id)`, vaults.ts:92-94 —
  `documents/vaults/<id>` with the envelope + backups + deletions.json),
  unrecoverable. Its own honest confirm copy (distinct from the remove
  confirm's "nothing is deleted"): a new strings pair naming the permanence —
  the files-stay Remove keeps its Obsidian wording beside it.
- The A7 pins: the refusal routing (every WriteError → its sentence on the remove
  surface), the delete verb (folder gone + registry entry gone, the active/last
  refusals), the two confirms' distinct copy, the fa pairs.

### A8 — Vazirmatn on every Farsi content (the mono-input fallback)

- `packages/app/src/ui/AppText.tsx:36-49` — the wrappers merge
  `{fontFamily: "Vazirmatn"}` FIRST, caller style after: an explicit
  `fontFamily: "monospace"` (MONO_STYLE) OVERRIDES the Vazir default — the
  Farsi glyphs then fall to the system Farsi face (the owner's "ugly" report).
- MONO_STYLE sites: `packages/app/src/ui/EditorSheet.tsx:134` (used `:736` value,
  `:755` key?, `:774` note?, `:1007` field value), `DocumentEditorSheet.tsx:53/288`,
  `EnvPastePreview.tsx:29/63`, `SharedView.tsx:36/300`.
- The fix shape (a rune-wise rule): a `hasFarsiScript(text)` predicate +
  a content-input style that picks Vazirmatn whenever the text carries Farsi
  script runes, monospace otherwise (the desktop's per-rune shaping precedent).
  Every content-bearing input applies it (value/key/note/field values/document
  text) — the Farsi face lands everywhere the owner writes Farsi, values included.
- The existing numerals rule stays: Latin digits stay Latin (AppText.tsx:9-11) —
  until A9's preference says otherwise.

### A9 — the Farsi-numerals preference (write + display)

- The fa-locale Settings toggle, default ON for fa users: typed Latin digits map to
  ۰-۹ in the content editors (write), stored Latin digits shape for display (see) —
  **stored bytes never rewritten** (display-time shaping only).
- The locale seam (the mechanism's home): `packages/app/src/core/locale.ts:20-78`
  — `loadLocale`/`saveLocale`/`mirrorLocale`/`setMirrorLocale` + the SecureStore
  item `clavis.mobile.locale`. The numeral preference rides the SAME shape: a
  device-local SecureStore item (e.g. `clavis.mobile.faNumerals`), loaded beside
  the locale, applied by the pure modules via the mirror.
- The write path: the content editors' onChangeText (value/note/field values/
  document text) maps Latin digits → Farsi when the pref is ON; the search
  matcher grows Latin↔Farsi digit equivalence (search.ts's `ParseQuery`/
  `tokenMatch`/`IsSubsequence` fold both digit shapes — the fa typing produces
  Farsi digits, so a Latin-digit query must hit Farsi-digit content and vice
  versa).
- The display path: stored Latin digits shape to Farsi in the fa render paths that
  are content-bearing (values, notes, documents, field values) — NOT the chrome
  (the ISO dates and counts stay Latin per §88/TrashView.tsx:156; the fa strings'
  own Farsi digits — strings-fa.ts:395-396 — untouched).
- The Settings row: beside the language row (`SettingsScreen.tsx`'s language
  section), fa-locale only, a TokenSwitch, default ON, en+fa labels + note.
- The fa-seam completeness walk (`fa-seam.test.ts`) covers the new keys.

### A10 — the icon/emoji switcher (one active)

- `packages/app/src/ui/EditorSheet.tsx:853-900` — TWO separate trigger rows today:
  the emoji trigger (`:853-870`, `t.editorFields.icon` + `iconChangeHint`) and the
  lucide trigger (`:872-900`, `t.iconPicker.pickTitle`). Both states live
  independently: an item can carry BOTH an emoji and an iconName (EntryTile's chain
  renders iconName first, then emoji — the §135 comment at EditorSheet.tsx:205).
- The switcher: one segmented Icon|Emoji control; picking Icon clears the emoji
  state (`setIcon("")`), picking Emoji clears the iconName (`setIconName("")`);
  the trigger row then renders the ACTIVE side's current value + its own hint;
  the picker level renders the active side's list (`IconPickerLevel` /
  `EmojiPickerLevel` — EditorSheet.tsx:601-634).
- Strings: the segmented control's labels (Icon / Emoji) en+fa; the triggers'
  existing labels can retire or re-voice per the one-control shape (paired
  removals if retired).

### A11 — the item-name placeholder

- `packages/app/src/strings.ts:203` — `namePlaceholder: "e.g. GitHub token"`;
  the fa twin `strings-fa.ts:180` «مثلاً توکن GitHub». The owner's wording:
  **"e.g. Postal code" / «مثلاً کد پستی»**. One-line change at both seats; the
  folder/group placeholders (`:204-205`/`:181-182`) untouched.

### A4 — the visibility default flips to FULL (the trap)

- The model: `packages/core/src/store/model.ts:53-71` — `VisibilityFull`/`Partial`
  are the spelled levels; `NormalizeVisibility` (`:69-73`) coerces junk →
  `undefined` (absent). Today ABSENT = MASKED (store.ts:196-198: "absent /
  undefined = masked (the default)").
- The read path (the flip): `packages/core/src/service/service.ts:280-320` —
  `uiItem`: `value: ""` (D12 §1) with the `valueLast4` hint, EXCEPT
  `visibility === VisibilityFull` carries the value itself (`:309-315`). The
  flip: absent visibility reads FULL on mobile (the value crosses unredacted);
  explicit "partial" keeps the last4 hint; explicit… "masked" is NOT a stored
  level — absent is today's masked, so the flip needs a spelled "masked" level
  added to the vocabulary the SERVICE reads (model.ts's `VisibilityMasked`)
  while the vault bytes keep today's shapes (a masked item stores "masked"
  explicitly under the new vocabulary; see the trap below).
- **THE TRAP (confirmed live):** `packages/app/src/ui/EditorSheet.tsx:457` —
  `const visibilityPatch = { visibility: visibility === "masked" ? "" : visibility };`
  The editor's save writes `""` for Masked. Under the flip, `""` (absent) reads
  FULL — so a Masked save would silently store absent → the item displays FULL.
  The fix lands WITH the flip: the save writes the spelled `"masked"` explicitly
  (and the editor's three-way state keeps mapping absent→"masked" for the
  control's own display — editorGuard.ts:103-108 already does).
- The desktop divergence (recorded in §139, flagged to the owner): the desktop
  keeps absent = masked; the phone flips to absent = full, mobile-only. A vault
  made on the phone with absent-visibility items will read those items as masked
  on the desktop (and vice versa: a desktop-authored absent-visibility item —
  the desktop's default masked — reads FULL on the phone under the flip).
  The cross-client read asymmetry is the recorded, flagged consequence.
- `isSecret`/clipboard privacy unchanged; no vault-format change (no migration);
  the §5.2 showLast4 hints stay; the editorGuard mapping pins re-aim
  (app-side tests editorGuard.test.ts:103-108) + the core pins re-aim
  (store.test.ts / service tests reading the visibility semantics).

## The A7 reproduction PLAN (M5 opens with it, before any fix)

The harness (`harness/`) mounts real components over a fake vault
(`harness/src/main.tsx:84-200`, stages recent/search/detail/group/editor/newitem).
It has NO vaults stage today. The plan:

1. A new `?stage=vaults` mounts the REAL `VaultSwitcher` over the fake vault's
   registry + a second fake vault entry (the fake-vault seam grows two vault
   entries; the active one is the one the store booted). The harness's
   memory-port (harness/src/memory-port.ts) + the expo-file-system stub
   (harness/src/stubs/expo-file-system.ts — readAsStringAsync returns "" today)
   back the registry read; if the stub's flat read refuses the registry shape,
   the stage passes a REGISTRY prop (the switcher's own props — entries, activeId,
   onRemove/onRename/… the App-facing wiring mocked at the seam, the honest
   unit boundary the harness already uses for every stage).
2. The capture script drives the live page: open Manage → tap Remove on the
   ACTIVE vault → the ConfirmDialog appears → tap its confirm → **the bug: the
   dialog stays open, no refusal sentence renders anywhere** (the remove
   surface has no refusalText render). The capture lands under
   `docs/assets/2026-12-22-a7-before-*.png` (light + dark).
3. THE RED LINE: the fix lands only after the BEFORE capture exists; the AFTER
   capture (the refusal sentence rendered inside the dialog) + the delete flow's
   own captures (the two confirms' distinct copy) close the ask. The bug pins
   (vaultSwitcherModel.test.ts grows the remove-surface refusal rendering
   contract + the vaults suite grows the delete verb) ride the fix commit.

## The six gates (the standing rule)

typecheck ×4 (`bun run typecheck`), vitest (`bun run test:core`), ESLint
(`bun run lint`), token lint (`bun run lint:tokens`), the AA contrast gate
(`bun run check:contrast` — 34/34 today, only grows), check:version
(`bun run check:version` — 0.33.0/39 today; the M6 stamp moves it to
0.34.0/40). All six green on the final stamped tree; suites only grow pins.

## The capture discipline

The vite harness renders light + dark (fa where relevant) for every visual ask:
A1 (the collapse button's two states), A2 (the widened field, both surfaces), A3
(the collapsed + expanded action set), A5 (the icon'd buttons), A6 (the snippet
row + the neutral secret label), A7 (the before/after pair + the delete
confirm), A10 (the switcher's both sides), A11 (the placeholder), A9 (the fa
settings row). Captures land under `docs/assets/` with dated names
(`2026-12-22-*`).

## One honest note on the round's scope

The spec draft the order references (`download/clavis-mobile-eleven-asks-spec.md`)
was NOT in the sandbox — this audit rebuilds the plan from the asks themselves
plus this live-tree walk, per the order's own missing-file rule ("never guess a
seam"). Every seam above was read on the tree at `ab31768`.
