# Redesign progress
Read `SPEC.md` first. Do the first unchecked phase. Update this file after each one.

- [x] Phase 0: baseline
- [ ] Phase 1: foundation (rem fix, tokens)
- [ ] Phase 2: Home, rows, reorder mode, bottom bar
- [ ] Phase 3: Recent, Favorites, search, Trash
- [ ] Phase 4: detail screens
- [ ] Phase 5: editors and sheets
- [ ] Phase 6: Settings and remaining screens
- [ ] Phase 7: full sweep

## Session notes
(newest first: date, what was done, commit, what is unverified, what is next)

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
