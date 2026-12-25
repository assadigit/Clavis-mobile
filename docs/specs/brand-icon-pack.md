> Agents: read AGENTS.md in the repo root first, and follow it for this whole task.

# Spec — the phone's brand icon pack round: the 43 marks, the picker's Brands tab, the rows (v0.38.0)

**Date:** 2026-12-24 · **Repo:** `assadigit/Clavis-mobile` (the phone twin) · **Map:** the desktop's flown round — its DECISIONS **§173**, its spec `docs/specs/brand-icon-pack.md`, its audit `docs/audits/2026-12-24-brand-icon-pack.md`
**Audit (this repo):** `docs/audits/2026-12-24-brand-icon-pack.md` — read it first; every seam below is located there with file:line.
**Status:** spec only — the round is BUILT AND FLOWN by a future session from this document. Open per the standing convention (audit first, then build; read the desktop's AGENTS.md for repo mechanics per docs/SPEC.md §0).

**The next session's opening steps:** (1) read the desktop's `AGENTS.md` (the shared discipline), this repo's `HANDOFF.md` + `DECISIONS.md` tails (the current § and gate numbers), this spec, and the audit; (2) write the session's goal block at the top of `HANDOFF.md`; (3) take the round's BEFORE captures (both themes): a row seat, the editor's icon trigger, the picker level, the detail member rows — with the FAKE fixtures carrying brand values; (4) build M1→M4 in order (M1 is the material; M2 is the riskiest — the two side seats); (5) the full six gates on the exact stamped tree; (6) the **v0.38.0/vc44/bn44** flight per the D52/§129 ritual + the ledger close.

## Goal

The phone speaks the desktop's brand icon language. An entry whose icon was picked on the desktop (`iconName: "brand:gmail"`) renders the SAME mark on the phone — in every row seat, in the editor, and in the picker; the phone can pick, change, and clear it too. One icon language across both clients, finished at the brand layer the desktop opened in v1.45.0.

## What the owner asked (the standing boundary note, now opening)

The desktop's §173 round note, carried in every one of its session blocks since: "the phone twin (Clavis-mobile) renders the fallback glyph for `brand:` values until its own brand round (its own lane, per the spec's Mobile applicability)." The owner's lane preference (this session's prompt): "The phone twin's own brand round (Clavis-mobile, ITS repo — mirror the desktop's pack/picker/rows; the desktop's §173 is the map; the mobile's fallback glyph is the current state)."

## The contract (the desktop's shipped v1.45.0 — mirrored, not reinvented)

- **The namespace:** `iconName: "brand:<slug>"` on the EXISTING single field — no new field, no core change, no schema change. The storage seam already carries it verbatim (the audit's map); the desktop round guarantees the round-trip.
- **The pack:** the desktop's own 43 — the owner's 17 + the spec's 26 wave-2 — VERBATIM (same slugs, same labels, same aliases, same paths, same flip flags; curation parity, not a second opinion).
- **The render chain:** brand → lucide → emoji → type glyph, at EVERY seat.
- **The picker:** one "Brands" tab LAST in the IconPickerLevel, the search spanning both packs with the alias table, the pick committing `brand:<slug>` through the existing `onPick`.
- **The look:** the glyph inside the EXISTING `EntryTile` well (the family look; the well's tokens unchanged), official palettes, near-black marks flipped to the ink in the dark theme.

## Out of scope (defaults, recorded)

- **Add Login** (§147's lane) — the desktop's headline seat (the login editor's Name-row trigger with live preview + Brands-first seeding) has NO phone twin; its companion is recorded under §147. When that round opens, the picker is already in place.
- The §148/§149/§151 deferred mirrors (their own lane).
- Re-sourcing, re-licensing, or re-curating the pack (the desktop's table is the source of truth; provenance lives in ITS repo's generator manifest).
- Search matching icon names (search stays name/tag/folder-scoped on both clients).
- Any change to `icon-pack.ts` (the lucide curation stays untouched — own file, own window).

## M1 — the pack module: `packages/app/src/ui/brand-pack.ts`

A new module beside the lucide pack, **a copy of the desktop's shipped generated table** (`frontend/src/components/clavis/editors/brand-pack.ts` — the data bytes, not its header): 43 entries `{ slug, label, aliases: string[], paths: { d: string; fill: string; flip: boolean }[] }`, fills WITHOUT the `#` (the token lint's answer — the `#` is added at draw time), viewBox `0 0 24 24` implied. The header cites the desktop's generator + §173 as the source of truth and carries the §135 generated-file discipline ("do not edit by hand; the curation source is the desktop repo's `generate-brand-pack.mjs` manifest").

Exports (the desktop's shape, phone-anchored):
- `BRAND_PREFIX = "brand:"` and `resolveBrandIcon(iconName?: string): string | undefined` — the `brand:` gate (pure; `brand:gmail` → `"gmail"`, `brand:unknown` → `undefined`, a lucide name or `""`/`undefined` → `undefined`).
- `BRAND_LOOKUP: ReadonlyMap<string, BrandIcon>` and `BRAND_NAME_SET: ReadonlySet<string>` — the render gate (an unknown slug never renders; it falls through the chain like a stray lucide name).
- `BRAND_CATEGORIES: readonly BrandCategory[]` — one category (`{ id: "brands", labelKey: "catBrands" }`), the labelKey typed against this repo's `iconPicker` strings block (a missing key is a compile error).
- `brandSearch(query: string): string[]` (or the equivalent pure helper the picker uses) — the alias search (label + aliases, case-insensitive, `chatgpt` → openai, `google mail` → gmail) — extracted PURE so it can be pinned node-pure (the quickSheetModel precedent; the component keeps no untested logic).

**No react-native imports** — pure data + pure functions, so the harness consumes it directly and the pins run under the existing vitest config.

**Acceptance:** the module checked in; a byte-parity pin against the desktop's shipped table (the 43-slug set exactly, the paths identical — the desktop's ledger names the slugs; the pin asserts the phone's table matches, so a desktop curation change can never drift in silently); builds stay offline (no network at build or CI time; no new dependency — `react-native-svg` is already pinned).

## M2 — the render chain: `BrandGlyph` + the three seats

**The renderer — `BrandGlyph({ slug, large }: { slug: string; large?: boolean })` in `TypeGlyph.tsx`** (beside the chain it serves): the inline `<Svg viewBox="0 0 24 24">` with the pack's flat `<Path d fill={"#" + p.fill}/>` array, sized `h-4 w-4` / `h-5 w-5` (the MarkGlyph sizes — NativeWind classes, no px), `accessibilityElementsHidden` (the entry's name is its accessible name). **The dark flip:** a `flip: true` path renders `tokens.light.text` / `tokens.dark.text` (`@clavis/tokens` — the ONE file hex may live) when the theme is light/dark, read through nativewind's `useColorScheme` (the `App.tsx:52` precedent — the same appearance runtime every `dark:` class rides, so a theme flip re-renders the glyph).

**The chain becomes brand → lucide → emoji → type glyph at ALL THREE seats** (the audit's map — the phone's own Round-12 trap, all three change together):
1. **`EntryTile` (`TypeGlyph.tsx:142-159`)** — the brand branch FIRST: `resolveBrandIcon(iconName)` → `<BrandGlyph>` inside the SAME well (`bg-well dark:bg-well-night`, unchanged); every row seat inherits automatically (EntryRow, ActionCard, QuickSheet, TrashView, the member rows).
2. **The editor's icon trigger (`EditorSheet.tsx:944-970`)** — the inline copy gains the same first branch: a brand draft renders the live `BrandGlyph` preview + the brand LABEL (not the raw slug) in the row; the muted "brand:gmail" raw-name text dies.
3. **The picker's cells (`IconPickerLevel.tsx:162-181`)** — a brand cell renders `BrandGlyph` (multicolor fills), the a11y label is the LABEL (not the slug).

**Old data safety:** `brand:unknown-slug` (an icon a future desktop curation removed) falls through to lucide → emoji → type glyph, exactly like a stray lucide name today — old vaults never break, nothing is stripped (pinned).

**Acceptance:** all three seats render a brand pick consistently (same glyph, same sizing, same seat); both themes captured; stray/unknown names behave exactly as before; the glyph stays hidden from accessibility.

## M3 — the picker: the Brands tab + the strings

**One new tab in `IconPickerLevel`:** the tab list composes `ICON_CATEGORIES` + `BRAND_CATEGORIES` — "Brands" rides LAST (eleventh). The grid renders the category's slugs as `BrandGlyph` cells; the SEARCH spans BOTH packs — a brand matches on its label AND its aliases through M1's pure helper (the existing search box unchanged: same chrome, same "search spans the pack" rule). A pick commits `brand:<slug>` through the existing `onPick(name)` → `setIconName` → the save verbs — the U53 exclusivity (a brand pick clears the emoji; the emoji side clears `iconName`; the clear row clears both) keeps its exact behavior, and every pick still closes the level.

**Seeding stays today's shape** (the phone's difference from the desktop, recorded): a brand `iconName` seeds the "icon" level naturally (`iconMode`'s existing rule, `EditorSheet.tsx:202-222`); the Brands-FIRST seeding is the Add Login companion (§147's lane) — the phone has no login form to seed.

**Strings:** one new `catBrands` key in the `iconPicker` block — en "Brands", fa «برندها» (`strings.ts` + the `strings-fa.ts` `Widen<>` mirror; the completeness walk enforces the pair). Brand labels and aliases stay English data (the §120 precedent).

**Acceptance:** the Brands tab renders all 43; search hits labels and aliases across both packs; a pick closes the level and commits the namespaced value; the exclusivity and the clear keep their behavior; en+fa labels; the string gates green.

## M4 — pins, gates, captures, flight

**The pin suite** (node-pure, beside the existing tests; the §138 discipline for any superseded pins — rework in place):
1. **Pack invariants** — unique slugs; `^[a-z0-9]+$` slug shape; non-empty paths; `#`-less hex fills; boolean flips; the owner's 17 present; the 43-count and the 30–60 window; the byte-parity with the desktop's shipped slug table.
2. **The gate** — `resolveBrandIcon("brand:gmail")` → `"gmail"`; `brand:unknown` → `undefined`; a lucide name / `""` / `undefined` → `undefined`.
3. **The search helper** — `chatgpt` → openai; `google mail` → gmail; `wp` → wordpress; a lucide-only query still finds lucide names (the span of both packs).
4. **The chain seats (source pins, the §135 A9 source-scan precedent)** — `EntryTile`'s brand branch precedes the lucide branch; the editor trigger renders `BrandGlyph` + the label (no raw-slug text); the picker's cell renders `BrandGlyph` with the label as its a11y name.
5. **The round-trip stays green** — the §135 store/dispatch suites (iconName verbatim through every create/patch/normalize) already pin the storage; they must stay green untouched.

**Gates on the stamped tree:** typecheck ×4 · vitest 735/735 → grows with the pins · ESLint · `lint:tokens` (the `#`-less fills + the token-file flip color pass by construction) · `check:contrast` 34/34 (brand glyphs are decorative fills — no new text pairs) · `check:version` 0.38.0/44.

**Harness + captures:** the FAKE fixtures (`harness/src/fake-vault.ts`) gain 2–3 brand-carrying entries (e.g. a `brand:gmail` secret, a `brand:steam` item, a `brand:openai` group member) + a BEFORE capture set (the fallback glyph today — the standing boundary note, made visible) and an AFTER set, both themes: a row seat, the detail member rows, the editor's trigger + the picker's Brands tab. **The desktop's §173 lesson is this round's gate: generated tables get verified by RENDERING** — the AFTER review (VLM, the §146 2×-zoom rule for small marks) answers the family question directly: one tile family, one canvas, official palettes, the near-black marks flipped on the dark tile.

**Flight:** **v0.38.0/vc44/bn44** per the D52/§129 ritual — the five-place stamp (root `package.json` 0.38.0, `packages/core/src/version.ts` APP_VERSION, `app.config.ts` version + versionCode 44 + buildNumber 44) + `scripts/build-all.sh`'s aapt guards SAY 44/0.38.0 + the APK copy name `Clavis-v0.38.0.apk` + `release-v0.38.0.yml` (the v0.37.0 copy's trigger RETIRED — workflow_dispatch-only, the house convention) + the paste-ready notes at `docs/releases/v0.38.0-release-notes.md` — **carrying §145's unflown Search mirror** (the notes name both changes; the lane carries nothing else). The arming push → the workflow → the APK byte-verified on re-download → `releases/latest` → the notes patched.

**Ledger:** the round's DECISIONS entry (the next § in sequence — **§152** at spec time; read the tail for the number) · the HANDOFF session block · the CHANGELOG entry · the BUILD_LOG close.

## Open questions — defaults chosen (the desktop's §173 precedents; the owner's word at round open overrides any of them, record the answer either way)

1. **The pack source:** default = copy the desktop's shipped table verbatim (curation parity, the §135 line; the phone never regenerates). (Alternative: port the generator + `simple-icons` devDependency — heavier, duplicates the curation; only on the owner's word.)
2. **The flip color:** default = the ink token (`tokens.dark.text` on the dark tile — the desktop's `var(--text)` mirror). (Alternative: a per-brand dark-mode white-mark table — more bytes for the same look.)
3. **The Brands tab's position:** default = LAST (the desktop's shape).
4. **The trigger preview:** default = the live `BrandGlyph` + the brand label in the editor's icon row.
5. **The tile:** default = the glyph inside the existing `EntryTile` well (the family look). (Alternative: a bare glyph — one class change.)

## Done-criteria checklist

- [ ] The audit committed (`docs/audits/2026-12-24-brand-icon-pack.md`) — done at spec time.
- [ ] `brand-pack.ts` checked in (the desktop's shipped 43 verbatim, `#`-less fills, flip flags) + the byte-parity pin + the pure `resolveBrandIcon`/search helper.
- [ ] `BrandGlyph` + the brand branch at ALL THREE seats (EntryTile, the editor trigger, the picker cells) — the source pins per seat.
- [ ] The Brands tab LAST + the label/alias search spanning both packs + the `brand:<slug>` commit + en/fa `catBrands`.
- [ ] The pin suite + the six gates green on the exact stamped tree.
- [ ] BEFORE/AFTER captures both themes with the brand-carrying FAKE fixtures; the VLM family review (the render-verification lesson).
- [ ] The v0.38.0/vc44/bn44 flight per the D52/§129 ritual (carrying §145) + the ledger close (DECISIONS §152 at spec time · HANDOFF · CHANGELOG · BUILD_LOG).
