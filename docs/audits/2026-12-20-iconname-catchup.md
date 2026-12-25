# The iconName catch-up audit (the desktop's v1.32.0 icon pack — the phone's own round)

**Date:** 2026-12-20 · **Session:** the iconName catch-up round's planning session (the owner's choice B) · **Method:** audit-first per the repo's round convention — every seam below was located by direct read/grep on this exact tree (HEAD `c2f4c83`, v0.31.1) and cross-checked against the desktop's re-verified v1.33.0 tree, before the spec was written.

## The ask (the owner's words, choice B)

> "Open a small mobile catch-up round (iconName support + its own version bump) — my recommendation if you use the mobile app day-to-day with the same vaults, because the icon difference is the one thing you'd notice; it's a small, bounded round, and per AGENTS §3 it starts with its own audit + spec in the mobile repo."

Provenance: the desktop's UX Round 2 (v1.32.0, S5/U21) shipped the curated lucide icon pack as an additive `iconName` field and recorded the phone as out of scope by design — desktop DECISIONS §142: "the mobile does not fly… a mobile catch-up is its own round if the owner wants one"; the desktop's own model.go names this round on the field itself ("the MOBILE ignores it until its own catch-up round"). This audit opens that round.

## The contract being mirrored (the desktop's v1.32.0, re-read this session)

| Contract element | The desktop's shipped shape (file:line on its v1.33.0 tree) |
| --- | --- |
| The field | `iconName` on Item and Group — additive, stored VERBATIM, never trimmed, `omitempty` ("" stays absent); declared AFTER `icon` and BEFORE `key` (Item) / `categoryId` (Group) so Go emits the JSON key in that position — `internal/store/model.go:219` (Item), `:281` (Group) |
| The render order | `EntryTile`: **iconName → picked emoji (§88 `icon`) → type glyph**; `resolveIconGlyph` is the ONLY render gate (a name outside the pack answers undefined and falls through the chain) — `frontend/src/components/clavis/icons.tsx:76-121` |
| The pack | 142 lucide names in 10 categories (food 16, tech 17, work 15, home 14, travel 14, money 12, people 14, nature 14, health 12, symbols 14), a GENERATED constant — `editors/icon-pack.ts` (`ICON_CATEGORIES` / `ICON_LOOKUP` / `ICON_NAME_SET`) |
| The generator | `frontend/scripts/generate-icon-pack.mjs` — refuses to emit unless EVERY name exists in the installed lucide-react's actual export table (the §144 glyph lesson); aliases the `Map`-vs-global collision (`Map as MapIcon`, the stored name unchanged); refuses duplicates ("one icon, one home") and a pack size outside 120–150 |
| The picker | `editors/icon-picker.tsx` — the EmojiPanel's own chrome (search box + category tabs + grid + a clear/remove affordance); the icon NAMES are lucide's own export names — data, not localized — matched by search and read by title/aria in every locale; category labels come from the dictionary |
| The strings | an `iconPicker` dictionary block, 19 keys en+fa (the desktop's `locales/en.ts:413` / `fa.ts:374`) |
| The storage rule | the Go side NEVER validates the name (the vault keeps a stray name verbatim; the presentation seam decides renderability) — "this set is the presentation seam, not a storage rule" (icon-pack.ts header) |

## The phone's current state — every seam, located on this tree

**Core (packages/core):**

| Seam | Where | State |
| --- | --- | --- |
| The model | `src/store/model.ts:142-203` (Item), `:212-245` (Group) | `icon?: string` (§88, one emoji) exists; **no `iconName`** |
| The load path | `src/store/normalize.ts:196-231` (items), `:233-272` (groups) | rebuilds every object field-by-field — **an unknown `iconName` key from a desktop-authored vault is silently DROPPED on load** |
| The persist path | `src/store/store.ts` (the write verbs) + `src/store/json.ts` (marshal discipline: key insertion order = the Go struct order) | five create sites thread `icon` (`:1161`, `:1233`, `:1402`, `:1443`, `:1506`), the group patch keeps/clears it (`:1536-1538`), the item patch keeps/clears it (`:2774-2776`) — **none know `iconName`** |
| The input/patch types | `src/store/store.ts:181/209/225/236/249` | `icon?` shapes only |
| The state envelope | `src/service/service.ts:274-275` (UIItem), `:320-321` (UIGroup) | carry `icon` omitempty — **no `iconName`** |
| The dispatch seams | `src/service/service.ts:545, 566, 587, 615, 631, 650, 687, 707` | map `icon` from every create/patch verb — **no `iconName`** |
| The pin suite | `src/store/icon.test.ts` | the §88 suite (create → save → file bytes → patch set/clear → reopen round-trip) — the exact twin pattern the iconName field must pass |

**App (packages/app):**

| Seam | Where | State |
| --- | --- | --- |
| The tile | `src/ui/TypeGlyph.tsx:85-125` — `EntryTile` renders `icon` (the §88 emoji) else the `TypeGlyph`; **no `iconName` step in the chain** |
| The lucide stack | `src/ui/icons.tsx` | **already the right infrastructure**: `lucide-react-native` 0.525.0 pinned EXACT, deep imports (`dist/esm/icons/<name>` — Metro does not tree-shake the barrel), the `cssInterop` class bridge (`withClasses`), ~25 marks today, shapes declared in `src/lucide-icons.d.ts` |
| Row consumers (grep-verified) | `EntryRow.tsx:92` (the row the whole library speaks — also feeds `TreeList.tsx:443`, `FavoritesView.tsx:149`, `RecentView.tsx:216`, `LibraryHome.tsx:754`), `EntryDetail.tsx:972` (member rows), `ActionCard.tsx:38`, `QuickSheet.tsx:537`, `TrashView.tsx:161`, `EditorSheet.tsx:1198` (the header tile), `NewSheet.tsx:55` / `TreeList.tsx:378` (static category tiles — no icon, correctly) | every one passes `icon={row.icon}`; none carries iconName (it cannot — the envelope has no field yet) |
| The editor | `EditorSheet.tsx:185-187` (the §88 draft state), `:401` (`iconPatch`), `:411-484` (the save paths), `:552-563` (the `EmojiPickerLevel` mount), `:783-796` (the Advanced icon field) | the emoji level is the picker chrome precedent (an in-sheet level, the CategoryPicker pattern — never a nested Modal) |
| The picker chrome | `src/ui/EmojiPicker.tsx` | search-free tabs + grid + a "No icon" row, 44dp targets — the twin's shape |
| The strings | `src/strings.ts:275-281` (`emojiPicker` block) + `src/strings-fa.ts:245-249` (the `Widen<>` fa mirror + the fa-seam completeness walk) | the mobile-shaped twin block is new en+fa (the desktop's 19-key translations seed it) |

**Version + release (the round's flight facts):**

| Seam | Where | State |
| --- | --- | --- |
| The version guard | `tools/check-version.mjs` — the D52 five: root `package.json` "version" · `packages/core/src/version.ts` `APP_VERSION` · `packages/app/app.config.ts` "version" · `android.versionCode == ios.buildNumber` · the `vX.Y.Z` tag at HEAD | currently **0.31.1 / 37 / 37** |
| The release ritual | `.github/workflows/release-v0.31.1.yml` (armed; `branches: main` + `paths: scripts/**` + its own path — the §129 convention), `scripts/build-all.sh` (the six gates + the production prebuild + the APK + `apk-facts.json`), `scripts/create-release.py` (the annotated tag + the D52 guard `--require-tag` + the notes + the APK asset + the digest re-check), `scripts/report-status.py` | the arming push AUTO-FIRES the flight |
| The six gates | typecheck ×4 · vitest (baseline **558/558**) · ESLint · token lint · AA 30/30 · check:version | the icons ride the existing brand stroke tokens — no new color pair is expected |

## The findings

1. **The field is absent at every layer** — model, normalize, write verbs, envelope, dispatch, tile, rows, editor, strings. The desktop's additive key is, to this tree, exactly what an "unknown key" is to an old build per §4.2 lenient loading… except this build is not old, it is the current phone release, and the field has shipped on the desktop side since v1.32.0 (2026-12-19) — the gap the owner has now chosen to close.
2. **The data-loss half (the urgent half): a vault authored or re-saved by the desktop v1.32.0+ LOADED AND RE-SAVED BY THIS PHONE build silently strips every `iconName`.** `NormalizeVault` rebuilds Items/Groups field-by-field (`normalize.ts:205-230` / `:251-271`) and the write verbs construct the persisted objects from the normalized model — the key never survives the round trip. The owner syncs vaults between phone and desktop by plain export/import (D7, the byte-exact `clavis-data.json` contract D3) — so an icon picked on the desktop dies the moment the phone edits the same vault. This is the exact state the §116.2 lockstep rule warns about (the §59 `fields` precedent's own rationale), and the §88 suite's round-trip pins are the shape the twin must pass.
3. **The render half: the phone shows a different icon than the desktop for the same entry.** A desktop-picked lucide name renders on the desktop's rows; the phone (which strips or ignores the field) renders the emoji or the type glyph. That visible divergence is the "one thing you'd notice" in the owner's own words — the round's reason.
4. **The picker half: the phone cannot pick a lucide name.** The editor's icon affordance offers only the emoji level. The round mirrors the desktop's picker as an in-sheet level beside it.
5. **The round is genuinely small because the infrastructure already exists**: the lucide stack is the same library (pinned 0.525.0, deep-import discipline, the cssInterop bridge), the tile/rows seam is one component family, the picker chrome precedent is live (`EmojiPickerLevel`), the desktop's en+fa `iconPicker` translations exist to seed the strings, the generator pattern has a proven twin to copy, and the D52/§129 release ritual is standing. No new dependency, no schema change, no migration.
6. **The version step is unambiguous**: the desktop's icon round was its v1.32.0; the phone's own track (0.30.x → 0.31.x lockstep with the desktop's 1.30/1.31) continues with **v0.32.0 / versionCode 38 / buildNumber 38** — the catch-up mirrors the desktop's 1.32 step on the phone's own numbers.

## Out-of-scope finding, reported (not this round's work)

`keys/release.jks` + `keys/keystore.properties` are **git-tracked in this repo, and this repo is PUBLIC** (the §123 lift, 2026-12-15) while `README.md:27` still says "keys/ — the release keystore (private repo, §73 — never lose it)". The release signing material is therefore cloneable by anyone. Nothing was read, moved or changed this session (the safety rule: never touch, print or move secrets). The fix is owner-side: rotate the signing key (or formally accept the exposure), and re-point §73. Flagged in the handoff and the session report.

## The verdict

The round is well-bounded and fully specified by the desktop's own shipped contract: mirror the field through the core (byte-compatible position and rules), mirror the render chain (iconName → emoji → glyph, pack-gated), mirror the picker (an in-sheet level over the same 142-name pack), seed the strings from the desktop's translations, and fly the phone's own **v0.32.0/vc38** release. The spec follows: `docs/specs/iconname-catchup.md`.
