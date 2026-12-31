/**
 * The Tailwind config (NativeWind v4, D61) — packages/tokens is the single
 * source of truth for every color/size value (D26/D27: the desktop's
 * Bitwarden-derived palette verbatim); this config DERIVES the theme from it.
 * No hex/px/ms literal ever appears in app source — classes only.
 *
 * Slot → real token path (integration collapsed the parallel-task candidate
 * system to the landed tokens.ts shape): light slots read tokens.light.*,
 * the -night slots read tokens.dark.* and pair with Tailwind's `dark:`
 * variant.
 *
 * §86: `darkMode: "class"` — the app renders a manual Appearance setting
 * (System / Light / Dark, Settings) alongside the OS scheme, so the dark
 * variants resolve from a `dark` class on the app root (NativeWind's class
 * strategy) instead of the media query. The root View applies it from the
 * effective theme (theme.ts); modal roots carry it too (RN Modal hosts
 * content in a separate native root — belt and braces for the context hop).
 *
 * The type scale is Tailwind's (the desktop's 8-pt rhythm); `borderRadius`
 * uses the built-in scale where rounded-xl = 12 and rounded-lg = 8 (§7's
 * --radius-panel/--radius-row).
 */

import { tokens } from "@clavis/tokens";
import type { Config } from "tailwindcss";

/** Every theme slot this app's classes reference (bg-brand, text-ink, …).
 *  §86 adds the desktop's selected/well/status slots so the mobile UI can
 *  speak the full desktop recipe set: tinted selected fills (BW primary-100
 *  / #2A3A52), recessed wells, success/danger, and the modal scrim. */
const TOKEN_SLOTS = {
  brand: "light.colorPrimary",
  /* §111.3 planted the slot; M1 re-points it (the D1 construction): the
   * dark brand FOREGROUND is the accessible tint colorAccentText #8FB6F5
   * (7.7:1 on the new panel) — dark.colorPrimary is now the deep #175DDC
   * FILL, and a brand fill under an icon stroke reads ~2:1 on the dark
   * wells. Every `text-brand dark:text-brandNight` seat is a foreground
   * (strokes, icons, small accent text), never a filled CTA. */
  brandNight: "dark.colorAccentText",
  onBrand: "light.textOnPrimary",
  canvas: "light.backdropBase",
  "canvas-night": "dark.backdropBase",
  surface: "light.glassBg",
  "surface-night": "dark.glassBg",
  ink: "light.text",
  "ink-night": "dark.text",
  "ink-muted": "light.textMuted",
  "ink-muted-night": "dark.textMuted",
  line: "light.glassBorder",
  "line-night": "dark.glassBorder",
  /* M1 (the §192 role split — the audit's headline): the between-item
   * hairline gets its own slots, the desktop's --border-subtle / --divider
   * role. ONLY between-item seats (rows in a list, sheet header/footer
   * bounds) ride these; structural borders (row cards, inputs, controls,
   * the tab bar bound) keep `line` — the rule never lowers those. */
  divider: "light.divider",
  "divider-night": "dark.divider",
  /* UX Round 16 A6: the canvas-tier hairline slots (the detail header
   * boundary — the measured canvas edition, see tokens.ts). */
  dividerCanvas: "light.dividerCanvas",
  "dividerCanvas-night": "dark.dividerCanvas",
  /* §86: the desktop's selected surface (BW primary-100 / the dark navy
   * tint) — selected chips and tinted rows, with brand borders + brand
   * text (the desktop sidebar's selected category recipe). */
  brandSoft: "light.glassBgSelected",
  "brandSoft-night": "dark.glassBgSelected",
  /* §86: recessed list wells (a group's member list, icon tiles). */
  well: "light.wellBg",
  "well-night": "dark.wellBg",
  wellLine: "light.wellBorder",
  "wellLine-night": "dark.wellBorder",
  /* §86: status colors (the copied ✓, destructive buttons/links). */
  success: "light.colorSuccessText",
  "success-night": "dark.colorSuccessText",
  /* M2.c (the §164 deferral's seats): the success-fill CTA family — the
   * Save/submit-draft CTAs' green fills (the desktop's §161 Save idiom,
   * --status-success-fill/-strong/-on). Only Save-family seats ride these;
   * New/import/copy CTAs stay brand (role-matched, never blanket). */
  successFill: "light.colorSuccessFill",
  "successFill-night": "dark.colorSuccessFill",
  successFillStrong: "light.colorSuccessFillStrong",
  "successFillStrong-night": "dark.colorSuccessFillStrong",
  onSuccess: "light.textOnSuccess",
  "onSuccess-night": "dark.textOnSuccess",
  danger: "light.colorDangerFill",
  "danger-night": "dark.colorDangerFill",
  dangerText: "light.colorDangerText",
  "dangerText-night": "dark.colorDangerText",
  /* The library-UX round's two new recipe slots: the pastel danger resting
   * fill (ConfirmDialog's confirm side, the delete zones — the desktop's
   * --danger-soft-bg verbatim) and the faint drag-grip ink. */
  dangerSoft: "light.dangerSoftBg",
  "dangerSoft-night": "dark.dangerSoftBg",
  /* §178 U2: the highlighter's amber well (the rich-doc run flag h — the
   * b/i/u/s family's own class-only fifth member). */
  highlight: "light.highlightBg",
  "highlight-night": "dark.highlightBg",
  "ink-faint": "light.textFaint",
  "ink-faint-night": "dark.textFaint",
  /* §86: the modal/sheet scrim (an rgba token — RN backgrounds accept it). */
  scrim: "light.overlayScrim",
  "scrim-night": "dark.overlayScrim",
} as const;

type ThemeColors = { -readonly [K in keyof typeof TOKEN_SLOTS]: string };

/** Reads `a.b` paths out of the tokens object. */
function readPath(source: unknown, path: string): unknown {
  let current: unknown = source;
  for (const segment of path.split(".")) {
    if (typeof current !== "object" || current === null) {
      return undefined;
    }
    current = (current as Record<string, unknown>)[segment];
  }
  return current;
}

/** Maps the slots onto Tailwind colors — loudly: a missing slot fails the build. */
function resolveColors(): ThemeColors {
  const colors = {} as ThemeColors;
  const missing: string[] = [];
  for (const slot of Object.keys(TOKEN_SLOTS) as Array<keyof typeof TOKEN_SLOTS>) {
    const value = readPath(tokens, TOKEN_SLOTS[slot]);
    if (typeof value === "string" && value !== "") {
      colors[slot] = value;
    } else {
      missing.push(`${slot} → ${TOKEN_SLOTS[slot]}`);
    }
  }
  if (missing.length > 0) {
    throw new Error(
      `tailwind.config: @clavis/tokens is missing theme slots: ${missing.join(", ")}. ` +
        "Update TOKEN_SLOTS in packages/app/tailwind.config.ts (D26/D61).",
    );
  }
  return colors;
}

/* ---- Redesign "Comfortable" (docs/redesign/SPEC.md §3, 2026-12-29): the
 * named size classes. Every value derives from packages/tokens (typography,
 * layout, shape) — no literal in app code (lint:tokens). dp → rem at the
 * 16 dp rem metro.config.js now inlines (inlineRem: 16; the web harness's
 * root is the same 16 px, so the two vehicles finally agree).
 *
 *   text-title 24/600 · text-section 20/600 · text-row 17/500 ·
 *   text-body 16/400 · text-button 16/600 · text-detail 14/400 ·
 *   text-tab 13/500          — each with its ≈1.4 line height (and weight)
 *   min-h-touch 48 · min-h-toolbar 52 · min-h-cta 56 · min-h-menu 56 · min-h-row 72 · min-h-bar 72
 *   h-/w-touch 48 · h-tile / w-tile 44 · h-glyph / w-glyph 22 · h-pill 32 · w-pill 64
 *   rounded-card 16 · rounded-control 14 · rounded-sheet 24 (rounded-t-sheet …)
 * Tailwind's own scale (text-base 16, text-sm 13, p-4, gap-2 …) stays. */
const T = tokens.typography;
const L = tokens.layout;
/** dp → rem (the rem is 16 everywhere after the §2 fix). */
const rem = (dp: number): string => `${dp / 16}rem`;
/** A type role: its size, the ≈1.4 line height and its weight. */
type Role = [size: string, settings: { lineHeight: string; fontWeight: string }];
const role = (size: number, weight: number): Role => [
  rem(size),
  { lineHeight: rem(Math.round(size * T.leadingComfortable)), fontWeight: String(weight) },
];

/* ── The ui-scale round (docs/ui-scale/SPEC.md §4): the per-scale class
 * families. Every sized named-class seat can speak its density through a
 * -sm / -nm / -lg suffix (Small / Normal / Large — the spec's own suffix
 * names). All three variants are LITERALS here in the config (nothing
 * invented at runtime); the SAFELIST below guarantees they compile even
 * though a sc() call site returns them dynamically — Tailwind's content
 * scanner never sees a computed string, so the safelist is the compile
 * guarantee. The families that do NOT scale: the touch floor (48 at every
 * preset — D28), the tab label (13 at every preset), the radii (the
 * identity), and searchMax (a width cap, not a density).
 * The -lg variants duplicate the base classes' values exactly (Large ≡
 * today, the round's own equivalence pin). ── */
type ScaleRecord = (typeof tokens.scales)[keyof typeof tokens.scales];
const SCALE_KEYS = ["small", "normal", "large"] as const;
const SCALE_SUFFIX: Record<(typeof SCALE_KEYS)[number], string> = {
  small: "sm",
  normal: "nm",
  large: "lg",
};
/** Builds `{ name-sm: make(pick(small)), name-nm: …, name-lg: … }`. */
function perScale<V>(
  names: ReadonlyArray<string>,
  pick: (scale: ScaleRecord) => number,
  make: (dp: number) => V,
): Record<string, V> {
  const out: Record<string, V> = {};
  for (const key of SCALE_KEYS) {
    const value = pick(tokens.scales[key]);
    for (const name of names) {
      out[`${name}-${SCALE_SUFFIX[key]}`] = make(value);
    }
  }
  return out;
}

const scaleFontSize = {
  ...perScale(["title"], (s) => s.textTitle, (dp) => role(dp, T.weightSemiBold)),
  ...perScale(["section"], (s) => s.textSection, (dp) => role(dp, T.weightSemiBold)),
  ...perScale(["row"], (s) => s.textRow, (dp) => role(dp, T.weightMedium)),
  ...perScale(["body"], (s) => s.textBody, (dp) => role(dp, T.weightRegular)),
  ...perScale(["button"], (s) => s.textBody, (dp) => role(dp, T.buttonWeight)),
  ...perScale(["detail"], (s) => s.textDetail, (dp) => role(dp, T.weightRegular)),
};
const scaleMinHeight = {
  ...perScale(["toolbar"], (s) => s.toolbar, rem),
  ...perScale(["cta"], (s) => s.buttonPrimary, rem),
  ...perScale(["row"], (s) => s.row, rem),
  ...perScale(["menu"], (s) => s.menu, rem),
  ...perScale(["bar"], (s) => s.bottomBar, rem),
};
const scaleHeight = {
  ...perScale(["toolbar"], (s) => s.toolbar, rem),
  ...perScale(["cta"], (s) => s.buttonPrimary, rem),
  ...perScale(["tile"], (s) => s.tile, rem),
  ...perScale(["glyph"], (s) => s.glyph, rem),
  ...perScale(["pill"], (s) => s.tabPillHeight, rem),
  ...perScale(["bar"], (s) => s.bottomBar, rem),
};
const scaleWidth = {
  ...perScale(["toolbar"], (s) => s.toolbar, rem),
  ...perScale(["tile"], (s) => s.tile, rem),
  ...perScale(["glyph"], (s) => s.glyph, rem),
  ...perScale(["pill"], (s) => s.tabPillWidth, rem),
};
/* The ui-scale round's Tailwind-own-scale audit (SPEC §4): the 16dp
 * padding family (p-4/px-4/py-4… — the screen/card padding §2 row:
 * 12/14/16) moves to the scaled `screen` family. Tailwind derives every
 * axis variant (p-/px-/py-/pt-/pb-/pl-/pr-screen-*) from the padding
 * scale, so one entry per preset carries all axes. NOT scaled: the
 * tighter 12dp inner family (p-3/px-3), the 24dp dialog frame (px-6),
 * the gaps — constants at every preset like the radii. */
const scalePadding = perScale(["screen"], (s) => s.screenPadding, rem);

const config: Config = {
  content: ["./index.ts", "./src/**/*.{ts,tsx}"],
  presets: [require("nativewind/preset")],
  darkMode: "class",
  /* The ui-scale round (SPEC §4): the sc() helper returns the suffixed
   * classes at RUNTIME, so the content scanner cannot see them — the
   * safelist is what compiles every variant into the stylesheet from
   * birth. The patterns name exactly the families perScale builds above
   * (never the unscaled touch/tab/radius/searchMax seats). */
  safelist: [
    { pattern: /^text-(?:title|section|row|body|button|detail)-(?:sm|nm|lg)$/ },
    { pattern: /^min-h-(?:toolbar|cta|row|menu|bar)-(?:sm|nm|lg)$/ },
    { pattern: /^h-(?:toolbar|cta|tile|glyph|pill|bar)-(?:sm|nm|lg)$/ },
    { pattern: /^w-(?:toolbar|tile|glyph|pill)-(?:sm|nm|lg)$/ },
    /* The screen padding family's every axis (the audit's sweep). */
    { pattern: /^(?:p|px|py|pt|pb|pl|pr)-screen-(?:sm|nm|lg)$/ },
  ],
  theme: {
    extend: {
      colors: resolveColors(),
      /* The scaled screen padding family (12/14/16 per preset — the
       * §2 table's screen/card padding row; Tailwind derives every axis
       * variant from these entries). */
      padding: {
        ...scalePadding,
      },
      fontSize: {
        ...scaleFontSize,
        title: role(T.textTitle, T.weightSemiBold),
        section: role(T.textSection, T.weightSemiBold),
        row: role(T.textRow, T.weightMedium),
        body: role(T.textLg, T.weightRegular),
        button: role(T.textLg, T.buttonWeight),
        detail: role(T.textMd, T.weightRegular),
        tab: role(T.textSm, T.weightMedium),
      },
      minHeight: {
        ...scaleMinHeight,
        touch: rem(L.touch),
        toolbar: rem(L.toolbar),
        cta: rem(L.buttonPrimary),
        row: rem(L.row),
        /* Owner-nod 7: SPEC §4.5 menu rows / §4.6 settings rows (56). */
        menu: rem(L.menu),
        bar: rem(L.bottomBar),
      },
      /* The ui-scale round (the measurement driver's second find): the
       * config never carried a minWidth scale, so `min-w-touch` — the
       * class 14 touch-floor seats ride (the detail back button, the row
       * grips, the compact copy buttons, the star…) — was a PHANTOM that
       * compiled to nothing, and every one of those seats rendered at its
       * CONTENT width (~22-24dp) with only the height at the floor: the
       * 48dp touch target D28 promised was broken on the WIDTH axis since
       * the redesign. The entry makes the floor real on both axes. */
      minWidth: {
        touch: rem(L.touch),
      },
      height: {
        ...scaleHeight,
        touch: rem(L.touch),
        toolbar: rem(L.toolbar),
        cta: rem(L.buttonPrimary),
        tile: rem(L.tile),
        glyph: rem(L.glyph),
        pill: rem(L.tabPillHeight),
        bar: rem(L.bottomBar),
      },
      width: {
        ...scaleWidth,
        touch: rem(L.touch),
        /* The ui-scale round (SPEC §6, Fix C): `w-toolbar` existed in app
         * source since the redesign but was a PHANTOM — the width scale
         * never carried `toolbar`, so the class compiled to nothing and
         * the sort/collapse controls rendered at their content width
         * (~24dp) with only the height at 52 — under the 48dp touch
         * floor the whole time (found by the round's own measurement
         * driver: harness/measure-toolbar.mjs, live DOM, 360 and 393 ×
         * en/fa × light/dark). The entry makes them the spec's true 52dp
         * squares. */
        toolbar: rem(L.toolbar),
        tile: rem(L.tile),
        glyph: rem(L.glyph),
        pill: rem(L.tabPillWidth),
      },
      /* The ui-scale round (SPEC §6, Fix C): the search field's cap —
       * max-w-searchMax keeps the sort/collapse squares room at the end
       * edge on every width the app supports. */
      maxWidth: {
        searchMax: rem(L.searchMax),
      },
      borderRadius: {
        card: rem(tokens.shape.radiusCard),
        control: rem(tokens.shape.radiusControl),
        sheet: rem(tokens.shape.radiusSheet),
      },
    },
  },
};

export default config;
