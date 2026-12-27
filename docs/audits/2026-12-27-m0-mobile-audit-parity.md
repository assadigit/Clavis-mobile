# M0 — Mobile Current-State Audit & Desktop Parity Map

> Agents: read AGENTS.md in the repo root first, and follow it for this whole task. (This repo carries no AGENTS.md of its own — the desktop repo's AGENTS.md is the shared discipline per this repo's HANDOFF convention; read it before continuing.)

**Session:** M0 of the Clavis Design System & UX Implementation Pack (`Clavis-Design-System-Implementation-Pack/SPECS/sessions/M0_MOBILE_AUDIT_PARITY.md`) — the mobile current-state audit and desktop-parity mapping. **Audit and planning only: no visual implementation, no token value changes, no app code.** The one artifact this session adds outside docs is the read-only measurement script `scripts/m0-hairline-audit.mjs` (it imports the token module and prints numbers; it touches nothing else).

**Tree audited:** `main` @ `c30daa0` (v0.43.0/vc49/bn49, working tree clean, branch up to date with origin).
**Desktop reference:** the Clavis desktop repo `main` @ `75051ce` (v1.51.1) — D0–D5 complete, owner-accepted (desktop DECISIONS §191), the §192 dark-hairline hotfix flown as v1.51.1 (§193), and the pack's M0 brief carrying the inherited hairline rule.

---

## 1. Checkpoint M0.1 — Desktop D5 completion and acceptance (the gate)

M0 starts only after desktop D5 is complete and accepted. Verified from the desktop repo's own records, not assumption:

- **D5 complete:** `docs/design-system/d5-verification-report.md` — the 32-capture VLM pass (213 findings adjudicated by measurement), the one genuine defect (the shared-row name at 0px) fixed and re-verified, 807/807 tests, 87/87 contrast, four lints, build clean. D0–D5 commits all present in `git log` (ef3d4d3 D0 → 5933b8c D1 → 7e0db92 D2 → 4b13766 D3 → c729436 D4 → 7ff4d9b D5).
- **Owner acceptance:** desktop DECISIONS §191 records the owner's words — "IF clavis desktop sessions are finished, release the new desktop version then we will work on mobile side" — read as the D5 acceptance AND the release order AND the mobile go-ahead. v1.51.0 flew (both artifacts byte-verified); the post-D5 dark-hairline hotfix (§192, the owner's 455.png report: "the lines separating items have too much visibility/opacity on dark mode… visual clutter and noise; light mode looks fine") flew as v1.51.1 (§193) with the explicit instruction that "this new addition… also affect[s] the clavis mobile spec."
- **M0 is therefore UNBLOCKED.** The desktop's shipped post-D5 state (v1.51.1) is the parity target, including the hairline rule.

## 2. Checkpoint M0.2 — Repo state, CI and release workflow

- **Branch/worktree:** `main` @ `c30daa0`, clean, in sync with `origin/main`. No stray files at root (the §73/§123 keystore exposure standing item is unchanged — see §9 risks).
- **Recent history:** v0.43.0/vc49/bn49 flew 2026-12-26 (the empty-state upgrade round, §161/§162); the desktop twin v1.50.0 flew the same day; the desktop has since flown v1.51.0 (the programme) and v1.51.1 (the hairline) — **the phone has not yet received any design-system-programme content.**
- **CI/release:** no `ci.yml`; the release-per-version workflow family is the gate carrier. `release-v0.43.0.yml` is the armed copy (push-triggered on `scripts/**` + its own path; all earlier copies workflow_dispatch-only per the §125/§129/§137 convention). Latest runs verified through the API: 51964168525 success (a8ce9a9, v0.43.0), 51963728873 failure (35650cd, the one-byte `@2` conductor miss, §162's honest note), 51956465879 success (37162f3, v0.42.0).
- **The M-rounds' release lane:** any M-session code changes ride the next version lane (v0.44.0/vc50/bn50) per the D52 five-place stamp + build-all.sh guards + release-workflow ritual. **M0 itself is docs + a read-only script: it stamps nothing and flies nothing.**

## 3. Checkpoint M0.3 — The token and contrast architecture (current state)

### 3.1 The token package

`packages/tokens/src/tokens.ts` (276 lines) is the single source of every color/size, ported from the desktop's `frontend/src/design-tokens.css` at the **v1.16.0 parity baseline** — i.e. **pre-D1**. Structure: `palette` (raw Bitwarden scale) · `light` / `dark` (two complete standalone themes, var chains resolved — TS has no cascade) · `typography` / `spacing` / `shape` / `motion` (theme-independent). The mapping rule is documented in the file header; px/ms become unitless dp/ms numbers; shadows and focus rings keep CSS syntax strings.

**Consumption chain (verified end to end):**
1. `packages/app/tailwind.config.ts` derives the NativeWind theme from the tokens object via a 27-slot `TOKEN_SLOTS` map (light slots read `tokens.light.*`, `-night` slots read `tokens.dark.*`, paired with Tailwind `dark:` variants; `darkMode: "class"` per §86 — the manual Appearance setting rides a `dark` class on the app root, modal roots included).
2. Components consume **slots only** (`bg-surface dark:bg-surface-night`, `text-ink dark:text-ink-night`, …) — the `dark:` count per file runs 63 (EditorSheet) down to 10; ~500 `dark:` variants total across the UI tree.
3. `harness/tailwind.config.cjs` is the dev-capture vehicle's **inlined mirror** (regenerate-on-token-change rule in its header) — M1 must remember to regenerate it with every token value change.
4. Only three app files import `@clavis/tokens` directly (`TypeGlyph.tsx`, `TokenSwitch.tsx`, `ui/shadow.ts`) plus the pin suites — everything else goes through slots.

### 3.2 The gates (all six run green on the audited tree — the baseline evidence)

| Gate | Command | Result on c30daa0 |
| --- | --- | --- |
| Typecheck ×4 | `bun run typecheck` | clean |
| Test suite | `bun run test:core` | **798/798** (56 files) |
| ESLint | `bun run lint` | clean |
| Token lint | `bun run lint:tokens` | clean ("every color and size lives in the token file") |
| Contrast | `bun run check:contrast` | **34/34 AA** (15 legacy + 2 switch pairs + … × 2 themes) |
| Version | `bun run check:version` | OK — v0.43.0, versionCode 49 |

### 3.3 How the gates police (the M1 constraint surface)

- `tools/check-tokens.mjs` fails any hex/px/ms literal outside `packages/tokens/src/tokens.ts` in the policed dirs (`packages/app`, `packages/strings/src`, `packages/tokens/src` minus the token file). One allowlist entry (the Expo template placeholder) remains live. **D1-style token additions are free; consumer changes stay class-only.**
- `tools/check-contrast.mjs` holds an explicit 34-pair list (fg/bg as keys of `tokens.light`/`tokens.dark`), 4.5:1 normal / 3:1 `large:true` non-text, and **fails loudly on any non-hex value** (rgba composite pairs are a documented coverage gap, never a silent pass — the desktop's D4 composite-alpha lesson will need porting when M1 adds rgba surfaces).
- The pair list "only grows" (the file's own rule): M1's new tokens must land with their real foreground/background pairs added here — the desktop grew 61 → 87 pairs across D1–D4; the mobile's 34 is the starting count.

### 3.4 The headline finding — the mobile dark theme is the pre-D1 Bitwarden import

The desktop's D1 (5933b8c) reworked its dark theme end to end; the mobile tokens still mirror the desktop's **v1.16.0 :root/html.solid**, which on the dark side means the retired BW import: light-blue primary (#65ABFF fill + dark on-text), the fluorescent #6BF178 success family, the BW charcoal/navy surfaces (#121A27 canvas / #202733 panel / #2A3A52 selected), the BW dark danger pair (#E05468 fill + dark on-text), the dark switch knob (#121A27 on neon #6BF178), and no D1 semantic layer at all (no status-subtle trio, no active-soft family, no success/danger fill-strong split, no editor frame, no match highlight, no raised/elevated distinction in the light block — the mobile `light.solidSurfaceRaised` is even the **dark** value #26303E, a port artifact of the v1.16.0 CSS cascade).

The **light theme is 23/38 roles byte-identical** to the desktop's current light block (the D1 light additions simply do not exist here yet); the 15 divergences are all "desktop has it, mobile has no token" except `solidSurfaceRaised` (the cascade artifact above). No mobile light value contradicts the desktop's current light values.

The full measured dark-side gap (desktop D5/v1.51.1 → mobile v0.43.0): primary #175DDC vs #65ABFF · primary-strong #1A41AC vs #AAC3EF · accent-text #8FB6F5 vs #65ABFF · text-muted #A0B2CF vs #97A8C5 · on-primary #FFFFFF vs #121A27 · success-text #4CC98D vs #6BF178 · danger-fill #CB263A vs #E05468 (no fill-strong split) · canvas #0F141C vs #121A27 · panel #1B232F vs #202733 · selected #1E3A65 vs #2A3A52 · border #394556 vs #3D4756 · well #141B26 vs #1A222E · divider/well-border #222C3A vs #2C3542 · raised #252F3D vs #26303E · switch-on #00873C vs #6BF178 · switch-knob #FFFFFF vs #121A27 · no active-soft family vs #24457C/#2C4F8C · hover composite ~#263246 vs rgba(170,195,239,0.10). (Measured by `scripts/m0-hairline-audit.mjs` §"Desktop D1 vs mobile" — rerun anytime.)

## 4. Checkpoint M0.4 — Screen inventory, navigation and pattern census

**No baseline captures were taken this session** — the harness (react-native-web, `cd harness && bun run dev`) is runnable but M0 is a docs-only round per the pack's scope ("audit and planning only"); the current capture set already in `docs/assets/` (the v0.41–v0.43 rounds: `2026-12-26-eu-m-*`, `2026-12-26-ill-*`, the ux14 before/after sets) **is the M1 before-state of record** — same vehicle, same 390×844 viewport, FAKE-only fixtures. M1 retakes its own before/after pairs; fresh M0 duplicates would add nothing.

### 4.1 The app shape (SPEC §3.1, verified in code)

One stack: **Lock/Welcome → TabShell** with five bottom tabs (**Home / Favorites / Shared / Settings / Recent**, `core/uiState.ts` ShellTab) + the **QuickSheet** summoned from the tab bar's key button (a bottom sheet over anything). Editors and pickers are pushed sheets/modals. The system back pops one level; the Quick sheet drills down internally (`App.tsx` state machine: BOOT → WELCOME/READY, MASK on background, KEY_LOSS, LOAD_FAILED — §79/§80/§82/§83).

### 4.2 The census (screen → component → patterns at seat)

| Screen / surface | Component(s) | Patterns in play |
| --- | --- | --- |
| Welcome (first run / empty vault) | `WelcomeScreen.tsx` | hero illustration 440px (viewport-capped), Create/Import CTAs |
| Library home (Home tab) | `LibraryHome.tsx` + `TreeList.tsx` + `EntryRow.tsx`/`EntryRowsW5.tsx` | the real tree (grip+chevron, depth indent, drag/drop with undo ring), chip row (folder filter), search bar, flat query list, long-press ActionCard, empty states w/ illustrations |
| Favorites / Recent tabs | `FavoritesView.tsx`, `RecentView.tsx` | simple lists over EntryRow; empty-state clock/star art at 264px |
| Shared tab (scan/merge home) | `SharedView.tsx` | duplicates tool, check-icon clean state |
| Settings | `SettingsScreen.tsx` (+ trash sub-view `TrashView.tsx`, §128) | grouped setting rows (border-t separated), themed radio pills, toggles (`TokenSwitch`), Data tools, vault manage, theme/locale picks |
| Trash (Settings sub-view) | `TrashView.tsx` | tombstone list, purge (close-only toast) |
| Quick sheet | `QuickSheet.tsx` | bottom sheet, autofocus search, two-line match rows, copy feedback ✓, nothing-yet/not-found art at 198px |
| Entry detail | `EntryDetail.tsx` | value card + reveal, per-field copy, note chip, custom fields (well surfaces), shared chip, Edit pencil |
| Editors | `EditorSheet.tsx` (item/group), `DocumentEditorSheet.tsx`, `RichDocEditor.tsx` | bottom sheets, header EntryTile avatar-as-picker (`IconPickerLevel`/`EmojiPicker`), visibility disclosure, env paste preview, Save-family CTAs |
| Create flows | `NewSheet.tsx` | item/group/folder choices (border-t separated rows) |
| Import/export | `ImportSheet.tsx`, `FilesImportSheet.tsx` (`App.tsx` owns busy state) | file picker, import notice toast |
| Vault switcher | `VaultSwitcher.tsx` | member rows (border-b separated), manage/delete, ConfirmDialog |
| System/edge | `MaskScreen.tsx`, `KeyLossScreen.tsx`, `LoadFailedScreen.tsx`, `Toast.tsx`, `ConfirmDialog.tsx`, `ActionCard.tsx` | OS-switcher mask, key-loss recovery, retry, toasts (close ✕ + undo ring), destructive confirms (dangerSoft fill) |

**Status feedback:** toasts (copied ✓, undo ring 5s, purge close-only), masked-value tails (`•••••` + last4 setting), disabled/hover states via `active:opacity-80`, empty states per tab. **Modal/sheet patterns:** RN `Modal` roots carry their own `dark` class (the §86 belt-and-braces); sheets are bottom-anchored with pt-12 top clearances; `ConfirmDialog` uses scrim + dangerSoft resting fill.

### 4.3 Row anatomy and spacing (the M2 surface)

- **Entry rows** (`EntryRow.tsx:147`): `min-h-14` = **56dp** floor (the desktop's D2 target was 46 CSS px — the phone's own taller touch rhythm, an intentional divergence to keep), `gap-3`, `px-3`, tile 40dp (`min-h-11`), copy target `min-h-11` = 44dp, two-line meta + optional match snippet. Tree rows share the anatomy with a leading grip/chevron cluster and depth indent (`paddingStart`, RTL-mirrored §120).
- **44dp touch floors** verified at every interactive seat (D28): tab buttons `min-h-14`, setting rows `min-h-12`+ (44dp via `min-h-11` on inner targets), toasts' ✕, pickers' close.
- **Safe areas:** `SafeAreaView` edges top+bottom at the shell (TabShell.tsx:363); sheets use pt-12 manual clearance; keyboard avoidance is RN default (the harness notes it as an approximation).
- **Spacing scale** (tokens.spacing): 4/8/12/16/24/32 — identical to the desktop's D2 scale. Radii: panel 12 / row 8 / chip 999 (mobile has no 6px icon tier — the desktop's --radius-icon; the phone's tiles use rounded-lg). Typography: 12/13/14/16/20 + weights 400/500/600; `text-2xs`(11)/`leading-2xs`(1.25) and `text-xs` tiers exist on the desktop but not as mobile tokens (RN styles use Tailwind's `text-xs`=12).

### 4.4 Checkpoint M0.4 item 9 — THE SEPARATOR HAIRLINE AUDIT (the §192 inheritance)

The §192/§193 rule, measured against the mobile's own tokens and real surfaces (all numbers from `scripts/m0-hairline-audit.mjs`, WCAG ratio + L* delta + relative luminance step; rerunnable):

**The structural finding first: the mobile has NO dedicated between-item hairline token.** The desktop separates roles (`--divider`/`--border-subtle` for between-item whispers vs `--glass-border`/`--border-default` for structural control lines); the mobile draws **every** 1px line — between-item separators and structural card/control borders alike — from the one `glassBorder` token through the `line`/`line-night` slots. `tokens.light.divider`/`dark.divider` (#E6ECF2/#2C3542) exist in the token file but **no slot maps them and no component consumes them** (grep-verified: zero `divider` consumers in `packages/app/src`; the harness mirror doesn't carry them either). The member wells use `wellBorder` (same value as glassBorder in light; the dark divider value #2C3542 in dark — the one place the divider value leaks into UI).

**The measured seats (line on its real surface, both themes):**

| Seat (file:line) | Theme | Line | Surface | Ratio | ΔL* | Relative step | §192 verdict |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Member/setting rows `border-b` — ActionCard.tsx:40, DocumentEditorSheet.tsx:193, EditorSheet.tsx:579, QuickSheet.tsx:323, SettingsScreen.tsx:568/774, VaultSwitcher.tsx:221 | light | #D5DDE8 | #FFFFFF | 1.37:1 | −12.2 | −28% | over light's own ~1.16:1 step |
| Vault list member rows `border-b` — VaultSwitcher.tsx:245,274 (the desktop 455.png seat's twin) | light | #D5DDE8 | #FFFFFF | 1.37:1 | −12.2 | −28% | same |
| Sheet header/footer bounds `border-b`/`border-t` — QuickSheet.tsx:446, NewSheet.tsx:52 | light | #D5DDE8 | #FFFFFF | 1.37:1 | −12.2 | −28% | same |
| Tab bar bound `border-t` — TabShell.tsx:540 | light | #D5DDE8 | #FFFFFF | 1.37:1 | −12.2 | −28% | same |
| Member well bound `border-wellLine` on bg-well — EntryDetail.tsx:250,1220 | light | #D5DDE8 | #F3F6F9 | 1.26:1 | −8.9 | −22% | same |
| (all the above seats) | **dark** | **#3D4756** | **#202733** | **1.60:1** | **+14.4** | **+209%** | **FLAG — 2.5× the desktop's 1.26:1 clutter read; ABOVE the raised tier (#26303E sits at 1.13:1)** |
| Member well bound | **dark** | **#2C3542** | **#1A222E** | **1.29:1** | **+8.9** | **+123%** | **FLAG — the desktop's own pre-fix 1.26:1 read as "visual clutter"; this is worse** |

**The verdict the evidence supports:** the desktop's owner-flagged dark hairline measured **1.26:1 / +59%** and was stepped down to **1.12:1 / +49%** (the light theme's own relationship, ~1.16:1 / +6% relative to its panel). The mobile's dark between-item lines sit at **1.60:1 / +209%** — nearly double the clutter read the owner rejected — and its well bounds at **1.29:1 / +123%**. Even the mobile's **light** rows (1.37:1 / −28%) run louder than the desktop's light hairline relationship (1.16:1 / ~6%), though the owner's 455.png report said "light mode looks fine" about the desktop's light theme — the mobile's light step is a boundary row to record, and M1 should evaluate it against the same rule rather than assume it is exempt (the mobile light rows draw at #D5DDE8 on pure #FFFFFF where the desktop's approved light hairline is #E6ECF2 on #FCFCFD ≈ 1.16:1).

**What M1 must decide from this evidence (recorded, not built):**
1. Introduce the **role split the desktop already has**: a between-item `divider` slot (the tokens already exist — `light.divider` #E6ECF2 matches the desktop's light value; dark needs a value chosen by the same measured rule the desktop used, landing under the raised tier at ~1.1–1.2:1 over its panel).
2. Migrate **only between-item seats** (the inventory above) onto it; structural borders (row cards, inputs, controls, column bounds) keep `line` — the §192 rule explicitly never lowers those.
3. Add the measured hairline↔surface pairs to `check:contrast`'s boundary records (report-only rows, the desktop's §189 decorative stance) and regenerate the harness mirror.
4. The desktop's exact hex (#222C3A on #1B232F) is its answer **for its ramp**; the mobile's M1 rework (§3.4) will re-base the dark surfaces onto the D1 slate family first — the hairline value must then be measured against the mobile's own new panel, per the rule, not pasted.

## 5. Checkpoint M0.5 — The desktop-to-mobile semantic parity matrix

Desktop D1 semantic role (design-tokens.css, D5/v1.51.1 state) → the mobile token that serves it today → the M1 plan. **"—" = no mobile token exists; M1 adds it.** Slots are the NativeWind names consumers would use.

### Brand

| Desktop role | Desktop light → dark | Mobile today (slot) | M1 plan |
| --- | --- | --- | --- |
| brand-primary | #175DDC → #175DDC | colorPrimary (brand) — SAME both | keep light; dark adopts #175DDC (the D1 deep-fill) |
| brand-primary-hover/pressed | #1A41AC → #1A41AC | colorPrimaryStrong — SAME light; dark #AAC3EF | dark adopts #1A41AC |
| brand-subtle (selected tint) | #DBE5F6 → #1E3A65 | glassBgSelected (brandSoft) #DBE5F6 → #2A3A52 | dark adopts the D1 deep family #1E3A65 |
| brand-foreground (accent text) | #175DDC → #8FB6F5 | colorAccentText #175DDC → #65ABFF | dark adopts #8FB6F5 |
| brand-focus-ring | rgba(23,93,220,.75) → rgba(121,161,233,.75) | focusRing strings .25/.35 — **below the D4 visibility bar** | adopt D4's .75 alpha both themes (F.5 rule) |

### Surface

| Desktop role | Desktop light → dark | Mobile today | M1 plan |
| --- | --- | --- | --- |
| surface-app (canvas) | #F3F6F9 → #0F141C | backdropBase (canvas) #F3F6F9 → #121A27 | dark adopts the D1 layered slate #0F141C |
| surface-card/panel | #FCFCFD → #1B232F | glassBg (surface) **#FFFFFF** → #202733 | light: evaluate #FCFCFD (the "no pure white" rule — a real divergence the desktop holds); dark adopts #1B232F |
| surface-elevated (raised) | #F7F9FA → #252F3D | solidSurfaceRaised **#26303E in BOTH themes (port artifact)** | fix the light artifact; adopt #F7F9FA/#252F3D |
| surface-inset (well) | #F3F6F9 → #141B26 | wellBg #F3F6F9 → #1A222E (well) | dark adopts #141B26 |
| surface-hover (row wash) | rgba(26,65,172,.08) → rgba(121,161,233,.12) | glassBgHover .08 → rgba(170,195,239,.10) | adopt D1's brand-300 wash; **port the D4 composite-alpha lesson** (check:contrast can't measure rgba — needs the boundary-record treatment) |
| surface-overlay (scrim) | rgba(15,23,43,.45) → rgba(0,0,0,.55) | overlayScrim (scrim) — SAME | keep |
| surface-editor-faded | #F8F9FB → #171F2B | — | add if a seat needs it (the phone's editors are sheets on scrim; audit says N/A today) |

### Text

| Desktop role | Desktop light → dark | Mobile today | M1 plan |
| --- | --- | --- | --- |
| content-primary | #1B2029 → #F3F6F9 | text (ink) — SAME both | keep |
| content-secondary/muted | #57647F → #A0B2CF | textMuted (ink-muted) #57647F → #97A8C5 | dark adopts #A0B2CF |
| content-disabled | #8496B0 → (same) | — (colorNeutral gray-300 fills the role) | record mapping; add only if a seat appears |
| content-inverse (on-primary) | #FFFFFF → #FFFFFF | textOnPrimary #FFFFFF → **#121A27** | dark flips to #FFFFFF (the D1 white-on-deep-fill construction) |
| text-faint (drag grips) | — (desktop has none) | textFaint #8D9AAF → #6E7F9B | mobile-only role, keep (documented divergence) |

### Border

| Desktop role | Desktop light → dark | Mobile today | M1 plan |
| --- | --- | --- | --- |
| border-default/control | #D5DDE8 → #394556 | glassBorder (line) #D5DDE8 → #3D4756 | dark adopts #394556 |
| border-strong | #B4C2D4 → #4C5A6E | — | add only if a strong-line seat appears (avatar tiles) |
| **border-subtle (between-item hairline)** | #E6ECF2 → **#222C3A** | **NO consuming slot — the §192 gap** | **the M1 headline: role split + measured dark value (see §4.4)** |
| border-accent (editor frame) | #CFDFF7 → #31405F | — | the phone's editors are sheets, not framed boxes; audit says N/A today — record it |

### Status

| Desktop role | Desktop light → dark | Mobile today | M1 plan |
| --- | --- | --- | --- |
| status-success-fg | #00732F → #4CC98D | colorSuccessText (success) #00732F → #6BF178 | dark adopts the restrained emerald #4CC98D |
| status-success-fill / -strong / on | #00873C/#00732F/#FFFFFF both | — | add with the Save-family CTA seats (M2 decides consumers) |
| status-danger-fg | #951B2A → #FF4E63 | colorDangerText (dangerText) — SAME both | keep |
| status-danger-fill / -strong / on | #CB263A/#951B2A/#FFFFFF → #CB263A/#951B2A/#FFFFFF | colorDangerFill #CB263A → **#E05468** (no strong split) | dark adopts the D1 unified deep-red pair |
| status-danger-subtle-bg | #F9E2E4 → #382129 | dangerSoftBg (dangerSoft) — SAME both | keep |
| status-warning-fg | #8E4000 → #FFBF00 | colorWarningText — SAME both | keep |
| status-info-fg / fill / on | brand blue family | — | add with the subtle trio if M2 finds seats |
| status-*-subtle-bg trio | #E4F5EB/#FDF3D8/#EEF6FF → #12241C/#2C2415/#16233C | — | add tokens so future subtle seats can't invent one-off hexes (the D1 precedent) |
| match-hl-bg (search highlight) | #F5EFAE → #3A3410 | — (the A6 accent paints brand spans instead) | record divergence: the phone accents matched runes in brand, no wash — keep unless the owner asks |

### Control / State

| Desktop role | Desktop light → dark | Mobile today | M1 plan |
| --- | --- | --- | --- |
| control-track-off | #D5DDE8 → #394556 | controlTrack — SAME pattern | dark adopts #394556 |
| control-track-on (switch) | #00873C → #00873C (green-600 both, D1) | switchOn #00873C → **#6BF178** (neon) | dark adopts #00873C — the pack's E.4 "no fluorescent green" ask, already the light value |
| control-thumb (knob) | #FFFFFF → #FFFFFF | switchKnob #FFFFFF → **#121A27** | dark flips to #FFFFFF (the D1 pairing; kills the neon-track+dark-knob look) |
| control-selection-bar | #175DDC → #79A1E9 | selectedBar #175DDC → #65ABFF | dark adopts brand-300 #79A1E9 |
| state-active (ON chips) / -strong / fg | #D8E6FB/#C6D9F8/#1A41AC → #24457C/#2C4F8C/#D3E2FC | — | add with M2's active-chip seats (the phone's today has brandSoft chips) |
| state-selected | = brand-subtle | glassBgSelected | same row as above |
| state-focus-visible | the .75 ring | focusRing .25/.35 | D4 visibility fix (same row as brand-focus-ring) |
| state-disabled | #B4C2D4 → #46536A | colorNeutral #B4C2D4 → #525B6A | dark adopts #46536A |
| hl-* content palette (6 pastels + ink) | same both themes | — | document CONTENT-not-chrome divergence; add only if rich highlight lands |

### Typography / spacing / shape / motion parity

- **Type:** identical scales (12/13/14/16/20; weights 400/500/600). Desktop-only tiers today: `text-2xs` 11px + `leading-2xs` 1.25 (row meta), `--font-value` chain (the phone's contentFontStyle rule at `core/farsiText.ts` serves the same role — Vazirmatn on live Farsi text, mono for Latin secrets — a divergence in mechanism, same intent; record). Fonts: both ride Inter + JetBrains Mono + Vazirmatn (the desktop's U16 chains).
- **Spacing:** same 4/8/12/16/24/32 scale. Desktop D2 heights (46/42/34 rows) do **not** port — the phone's 56dp rows/44dp targets are the mobile-native answer (pack G.7: "mobile uses separate mobile-native spacing decisions").
- **Radii:** panel 12 / row 8 / chip 999 both; desktop's icon tier 6 has no mobile seat (tiles use 8).
- **Motion:** popup-in 100ms / toast 150ms / ease bezier identical; both honor OS reduced-motion.

**Intentional platform divergences to carry into the cross-platform parity matrix (M4):** 56dp rows vs 46px; no detail column (single-column); bottom sheets vs popup window; tab bar vs sidebar; `textFaint` grips; the A6 brand-accent match highlight vs the amber wash; contentFontStyle mechanism vs --font-value chains; the §159/§161 empty-state illustration seats (already 2.75×-scaled, the same PNG bytes as the desktop's §181 set); the right-panel no-selection hero (desktop-only, §161's recorded boundary).

## 6. Checkpoint M0.6 — Security and data invariants (must NOT move in M1–M4)

The four fixed constraints (SPEC §0.9 — "violating any of them is a spec breach, not a deviation") plus the adjacent guarantees, verified live in the tree at:

1. **D3 — strict `clavis-data.json` compatibility.** `packages/core/src/store/` (model/normalize/serialize — byte-exact serialization, schemaVersion 1) + the parity suite (the 97+23 mirrored Go functions; 798 pins green). The envelope's plaintext payload IS the byte-exact desktop file (`packages/app/src/core/persistPort.ts:15`). **Design work never touches packages/core.**
2. **D6 — AES-256-GCM at rest, OS-wrapped key.** `packages/core/src/envelope/envelope.ts` (@noble/ciphers gcm, 32-byte key, AAD binds schemaVersion) + `packages/app/src/core/keyPort.ts` (expo-secure-store, `keychainAccessible: WHEN_UNLOCKED_THIS_DEVICE_ONLY`, item `clavis.envelope.key`; the D20/D34 seam).
3. **D7 — manual import/export as the only sync.** `core/backupImport.ts`/`backupExport.ts`, the file picker flows, deep link `clavis://import`. No network: production builds ship **without the INTERNET permission** (`app.config.ts` blockedPermissions + `CLAVIS_ENV=production`; the OS-enforced no-network rule, D9).
4. **D12 — the redaction boundary.** `packages/core/src/service/service.ts` — the redacted state envelope (values/documents never in state; names cross, VALUES never do) + exactly three on-demand reads (getValue, getGroupDocument, getGroupCopyText) + detectSharedDuplicates.
5. **Adjacent guarantees equally frozen for this programme:** clipboard privacy formats (`modules/clipboard-html`, the D31 reserved module), the background-mask/D18 session drop, the §80 permission stance (no biometric family), no analytics/telemetry/remote fonts/network images (pack C.6 — the empty-state illustrations are bundled local assets, the compliant pattern), and the showLast4/masked-tail settings semantics (SPEC §5.2).

**The pack's rule (OPERATING_RULES C.3/C.5) is absolute:** M1–M4 change token values, slots and component styles only — never encryption, key storage, vault format, import/export semantics, clipboard privacy, redaction, offline guarantees, permissions or network behavior. M0's own compliance: synthetic-FAKE fixtures only (the harness), no real vault data read or screenshotted this session, and the §192 measurement script reads the token module only.

## 7. The native adaptation plan and risks (M1–M4 inputs)

**Native platform differences the design work must respect (agenda item 7):**
- **Safe areas:** the shell's SafeAreaView(top,bottom) + sheets' pt-12; M2 must re-check every sheet's clearance after any header/padding changes.
- **Touch targets:** the 44dp floor (D28) at every seat; the desktop's 32px copy controls do not port as-is — the phone's `min-h-11` targets stay.
- **Gesture/navigation:** system-back = pop; the Quick sheet's internal drill-down; the tree's drag/drop (long-press → ring); no right-click/hover — the desktop's hover washes have no mobile seat (active:opacity states instead).
- **Keyboard:** RN default avoidance on editor sheets; M2 re-verifies after padding changes (the harness approximation recorded).
- **Bottom navigation/sheets:** the tab bar and bottom sheets are the phone's chrome; the desktop's column resizers/window minimums have no mobile equivalent.
- **Theme mechanics:** §86 manual Appearance (System/Light/Dark) → `dark` class, NOT the OS media query — M1's captures must drive the class (the harness's `theme-media.ts` lesson); `useColorScheme()` picks illustration variants (the theme STATE).

**Risks and standing items:**
1. **The dark rework is the big bang** (the whole dark block + knob/on-primary semantics flip): the 34-pair gate will need its dark pairs re-measured against the new surfaces, the pin suites re-aimed (the §138 stale-pin discipline), and the harness mirror regenerated. Sequence M1 like desktop D1: values → pairs → pins → captures.
2. **The hairline role split touches ~15 consumer seats** — each must be classified between-item vs structural before migration (the inventory in §4.4 is the map; M1 re-verifies at file level).
3. **rgba composites are unmeasurable by the current gate** — the D4 composite-alpha lesson ports as a boundary-record driver, not a gate rewrite (never weaken a gate to pass).
4. **The §73/§123 keystore exposure standing item** (release.jks git-tracked in the now-public repo) is owner-side and unresolved — M0 changes nothing, re-flags it for visibility.
5. **The `light.solidSurfaceRaised` port artifact** (#26303E, a dark value in the light block) — dormant today (no light consumer), but M1's raised-tier work must fix it or pins will encode the artifact.
6. **No emulator/device this session** — all verification was code-level measurement + gate runs; the harness captures stay the visual vehicle for M1 (the "own baseline" rule).

## 8. Exit criteria — M0 checkpoints

- ✅ **M0.1** Desktop D5 completion + owner acceptance verified from the desktop repo's records (§191; v1.51.0/v1.51.1 flown).
- ✅ **M0.2** Mobile repo instructions/spec/decisions/handoff read (the shared AGENTS discipline, README, SPEC, DECISIONS §1–§162, HANDOFF, BUILD_LOG).
- ✅ **M0.3** Token and contrast architecture documented (§3); all six gates re-run green on the audited tree.
- ✅ **M0.4** Screen/pattern inventory complete (§4); baseline-visual record = the existing 2026-12-25/26 capture sets + this audit's measured tables (no new captures in a docs-only round, recorded honestly).
- ✅ **M0.5** Semantic parity matrix complete (§5), the measured dark-gap table and the §192 hairline numbers included.
- ✅ **M0.6** Native adaptation plan + risks documented (§7); security/data invariants recorded (§6).
- ⬜ **M0.7** This audit committed and pushed (the commit this report rides).

**No mobile implementation begins before M1's session opens** — this audit is the evidence M1 decides from. Per the pack's exit rule: the implementation plan (M1–M4 as the pack specs them, sequenced dark-rework-first, then the hairline split from §4.4's evidence, then spacing/component work, then gates/captures) respects the current architecture (tokens→slots→classes; no competing theme framework) and preserves every security/data invariant (§6).
