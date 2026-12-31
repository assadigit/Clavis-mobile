/**
 * The entry-type glyphs + the Bitwarden-style icon tile (§86, Build Session
 * 10; §111.3, Build Session 20 — the stroke family; Build Session 26 — THE
 * LUCIDE SWAP). The §111.3 family was drawn from plain Views (bow + shaft +
 * tooth for a key, stacked squares for a copy mark) — the owner's verdict
 * on the result: "poorly designed hand-made svg icons". The whole set is
 * now the DESKTOP'S OWN OFFICIAL PACK, Lucide — lucide-react on the
 * desktop's front end since v1.11.0 — rendered here through ui/icons.tsx
 * (lucide-react-native + the NativeWind class bridge): the same icon names
 * the desktop's icons.tsx speaks, one distinct mark per type:
 *
 *   secret   — Key        (the app's own mark — the desktop's secret item)
 *   text     — AlignLeft  (the plain single item: the three strokes)
 *   group    — Layers     (the classic group: the stacked cards)
 *   document — FileText   (the §40 document group: the page — mobile's own
 *                          distinction, §111.3's)
 *   folder   — Folder     (the category: the tab + body)
 *
 * §111.3's signature pair survives verbatim in intent — the strokes are
 * the brand blue in BOTH themes: `text-brand dark:text-brandNight`
 * (#175DDC light / #65ABFF dark — the stroke color now, not the border).
 * react-native-svg draws the official paths: no icon font, no image asset,
 * every device renders the identical marks. §88's owner-picked emoji still
 * overrides the glyph (EntryTile's `icon`).
 *
 * Occlusion fills are gone with the drawing — the Lucide marks are hollow
 * strokes that never overlap — and TypeGlyph still renders only inside
 * EntryTile's recessed square (grep-pinned by the §113 wiring scan).
 *
 * Decorative only (the rows/tiles are labeled by their neighbors) — hidden
 * from accessibility, exactly like the drawn set it replaces (SvgProps
 * extends ViewProps, so the hiding props ride the icon itself).
 */

import { Image, useColorScheme, View } from "react-native";
import { Path, Svg } from "react-native-svg";
import { AppText as Text } from "./AppText";
import {
  IcAlignLeft,
  IcCopy,
  IcFileText,
  IcFolder,
  IcKey,
  IcLayers,
  IcPin,
  IcSearch,
  withClasses,
} from "./icons";
import { ICON_LOOKUP, ICON_NAME_SET, resolveIconComponent } from "./icon-pack";
import { BRAND_LOOKUP, resolveBrandIcon } from "./brand-pack";
import { IRAN_LOOKUP, resolveIranIcon } from "./iran-pack";
import { tokens } from "@clavis/tokens";
import { useSc } from "../core/uiScale";

export type GlyphKind = "secret" | "text" | "group" | "document" | "folder";

/* §135 (the desktop's catch-up round): the pack's 176 marks (§178 U4's
 * grown pack), bridged
 * through the ONE cssInterop seam at module scope — exactly like every
 * Ic* mark above (className → size + the stroke color pair). */
type BridgedIcon = ReturnType<typeof withClasses>;
const ICON_GLYPHS = new Map<string, BridgedIcon>(
  [...ICON_NAME_SET].map((name) => [name, withClasses(ICON_LOOKUP.get(name)!)] as const),
);

/**
 * §135 (the desktop's icons.tsx shape): resolve a stored iconName to its
 * BRIDGED lucide mark through the validation set — the ONLY render gate
 * (a name outside the pack answers undefined, so the caller renders the
 * next step in its chain; the vault still stores the stray name verbatim
 * — the presentation seam, not a storage rule). The pure half of the
 * gate is icon-pack.ts's resolveIconComponent (node-pure, pinned there).
 */
export function resolveIconGlyph(iconName?: string): BridgedIcon | undefined {
  return resolveIconComponent(iconName) === undefined ? undefined : ICON_GLYPHS.get(iconName!);
}

/**
 * The brand glyph renderer (the phone's brand round, v0.38.0): the inline
 * 24×24 <Svg> with the pack's flat fill-path array — react-native-svg
 * draws the official marks natively (the same runtime every Lucide mark
 * already rides). Sizing is NativeWind classes exactly like every other
 * mark (the MarkGlyph sizes; no px — the token lint's rule). Decorative
 * only: hidden from accessibility, the entry's name is its accessible
 * name (SvgProps extends ViewProps, so the hiding props ride the glyph).
 *
 * THE DARK FLIP — the phone's own answer (the desktop flips through a CSS
 * rule; RN has none): a `flip: true` path (a near-black official mark
 * that would vanish on the dark well) renders the INK token instead —
 * tokens.dark.text on the dark well, tokens.light.text on the light one —
 * the brands' own dark-mode white marks (every black-brand publishes
 * them). The theme is read through useColorScheme (RN's own observable —
 * the SAME appearance runtime every `dark:` class resolves against, the
 * App.tsx:52 precedent: setColorScheme drives it, so a theme flip
 * re-renders the glyph with the rest of the tree). The "#" on the fill
 * is added HERE, at draw time — the pack stores its fills without it so
 * the token lint's hex rule passes by construction (the desktop's own
 * generation-time answer).
 */
export function BrandGlyph({ slug, large, xl }: { slug: string; large?: boolean; xl?: boolean }) {
  const sc = useSc();
  const icon = BRAND_LOOKUP.get(slug);
  const dark = useColorScheme() === "dark";
  const ink = dark ? tokens.dark.text : tokens.light.text;
  if (icon === undefined) return null;
  return (
    <Svg
      viewBox="0 0 24 24"
      /* §180 ask 1 (the v0.46.3 device report): the size rides EXPLICIT
       * numeric props — react-native-svg's <Svg> is not registered with
       * nativewind's cssInterop, so the className alone was ignored ON THE
       * DEVICE (the glyph filled its whole cell — "too big and compact")
       * while the web harness sized it through CSS and the captures looked
       * right. The class stays for the web render; the numbers are the
       * device's truth.
       * The 2027-01-01 round: the `xl` tier (the detail header's 56dp
       * well) draws the mark at 28dp — the size family's own ladder
       * (glyph 22 / large 24 / xl 28), still numeric, still fixed at
       * every preset (the header avatar's own recorded choice). */
      width={xl ? 28 : large ? 24 : 22}
      height={xl ? 28 : large ? 24 : 22}
      className={sc(xl ? "h-7 w-7" : large ? "h-6 w-6" : "h-glyph w-glyph")}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {icon.paths.map((p, i) => (
        <Path key={i} d={p.d} fill={p.flip ? ink : "#" + p.fill} />
      ))}
    </Svg>
  );
}

/**
 * The Iran glyph renderer (the 2027-01-01 round, the owner's "Iran
 * Icons" division): the inline 24×24 <Svg> with the pack's flat path
 * array — react-native-svg draws the bank + organization marks natively
 * (the same runtime every Lucide mark and BrandGlyph rides). The pack
 * shape mirrors brand-pack with ONE extension: a path may carry a
 * STROKE (stroke-drawn logos keep their scaled width) — a path renders
 * fill XOR stroke, never both.
 *
 * THE INK FLIPS (the BrandGlyph dark-flip rule, both edges): the
 * generator flags each MONOCHROME mark with the theme it cannot read
 * on — `flip: true` (a NEAR-BLACK mark: invisible on the dark well)
 * renders the INK token on dark; `flip: "paper"` (a NEAR-WHITE mark,
 * e.g. Cafe Bazaar's white glyph: invisible on the light well) renders
 * the INK token on LIGHT and keeps its own white on dark. A MULTICOLOUR
 * mark keeps its own fills in both themes (the logos read on both
 * wells — the brand round's own answer for coloured marks).
 *
 * §180 ask 1's rule applies verbatim: the size rides EXPLICIT numeric
 * props (no cssInterop for <Svg>), the class stays for the web render.
 * Decorative only: hidden from accessibility, the entry's name is its
 * accessible name.
 */
export function IranGlyph({ slug, large, xl }: { slug: string; large?: boolean; xl?: boolean }) {
  const sc = useSc();
  const icon = IRAN_LOOKUP.get(slug);
  const dark = useColorScheme() === "dark";
  const ink = dark ? tokens.dark.text : tokens.light.text;
  if (icon === undefined) return null;
  const size = xl ? 28 : large ? 24 : 22;
  /* The raster fallback (the intricate emblems whose only vector
   * sources are phototraces — Sepah, Tejarat, Keshavarzi, MCI, Tapsi:
   * their own DESIGNED app icons): the bundled PNG through <Image> at
   * the family's own size ladder. It cannot take the ink-flip — the
   * recorded boundary (the walk tells); resizeMode contain keeps the
   * logo's own aspect inside the square. */
  if (icon.png !== undefined) {
    return (
      <Image
        source={icon.png}
        style={{ width: size, height: size }}
        resizeMode="contain"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      />
    );
  }
  /* The per-path paint: own fill, or the INK token on the theme the
   * mark cannot read on. */
  const paint = (p: { fill?: string; stroke?: string; flip: boolean | "paper" }): string => {
    if (p.flip === true) return dark ? ink : "#" + (p.fill ?? p.stroke ?? "000000");
    if (p.flip === "paper") return dark ? "#" + (p.fill ?? p.stroke ?? "ffffff") : ink;
    return "#" + (p.fill ?? p.stroke ?? "000000");
  };
  return (
    <Svg
      viewBox="0 0 24 24"
      width={xl ? 28 : large ? 24 : 22}
      height={xl ? 28 : large ? 24 : 22}
      className={sc(xl ? "h-7 w-7" : large ? "h-6 w-6" : "h-glyph w-glyph")}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {icon.paths.map((p, i) =>
        p.fill !== undefined ? (
          <Path key={i} d={p.d} fill={paint(p)} fillRule={p.fr} />
        ) : (
          <Path key={i} d={p.d} fill="none" stroke={paint(p)} strokeWidth={p.sw ?? 1} />
        ),
      )}
    </Svg>
  );
}

/**
 * One entry-type mark of the Lucide set — §111.3's brand pair as the
 * stroke color, one name per kind. `large` rides the EntryTile's own well
 * bump (the desktop's sm/md split: 16 in the 32px well, 20 in the 40px).
 */
export function TypeGlyph({ kind, large, xl }: { kind: GlyphKind; large?: boolean; xl?: boolean }) {
  const sc = useSc();
  /* The ui-scale round's Phase-3 sweep: the class string the marks share
   * rides sc() at its ONE build point (the ternary evaluates inside the
   * template; sc() suffixes the sized seats on the evaluated string).
   * The 2027-01-01 round: the `xl` tier (the detail header's 56dp well)
   * draws at 28dp — the size family's own ladder. */
  const cls = sc(`${xl ? "h-7 w-7" : large ? "h-6 w-6" : "h-glyph w-glyph"} text-brand dark:text-brandNight`);
  switch (kind) {
    /* The key — the single SECRET item (the app's own mark, the desktop's
     * secret-item icon). */
    case "secret":
      return <IcKey className={cls} accessibilityElementsHidden />;
    /* The three strokes — the single PLAIN item (a note/prompt): the
     * desktop's AlignLeft. */
    case "text":
      return <IcAlignLeft className={cls} accessibilityElementsHidden />;
    /* The stacked cards — the classic GROUP (the desktop's Layers). */
    case "group":
      return <IcLayers className={cls} accessibilityElementsHidden />;
    /* The page — the §40 whole-file GROUP (distinct from a folder's
     * tab+body, a group's stacked cards, and a plain item's bare lines). */
    case "document":
      return <IcFileText className={cls} accessibilityElementsHidden />;
    /* The tab + body — the category (the desktop's Folder). */
    case "folder":
      return <IcFolder className={cls} accessibilityElementsHidden />;
  }
}

/** The Bitwarden-style icon tile: the glyph inside a recessed well square
 *  (the desktop's clavis-icon-tile — 32px, radius 8, the well tokens).
 *  §88: an owner-picked emoji icon replaces the glyph — it lives in the
 *  same well, one size up from the line icons so the emoji reads.
 *  §111.3: document groups carry their own glyph (the caller passes
 *  `isDocument` — the classic/group distinction is the row's to know).
 *  §135: a curated lucide name (the desktop's v1.32.0 field) renders
 *  AHEAD of the emoji — the desktop's EntryTile order, one icon language
 *  across both clients: iconName → emoji (§88) → the type glyph; a name
 *  outside the pack falls back through the same chain, so old vaults
 *  with stray names never break.
 *  The brand round (v0.38.0): a `brand:<slug>` pick renders FIRST — the
 *  desktop's own chain order (its §173), one icon language across both
 *  clients: brand → lucide → emoji → the type glyph; an unknown slug
 *  falls through exactly like a stray lucide name. */
export function EntryTile({
  kind,
  isSecret,
  isDocument,
  large,
  xl,
  icon,
  iconName,
}: {
  kind: "item" | "group" | "category";
  isSecret: boolean;
  /** §111.3: a document group shows the document glyph, not the group's. */
  isDocument?: boolean;
  large?: boolean;
  /** The 2027-01-01 round: the detail header's 56dp well — the xl tier of
   *  the family's own size ladder (row tile / large 40 / xl 56), fixed at
   *  every preset like the header avatar's own recorded choice. */
  xl?: boolean;
  /** §88: the entry's emoji icon — "" renders the type glyph. */
  icon?: string;
  /** §135/§brand: the desktop-picked lucide OR `brand:<slug>` name —
   *  unknown values fall through the chain. */
  iconName?: string;
}) {
  const sc = useSc();
  const glyph: GlyphKind =
    kind === "category"
      ? "folder"
      : kind === "group"
        ? isDocument === true
          ? "document"
          : "group"
        : isSecret
          ? "secret"
          : "text";
  /* The validation sets are the ONLY render gates — a stray name never
     renders (the next step in the chain does). The iran: gate comes
     FIRST (the 2027-01-01 round's own chain order — disjoint from
     brand: by prefix, so the two never collide), then the brand gate. */
  const iranSlug = resolveIranIcon(iconName);
  const brandSlug = resolveBrandIcon(iconName);
  const mark = resolveIconGlyph(iconName);
  return (
    <View
      /* §180 ask 2 (the v0.46.3 device report): the tile is a VISIBLE avatar
       * square — the full-strength line border joins the well fill (the
       * fill alone read as "no square around the item" on the device; the
       * well is a whisper tint by design). Every identity form sits inside
       * the same framed tile: brand → lucide → emoji → the type glyph. */
      className={sc(`items-center justify-center rounded-control border border-line bg-well dark:border-line-night dark:bg-well-night ${
        xl ? "h-14 w-14" : large ? "h-10 w-10" : "h-tile w-tile"
      }`)}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {iranSlug !== undefined ? (
        <IranGlyph slug={iranSlug} large={large} xl={xl} />
      ) : brandSlug !== undefined ? (
        <BrandGlyph slug={brandSlug} large={large} xl={xl} />
      ) : mark !== undefined ? (
        <MarkGlyph Mark={mark} large={large} xl={xl} />
      ) : icon !== undefined && icon !== "" ? (
        <Text className={sc(xl ? "text-3xl" : large ? "text-xl" : "text-title")}>{icon}</Text>
      ) : (
        <TypeGlyph kind={glyph} large={large} xl={xl} />
      )}
    </View>
  );
}

/** The pack mark's renderer — the brand stroke pair, both themes, at the
 *  tile's own sizes (the TypeGlyph marks' own class pair). */
function MarkGlyph({ Mark, large, xl }: { Mark: BridgedIcon; large?: boolean; xl?: boolean }) {
  const sc = useSc();
  return (
    <Mark
      className={sc(`${xl ? "h-7 w-7" : large ? "h-6 w-6" : "h-glyph w-glyph"} text-brand dark:text-brandNight`)}
      accessibilityElementsHidden
    />
  );
}

/** The pin mark (the desktop's Pin, brand-blue when active) — rows and
 *  editor headers. §111.3: the brand pair, both themes. */
export function PinGlyph({ active }: { active: boolean }) {
  if (!active) {
    return null;
  }
  return (
    <IcPin
      className="h-3.5 w-3.5 text-brand dark:text-brandNight"
      accessibilityElementsHidden
    />
  );
}

/** The search mark (the desktop's magnifier) — the query field's leading
 *  mark, in the ink-muted voice the drawn lens carried. */
export function SearchGlyph() {
  return (
    <IcSearch
      className="h-4 w-4 text-ink-muted dark:text-ink-muted-night"
      accessibilityElementsHidden
    />
  );
}

/**
 * The material copy mark (§111.4 — "Instead of COPY button show the
 * conventional and familiar android copy icon"): Lucide's Copy — the
 * two-page outline the owner asked for, now the official pack's strokes.
 * The glyph sits in COPY buttons, which live on surface-colored rows (the
 * Library row, the group-detail member row, the sheet's group row).
 * Decorative only: the button's a11y label keeps saying what it does, and
 * the copied state swaps to the IcCheck beat (the desktop's own swap).
 *
 * UX Round 14 A1 (§154): the row-copy seats' glyph steps up to the
 * family's large size (`large` — the TypeGlyph/BrandGlyph 20dp form) —
 * the affordance reads prominent inside its unchanged 44dp box.
 */
export function CopyGlyph({ large }: { large?: boolean }) {
  const sc = useSc();
  return (
    <IcCopy
      /* Redesign "Comfortable" (SPEC §4.2): the copy seats' glyph is the
       * 22dp glyph (h-glyph) — the row Copy's own size. The `large` flag
       * keeps the family's API (the signature pin, uxRound14 A1). */
      className={sc(`${large ? "h-glyph w-glyph" : "h-4 w-4"} text-brand dark:text-brandNight`)}
      accessibilityElementsHidden
    />
  );
}
