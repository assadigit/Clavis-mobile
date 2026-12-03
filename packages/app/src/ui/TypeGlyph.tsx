/**
 * The entry-type glyphs + the Bitwarden-style icon tile (§86, Build Session
 * 10; §111.3, Build Session 20 — the owner's polish pack: "The Groups,
 * single Items etc must have a nice SVG icons (like stroke blue) different
 * icons for GROUP SINGLE ITEM ETC"). The whole set is now a drawn STROKE
 * family in the signature brand blue — #175DDC on light, #65ABFF on dark
 * (the `brandNight` slot; §111.3's pair) — one distinct mark per type:
 *
 *   secret   — the key (the app's own mark, mini KeyGlyph): bow + shaft + tooth
 *   text     — the plain single item: three strokes, the last one short
 *   group    — the classic group: two stacked cards, the lower one offset
 *   document — the §40 document group: a page with a folded corner + lines
 *   folder   — the category: tab + body
 *
 * All drawn Views (the KeyGlyph precedent — no icon font or image asset
 * enters the bundle), every device renders them identically. §88's
 * owner-picked emoji still overrides the drawn glyph (EntryTile's `icon`).
 *
 * Occlusion fills inside overlapping glyphs use the WELL color — TypeGlyph
 * renders only inside EntryTile's recessed square (grep-pinned by the §113
 * wiring scan).
 *
 * §111.4 adds CopyGlyph — the material two-page copy mark (the familiar
 * Android icon) that replaces the COPY text affordances.
 *
 * Decorative only (the rows/tiles are labeled by their neighbors) — hidden
 * from accessibility, exactly like KeyGlyph.
 */

import { View } from "react-native";
import { AppText as Text } from "./AppText";

export type GlyphKind = "secret" | "text" | "group" | "document" | "folder";

/**
 * One drawn stroke icon of the §111.3 set. The brand pair — `brand` light,
 * `brandNight` dark — is the whole point: the marks are the signature
 * blue in both themes (the old set went ink-muted for text/group).
 */
export function TypeGlyph({ kind }: { kind: GlyphKind }) {
  switch (kind) {
    /* The key — the single SECRET item (the app's own mark, mini
     * KeyGlyph): a bow outline, a shaft, one tooth. */
    case "secret":
      return (
        <View className="relative h-4 w-4" accessibilityElementsHidden>
          <View className="absolute left-0 top-0 h-2.5 w-2.5 rounded-full border-2 border-brand dark:border-brandNight" />
          <View className="absolute left-2.5 top-1 h-0.5 w-3 rounded-full bg-brand dark:bg-brandNight" />
          <View className="absolute left-4 top-1 h-1.5 w-0.5 rounded-full bg-brand dark:bg-brandNight" />
        </View>
      );
    /* Text strokes — the single PLAIN item (a note/prompt): three lines,
     * the middle one full, the last short (the desktop's AlignLeft). */
    case "text":
      return (
        <View className="h-4 w-4 justify-between py-0.5" accessibilityElementsHidden>
          <View className="h-0.5 w-4 rounded-full bg-brand dark:bg-brandNight" />
          <View className="h-0.5 w-4 rounded-full bg-brand dark:bg-brandNight" />
          <View className="h-0.5 w-2.5 rounded-full bg-brand dark:bg-brandNight" />
        </View>
      );
    /* Stacked cards — the classic GROUP (the desktop's Layers): two
     * outlined cards, the front one offset down-right; the front card's
     * well fill occludes the back card's covered edge. */
    case "group":
      return (
        <View className="relative h-4 w-4" accessibilityElementsHidden>
          <View className="absolute left-0 top-0 h-2.5 w-3.5 rounded-sm border-2 border-brand dark:border-brandNight" />
          <View className="absolute left-1.5 top-2.5 h-2.5 w-3.5 rounded-sm border-2 border-brand dark:border-brandNight bg-well dark:bg-well-night" />
        </View>
      );
    /* The document — the §40 whole-file GROUP: an outlined page carrying
     * its own text lines (distinct from a folder's tab+body, a group's
     * stacked cards, and a plain item's bare lines). */
    case "document":
      return (
        <View className="relative h-4 w-4" accessibilityElementsHidden>
          <View className="absolute left-0.5 top-0 h-4 w-3 rounded-sm border-2 border-brand dark:border-brandNight" />
          <View className="absolute left-2 top-1.5 h-0.5 w-1.5 rounded-full bg-brand dark:bg-brandNight" />
          <View className="absolute left-2 top-2.5 h-0.5 w-1.5 rounded-full bg-brand dark:bg-brandNight" />
          <View className="absolute left-2 top-3.5 h-0.5 w-1 rounded-full bg-brand dark:bg-brandNight" />
        </View>
      );
    /* The folder — the category (the desktop's Folder): a tab and a body. */
    case "folder":
      return (
        <View className="relative h-4 w-4" accessibilityElementsHidden>
          <View className="absolute left-0 top-1 h-1.5 w-2 rounded-t-sm border-t-2 border-l-2 border-r-2 border-brand dark:border-brandNight" />
          <View className="absolute left-0 top-2.5 h-1.5 w-4 rounded-sm border-2 border-brand dark:border-brandNight" />
        </View>
      );
  }
}

/** The Bitwarden-style icon tile: the glyph inside a recessed well square
 *  (the desktop's clavis-icon-tile — 32px, radius 8, the well tokens).
 *  §88: an owner-picked emoji icon replaces the drawn glyph — it lives in
 *  the same well, one size up from the line icons so the emoji reads.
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
        <TypeGlyph kind={glyph} />
      )}
    </View>
  );
}

/** The pin mark (the desktop's Pin, brand-blue when active) — rows and
 *  editor headers. Drawn: a round head on a needle, tilted like a pushpin.
 *  §111.3: the brand pair, both themes. */
export function PinGlyph({ active }: { active: boolean }) {
  if (!active) {
    return null;
  }
  return (
    <View
      className="relative h-3.5 w-3.5 items-center justify-center"
      style={{ transform: [{ rotate: "45deg" }] }}
      accessibilityElementsHidden
    >
      <View className="absolute top-0 h-2.5 w-2.5 rounded-full border-2 border-brand dark:border-brandNight" />
      <View className="absolute bottom-0 h-2 w-0.5 rounded-full bg-brand dark:bg-brandNight" />
    </View>
  );
}

/** The search mark (the desktop's magnifier) — drawn, not a font glyph:
 * a lens outline with a rotated handle, so no icon font or emoji is
 * needed and every device renders it identically. */
export function SearchGlyph() {
  return (
    <View className="relative h-4 w-4" accessibilityElementsHidden>
      <View className="absolute left-0 top-0 h-3 w-3 rounded-full border-2 border-ink-muted dark:border-ink-muted-night" />
      <View
        className="absolute bottom-0 right-0 h-2 w-0.5 rounded-full bg-ink-muted dark:bg-ink-muted-night"
        style={{ transform: [{ rotate: "45deg" }] }}
      />
    </View>
  );
}

/**
 * The material copy mark (§111.4 — "Instead of COPY button show the
 * conventional and familiar android copy icon"): the two-page outline,
 * the back page peeking up-right of the front one. The front page's
 * surface fill occludes the back page's covered edge — the glyph sits in
 * COPY buttons, which live on surface-colored rows (the Library row, the
 * group-detail member row, the sheet's group row). Decorative only: the
 * button's a11y label keeps saying what it does, and the copied state
 * stays the ✓ text it always was.
 */
export function CopyGlyph() {
  return (
    <View className="relative h-4 w-4" accessibilityElementsHidden>
      {/* the back page — offset up-right, its covered edge hidden by the
       * front page's fill */}
      <View className="absolute left-1.5 top-0 h-3.5 w-3.5 rounded-sm border-2 border-brand dark:border-brandNight" />
      {/* the front page */}
      <View className="absolute left-0 top-1.5 h-3.5 w-3.5 rounded-sm border-2 border-brand dark:border-brandNight bg-surface dark:bg-surface-night" />
    </View>
  );
}
