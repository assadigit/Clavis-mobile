# Redesign progress
Read `SPEC.md` first. Do the first unchecked phase. Update this file after each one.

- [x] Phase 0: baseline
- [x] Phase 1: foundation (rem fix, tokens) — **done** across three commits: `dfcdb5f` (rem fix + tokens/classes + the min-h-11/min-w-11 → 48 floor), `91bbdff` (the Q1 fix), and this session's remainder commit (the small-control floor + `min-h-menu` + the 360/Farsi sweep). The `text-xs` (12) → role-class migration rides with each screen's phase per the recorded recommendation (the 44 seats are inventoried in the 2026-12-30 remainder note; every one of their 17 files is a Phase 2-6 screen).
- [ ] Phase 2: Home, rows, reorder mode, bottom bar
- [ ] Phase 3: Recent, Favorites, search, Trash
- [ ] Phase 4: detail screens
- [ ] Phase 5: editors and sheets
- [ ] Phase 6: Settings and remaining screens
- [ ] Phase 7: full sweep

## Session notes
(newest first: date, what was done, commit, what is unverified, what is next)

### 2026-12-30 — Q1 fixed + the Phase 1 remainder: THE 48 FLOOR COMPLETES + the full 360/Farsi sweep (Phase 1 ✔)
- **Q1 (the owner's device quirk) — FIXED at `91bbdff`** (the previous window's commit, pushed): all three Copy seats now one shape — `min-h-12 flex-row items-center justify-center gap-2` at EntryDetail.tsx:983 (item), :1354 (group), :1576 (document), re-verified on the live tree this session before any further edit; gates were green on that commit and again on this session's tree.
- **Phase 1 remainder — starting commit `91bbdff`** (undo = revert of this session's two commits; the code commit is `<see below>` — noted here because the docs ride the second). **The small-control floor (item (a)), every seat judged on the live tree first:**
  - *Raised to 48 visually:* the two pickers' close ✕ (`h-11 w-11`→`h-touch w-touch`, EmojiPicker.tsx:141 / IconPickerLevel.tsx:111), the level-switcher pills (`min-h-9`→`min-h-touch` ×4: EmojiPicker:104,115 / IconPickerLevel:129,139), the category tab strips + chips (EmojiPicker:183,194 / IconPickerLevel:191,205 — strip `h-11`+`height:44`→`h-touch`+`height:48`, chips `h-11`→`min-h-touch`), the FilesImportSheet radio pills (:535), the VaultSwitcher Rename/Remove/Delete pills (:407,417,430), the SettingsScreen Appearance + Language segmented controls (:319,352 `h-11`→`min-h-touch`).
  - *48 hit box, visual stays compact:* the Toast ✕ (Toast.tsx:78 — `hitSlop 6/6` around the 36dp glyph = 48×48 effective; a toast keeps its banner density) and the rich-doc block rows (RichDocEditor.tsx hitSlop 8/8→10/10 — 28+20=48).
  - *Judged KEEP, recorded:* the picker grid cells (`h-11` 8-across — the owner-nod 5 recorded recommendation: keep 8, sub-48 cells recorded; cells are 45×44 at 360 in the harness), the §180 avatar wells (`h-10 w-10` at TypeGlyph.tsx:212 + EntryDetail.tsx:276 — decorative, `accessibilityElementsHidden`, the device-approved 48dp frame recipe, pinned at uxRound14:116), the rich-doc `min-h-7` text rhythm (min-heights on content; the touch floor rides the hitSlop).
  - **Pin re-aimed BY NAME (intent kept):** m3Accessibility.test.ts's rich-doc block hitSlop pin — "reaches 44 (28+16)" → "reaches 48 (28+20)", `hitSlop={{top:8,…}}` → `{{top:10,…}}`; the floor-reach intent is untouched (the redesign raised D28's floor). No other pins moved (checked: no test pins `min-h-9`/`h-11 w-11`/`h-9 w-9`/`height:44`/Settings segmented shapes).
- **`min-h-menu` (owner-nod 7):** `tokens.layout.menu = 56` + the named class in both tailwind configs (app + harness mirror), the SettingsScreen backup row converted (`min-h-14`→`min-h-menu`, SettingsScreen.tsx:834). The other `min-h-14` seats are LIST rows (72 per SPEC §3) — they convert with their phases (EntryRow/TreeList → Phase 2, EntryDetail member rows → Phase 4, EditorSheet mode cards → Phase 5, TrashView → Phase 3, TabShell tab buttons → Phase 2's bar rework); `min-h-14` itself stays valid for nothing once those land.
- **Item (b) — the full 360 + Farsi sweep:** 38 new shots in `docs/redesign/shots/phase-1/` (17 en-360 + 21 fa-360, all non-blank, fake data) completing the 22-screen set (20 original + the 2 new picker stages) in both languages; **the structural clip audit** (`harness/sweep-clip-audit.mjs`, the durable driver): 22 stages × en/fa at 360×740 — **zero horizontal overflow, zero viewport escapes, every stage/locale clean**. The picker grids were newly stageable (`emojipicker`/`iconpicker` stages added to harness/src/main.tsx + capture-redesign.mjs defaults; embedded exactly as EditorSheet embeds the levels — no side padding, the gap-list fact).
- **Item (d) — the two audits:** (1) *nothing below 13* — no inline fontSize literals exist (lint:tokens enforces classes); the below-13 set is exactly the 44 `text-xs` seats (per-file: EntryRow 4, SettingsScreen 6, SharedView 6, EnvPastePreview 4, EntryDetail 3, ImportSheet 3, TabShell 2, TreeList 2, DocumentEditorSheet 2, WelcomeScreen 2, VaultSwitcher 2, EditorSheet 2, LoginSheet 2, RecentView 1, SharedSheets 1, TrashView 1, FilesImportSheet 1), which migrate with each screen's phase (the recorded recommendation); (2) *fixed heights on text* — after this session's sweep every text-holding control is a min-height; the only fixed-height seats left are the recorded exceptions above (grid cells, decorative glyph wells).
- **Gates (all green on the final tree):** typecheck ×4 · test:core **978/978** · ESLint · lint:tokens · lint:jsx 45 files · check:contrast 64 AA + 5 · check:version 0.46.5/57. **Compiled-bundle proof** (`harness/verify-compiled.mjs`, the real Metro+NativeWind Android output): rem **16** · `min-h-menu`→**56** · `h-touch`/`w-touch`→**48** · `min-h-touch`→**48** · `min-h-12`→48 · `text-base`→16; (`text-detail`/`text-tab` compile the moment a phase first uses them — no app seat rides them yet.)
- **Not verified on a real device:** everything here (no Android SDK/emulator in the sandbox) — the compiled bundle and the browser harness are the proof vehicles; the pickers' cell density at 360 (45×44 in the harness, Yoga may differ ±2) and the toast's hitSlop behaviour are device-pending. The harness's browser layout is not Yoga: row counts/wrap differ in detail.
- **Next:** Phase 2 (Home, rows, reorder mode, "New" button, bottom bar) using `docs/redesign/audits/phase-2-home.md` as the map — re-verify every line on the live tree first. Owner-nod items 1 (Share always mounted) and 2 (the Home-row line count) land with their phases (4 and 2 respectively).

### 2026-12-30 — the owner's v0.46.5 device verdict: SATISFIED overall + quirk Q1 reported and VERIFIED (no code this note — the fix is the next session's step 1)
- **Verdict (the owner's words):** "so satisfied with the overall redesign … overall, very satisfied." One quirk reported; the device walk otherwise clean.
- **Q1 — the copy button stacks its icon above its label.** Expected `[icon] Copy` side by side; the device shows the icon over the word. **Verified at file:line on the live tree:** the ITEM detail's Copy (EntryDetail.tsx:983) has `flex-row items-center justify-center gap-2` and renders correctly; the GROUP detail's Copy (EntryDetail.tsx:1354, label `copyAllMarkdown`) and the DOCUMENT detail's Copy (EntryDetail.tsx:1576, label `copyDocument`) both LACK `flex-row gap-2` — a Pressable defaults to column, so the IcCopy glyph stacks over the label. **The fix:** give the group and document seats the item's row shape (`min-h-12 flex-row items-center justify-center gap-2 …`), one commit, before continuing the phases. Pin check: the IcCopy line (elevenAsksM2:100) is untouched by it; verify with the gates anyway. SPEC 4.4 will restyle these buttons again (the 56 full-width primary) — Q1 is fixed first, not deferred to Phase 4.
- **The capture/verify tools are now durable in-repo:** `harness/capture-redesign.mjs` (the shots driver — start the dev server from `harness/`, never the repo root) and `harness/verify-compiled.mjs` (the compiled-bundle proof). No session needs to rewrite them.

### 2026-12-29 — session close: the wrap-up (commit: the one adding shots/phase-1 + the HANDOFF prompt)
- The phase-1 shots captured (the Phase 1 note's Shots bullet) — the harness-server defect was the cause of both failed windows, not the capture tool. No code changed since `dfcdb5f` (every commit after it is docs-only), so the last green gates run still describes the tree: typecheck ×4 · test:core 978/978 · lint · lint:tokens · lint:jsx · check:contrast 64 AA + 5 · check:version.
- HANDOFF.md's REDESIGN QUEUED entry now carries the state line + the next session's paste-ready prompt — the owner no longer needs to re-paste the first-session prompt; every rule it carried lives in the repo (SPEC §5–§7, PROGRESS.md, HANDOFF.md). Only the token stays owner-side (never committed).
- Everything committed and pushed; working tree clean at the wrap-up commit.
- **THE FLIGHT (the owner's confirmed order at the wrap-up): v0.46.5/vc57/bn57 is RELEASED** — the arming push `bb40ab9` (the D52 stamp 0.46.5/57/57 + the armed `release-v0.46.5.yml`, the v0.46.4 trigger retired the same push + the notes at `docs/releases/v0.46.5-release-notes.md`), the seven gates green on the stamped tree, run 52554471425 ALL GREEN first firing (15:38:22Z → 15:50:13Z), the annotated tag v0.46.5 at `bb40ab9`, Release 502626360, the APK byte-verified **38,235,801 bytes sha256 6fb19ec7…caed** (digest-matched on an independent re-download), releases/latest → v0.46.5; the owner's copy at `download/Clavis-v0.46.5.apk`. DECISIONS §182 + the CHANGELOG entry + the HANDOFF flight record carry the ledger. The lane ships the foundation only: the rem fix + the 48 floor + the token layer — the visible restyle is the phases that follow.

### 2026-12-29 — Phase 1, part 1: the foundation + the 48 floor (code commit: `dfcdb5f`; the shots ride the wrap-up commit)
- **Starting commit:** `c7c48a8` (Phase 0). Undo = `git revert` of the Phase 1 commit (or `git reset --hard c7c48a8` locally).
- **Done:** `metro.config.js` → `inlineRem: 16` (the §2 root cause). `tokens.ts`: the §3 type roles (`textTitle` 24, `textSection` 20, `textRow` 17,
  `buttonWeight`, `leadingComfortable` 1.4), the radii (`radiusCard` 16, `radiusControl` 14, `radiusSheet` 24) and a new `layout` section
  (touch 48, row 72, tile 44, glyph 22, toolbar 52, buttonPrimary 56, buttonSecondary 52, bottomBar 72, tabPill 64×32, padding/gaps).
  `tailwind.config.ts`: named classes derived from the tokens — `text-title/section/row/body/button/detail/tab` (size + weight + ≈1.4
  line height), `min-h-touch/toolbar/cta/row/bar`, `h-/w-touch`, `h-/w-tile`, `h-/w-glyph`, `h-pill/w-pill`, `rounded-card/control/sheet`.
  `harness/tailwind.config.cjs` regenerated to mirror them (verified identical by a one-off comparison of both `theme.extend` objects).
  **The 48 touch floor:** every `min-h-11` / `min-w-11` (44) in `packages/app/src/ui` → `min-h-touch` / `min-w-touch` (72 + 16 seats, 20 files).
- **Proof in the compiled Android bundle** (`expo export:embed --platform android`, the real Metro + NativeWind output): `rem:16` ·
  `text-base` → fontSize **16** (lineHeight 24) · `min-h-touch` → **48** · `min-h-12` → **48** (was 42 before the fix). Phase 0's bundle had
  `rem:14`, text-base 14, min-h-12 42.
- **Pins re-aimed BY NAME (same intent — the touch floor of the same element; nothing deleted or weakened):** `min-h-11`→`min-h-touch`,
  `min-w-11`→`min-w-touch` in `m3Accessibility.test.ts` (4), `uxRound14.test.ts` (2), `m2SpacingComponents.test.ts` (2),
  `ux178Queue.test.ts` (1).
- **Gates (all green):** typecheck ×4 · test:core **978/978** (66 files) · lint · lint:tokens clean · lint:jsx 45 files · check:contrast 64 AA + 5 ·
  check:version OK. Lockfiles unchanged.
- **Shots (captured at the session's wrap-up):** `docs/redesign/shots/phase-1/` — 24 PNGs, fake data only, harness toggle stripped, all verified non-blank: `after-<screen>-<theme>.png` (393 × 873, light + dark: home, recent, detail, groupdetail, editor, settings, newsheet, tabbar), `after-360-<screen>-light.png` (360 × 740: home, detail, editor, settings, doceditor), `after-360-fa-<screen>-light.png` (Farsi, 360 × 740: home, settings, editor). Compare with `shots/phase-0/before-*` (same stages, same vehicle). Root cause of the two failed windows, found and fixed: the harness server had been started from the repo root, where no `dev` script exists — `bun run dev` must run from `harness/`.
- **Not verified on a real device:** everything (no Android SDK/emulator here). The compiled-bundle numbers are the build-time proof, but
  the on-phone look (Yoga layout, Vazirmatn metrics, font scale) needs the owner's device.
- **Still open in Phase 1 (box stays unchecked):** (a) the fixed-size 44 buttons (`h-11`/`w-11`, 14 seats) and small controls (`min-h-9` ×8,
  `min-h-7` ×10, `h-10` ×2, `h-9`/`w-9`, `w-10`) must each be judged: raise to 48 or give a 48 hit box; (b) a full 20-screen 360 + Farsi
  clipping sweep (only 8 + 5 + 3 screens captured here) — especially the rich-editor toolbar and the icon-picker grid; (c) `text-xs` (12,
  44 seats — below the 13 floor) → role classes, best done with each screen's phase; (d) "nothing below 13" and "min-heights, never fixed
  heights on text" audits. **The four read-only audits finished after the cut and are SAVED** in `docs/redesign/audits/` (phase-2-home, phase-3-4-lists-details, phase-5-editors-sheets [PARTIAL: its inventory / keyboard / pins sections were never delivered — re-audit those], phase-6-settings-misc). They are maps, not truth: every line number and class must be re-checked on the live code before an edit.
- **Findings that need an owner nod before the phase that meets them (the spec text and the code disagree; nothing here is a blocker for Phase 1):**
  1. SPEC 4.4 "If Share is not available, Edit takes the full row" — the code has no Share-unavailable state; only Edit is gated (read-only vaults). Proposals keep Share always mounted and let a lone Edit fill the row.
  2. SPEC 4.2 "keep the line count" on Home rows — plain items carry NO line count today (only document groups have `docLines`); adding one is a derivation change in `core/libraryModel.ts` (no vault data change).
  3. SPEC 4.7 lists "lock" screens — there is no lock screen any more (§80 removed it); `MaskScreen` is a logo-only overlay. Nothing to restyle.
  4. SPEC §5 "reduced motion keep[s] working" — the app has no reduced-motion mapping and no animation beyond the Modal fade; nothing to preserve.
  5. Phase 5: the icon/emoji picker grids use 8 fixed columns; at 360 wide 8×48 cannot fit (384 > 360) — keep 8 (sub-48 cells, recorded) or go to 7? Owner decision.
  6. Phase 5: SPEC 4.5 "Save full-width 56" — today Save sits in the sheet header (always reachable with the keyboard). A full-width row below the scroll needs a real-device keyboard check first.
  7. Phase 6: SPEC 4.6 "rows 56" has no named class yet — add one (`min-h-menu` style) with Phase 1's remainder rather than keeping raw `min-h-14`.
  8. Harness gaps to close as each phase needs them: no stage for Welcome, KeyLoss, LoadFailed, Mask, SharedSheets, LoginSheet, the import sheets or the pickers; `settings` passes no Shared props (the switch never renders); no stage for the full TabShell (Home + bottom bar together); pickers have no side padding today.
  9. `EntryRowsW5.tsx` is NOT an item-row file (export rows + the recovery banner) — do not restyle it as rows.

- **Next:** finish (a)–(d) above (plus the `min-h-menu` class), then Phase 2 (Home, rows, reorder mode, "New" button, bottom bar) using `docs/redesign/audits/phase-2-home.md` as the map.

### 2026-12-29 — Phase 0: baseline (commit: the one that adds this entry + shots/phase-0)
- **Starting commit:** `bec5103` (main, v0.46.4 + the redesign spec). Undo = `git revert` of the Phase 0 commit, or `git reset --hard bec5103` locally.
- **Root cause confirmed at file:line:** `packages/app/metro.config.js:14` calls `withNativeWind(config, { input: "./global.css" })` with no `inlineRem`;
  `nativewind@4.2.7/dist/metro/index.js:14` defaults `inlineRem = 14`; `react-native-css-interop@0.2.7/dist/css-to-rn/parseDeclaration.js`
  (`parseLength`: rem × inlineRem) bakes it into every rem class; the compiled sheet's `rem` field then sets the runtime rem
  (`dist/runtime/native/styles.js:137`), so one `inlineRem: 16` fixes BOTH the build-time and runtime values.
- **Proof from the real Android bundle** (`expo export:embed --platform android`, the exact Metro + NativeWind output a
  release build runs — not the web harness): `rem:14` · `text-base` → fontSize 14 · `text-xs` → 10.5 · `text-sm` → 12.25 ·
  `min-h-11` → 38.5 · `min-h-12` → **42** · `min-h-14` → 49 · `rounded-lg` → 7 · `rounded-xl` → 10.5. The "48 floor" rows are 42 on
  the phone. Matches the owner's screenshot and the SPEC §2 table.
- **Gates (all green at `bec5103`):** typecheck ×4 · test:core **978/978** (66 files) · lint · lint:tokens clean ·
  lint:jsx 45 files · check:contrast 64 AA + 5 decorative · check:version OK (v0.46.4 / vc56, pre-tag mode). Lockfiles unchanged
  (`bun install --frozen-lockfile` was a no-change check).
- **"Before" screens** in `docs/redesign/shots/phase-0/` (100 PNGs, 3.6 MB, all non-blank; fake data only), every shot with the
  harness toggle stripped:
  - `before-<screen>-<theme>.png` — 393 × 873, light + dark, the harness's own 16 px rem (the vehicle every "after" shot rides —
    like-for-like comparisons).
  - `before-device-<screen>-<theme>.png` — 393 × 873, light + dark, root font-size 14 px: an **emulation of the owner's phone**
    (every rem class shrinks 12.5 % exactly as the compiled bundle shows). Visually matches `reference/current-home-light.jpg`.
  - `before-360-<screen>-light.png` — 360 × 740, light, 14 px.
  - Screens: home, recent, favorites, trash, detail, detailmasked, groupdetail, docdetail, docdetailrich, editor, newitem, doceditor,
    settings, shared, newsheet, tabbar, toast, notice, confirm, vaults.
- **Not verified on a real device:** everything in this phase (the sandbox has no Android SDK/emulator). The device emulation is an
  approximation: rem shrink is reproduced through the root font size; browser layout is not Yoga, so row counts and wrapping differ
  in detail from the phone. The owner's photo remains the only device proof of the "before".
- **Harness limits noted for later phases:** the harness has no stage for the full TabShell (Home + bottom bar together), no
  reorder-mode or Farsi capture stage yet, and its `tailwind.config.cjs` is a hand-copied mirror of the token theme (must be
  regenerated when tokens change — Phase 1 does it).
- **Next:** Phase 1 — `inlineRem: 16`, the §3 tokens + named classes, shared button/card/row styles, the ≥48 touch-target sweep,
  verify `text-base` = 16 in the compiled Android bundle, 360 + Farsi clipping check.

### 2026-12-29 — session start
- Pulled main at `bec5103`; SPEC, PROGRESS, both reference images and HANDOFF's latest entry read; `bun install --frozen-lockfile`
  no-change check (repo + harness). Dependencies: Node 24, bun 1.3.14, no Android SDK, no device.
