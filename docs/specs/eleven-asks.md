# Spec — the eleven asks round: the phone's own v0.34.0

> Agents: read the standing ledgers first (DECISIONS.md tail, HANDOFF.md, BUILD_LOG.md,
> CHANGELOG.md tails) — this repo has no AGENTS.md; the ledgers ARE the standing rules.
> The desktop repo's AGENTS.md governs only the desktop, which this round never touches.

Status: **DECIDED to build (the owner's 2026-12-22 message; the defaults are recorded
in DECISIONS §139).** Target release: **mobile v0.34.0 / versionCode 40 / buildNumber
40**. Sequenced AFTER the clean-slate round — **v0.33.0 HAS FLOWN** (the annotated tag
on abc068a, Release 492038416, releases/latest → v0.33.0); the lane is clear. One to
two build sessions, six milestones; the release flight rides the standing D52/§129
ritual. Companion audit: `docs/audits/2026-12-22-eleven-asks.md` (read it first —
every seam below is located there with file:line on the tree at ab31768).

## Goal

The owner's eleven asks, in his words, are the whole scope: the library's collapse-all
(the desktop's U3 pattern beside the phone's sort), the search field freed from the
scope sentence, the detail page's action set collapsed to Copy/Share/Delete with the
exports behind a toggle, the visibility default flipped to FULL (the absent=masked
default dies on mobile), icons on the copy/share buttons, the search-match snippet
row (the desktop's derivation, mobile-divergent for secrets), the vault remove bug
(reproduce first) + a real Delete vault, Vazirmatn on every Farsi content, the
Farsi-numerals preference, the icon/emoji switcher, and the Postal-code name
placeholder.

## What the owner asked (verbatim, the eleven)

> "add collapse all button , just like you did for clavis desktop, so we have new sort and collapse all."
> "remove this text 'searches names and notes and content', instead, make the search field longer , with search text (completely visible) currently it's truncated."
> "keep all export options behind a toggle. so we will only have this: Copy (change copy value to just copy) (share) and delete"
> "currently , you by default assume everything is secret and only show part of it like : *****8hl6, instead by default nothing is secret, so show all of it, only redact it when user turned on a toggle."
> "for copy and share button (in items' page) add icon, not just pure text."
> "currently when searching a keyword, it only shows items having that keyword, but it actually should show them like this: blah blah [highlighted keyword] blah blah for each item."
> "i created a vault then used manage vault to remove that vault i failed, the remove from the list was not working (the button didn't do anything) also it wasn't clear enough and no way to delete a vault, only remove from list."
> "the app uses vazir font, but no entirely for farsi texts, for example when user is writing item content it's not vazir font it's normal and regular farsi font which is ugly, vazir font must be entirely applied anytime user writes farsi along with farsi numerals."
> "make an option in setting for farsi users, to whether they prefer to write and see farsi content texts with farsi numerals or english numerals."
> "currently in advanced options you can both pick icon and emoji, but actually only one should be active so we should have a switcher between icon/emoji, then the list relevant to user choice to be selectable."
> "for item name, use something which regular people understand, instead of github token write: Postal Code"

## Scope — six milestones

### M1 — the library's search surface: A1 + A2 + A6

1. **A1 — the collapse-all trigger (the desktop's U3 pattern).** Lift the
   session-only `collapsed` Set out of TreeList into LibraryHome (TreeList.tsx:465)
   — the desktop's own lift (EntryList owns it, TreeView receives it). Add the
   `preCollapseRef` snapshot + the derived `expandableIds` (libraryTree.ts's
   `TreeRow.expandable` answers who can expand) + the two-tap verb: tap 1 snapshots
   the previous expansion set and collapses every expandable id; tap 2 restores the
   snapshot. The trigger renders beside the sort picker (LibraryHome.tsx:633-654,
   the `query === ""` gate = the desktop's treeMode), hidden when nothing can
   expand, with the live-state a11y pair ("Collapse all" ↔ "Expand all", en+fa —
   the desktop's own words «جمع‌کردن همه»/«بازکردن همه»). Pins: the two-tap verb
   (the snapshot honors a hand-collapsed folder), the visibility gate, the a11y
   pair, the session-only rule (no vault verb).
2. **A2 — the scope sentence dies, the search field grows.** Remove the
   `scopeFull`/`scopeMetadata` render from LibraryHome.tsx:626-632 and
   QuickSheet.tsx:333-337; remove the keys from `@clavis/strings` (en + fa,
   packages/strings/src/index.ts:40-41 + locales/fa.ts:48-49) — removals are
   paired. The Settings copy beside its own toggle stays. The field reflows to the
   freed width (the box is already `flex-1`); the placeholder shows completely.
   Pins: the two surfaces render no scope sentence (a source scan), the keys are
   gone from both locales, the settings toggle's own copy untouched.
3. **A6 — the search-match snippet.** Port the desktop's derivation, mobile-shaped:
   a pure `matchInfo` (name ranges + the bounded snippet with word-boundary
   expansion, ±32 runes) beside `filterAndRank` (libraryModel.ts:541-575 — the
   return widens to carry the per-row match info, or a parallel map answers);
   the row renders the keyword accent in the name + the snippet second line
   (EntryRow.tsx), the ranges painted as styled spans — never string splicing.
   **The mobile divergence (the order's own words, recorded in §139):**
   secret/redacted content hits keep the neutral "Matched in secret value" label —
   never a snippet (the desktop's S4 widening does NOT ride). The snippet derives
   ONLY from displayable content: non-secret items and visibility-full/partial
   values under the content scope (the §126 W2 pair, searchRedact OFF). The
   redaction red line stands: a hit never reveals matched text the owner has not
   chosen to display; the W2 content-render amendment (§139) is the recorded
   license. Strings: the neutral label en+fa (the desktop's own words: "Matched in
   secret value" / «در مقدار راز تطبیق شد»). Pins: the name accent, the snippet
   bound + word-walk, the secret neutral-label path, the redact-gate null path, the
   digit-equivalence hook (A9's matcher growth rides the same engine seam).

### M2 — the detail page's action set + the editor pair: A3 + A5 + A10 + A11

1. **A3 — the action set.** The item detail's rows (EntryDetail.tsx:740-795): the
   always-on set is **Copy (relabeled "Copy" — `copyValue` reworded, en+fa) /
   Share / Delete**; the export rows (EntryExportRows — md/txt/json) hide behind
   an expandable disclosure ("Export…" with its own chevron, the §138 disclosure
   idiom); OpenInBrowserRow and DuplicateRow stay (the owner's sentence names the
   three always-on actions; the disclosure holds the rest). The group detail
   mirrors. Pins: the collapsed set renders exactly the three, the disclosure
   expands to the export rows, the Copy label.
2. **A5 — the icons.** The Copy and Share buttons gain their icons (IcCopy exists;
   a share icon joins icons.tsx via the `withClasses` pattern), icon + label in the
   row, a11y labels unchanged. Pins: the wiring scans.
3. **A10 — the icon/emoji switcher.** One segmented Icon|Emoji control replaces
   the two trigger rows (EditorSheet.tsx:853-900): picking a side clears the other
   state (`setIcon("")` / `setIconName("")`), the trigger renders the active
   side's value, the picker level renders the active side's list (the §135/§88
   levels at EditorSheet.tsx:601-634). Strings: the segmented labels en+fa; the
   retired trigger labels' removals paired. Pins: the mutual exclusion (picking
   Icon clears the emoji and vice versa), the save patch carries exactly one
   active side (or none), the level routing.
4. **A11 — the placeholder.** `namePlaceholder` → "e.g. Postal code"
   (strings.ts:203) / «مثلاً کد پستی» (strings-fa.ts:180). The folder/group
   placeholders untouched. Pins: the fa-seam walk already covers key equality —
   the values change in place.

### M3 — the visibility default flips to FULL: A4

The absent=masked default dies on mobile: **absent visibility reads FULL** — the
value crosses unredacted (the §59 full exception becomes the default read); explicit
"partial" keeps the last4 hint; the spelled "masked" level (a visibility the SERVICE
reads as masked, the vault keeping today's bytes for existing items) replaces absent
as the way to mask on the phone. **THE TRAP (fix lands with the flip):** the editor's
save writes `""` for Masked today (EditorSheet.tsx:457) — under the flip that saves
as FULL. The save writes the spelled `"masked"` explicitly; the editor's three-way
control maps absent→"masked" for its own display (editorGuard.ts:103-108) so the
owner sees the truth. `isSecret`/clipboard privacy unchanged; no vault-format change;
no migration (existing absent-visibility items read FULL on the phone — the intended
flip). **The desktop divergence (§139, flagged to the owner):** the desktop keeps
absent=masked; the phone's flip is mobile-only, and the cross-client read asymmetry
is the recorded consequence. Pins: the service read (absent→value crosses; partial→
last4; spelled masked→redacted), the editor save (masked stores "masked", never ""),
the editorGuard mapping re-aim, the clipboard/isSecret privacy pins re-run green, the
masked-hint rules (showLast4) unchanged.

### M4 — Vazirmatn everywhere + the numeral choice: A8 + A9

1. **A8 — the rune-wise font rule.** A `hasFarsiScript(text)` predicate + a
   content-style helper: Farsi script runes → Vazirmatn; otherwise the caller's
   style (monospace keeps its secret/key voice for Latin). Every content-bearing
   input applies it (the value/key/note/field-value/document seams —
   EditorSheet.tsx:736/755/774/1007, DocumentEditorSheet.tsx:288,
   EnvPastePreview.tsx:63, SharedView.tsx:300). The owner's "anytime user writes
   farsi" is the rule; the secret monospace voice survives for Latin content.
   Pins: the predicate (Farsi vs Latin vs mixed), the style pick per content, the
   wiring scans on every input seat.
2. **A9 — the numeral preference.** A fa-locale-only Settings toggle (default ON):
   typed Latin digits map to ۰-۹ in the content editors (write) and stored Latin
   digits shape for display (see) — **stored bytes never rewritten**. The pref
   rides the locale seam's shape (a SecureStore item beside
   `clavis.mobile.locale`, locale.ts:22) with its own pure mirror; the matcher
   grows Latin↔Farsi digit equivalence (search.ts's fold — the fa typing produces
   Farsi digits, so a Latin query must hit Farsi-digit content and vice versa);
   the display shaping applies to content-bearing renders only (the chrome's ISO
   dates and counts stay Latin — §88's rule). Strings: the toggle's label + note
   en+fa (the fa row visible in fa only). Pins: the write map, the display shape,
   the stored-bytes rule (a saved value's vault bytes carry what was typed, the
   mapping at input), the matcher equivalence (both directions), the en-locale
   null path (the toggle hidden, no shaping).

### M5 — the vault management repair: A7 (reproduce FIRST)

1. **The reproduction (the red line).** The harness grows a `?stage=vaults` stage
   mounting the REAL VaultSwitcher over the fake registry (two entries, the active
   one booted); the capture drives Manage → Remove on the ACTIVE vault → the
   ConfirmDialog → confirm → **the wordless refusal** (the remove surface never
   renders `refusalText()` — VaultSwitcher.tsx:472-496 vs :301/:355/:435). The
   BEFORE capture lands (light + dark) BEFORE any fix; the bug pins (the
   remove-surface refusal contract) ride the fix commit.
2. **The fix.** The ConfirmDialog's own inline refusal line — the one-table
   routing (`writeRefusal`) unchanged; the sentence renders inside the dialog, the
   dialog stays open until Done/back. The owner's ACTIVE-vault path now speaks:
   "Switch to another vault first." / «اول به گاوصندوق دیگری تغییر دهید.»
3. **The real Delete vault.** `deleteVaultEntry(id, activeId)` in vaults.ts:
   the active vault refuses (the same switchAwayFirst sentence), the last vault
   refuses (lastOneRefusal), otherwise the registry entry goes AND the folder
   goes (`vaultDirOf(id)` — the envelope + backups + deletions.json),
   unrecoverable. Its own honest confirm copy (distinct from the remove's
   "nothing is deleted" — a new pair naming the permanence, en+fa). The manage
   list's row gains the Delete affordance beside Remove. Pins: the verb (folder +
   registry gone, the two refusals), the two confirms' distinct copy, the fa
   pairs.

### M6 — the release flight (v0.34.0 / vc40 / bn40)

- The D52 five stamp: root `package.json`, `packages/core/src/version.ts`
  APP_VERSION, `packages/app/app.config.ts` (version / versionCode 40 /
  buildNumber 40) + the annotated tag as the fifth — plus `scripts/build-all.sh`'s
  guards (versionCode='40', versionName='0.34.0' — **fix the stale error message
  "versionCode != 38" at :152 while stamping, the §130 facts-drift class**) and
  the APK copy name (`Clavis-v0.34.0.apk`, :199).
- `release-v0.34.0.yml` armed (the §129 conductor: copy the v0.33.0 copy, bump the
  tag/title/notes-file/tag-message args; **retire release-v0.33.0.yml's push
  trigger the same push**); the notes paste-ready at
  `docs/releases/v0.34.0-release-notes.md`.
- The flight: the arming push AUTO-FIRES → the ritual GREEN (the six gates on the
  stamped tree, the production prebuild, the APK at 0.34.0/vc40, the
  badging-derived facts pair) → create-release GREEN → the Release live → the APK
  re-downloaded and byte-verified against GitHub's own digest → releases/latest →
  v0.34.0. The ledger close: CHANGELOG, BUILD_LOG, DECISIONS, HANDOFF.

## Out of scope

- Any desktop change (the desktop repo's own rounds; the visibility divergence is
  flagged, not ported).
- Any vault-format change, migration, or envelope change (A4 is a read/save
  semantics flip; the bytes keep their shapes).
- The clipboard auto-clear, the biometric unlock, the rich-notes rendering
  follow-up (§130's line), the zip import/export successors — the standing
  candidates, untouched.
- Search snippets for masked/partial values beyond the W2 license (the neutral
  label is the ceiling).
- The desktop's S4 secret-snippet widening (never rides; the mobile keeps the
  neutral label).

## Risks

- **The A4 flip's blast radius:** every read site that treats absent as masked must
  be found (the service's uiItem, the rows' masked-hint derivation, the QuickSheet,
  the harness's fake fixtures) — the audit locates the service seam; the build
  session walks every `valueLast4` consumer before flipping.
- **The A6 engine seam:** the snippet derivation must never widen the search index
  (the §126 W2 pair is the existing license); the ranges are rune-based (Farsi
  rides exactly — the desktop's `TestSnippetFarsiRunes` precedent).
- **The A7 harness stage:** the registry/fs stubs are flat today; the stage props
  may need to mock the App-facing wiring (the honest unit boundary) — the capture
  still exercises the REAL switcher component + the REAL refusal routing.
- **The M6 guard drift:** build-all.sh's error message says 38 against the 39 grep
  — stamp both together, and re-verify the grep AND the message read 40/0.34.0.
- **The numeral display shaping:** a display-time digit map must never touch the
  stored bytes; the round-trip suites (store.test.ts, the fragment suite) guard
  the boundary.
