/**
 * CLAVIS — design tokens, mobile port of the desktop's
 * frontend/src/design-tokens.css (tag v1.16.0; the Bitwarden design system
 * edition — white surfaces, 1px borders, flat panels, brand blue #175DDC,
 * Inter). D26/D27: the values are reused verbatim; only the carrier changed
 * (CSS custom properties → one typed object).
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
    colorDangerFill: "#CB263A", // var(--red-600) — delete buttons; white text = 5.4:1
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
    glassBg: "#FFFFFF", // cards, panels, inputs, chips
    glassBgHover: "rgba(26, 65, 172, 0.08)", // BW --color-hover-default tint
    glassBgSelected: "#DBE5F6", // var(--brand-100) — selected row
    glassBorder: "#D5DDE8", // var(--gray-200) — 1px control/divider borders
    glassHighlight: "transparent", // no inner bevel in flat design
    glassBlur: 0, // kept for compatibility — unused
    glassSaturate: "100%",
    glassShadow: "0 1px 2px rgba(29, 41, 61, 0.05), 0 4px 16px rgba(29, 41, 61, 0.07)",
    overlayShadow: "0 12px 32px rgba(29, 41, 61, 0.16)", // menus, modals, sheets
    /* UX Round 14 A1 (the desktop's --shadow-action verbatim — its §175):
       the pale modern elevation on the copy affordance family. The phone's
       consumers parse the string (ui/shadow.ts) — the token is the single
       source, never a hand-typed second value (the pin asserts the parse). */
    actionShadow: "0 1px 2px rgba(0, 0, 0, 0.06), 0 4px 12px rgba(0, 0, 0, 0.08)",
    selectedBar: "#175DDC", // var(--color-primary) — 3px left bar on the selected row

    /* Wells: recessed list surfaces (a group's member list) */
    wellBg: "#F3F6F9", // var(--backdrop-base) — faint recessed tint on white cards
    wellBorder: "#D5DDE8", // var(--gray-200) — 1px bound so the list reads as one object

    /* Dark theme surfaces (the html.solid surface set, same values in :root) */
    solidSurface: "#202733", // BW dark background
    solidSurfaceRaised: "#26303E",
    solidBorder: "#3D4756",

    /* Controls */
    controlTrack: "#D5DDE8", // var(--gray-200) — unchecked toggle track
    divider: "#E6ECF2", // var(--gray-100) — hairline between list rows
    overlayScrim: "rgba(15, 23, 43, 0.45)", // behind modals / sheets
    focusRing: "0 0 0 3px rgba(23, 93, 220, 0.25)",

    /* §137 M3 (ask 12, the desktop's UX Round 4 U45 mirror — DECISIONS §137
       both sides): the switch family's OWN on-colors, copied VERBATIM from
       the desktop's --color-switch-* (one language across both clients, the
       icon round's precedent). The knob rides the theme's own value too. */
    switchOn: "#00873C", // the conventional green ON — the desktop's light --color-switch-on (green-600, §161)
    switchSecret: "#DB5A6C", // LIGHT red — the desktop's ONE-value-both-themes secret fill
    switchKnob: "#FFFFFF", // the desktop's light knob
  },

  /* ---- Dark theme — the desktop's html.solid overrides, resolved.
     Tokens the dark block leaves to the :root cascade (glass-highlight,
     glass-blur, glass-saturate, the backdrop glows) carry their :root
     values, marked "inherited", so `dark` is a complete standalone theme. ---- */
  dark: {
    /* Core roles */
    colorPrimary: "#65ABFF", // BW dark primary-600
    colorPrimaryStrong: "#AAC3EF", // BW dark primary-700 (lighter)
    colorSecondary: "#121A27", // BW dark background-alt
    colorAccent: "#65ABFF",
    colorAccentText: "#65ABFF", // ~7:1 on dark surfaces
    colorNeutral: "#525B6A",

    /* Text */
    text: "#F3F6F9", // BW dark text-main
    textMuted: "#97A8C5", // BW dark text-muted, lightened for AA — 6.2:1 on panels, 4.78:1 on selected rows (v1.3.1)
    textOnPrimary: "#121A27", // dark text on the light-blue button
    textOnAccent: "#121A27",

    /* Status colors */
    colorSuccessText: "#6BF178", // BW dark success-600
    colorDangerFill: "#E05468", // lightened for AA — dark on-primary text = 4.69:1 (v1.3.1)
    colorDangerText: "#FF4E63", // BW dark danger-600
    colorWarningText: "#FFBF00",
    /* The pastel danger resting fill, dark (the desktop's dark
       --danger-soft-bg verbatim — #FF4E63 on it = 4.60:1, AA). */
    dangerSoftBg: "#382129",
    /* Fainter than dark textMuted — the drag-grip whisper ink. */
    textFaint: "#6E7F9B",

    /* Backdrop / canvas */
    backdropBase: "#121A27",
    backdropGlowPrimary: "transparent", // inherited from :root
    backdropGlowAccent: "transparent", // inherited from :root
    backdropImage: "none",

    /* Surfaces */
    glassBg: "#202733", // panels
    glassBgHover: "rgba(170, 195, 239, 0.10)", // BW dark hover-default
    glassBgSelected: "#2A3A52",
    glassBorder: "#3D4756",
    glassHighlight: "transparent", // inherited from :root
    glassBlur: 0, // inherited from :root
    glassSaturate: "100%", // inherited from :root
    glassShadow: "0 1px 2px rgba(0, 0, 0, 0.40), 0 4px 16px rgba(0, 0, 0, 0.32)",
    overlayShadow: "0 12px 32px rgba(0, 0, 0, 0.50)",
    /* UX Round 14 A1 (the desktop's --shadow-action-dark — the .28/.35
       alphas its §175 named): the dark theme's pair. */
    actionShadowDark: "0 1px 2px rgba(0, 0, 0, 0.28), 0 4px 12px rgba(0, 0, 0, 0.35)",
    selectedBar: "#65ABFF",

    /* Wells */
    wellBg: "#1A222E", // recessed below the #202733 panel
    wellBorder: "#2C3542", // var(--divider) → the dark divider

    /* Dark theme surfaces (html.solid re-states them; same values) */
    solidSurface: "#202733",
    solidSurfaceRaised: "#26303E",
    solidBorder: "#3D4756",

    /* Controls */
    controlTrack: "#3D4756",
    divider: "#2C3542",
    overlayScrim: "rgba(0, 0, 0, 0.55)",
    focusRing: "0 0 0 3px rgba(101, 171, 255, 0.35)",

    /* §137 M3 (the U45 mirror, dark) — the desktop's dark switch block
       VERBATIM: the lightened green ON, the same one-value light red, the
       dark knob. */
    switchOn: "#6BF178",
    switchSecret: "#DB5A6C", // ONE value both themes — the desktop's own
    switchKnob: "#121A27",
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

  /* ---- Shape — v1.10.0 "rounded and modern": panel 8→12, row 6→8 (softer
     cards, dialogs and controls; the desktop's WINDOW edges are rounded by
     the OS, not by these tokens). windowShadowPad is desktop window
     geometry (a transparent margin so the CSS shadow is not clipped) —
     kept for completeness; mobile windows need no such pad. ---- */
  shape: {
    radiusPanel: 12, // cards, dialogs, floating panels
    radiusRow: 8, // buttons, inputs, rows, menus
    radiusChip: 999,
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
} as const;
