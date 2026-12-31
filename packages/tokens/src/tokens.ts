/**
 * CLAVIS — design tokens, mobile port of the desktop's
 * frontend/src/design-tokens.css (tag v1.16.0; the Bitwarden design system
 * edition — white surfaces, 1px borders, flat panels, brand blue #175DDC,
 * Inter). D26/D27: the values are reused verbatim; only the carrier changed
 * (CSS custom properties → one typed object).
 *
 * M1 (the design-system programme's token round, the desktop's D1 twin):
 * light keeps the BW edition's roles byte-for-byte except the desktop's own
 * D1 light additions it was missing — the near-white card surface #FCFCFD
 * (the "no pure white" rule), the raised/editor-alias fixes for the
 * v1.16.0 cascade artifacts, the status-subtle trio, and the D4 focus-ring
 * alpha. Dark is the D1 rework of the BW import (the audit's §5 matrix, M1
 * column): the layered cool-slate ramp (canvas #0F141C → panel #1B232F →
 * raised #252F3D), deep #175DDC filled active states with white on-text,
 * the restrained emerald #4CC98D, the green-600 switch with a white knob,
 * and the measured hairline #242C3A (the §192 rule on this ramp, measured
 * by scripts/m1-divider-measure.mjs — never a pasted desktop hex).
 *
 * RULE (D26): this file is the ONLY place a hex color or a px/ms size
 * literal may exist in UI-reachable code. tools/check-tokens.mjs
 * (`lint:tokens`) enforces it; tools/check-contrast.mjs (`check:contrast`)
 * holds WCAG AA on this palette. NativeWind's config derives from this
 * object (D61) — nothing downstream may invent a color or size.
 *
 * Mapping from the CSS (same values, faithful structure):
 *   - `:root` scale definitions                → `palette` (raw Bitwarden
 *     scale values; `html.solid` never overrides them — dark roles carry
 *     their own literals, exactly as the dark CSS block does).
 *   - `:root` role/surface definitions         → `light` (var() chains
 *     resolved to their hex literals).
 *   - `html.solid` overrides                   → `dark` (overrides plus the
 *     tokens the CSS leaves to the :root cascade, resolved to their :root
 *     values so `dark` is a complete standalone theme — TS has no cascade).
 *   - `:root` typography / spacing / shape / motion → same-named sections
 *     (never overridden by `html.solid`, so theme-independent).
 *   - Property names: section prefix + property = the camelCased CSS name
 *     (--color-primary → light.colorPrimary; --space-1 → spacing.space1).
 *   - px / ms values become unitless numbers: React Native sizes ARE dp and
 *     animation durations ARE ms, so `--space-1: 4px` → `space1: 4` and
 *     `--motion-toast: 150ms` → `toast: 150`. em tracking stays the em
 *     multiplier (RN letterSpacing is dp — multiply by the font size).
 *     Shadows and focus rings keep their CSS syntax strings (two-layer
 *     shadows have no single-value RN equivalent; consumers interpret).
 *   - The `@media (prefers-reduced-motion: reduce)` override (motion
 *     durations → 0) is a runtime OS setting the app honors (SPEC §7); the
 *     values here are the defaults.
 *   - The `.glass-panel` reference recipe is a component style, not a token
 *     — the app layer (NativeWind) owns its recipes.
 *   - The desktop's glass/solid WINDOW modes do not port (SPEC §12.2); the
 *     --solid-* surface tokens stay because the dark theme's surfaces are
 *     defined through them.
 */
export const tokens = {
  /* ---- scales — Bitwarden brand + neutral + status (:root) ---- */
  palette: {
    brand50: "#EEF6FF",
    brand100: "#DBE5F6", // BW primary-100 — selected rows, tinted fills
    brand300: "#79A1E9",
    brand600: "#175DDC", // BW brand blue — the signature color
    brand700: "#1A41AC", // BW primary-700 — hover / pressed
    brand800: "#0D43AF",
    gray50: "#F7F9FA",
    gray100: "#E6ECF2", // dividers between list rows
    gray200: "#D5DDE8", // control borders
    gray300: "#B4C2D4", // disabled, scrollbar thumb
    gray400: "#8496B0", // placeholders
    gray500: "#62748E",
    gray600: "#45556C",
    gray700: "#314158",
    gray800: "#1D293D",
    gray900: "#0F172B",
    green600: "#00873C", // the 2026-12-22 green rebrand (the desktop's DECISIONS §161) — was BW success-600 #0C8018
    green700: "#00732F", // the rebrand's darker step — fills' hover/pressed + small green text
    red600: "#CB263A", // BW danger-600
    red700: "#951B2A", // BW danger-700
    amber600: "#FFBF00", // BW warning-600
    amber700: "#8E4000", // readable warning text on white
  },

  /* ---- Light theme — the desktop's :root block, var() chains resolved ---- */
  light: {
    /* Core roles */
    colorPrimary: "#175DDC", // --color-primary: var(--brand-600) — fills, selection bar, main buttons
    colorPrimaryStrong: "#1A41AC", // --color-primary-strong: var(--brand-700) — button hover/pressed
    colorSecondary: "#F3F6F9", // BW background-alt — the app canvas
    colorAccent: "#175DDC", // var(--brand-600)
    colorAccentText: "#175DDC", // var(--brand-600) — 4.7:1 on white
    colorNeutral: "#B4C2D4", // var(--gray-300) — borders when disabled, quiet fills

    /* Text */
    text: "#1B2029", // BW text-main — 15.6:1 on white
    textMuted: "#57647F", // BW text-muted, darkened for AA — 5.9:1 on white, 4.68:1 on selected rows (v1.3.1)
    textOnPrimary: "#FFFFFF", // on #175DDC = 4.7:1
    textOnAccent: "#FFFFFF",

    /* Status colors (never rely on color alone: pair with icon + label) */
    colorSuccessText: "#00732F", // var(--green-700) — the "Copied" check (§161: #00873C is a touch too light on the grey canvas)
    /* M2.c (the §164 deferral, its seats found): the success-fill CTA
       family — the Save/submit-draft CTAs (the editors' Save, create AND
       edit modes) ride the desktop's §161 idiom: green-600's fill with
       white on-text (4.63:1), green-700 the hover/pressed deepening (the
       desktop's --status-success-fill/-strong/-on verbatim; one Save
       voice across both clients). */
    colorSuccessFill: "#00873C", // var(--green-600) — the Save CTA fill
    colorSuccessFillStrong: "#00732F", // var(--green-700) — pressed/hover
    textOnSuccess: "#FFFFFF", // white on green-600 = 4.63:1
    colorDangerFill: "#CB263A", // var(--red-600) — delete buttons; white text = 5.4:1
    /* M1 (the desktop's D1 unified danger pair): the solid family's hover
       deepens to red-700 (white on it 8.5:1) — the same construction the
       desktop's U10 planted. Same value both themes. */
    colorDangerFillStrong: "#951B2A", // var(--red-700)
    colorDangerText: "#951B2A", // var(--red-700)
    colorWarningText: "#8E4000", // var(--amber-700)
    /* The pastel danger fill (the delete buttons' resting state — the
       "filled with pastel red" ask, the desktop's --danger-soft-bg verbatim):
       a soft red surface carrying the deep danger text; the solid
       colorDangerFill stays the pressed/destructive-emphasis voice. */
    dangerSoftBg: "#F9E2E4",
    /* Decorative glyph ink (drag grips): deliberately fainter than textMuted
       — an affordance, never text (the "too dark" ask). */
    textFaint: "#8D9AAF",

    /* Backdrop / canvas */
    backdropBase: "#F3F6F9", // flat canvas (BW background-alt)
    backdropGlowPrimary: "transparent", // flat design: no glows
    backdropGlowAccent: "transparent",
    backdropImage: "none",

    /* Surfaces (flat; the glass tokens drive Bitwarden surfaces) */
    /* M1: the near-white card surface #FCFCFD (the desktop's D1 "no pure
       white" rule — --glass-bg resolves to it there, so the whole light
       theme carries zero pure-white surfaces; the panel pairs re-gate in
       check:contrast through this value). */
    glassBg: "#FCFCFD", // cards, panels, inputs, chips
    glassBgHover: "rgba(26, 65, 172, 0.08)", // BW --color-hover-default tint
    glassBgSelected: "#DBE5F6", // var(--brand-100) — selected row
    glassBorder: "#D5DDE8", // var(--gray-200) — 1px control/divider borders
    glassHighlight: "transparent", // no inner bevel in flat design
    glassBlur: 0, // kept for compatibility — unused
    glassSaturate: "100%",
    glassShadow: "0 1px 2px rgba(29, 41, 61, 0.05), 0 4px 16px rgba(29, 41, 61, 0.07)",
    overlayShadow: "0 12px 32px rgba(29, 41, 61, 0.16)", // menus, modals, sheets
    selectedBar: "#175DDC", // var(--color-primary) — 3px left bar on the selected row

    /* Wells: recessed list surfaces (a group's member list) */
    wellBg: "#F3F6F9", // var(--backdrop-base) — faint recessed tint on white cards
    wellBorder: "#D5DDE8", // var(--gray-200) — 1px bound so the list reads as one object

    /* Dark theme surfaces (the html.solid surface set — M1 fixes the three
       v1.16.0 cascade artifacts: the light block carried the DARK values
       because the old CSS defined --solid-* once at :root and only html.solid
       consumed them. The desktop's D1 :root aliases are the light
       equivalents — raised = gray-50 #F7F9FA, surface = the card, border =
       the glass line — dormant in light (no light consumer), carried so the
       semantic contract reads the same as the desktop's.) */
    solidSurface: "#FCFCFD",
    solidSurfaceRaised: "#F7F9FA",
    solidBorder: "#D5DDE8",

    /* Controls */
    controlTrack: "#D5DDE8", // var(--gray-200) — unchecked toggle track
    divider: "#E6ECF2", // var(--gray-100) — hairline between list rows
    /* UX Round 16 A6 (§171) — the canvas-tier hairline: the detail header
       boundary rides the CANVAS (not the panel), where the between-item
       divider whispers out of band (dark #242C3A on #0F141C = 1.32:1).
       Measured per the M1 discipline (m1-divider-measure's rule, canvas
       edition): light #E6ECF2 on #F3F6F9 = 1.10:1 (in band); dark #1A202B
       on #0F141C = 1.13:1 — the panel divider's own ratio, on the canvas,
       under the raised tier (1.37:1). The between-item divider tokens
       stay untouched. */
    dividerCanvas: "#E6ECF2",
    /* M1 (the desktop's D1 status contract): the subtle status surfaces —
       quiet tinted backgrounds for status seats that are not filled CTAs
       (the danger family already had its pastel above). No consumer yet;
       the tokens exist so a future subtle seat cannot invent a one-off
       hex (the desktop's own D1 precedent). Text/muted on each are gated
       in check:contrast from birth. */
    successSubtleBg: "#E4F5EB",
    warningSubtleBg: "#FDF3D8",
    infoSubtleBg: "#EEF6FF",
    /* §178 U2: the highlighter's soft amber well (the rich-doc run flag h —
       the report's highlighter ask). The normal ink rides it (the gated
       pairs live in check:contrast); the warm amber family reads as a
       highlighter pass, not a warning state. */
    highlightBg: "#F9E9C0",
    overlayScrim: "rgba(15, 23, 43, 0.45)", // behind modals / sheets
    /* M1: the D4 focus bar — the alpha 0.25→0.75 (the desktop's §189: the
       3px halo's change-of-appearance measures ≥3.05:1 against every real
       surface; the pack's F.5 "focus indicators must be visible" made
       measured). The hue stays the signature blue; the composite pins ride
       check:contrast's boundary list. */
    focusRing: "0 0 0 3px rgba(23, 93, 220, 0.75)",

    /* §137 M3 (ask 12, the desktop's UX Round 4 U45 mirror — DECISIONS §137
       both sides): the switch family's OWN on-colors, copied VERBATIM from
       the desktop's --color-switch-* (one language across both clients, the
       icon round's precedent). The knob rides the theme's own value too. */
    switchOn: "#00873C", // the conventional green ON — the desktop's light --color-switch-on (green-600, §161)
    switchSecret: "#DB5A6C", // LIGHT red — the desktop's ONE-value-both-themes secret fill
    switchKnob: "#FFFFFF", // the desktop's light knob
  },

  /* ---- Dark theme — the D1 rework (the M1 round; the desktop's own D1
     construction, the audit §5 matrix's M1 column). History: the v1.16.0
     port imported the BW dark block verbatim (light-blue #65ABFF primary +
     dark on-text, the fluorescent #6BF178 success, BW charcoal/navy
     surfaces). M1 re-points it to the owner's direction: layered cool slate
     with a restrained blue undertone, deep #175DDC filled active states
     with white on-text, the measured restrained emerald — every value
     gated in check:contrast against the new surfaces. Tokens the old block
     left to the :root cascade keep carrying their :root values, marked
     "inherited", so `dark` stays a complete standalone theme. ---- */
  dark: {
    /* Core roles — the signature blue itself now fills the dark CTAs
       (white on it 5.8:1, the exact light pairing); the light #65ABFF
       fill + dark-text construction is retired. */
    colorPrimary: "#175DDC",
    colorPrimaryStrong: "#1A41AC", // hover/pressed deepens — same motion as light (white 8.8:1)
    colorSecondary: "#0F141C", // the canvas value
    colorAccent: "#175DDC",
    /* The accessible brand foreground: a light tint of the family
       (7.7:1 panel, 5.5:1 selected, 9.0:1 canvas) — the fill stays for
       filled CTAs only. */
    colorAccentText: "#8FB6F5",
    colorNeutral: "#46536A", // the mid slate line: quiet borders, scrollbar thumb

    /* Text */
    text: "#F3F6F9", // unchanged — 14.6:1 on the new panel
    textMuted: "#A0B2CF", // unchanged — 7.4:1 panel, 8.6:1 canvas, 5.3:1 selected, 8.0:1 well
    textOnPrimary: "#FFFFFF", // white on the deep fills — the on-text unifies with light
    textOnAccent: "#FFFFFF",

    /* Status colors */
    /* The restrained emerald's text tier — 7.6:1 on the panel (was the
       fluorescent #6BF178 at 10.4:1; the margin traded for calm, AA kept
       wide — the pack's E.4 ask, measured not assumed). */
    colorSuccessText: "#4CC98D",
    /* M2.c: the success-fill CTA family, dark side — the desktop's own D1
       construction: the SAME deep fills both themes (green-600 + white
       on-text 4.63:1, the §161 pairing; the fill never lightens for dark —
       a filled CTA reads by its fill, not its theme). */
    colorSuccessFill: "#00873C",
    colorSuccessFillStrong: "#00732F",
    textOnSuccess: "#FFFFFF",
    /* The D1 unified deep-red pair: the filled danger CTAs carry the same
       deep red as light (white 5.4:1), hover deepens to red-700 (white
       8.5:1); the lightened #E05468 + dark on-text construction is
       retired. */
    colorDangerFill: "#CB263A",
    colorDangerFillStrong: "#951B2A",
    colorDangerText: "#FF4E63", // unchanged — the small danger text tier (4.9:1 on the new panel)
    colorWarningText: "#FFBF00", // unchanged — 9.6:1 on the new panel
    /* The pastel danger resting fill, dark (unchanged — danger text 4.6:1 on it). */
    dangerSoftBg: "#382129",
    /* Fainter than dark textMuted — the drag-grip whisper ink. */
    textFaint: "#6E7F9B",
    /* M1 (the desktop's D1 status contract, dark side — text/muted on
       each: 15.0/7.5, 14.1/7.1, 14.5/7.3). */
    successSubtleBg: "#12241C",
    warningSubtleBg: "#2C2415",
    infoSubtleBg: "#16233C",
    /* §178 U2: the highlighter's amber well, dark side — a warm amber-tinted
       well on the panel (the dark warningSubtle family's own warmth, one
       step brighter so the pass reads on the dark cards); ink on it is
       gated in check:contrast. */
    highlightBg: "#332B18",

    /* Backdrop / canvas */
    /* The canvas — deepest cool slate (hsl 217 30% 8.4%): the layered ramp
       canvas #0F141C (L* 6) → panel #1B232F (L* 13.5) → raised #252F3D
       (L* 19), real separation at every step, hue 215-217 at 24-31%
       saturation — cool slate with a restrained blue undertone, never the
       navy cast of the BW import, never flat charcoal. */
    backdropBase: "#0F141C",
    backdropGlowPrimary: "transparent", // inherited from :root
    backdropGlowAccent: "transparent", // inherited from :root
    backdropImage: "none",

    /* Surfaces — the layered slate ramp */
    glassBg: "#1B232F", // panels (L* 13.5)
    /* The brand-300 wash (the D1 dark hover) — over the panel it
       composites to ~#263246; rgba stays unmeasurable by the contrast
       parser by design (the D4 composite-alpha lesson: boundary records,
       never a silent pass). */
    glassBgHover: "rgba(121, 161, 233, 0.12)",
    /* The selected row — the DEEP brand fill (hsl 216 54% 26%): text
       10.5:1, muted 5.3:1, accent 5.5:1 on it; the desaturated navy
       #2A3A52 construction is retired. */
    glassBgSelected: "#1E3A65",
    glassBorder: "#394556", // the neutral control line
    glassHighlight: "transparent", // inherited from :root
    glassBlur: 0, // inherited from :root
    glassSaturate: "100%", // inherited from :root
    glassShadow: "0 1px 2px rgba(0, 0, 0, 0.40), 0 4px 16px rgba(0, 0, 0, 0.32)",
    overlayShadow: "0 12px 32px rgba(0, 0, 0, 0.50)",
    /* brand-300's value — the light family tint as the 3px bar on the deep
       fill (4.4:1 against it; fill + bar + text contrast signal selection,
       never color alone). */
    selectedBar: "#79A1E9",

    /* Wells */
    /* The recessed member well — below the panel, above the canvas
       (muted 8.0:1 on it). */
    wellBg: "#141B26",
    /* The well's 1px bound rides the divider in dark (the desktop's own
       §192 construction: --well-border: var(--divider)) — the measured
       hairline, quiet with it. */
    wellBorder: "#242C3A",

    /* Dark theme surfaces (the D1 slate trio) */
    solidSurface: "#1B232F",
    solidSurfaceRaised: "#252F3D", // keycaps + raised seats (muted 6.3:1 on it)
    solidBorder: "#394556",

    /* Controls */
    controlTrack: "#394556", // the off track rides the neutral line
    /* The M1 measured hairline (the §192 rule on THIS ramp, measured by
       scripts/m1-divider-measure.mjs: search of the cool-slate family on
       panel #1B232F under raised #252F3D, ranked by light's own ~1.16:1
       relationship with the ≤80% whisper-position margin):
       #242C3A = 1.13:1 / +51% relative / ΔL* 4.4 — under the raised tier
       (1.17:1) with a real gap, ordering panel 13.5 < hairline 17.8 <
       raised 19.1 restored, family hsl(218, 23, 18). The desktop's own
       #222C3A on the same ramp measures 1.121:1 — convergence on the
       neighborhood is the rule agreeing, not a paste. */
    divider: "#242C3A",
    /* UX Round 16 A6: the dark canvas-tier hairline — measured #1A202B
       (1.13:1 on the canvas, under the raised 1.37:1); see the light
       entry's note for the measurement rule. */
    dividerCanvas: "#1A202B",
    overlayScrim: "rgba(0, 0, 0, 0.55)",
    /* The D4 focus bar, dark side — the alpha 0.35→0.75 (the brand-300
       family ring: change-of-appearance ≥3.05:1 against every real
       surface, the desktop's §189 bar). */
    focusRing: "0 0 0 3px rgba(121, 161, 233, 0.75)",

    /* §137 M3 planted the family; M1 (the desktop's D1 pairing, DECISIONS
       §186) re-points the dark side: the ON track is green-600's value —
       the same restrained emerald as light — with the WHITE knob (4.63:1
       non-text, the exact light pairing; the neon #6BF178 track + dark
       knob died with the neon). Every ON toggle is the conventional
       green, both themes, one identity. */
    switchOn: "#00873C",
    switchSecret: "#DB5A6C", // ONE value both themes — the desktop's own
    switchKnob: "#FFFFFF",
  },

  /* ---- Typography (Bitwarden uses Inter; --font-mono for all secret
     values, keys, prompts). The font stacks keep their CSS syntax — the
     app resolves the first available family (Inter / JetBrains Mono). ---- */
  typography: {
    fontUi: `"Inter Variable", "Inter", "Segoe UI Variable", "Segoe UI", system-ui, sans-serif`,
    fontMono: `"JetBrains Mono", "Cascadia Mono", Consolas, monospace`,
    textXs: 12,
    textSm: 13,
    textMd: 14,
    textLg: 16,
    textXl: 20,
    weightRegular: 400,
    weightMedium: 500,
    weightSemiBold: 600,
    /* Line heights (unitless multipliers) & letter tracking (em multipliers —
       multiply by the font size for RN's dp-based letterSpacing). One
       definition per rhythm (UI-audit round 1 Phase 8, F-015). */
    leadingTight: 1.3, // two-line rows, menu hints
    leadingNormal: 1.5, // body text, field hints, notes
    leadingRelaxed: 1.6, // welcome/long copy
    trackingLabel: 0.05, // uppercase section labels
    trackingInput: 0.02, // small field labels
    /* Redesign "Comfortable" (docs/redesign/SPEC.md §3, 2026-12-29) — the
    type ROLES. Vazirmatn; every role's line height is about 1.4
    (leadingComfortable). The scale stops at 13: nothing smaller is rendered.
      title   24 / 600  screen title          (textTitle)
      section 20 / 600  section or card title (textSection)
      row     17 / 500  row title             (textRow)
      body    16 / 400  body, inputs         (textLg above)
      button  16 / 600  buttons              (textLg + buttonWeight)
      detail  14 / 400  row details, hints    (textMd above)
      tab     13 / 500  tab label            (textSm above)
    Android font scaling is never disabled: sizes are dp and scale with the
    OS setting; anything holding text uses min-heights, never fixed heights. */
    textTitle: 24,
    textSection: 20,
    textRow: 17,
    buttonWeight: 600,
    leadingComfortable: 1.4,
  },

  /* ---- Spacing (8px rhythm) — dp on mobile ---- */
  spacing: {
    space1: 4,
    space2: 8,
    space3: 12,
    space4: 16,
    space5: 24,
    space6: 32,
  },

  /* ---- Layout sizes — redesign "Comfortable" (SPEC §3, 2026-12-29), dp.
  `touch` is the 48 floor every touch target meets or exceeds (D28's 44
  raised); rows, the icon tile + glyph, the toolbar/secondary and primary
  buttons, and the bottom bar with its active-tab pill follow the SPEC's
  table. Padding/gaps are repeated here so the Tailwind classes derive from
  one object. ---- */
  layout: {
    touch: 48,
    row: 72,
    tile: 44,
    glyph: 22,
    toolbar: 52,
    buttonPrimary: 56,
    buttonSecondary: 52,
    /* Redesign owner-nod 7 (PROGRESS.md's Phase-1 note): the named class
       for SPEC §4.5 "Menu rows 56" / §4.6 "Rows 56" — settings and menu
       seats stop riding the raw min-h-14 scale class. */
    menu: 56,
    bottomBar: 72,
    tabPillWidth: 64,
    tabPillHeight: 32,
    screenPadding: 16,
    cardPadding: 16,
    rowGap: 8,
    sectionGap: 16,
    /* The ui-scale round (docs/ui-scale/SPEC.md §6, Fix C — the owner's
       "make the length of search bar shorter" report): the search field's
       width CAP. The field keeps flex-1 but stops stretching to the row's
       end — the sort/collapse squares anchor the end edge and the row's
       leftover becomes the gap between field and buttons. Fixed (not
       preset-scaled): 208 seats the placeholder + a long query prefix at
       the 360 floor with the pair beside it. */
    searchMax: 208,
  },

  /* ---- Shape — v1.10.0 "rounded and modern": panel 8→12, row 6→8 (softer
     cards, dialogs and controls; the desktop's WINDOW edges are rounded by
     the OS, not by these tokens). windowShadowPad is desktop window
     geometry (a transparent margin so the CSS shadow is not clipped) —
     kept for completeness; mobile windows need no such pad. ---- */
  shape: {
    radiusPanel: 12, // cards, dialogs, floating panels
    radiusRow: 8, // buttons, inputs, rows, menus
    radiusChip: 999,
    /* Redesign "Comfortable" (SPEC §3): the card, the control and the
    sheet-top radii. radiusPanel/radiusRow (the desktop's 12/8) stay. */
    radiusCard: 16,
    radiusControl: 14,
    radiusSheet: 24,
    windowShadowPad: 32,
  },

  /* ---- Motion — durations are ms. Respect the OS reduced-motion setting:
     the app maps both to 0 when it is on (SPEC §7), as the desktop's
     @media (prefers-reduced-motion) block does. popup-in must never delay
     the Quick sheet. ease = the cubic-bezier(0.2, 0, 0, 1) control points
     (Easing.bezier(...motion.ease)). ---- */
  motion: {
    popupIn: 100,
    toast: 150,
    ease: [0.2, 0, 0, 1],
  },

  /* ---- The interface-scale presets (the ui-scale round,
     docs/ui-scale/SPEC.md §2, 2026-12-31): THREE density columns —
     Small / Normal (the new default) / Large — where the top-level values
     above stay ≡ the Large column so every existing pin holds (Large IS
     today's v0.46.7 look, kept exactly; the desktop's own steps differ by
     design — this is the mobile's own spec). The rules that hold at every
     preset: no touch target under 48 (D28), no text under 13, text holders
     keep min-heights never fixed heights (Android font scaling stays
     enabled), and the shape radii never scale (card 16 / control 14 /
     sheet 24 — the identity, not the density).
     Small stays larger than the pre-redesign v0.46.4 rhythm by
     construction: every density seat exceeds it (row 58 > 56, bottom bar
     60 > 56, primary 50 > 48, touch 48 = 48 with nothing under 13).
     The seats that do NOT scale: the touch floor (48 at every preset),
     the tab label (13 at every preset), the radii, and the search cap
     (searchMax — a width constraint, not a density). ---- */
  scales: {
    small: {
      row: 58,
      toolbar: 48,
      buttonPrimary: 50,
      menu: 50,
      bottomBar: 60,
      tile: 36,
      glyph: 18,
      tabPillWidth: 48,
      tabPillHeight: 24,
      touch: 48,
      textTitle: 20,
      textSection: 18,
      textRow: 16,
      textBody: 14,
      textDetail: 13,
      textTab: 13,
      screenPadding: 12,
      cardPadding: 12,
    },
    normal: {
      row: 64,
      toolbar: 48,
      buttonPrimary: 52,
      menu: 52,
      bottomBar: 64,
      tile: 40,
      glyph: 20,
      tabPillWidth: 56,
      tabPillHeight: 28,
      touch: 48,
      textTitle: 22,
      textSection: 19,
      textRow: 16,
      textBody: 15,
      textDetail: 14,
      textTab: 13,
      screenPadding: 14,
      cardPadding: 14,
    },
    /* Large ≡ today: every value identical to the top-level tokens
       (the round's own equivalence pin proves it seat by seat). */
    large: {
      row: 72,
      toolbar: 52,
      buttonPrimary: 56,
      menu: 56,
      bottomBar: 72,
      tile: 44,
      glyph: 22,
      tabPillWidth: 64,
      tabPillHeight: 32,
      touch: 48,
      textTitle: 24,
      textSection: 20,
      textRow: 17,
      textBody: 16,
      textDetail: 14,
      textTab: 13,
      screenPadding: 16,
      cardPadding: 16,
    },
  },
} as const;
