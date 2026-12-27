# M2 — Baseline Dimensions & Device Profile Record (M2.1)

> Agents: read AGENTS.md in the repo root first, and follow it for this whole task. (This repo carries no AGENTS.md of its own — the desktop repo's AGENTS.md is the shared discipline per this repo's HANDOFF convention; read it before continuing.)

**Session:** M2 of the Clavis Design System & UX Implementation Pack (`SPECS/sessions/M2_MOBILE_SPACING_COMPONENTS.md`), checkpoint M2.1. **This record is the measured "BEFORE" — no app code changes ride this document.** The two artifacts this milestone adds: this record + `scripts/m2-baseline-measure.mjs` (the rerunnable DOM probe) + `scripts/m2-phone-capture.mjs` (the M2 capture driver, the m1 vehicle with M2's stage list) + the three harness stages the seats needed (`newsheet`, `groupdetail`, `doceditor` — harness-only, never shipped).

**Tree measured:** `main` @ `9a8ec90` (v0.44.0/vc50/bn50 — the M1 tree as flown), all six gates green before any work (typecheck ×4, vitest 811/811, ESLint, lint:tokens, check:contrast 59 rows, check:version 0.44.0/50).

---

## 1. Device profiles

The programme's capture viewport is **390×844** (the pack's phone reference — a Pixel-8-class logical viewport; every M-round capture rides it). The design targets, from SPEC and the M0 audit's §7:

| Profile | Logical viewport | What it stresses |
| --- | --- | --- |
| Reference phone | 390×844 | the capture vehicle; the comfortable median |
| Small phone | 360×740 class (M2.6 spot-checks) | the 40dp tiles + 44dp targets + 3-per-row tab bar at the narrow edge; long Farsi titles |
| Both themes | §86 class-driven (`dark` on the root) | the M1 slate ramp vs the near-white card |
| Both locales | `en` + `fa` (`?locale=fa` — RTL) | the §120 mirrored indent, the shapeDigits numerals, truncation under Farsi |

The 44dp touch floor (D28) and the 56dp entry-row floor are the two invariant dimensions — M2 never lowers them (the M0 audit §4.3's intentional divergence from the desktop's 46px; the phone's taller touch rhythm).

## 2. The measured baseline (scripts/m2-baseline-measure.mjs, 2026-12-27)

Rendered numbers off the FAKE-only harness at 390×844, light theme (dark shares every geometry — the tokens differ, the layout does not):

### 2.1 The entry row (EntryRow.tsx:147, the tree + every flat list)

| Dimension | Measured | Source |
| --- | --- | --- |
| Row height floor | **56dp** (all 18 tree rows render exactly 56) | `min-h-14` |
| Between-row gap | **8dp** (FlatList `contentContainerStyle {gap: 8}`) | TreeList.tsx:1136, LibraryHome.tsx:846, RecentView.tsx:210, FavoritesView.tsx:148 |
| Row inner gap | 12dp (`gap-3`) + leading cluster `gap-2` in the tree | EntryRow.tsx:147 / TreeList.tsx:373 |
| Row inline padding | 12dp (`px-3`); the tree adds `paddingStart: 12 + depth×16` | EntryRow.tsx:147, TreeList.tsx:379/475 |
| List frame padding | 16dp (`px-4 py-4`) | LibraryHome.tsx:614 |
| Tile | 32dp list / **40dp large** (the editor's avatar picker, the detail header) | TypeGlyph.tsx:196 (`h-8 w-8` / `h-10 w-10`) |
| Copy target | **44×44dp** | EntryRow.tsx:239 (`min-h-11 min-w-11`) |
| Drag grip | 44×44 hit area | TreeList.tsx:293 |
| Chevron column | 24dp reserved (`min-w-6`) | TreeList.tsx:388/435 |
| Name / meta | 16px / 12px (`text-base` / `text-xs`) | EntryRow.tsx:167/187 |
| Depth indent | 16dp per level (`INDENT_PER_LEVEL = 16`, §120 RTL-mirrored) | TreeList.tsx:77 |

### 2.2 The QuickSheet (QuickSheet.tsx)

| Dimension | Measured | Source |
| --- | --- | --- |
| Match rows | **44dp** (`min-h-11`) | QuickSheet.tsx:578 |
| Between-row gap | **2dp — OFF-SCALE** (`{gap: 2}` literal) | QuickSheet.tsx:389 |
| Copied-state row | 44dp, centered ✓ + label | QuickSheet.tsx:566 |
| Sheet panel | 80% height (`h-4/5`), rounded-t-xl, `pb-2`, SafeAreaView bottom | QuickSheet.tsx:317 |
| Section headers | 12px uppercase, `pt-3 pb-1` | QuickSheet.tsx:392 |
| Footer | `pt-2`, hint 2-line + Open-Clavis 44dp CTA | QuickSheet.tsx:446 |

### 2.3 Navigation (TabShell.tsx)

| Dimension | Measured | Source |
| --- | --- | --- |
| Tab bar | `min-h-14` = 56dp buttons, 5 tabs + the key summon, border-t structural `line` | TabShell.tsx:540-570 |
| Tab labels | 12px (`text-xs`), icon 20dp above | TabShell.tsx:598-615 |
| Safe areas | `SafeAreaView edges=["top","bottom"]` at the shell | TabShell.tsx:363 |
| Sheets' top clearance | `pt-12` (48dp manual) on the editor/doc-editor headers | EditorSheet.tsx:579, DocumentEditorSheet.tsx:193 |

### 2.4 Settings (SettingsScreen.tsx)

| Dimension | Measured | Source |
| --- | --- | --- |
| Setting rows | **48dp** (`min-h-12`), px-4 | SettingsScreen.tsx:395/453/490/513 |
| Info rows (non-interactive) | `py-2` (40dp measured) | SettingsScreen.tsx:367/413/431 |
| Group cards | radius 12 (`rounded-xl`), border `line` | SettingsScreen.tsx:75 |
| Radio pills (theme/locale) | **44dp** (`h-11`), rounded-full | SettingsScreen.tsx:303/336 |
| Section headers | 12px uppercase `tracking-widest`, gap-2 above card | SettingsScreen.tsx:72 |
| Screen frame | `px-4 py-4`, gap-4 between sections | SettingsScreen.tsx:276 |
| Count chips | `bg-brandSoft px-1.5 py-0.5` | SettingsScreen.tsx:466 |

### 2.5 Forms, sheets, dialogs, empty states

| Seat | Measured | Source |
| --- | --- | --- |
| Editor inputs | 44dp (`min-h-11` INPUT_CLASS), px-3, radius 8 | EditorSheet.tsx:132 |
| Editor header | 105dp total (pt-12 + 44dp controls + pb-3), divider bound | EditorSheet.tsx:579 |
| Save CTA | 44dp `min-h-11`, **brand fill** (`bg-brand`) today | EditorSheet.tsx:646, DocumentEditorSheet.tsx:206 |
| NewSheet choice rows | 48dp (`min-h-12`), divider bounds | NewSheet.tsx:52 |
| VaultSwitcher rows | 48dp (`min-h-12`), divider bounds | VaultSwitcher.tsx:245/274/381 |
| GroupDetail member rows | 48dp | EntryDetail.tsx |
| ConfirmDialog | p-4, gap-3, radius 12; confirm = dangerSoft fill | ConfirmDialog.tsx:81 |
| ActionCard rows | `min-h-12` 48dp, header py-3 | ActionCard.tsx:40/76 |
| Empty states | the 264/198/440px art seats (§159/§161 contract: theme STATE picks the variant, contain, decorative a11y, words untouched) | EmptyIllustration.tsx |
| Empty-state frames | `py-12` + gap-2/4 (the tab views) | RecentView.tsx:229, FavoritesView.tsx:161 |

### 2.6 The spacing scale itself (tokens.spacing)

`4 / 8 / 12 / 16 / 24 / 32` — identical to the desktop's D2 scale. Radii: panel 12 / row 8 / chip 999. Type: 12/13/14/16/20 (the `text-sm` 13 tier renders in copy labels; Tailwind's default scale carries it).

## 3. The findings this baseline hands M2.2–M2.6 (recorded, not yet acted on)

1. **The QuickSheet's `{gap: 2}` is a raw off-scale literal** — the one true violation of the scale's own discipline (every other list rides `gap: 8` or `gap-2`+ classes). M2.2 normalizes it onto the scale (8dp — the house between-row gap — would double the sheet's visual length over ~10 rows; **4dp** (space1) is the scale's own tighter step, still a real separation, and the sheet keeps its compact quick-access rhythm; the decision rides M2.b with the capture A/B).
2. **The tree's 8dp gaps + 56dp rows are already comfortable** (the D2 intent at mobile scale: 56+8 = a 64dp rhythm). The D2 lesson applies: do NOT raise the padding indiscriminately. The genuine comfort gaps are *within* the row: the leading cluster (chevron 24 + grip 44) crowds the tile at depth 0 (`gap-2` = 8dp between three elements), and the tree's folder rows carry no extra section separation from the entries beneath them (the desktop's D2 gave its tree a 12px section-start margin — the phone's equivalent decision rides M2.b).
3. **The group/member hierarchy is flat**: group rows and their member rows render at the same indent (depth+1 = 16dp) with the same anatomy. The desktop's D2 two-tier (46 entries / 42 headers) has no phone equivalent yet — the member rows sit flush under their group with only the same 8dp gap as everywhere else. A restrained section separation for group starts (the D2 `--space-3` margin pattern, mobile-voiced) is M2.b's second candidate.
4. **The tab bar's five tabs at 390dp = ~55dp each** (with the key button at 56): comfortable; at 360dp it drops to ~51dp — still above the 44 floor. No change needed; M2.6 spot-checks the narrow edge.
5. **The editors' Save CTA rides `bg-brand` (blue) today.** The M1 deferral list (§164) assigns M2 the success-fill CTA family IF a real seat appears: the desktop's Save-family is the green `--status-success-fill` #00873C (its §161 idiom, `clavis-btn-success`), and the phone's editors + the QuickSheet's Open-Clavis + the subfolder/rename dialog CTAs ARE the natural seats (M2.b/c decides; the tokens land with their contrast pairs).
6. **The info family**: `infoSubtleBg` tokens exist with zero consumers (gated from birth, M1). No subtle-status seat exists on the phone today (the banners ride plain `surface` cards) — the divergence stays recorded unless a real seat appears.
7. **Chips** (trash count, active vault) ride `bg-brandSoft` + brand text today — the "active-soft chip family" deferral (§164). The phone's chips are count/badge chips, not ON-state mode chips (the desktop's `--state-active` family serves its ON-chip mode toggles, which the phone does not have) — recording: **no true active-soft seat exists; the brandSoft badge idiom stays** unless M2 finds a mode-chip seat.
8. **The harness stage list extended** (newsheet/groupdetail/doceditor) — the vite alias fix that carried it (`@clavis/core/src/store/richtext-sanitize` must precede the bare `@clavis/core` alias) is harness-only.

## 4. The BEFORE capture set (the M2 baseline of record)

24 captures at 390×844, both themes, FAKE fixtures only, harness chrome removed per shot: `docs/assets/2026-12-27-m2-before-{library,settings,vaults,detail,recent,editor,newitem,favorites,shared,newsheet,groupdetail,doceditor}-{light,dark}.png` — all verified non-blank (the 390×844 size + non-white ratio check). The AFTER set rides the same driver (`node scripts/m2-phone-capture.mjs after`) for the pixel A/B (scripts/m1_census.py is the vehicle).

## 5. What M2.1 does NOT change

No token values, no app code, no gates touched. The three new harness stages + the vite alias + the two scripts + this document are the whole milestone (the M0 docs+script pattern).
