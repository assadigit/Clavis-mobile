/**
 * The entry-type glyphs + the Bitwarden-style icon tile (§86, Build Session
 * 10; §111.3, Build Session 20 — the owner's polish pack: "The Groups,
 * single Items etc must have a nice SVG icons (like stroke blue) different
 * icons for GROUP SINGLE ITEM ETC"). The set is the Lucide pack now — the
 * official icon family both ends of Clavis share (the desktop's own
 * AlignLeft / Layers / Folder marks, one drawing everywhere) — in the
 * signature brand blue: #175DDC on light, #65ABFF on dark (the `brandNight`
 * slot; §111.3's pair), one distinct mark per type:
 *
 *   secret   — Key (the app's own mark, the desktop's secret item icon)
 *   text     — AlignLeft (the plain single item, the desktop's mark)
 *   group    — Layers (the classic group, the desktop's mark)
 *   document — FileText (the §40 document group)
 *   folder   — Folder (the category, the desktop's mark)
 *
 * Every mark renders through the Lucide seam (ui/Icon.tsx — the official
 * pack over react-native-svg), identical on every device; §88's
 * owner-picked emoji still overrides the type glyph (EntryTile's `icon`).
 *
 * Decorative only (the rows/tiles are labeled by their neighbors) — hidden
 * from accessibility, exactly like the drawn set before it.
 */

import { View } from "react-native";
import { AppText as Text } from "./AppText";
import {
  AlignLeft,
  ClipboardCopy,
  FileText,
  Folder,
  Key,
  Layers,
  Pin,
  Search,
} from "lucide-react-native";
import { LucideMark, useIconColors } from "./Icon";

export type GlyphKind = "secret" | "text" | "group" | "document" | "folder";

/** The kind → Lucide mark (the desktop's own icon language). */
const MARKS = {
  secret: Key,
  text: AlignLeft,
  group: Layers,
  document: FileText,
  folder: Folder,
} as const;

/**
 * One Lucide type icon of the set. The brand pair — `brand` light,
 * `brandNight` dark — is the whole point: the marks stay the signature
 * blue in both themes.
 */
export function TypeGlyph({ kind, size = 16 }: { kind: GlyphKind; size?: number }) {
  const { brand } = useIconColors();
  const Mark = MARKS[kind];
  return <LucideMark icon={Mark} size={size} color={brand} />;
}

/** The Bitwarden-style icon tile: the glyph inside a recessed well square
 *  (the desktop's clavis-icon-tile — 32px, radius 8, the well tokens).
 *  §88: an owner-picked emoji icon replaces the type glyph — it lives in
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
        <TypeGlyph kind={glyph} size={large ? 20 : 16} />
      )}
    </View>
  );
}

/** The pin mark (the desktop's Pin, brand-blue when active) — rows and
 *  editor headers. Lucide's Pin, the desktop's own mark. */
export function PinGlyph({ active }: { active: boolean }) {
  const { brand } = useIconColors();
  if (!active) {
    return null;
  }
  return <LucideMark icon={Pin} size={14} color={brand} />;
}

/** The search mark (the desktop's Search magnifier). */
export function SearchGlyph() {
  const { muted } = useIconColors();
  return <LucideMark icon={Search} size={16} color={muted} />;
}

/**
 * The copy mark (§111.4 — "the conventional and familiar android copy
 * icon"): Lucide's ClipboardCopy, the same mark the desktop's copy
 * affordances carry (the desktop rows: ClipboardCopy idle, Check copied).
 */
export function CopyGlyph() {
  const { brand } = useIconColors();
  return <LucideMark icon={ClipboardCopy} size={18} color={brand} />;
}
