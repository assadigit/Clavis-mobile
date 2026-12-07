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

import { View } from "react-native";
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
} from "./icons";

export type GlyphKind = "secret" | "text" | "group" | "document" | "folder";

/**
 * One entry-type mark of the Lucide set — §111.3's brand pair as the
 * stroke color, one name per kind. `large` rides the EntryTile's own well
 * bump (the desktop's sm/md split: 16 in the 32px well, 20 in the 40px).
 */
export function TypeGlyph({ kind, large }: { kind: GlyphKind; large?: boolean }) {
  const cls = `${large ? "h-5 w-5" : "h-4 w-4"} text-brand dark:text-brandNight`;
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
 *  `isDocument` — the classic/group distinction is the row's to know). */
export function EntryTile({
  kind,
  isSecret,
  isDocument,
  large,
  icon,
}: {
  kind: "item" | "group" | "category";
  isSecret: boolean;
  /** §111.3: a document group shows the document glyph, not the group's. */
  isDocument?: boolean;
  large?: boolean;
  /** §88: the entry's emoji icon — "" renders the type glyph. */
  icon?: string;
}) {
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
  return (
    <View
      className={`items-center justify-center rounded-lg bg-well dark:bg-well-night ${
        large ? "h-10 w-10" : "h-8 w-8"
      }`}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {icon !== undefined && icon !== "" ? (
        <Text className={large ? "text-xl" : "text-base"}>{icon}</Text>
      ) : (
        <TypeGlyph kind={glyph} large={large} />
      )}
    </View>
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
 */
export function CopyGlyph() {
  return (
    <IcCopy
      className="h-4 w-4 text-brand dark:text-brandNight"
      accessibilityElementsHidden
    />
  );
}
