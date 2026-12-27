# M4.5/M4.6 — The desktop/mobile semantic parity matrix + the intentional platform differences

> Agents: read AGENTS.md in the repo root first (the desktop repo's — this repo's shared discipline), and follow it for this whole task.

**Session:** M4 of the Clavis Design System & UX Implementation Pack, checkpoints M4.5 + M4.6 — the M0 audit §5 map COMPLETED with the M1–M4 reality, and the intentional platform differences documented. **The tree:** `main` @ the M4.c changes (post 0f9ae63). **The comparison basis:** the desktop's flown v1.51.1 tree (`design-tokens.css`, the D1/D5 state) vs the phone's `packages/tokens/src/tokens.ts` (the M1–M3 landings + this round's two fixes). Every cell below is a VALUE read off the trees this session, not a copy of the M0 plan — the plan's "M1 plan" column is now history; this is what actually shipped.

## Part A — the semantic parity matrix (M4.5)

### Brand

| Role | Desktop light → dark (D1/D5 flown) | Phone light → dark (M1–M4) | Verdict |
| --- | --- | --- | --- |
| brand-primary / fills | #175DDC → #175DDC | colorPrimary #175DDC → #175DDC | **SAME** — the deep fill both themes, the D1 construction |
| brand-primary-hover/pressed | #1A41AC → #1A41AC | colorPrimaryStrong #1A41AC → #1A41AC | **SAME** |
| brand-subtle (selected tint) | #DBE5F6 → #1E3A65 | glassBgSelected #DBE5F6 → #1E3A65 | **SAME** |
| brand-foreground (accent text) | #175DDC → #8FB6F5 | colorAccentText #175DDC → #8FB6F5 | **SAME** — the two-tone dark construction (fill vs accessible foreground; the M4 VLM's "two blues" read is this, by design) |
| brand-300 (dark wash/bar) | rgba(121,161,233,.12) hover / #79A1E9 bar | glassBgHover rgba(121,161,233,.12) / selectedBar #79A1E9 | **SAME** |
| brand focus ring | 3px rgba(23,93,220,.75) → rgba(121,161,233,.75) | focusRing — the same two strings | **SAME value; DIFFERENT consumption** — the desktop applies rings via CSS classes (focus-visible); the phone has NO styled focus seat today (the native Android presentation owns input focus; the token + its six composite pins hold the family's value if a styled seat ever appears). Recorded divergence (Part B #6). |

### Surface

| Role | Desktop light → dark | Phone light → dark | Verdict |
| --- | --- | --- | --- |
| surface-app (canvas) | #F3F6F9 → #0F141C | backdropBase #F3F6F9 → #0F141C | **SAME** |
| surface-card/panel | #FCFCFD → #1B232F | glassBg #FCFCFD → #1B232F | **SAME** (the M1 near-white card landing) |
| surface-elevated (raised) | #F7F9FA → #252F3D | solidSurfaceRaised #F7F9FA → #252F3D | **SAME** (the port artifact fixed in M1) |
| surface-inset (well) | #F3F6F9 → #141B26 | wellBg #F3F6F9 → #141B26 | **SAME** |
| surface-hover (row wash) | rgba(26,65,172,.08) → rgba(121,161,233,.12) | glassBgHover — the same pair | **SAME value; the phone has no hover** — touch has no hover wash (active:opacity states instead); the token serves the tree's selected/hover-class seams. Platform difference (Part B #4). |
| surface-overlay (scrim) | rgba(15,23,43,.45) → rgba(0,0,0,.55) | overlayScrim — the same pair | **SAME** (the M4 VLM "weak scrim" reads pixel-disproven: the composite measured at exactly these alphas) |
| surface-editor-faded | #F8F9FB → #171F2B | — (no token; the phone's editors are sheets on scrim) | **N/A by design** — recorded at M0, still true (no seat) |

### Text

| Role | Desktop light → dark | Phone light → dark | Verdict |
| --- | --- | --- | --- |
| content-primary | #1B2029 → #F3F6F9 | text #1B2029 → #F3F6F9 | **SAME** |
| content-secondary/muted | #57647F → #A0B2CF | textMuted #57647F → #A0B2CF | **SAME** |
| content-disabled | gray-300 → #46536A | colorNeutral #B4C2D4 → #46536A | **SAME role; the phone's disabled seat rides opacity classes (0.7, the D4 floor) + aria-disabled — the M3 §167 landing** |
| content-inverse (on-primary) | #FFFFFF → #FFFFFF | textOnPrimary #FFFFFF → #FFFFFF | **SAME** |
| text-faint (drag grips) | — (desktop has none) | textFaint #8D9AAF → #6E7F9B | **INTENTIONAL divergence** — the phone's drag grips (Part B #8) |

### Border

| Role | Desktop light → dark | Phone light → dark | Verdict |
| --- | --- | --- | --- |
| border-default/control | #D5DDE8 → #394556 | glassBorder #D5DDE8 → #394556 | **SAME** |
| border-strong | #B4C2D4 → #4C5A6E | — (no token) | **N/A today** — the phone's avatar/header tiles use the line token's full strength (the §154 "stronger line" stance); no separate strong token needed (a recorded no-seat, not a gap) |
| **border-subtle (between-item hairline)** | #E6ECF2 → **#222C3A** | divider #E6ECF2 → **#242C3A** | **CONVERGED** — both measured on their own ramps (light's 1.16:1 relationship; dark 1.121:1 desktop vs 1.13:1 phone, both under their raised tiers) — the §192/§193 rule (not the hex) transferred, both measured by their own m1-divider-measure/§192 processes |
| border-accent (editor frame) | #CFDFF7 → #31405F | — | **N/A** (the phone's editors are sheets; recorded at M0, still true) |

### Status

| Role | Desktop light → dark | Phone light → dark | Verdict |
| --- | --- | --- | --- |
| status-success-fg | #00732F → #4CC98D | colorSuccessText #00732F → #4CC98D | **SAME** |
| status-success-fill/-strong/-on | #00873C/#00732F/#FFFFFF both | colorSuccessFill/FillStrong/textOnSuccess — the same trio | **SAME** (M2's Save-family landing; the green Save CTA is the shared §161 idiom, VLM-adjudicated twice as house language) |
| status-danger-fg | #951B2A → #FF4E63 | colorDangerText #951B2A → #FF4E63 | **SAME** |
| status-danger-fill/-strong/-on | #CB263A/#951B2A/#FFFFFF → same | colorDangerFill/FillStrong — the same trio | **SAME** |
| status-danger-subtle-bg | #F9E2E4 → #382129 | dangerSoftBg #F9E2E4 → #382129 | **SAME** — and M4 closed the phone's gate gap: dangerText-on-dangerSoftBg measured 6.90:1 light / 4.60:1 dark, the pair rows added (65 rows) |
| status-warning-fg | #8E4000 → #FFBF00 | colorWarningText — the same pair | **SAME** |
| status-info + the subtle trio | the -subtle-bg trio | success/warning/infoSubtleBg — the same six values | **SAME tokens, no consumer yet** (both clients; gated from birth) |
| match-hl-bg (search highlight) | #F5EFAE → #3A3410 | — (the phone accents matched runes in brand) | **INTENTIONAL divergence** — recorded at M0, unchanged (Part B #9) |

### Control / State

| Role | Desktop light → dark | Phone light → dark | Verdict |
| --- | --- | --- | --- |
| control-track-off | #D5DDE8 → #394556 | controlTrack #D5DDE8 → #394556 | **SAME** |
| control-track-on (switch) | #00873C → #00873C | switchOn #00873C → #00873C | **SAME** |
| control-thumb (knob) | #FFFFFF → #FFFFFF | switchKnob #FFFFFF → #FFFFFF | **SAME** |
| **the SECRET switch track** | **RETIRED** (U50/§158: "every ON toggle is green" — the owner's ask) | switchSecret #DB5A6C + `variant="secret"` at the editor's Secret toggle | **THE M4.5 HEADLINE FINDING — ALIGNED THIS ROUND**: the phone was the LAST client speaking the retired red (the §137 ask-12 mirror predated the desktop's §158 supersession; the desktop's §159 even prescribes the phone's green-only mirror). The class-only fix: the editor's Secret toggle drops the variant — every ON toggle green, one switch voice across both clients. The LEVER stays (TokenSwitch's prop, the switchSecret token, the knob-vs-secret pairs, the pins) — a one-word revert if the owner wants the red back. Pinned: the m3Mirrors seat pin re-aimed per §138; the A/B: exactly the 40×14 switch track in every newitem/kbeditor capture (0.092–0.123%), the editor stage 0.000% (its toggle renders OFF). |
| control-selection-bar | #175DDC → #79A1E9 | selectedBar #175DDC → #79A1E9 | **SAME** |
| state-active (ON chips) | #D8E6FB/#C6D9F8 + brand-700 text | — (the phone's chips are brandSoft badges, no ON-state mode chips) | **N/A with the recorded reason** — no mode-chip seat exists on the phone (the M2 finding, unchanged) |
| state-disabled | gray-300 → #46536A | colorNeutral #B4C2D4 → #46536A | **SAME value; the phone's disabled presentation rides the 0.7 opacity floor (§167) + aria-disabled** |
| hl-* content palette (6 pastels + ink) | same both themes | — | **N/A** — the rich editor's content highlights; the phone's rich-doc composer doesn't paint text highlights (a recorded no-seat) |

### Typography / spacing / shape / motion

- **Type:** the same 12/13/14/16/20 scale, 400/500/600 weights, Inter + JetBrains Mono + Vazirmatn (the U16 chains both sides). Desktop-only: `text-2xs` 11px row-meta tier; the phone's meta rows ride `text-xs` (12). **Intentional divergence** (Part B #10).
- **The mono/value mechanism:** desktop `--font-value` CSS chains; phone `contentFontStyle` (core/farsiText.ts — Vazirmatn on live Farsi text, mono for Latin secrets). **Same intent, different mechanism — recorded** (the M0 finding, unchanged).
- **Spacing:** the same 4/8/12/16/24/32 scale both. Row heights DO NOT port: desktop 46px entries / 42 headers; phone 56dp rows / 44dp targets — the pack's G.7 mobile-native rule (Part B #1).
- **Radii:** panel 12 / row 8 / chip 999 both; the desktop's icon tier 6 has no phone seat (tiles ride 8).
- **Motion:** popup-in 100ms / toast 150ms / the same bezier; both honor OS reduced-motion.
- **The §192 hairline rule:** both clients ship the measured whisper (dark under the raised tier, light at its own ~1.16:1 relationship) — the RULE transferred, each client measured its own ramp.

## Part B — the intentional platform differences (M4.6)

Every divergence with its reason, carried from the M0 §5/§7 lists + the M1–M4 records + this round's VLM adjudication:

1. **Row rhythm:** 56dp rows / 44dp touch targets vs the desktop's 46px/42px — the pack's G.7 ("mobile uses separate mobile-native spacing decisions"); the D28 44dp floor + the M3 census own the guarantee.
2. **App shape:** single-column (no detail column) + bottom tab bar vs the desktop's three-column manager + sidebar; bottom sheets vs the desktop's popup window. The right-panel no-selection hero is desktop-only (§161's recorded boundary).
3. **The RTL seam:** the device drives `I18nManager.forceRTL` (App.tsx:237) + `withRtlFlip` chevrons; the harness cannot mirror (RNW never turns isRTL in the browser) — the fa captures verify the strings/numerals seam only. The M4 VLM's RTL-layout reads all adjudicated to this boundary.
4. **No hover:** the desktop's hover washes have no phone seat — `active:opacity` states instead; `glassBgHover` exists for the selected/hover class seams but touch has no hover.
5. **The hitSlop seats:** the tree chevron (24dp column), TokenSwitch, the rich-doc block rows — RN's native hitSlop mechanism guarantees 44×44 where the visual must not move; RNW cannot render hitSlop, so the M3 source pins own the guarantee (the recorded boundary).
6. **Input focus presentation:** the desktop styles focus-visible with the .75 ring; the phone relies on the Android-native focus presentation (no styled seat today — the focusRing token + its six composite pins hold the value). The harness's near-black outline on kbeditor is the BROWSER's default focus chrome, not app code.
7. **The keyboard:** RN's default keyboard avoidance on the editor sheets; the harness approximation records the input-engaged state (§166's boundary; the kbeditor seat).
8. **Phone-only seats:** textFaint drag grips (the tree's drag affordance); the tab bar; the Quick sheet; the vault chip as the header title (§124); the rich-doc composer's per-block rows sharing one label (the M3-recorded candidate).
9. **The match highlight:** the phone accents matched runes in brand; the desktop paints the amber wash — the M0-recorded divergence, unchanged.
10. **Desktop-only tiers:** text-2xs row meta; --font-value chains (the phone's contentFontStyle serves the same intent); the hl-* content palette (no phone rich-highlight seat).
11. **The empty-state seats:** the same PNG bytes both clients (§159/§161), 2.75×-scaled on the phone; the §159/§161 words + art seats untouched through M4.
12. **The empty-state seeding:** the phone's clean-slate StarterVault (zero categories) vs the desktop's seeded starter (the §137 D22 divergence — the owner's phone-side ask, still standing).
13. **The secret-switch lever:** the phone KEEPS the `variant="secret"` machinery (token, pairs, pins) dormant after the M4 alignment; the desktop DELETED its token outright — the phone's one-word revert path (recorded in DECISIONS §168).
14. **The harness-vs-device boundaries:** the RNW Switch renders as the browser checkbox (the #009688 accent is Chrome's default, not a token — visible in the captures, harmless); the native controls' real presentation is device-side.

## The honest boundaries of this matrix

- No device/emulator ran: every phone value is read from `packages/tokens/src/tokens.ts` (the tree's truth) + the harness captures (the RNW rendering); the desktop values from its `design-tokens.css` (the flown v1.51.1 tree).
- The desktop's D5 records (its §190–§193) are the acceptance basis: the chip-yield fix (ported in M3), the hairline rule (inherited via §193), the D5 adjudication discipline (M4's own template).
- Two pairs have no phone seat and stay N/A (not gaps): border-strong (the §154 stronger-line stance covers it), border-accent (the editors are sheets), surface-editor-faded, state-active (no mode chips), hl-* (no rich-highlight seat).

**Next:** M4.7 — the final report (the invariants diff vs the M3 close + the build honesty + the CI evidence), then the ledger close (§168).
