/**
 * The entry-type glyphs + the Bitwarden-style icon tile (§86, Build Session
 * 10 — the desktop DNA pass: the desktop's rows carry EntryTile with
 * EntryTypeIcon — key for secret items, text lines for plain items, stacked
 * layers for groups, a folder for categories; lucide line icons on mobile
 * become drawn Views, the KeyGlyph.tsx precedent, so no icon font or image
 * asset enters the bundle).
 *
 * Decorative only (the rows/tiles are labeled by their neighbors) — hidden
 * from accessibility, exactly like KeyGlyph.
 */

import { View } from "react-native";
import { AppText as Text } from "./AppText";

export type GlyphKind = "secret" | "text" | "group" | "folder";

/** One drawn line icon, brand-colored for the key, muted for the rest. */
export function TypeGlyph({ kind }: { kind: GlyphKind }) {
  switch (kind) {
    /* The key — the app's own mark (mini KeyGlyph): bow + shaft + tooth. */
    case "secret":
      return (
        <View className="relative h-4 w-4" accessibilityElementsHidden>
          <View className="absolute left-0 top-0 h-2.5 w-2.5 rounded-full border-2 border-brand" />
          <View className="absolute left-2.5 top-1 h-0.5 w-3 rounded-full bg-brand" />
          <View className="absolute left-4 top-1 h-1.5 w-0.5 bg-brand" />
        </View>
      );
    /* Text lines — the plain item (a note/prompt): three strokes, the
     * middle one short (the desktop's AlignLeft). */
    case "text":
      return (
        <View className="h-4 w-4 justify-between py-0.5" accessibilityElementsHidden>
          <View className="h-0.5 w-4 rounded-full bg-ink-muted dark:bg-ink-muted-night" />
          <View className="h-0.5 w-4 rounded-full bg-ink-muted dark:bg-ink-muted-night" />
          <View className="h-0.5 w-2.5 rounded-full bg-ink-muted dark:bg-ink-muted-night" />
        </View>
      );
    /* Stacked layers — the group (the desktop's Layers): two offset
     * rounded strokes, the lower one shifted right and down. */
    case "group":
      return (
        <View className="relative h-4 w-4" accessibilityElementsHidden>
          <View className="absolute left-0 top-1 h-0.5 w-3 rounded-full bg-ink-muted dark:bg-ink-muted-night" />
          <View className="absolute left-1 top-3 h-0.5 w-3 rounded-full bg-ink-muted dark:bg-ink-muted-night" />
          <View className="absolute left-3.5 top-2 h-2 w-0.5 rounded-full bg-ink-muted dark:bg-ink-muted-night" />
        </View>
      );
    /* The folder — the category (the desktop's Folder): a tab and a body. */
    case "folder":
      return (
        <View className="relative h-4 w-4" accessibilityElementsHidden>
          <View className="absolute left-0 top-1 h-1.5 w-2 rounded-t-sm border-t-2 border-l-2 border-r-2 border-brand" />
          <View className="absolute left-0 top-2.5 h-1.5 w-4 rounded-sm border-2 border-brand" />
        </View>
      );
  }
}

/** The Bitwarden-style icon tile: the glyph inside a recessed well square
 *  (the desktop's clavis-icon-tile — 32px, radius 8, the well tokens).
 *  §88: an owner-picked emoji icon replaces the drawn glyph — it lives in
 *  the same well, one size up from the line icons so the emoji reads. */
export function EntryTile({
  kind,
  isSecret,
  large,
  icon,
}: {
  kind: "item" | "group" | "category";
  isSecret: boolean;
  large?: boolean;
  /** §88: the entry's emoji icon — "" renders the type glyph. */
  icon?: string;
}) {
  const glyph: GlyphKind =
    kind === "group" ? "group" : kind === "category" ? "folder" : isSecret ? "secret" : "text";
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
 *  editor headers. Drawn: a round head on a needle, tilted like a pushpin. */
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
      <View className="absolute top-0 h-2.5 w-2.5 rounded-full border-2 border-brand" />
      <View className="absolute bottom-0 h-2 w-0.5 rounded-full bg-brand" />
    </View>
  );
}

/** The search mark (the desktop's magnifier) — drawn, not a font glyph:
 *  a lens outline with a rotated handle, so no icon font or emoji is
 *  needed and every device renders it identically. */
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
