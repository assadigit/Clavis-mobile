/**
 * One Library entry row — extracted from LibraryHome (v0.15.0, §118) so the
 * flat query list and the tree render the SAME row anatomy: the desktop's
 * anatomy (EntryTile, name + meta, pin, the copy glyph — §111.4), long-press
 * opens the action card (§111.5).
 *
 * The tree hooks (§118): `leading` renders the tree's leading cluster (the
 * drag grip + the disclosure chevron) before the tile, `padLeft` indents the
 * row by its tree depth, `highlight` marks a live drop target (the chip
 * selected-state recipe — brand border + brandSoft fill), and `dimmed`
 * dims the row being dragged. Absent everywhere → the flat list row,
 * byte-identical to v0.14.0's rendering.
 *
 * The library-UX round re-voices the pinned mark: the star (IcStar, brand
 * strokes — one star, one concept, both apps), replacing the drawn pin
 * glyph; a favorited entry wears it beside its name everywhere the row
 * renders.
 */

import { useMemo } from "react";
import { Pressable, View } from "react-native";
import type { ReactNode } from "react";
import { AppText as Text } from "./AppText";
import type { LibraryRow } from "../core/libraryModel";
import { CopyGlyph, EntryTile } from "./TypeGlyph";
import { IcCheck, IcStar } from "./icons";
import { useStrings } from "../strings";

export function EntryRow({
  row,
  copied,
  onOpen,
  onCopy,
  onLongPress,
  leading,
  padLeft,
  highlight,
  dimmed,
}: {
  row: LibraryRow;
  copied: boolean;
  onOpen: () => void;
  onCopy: () => void;
  onLongPress: () => void;
  /** §118: the tree's leading cluster (grip + chevron), before the tile. */
  leading?: ReactNode;
  /** §118: the tree depth's indent (dp; 0 = the flat row). */
  padLeft?: number;
  /** §118: a live drag-and-drop target — the chip selected recipe. */
  highlight?: boolean;
  /** §118: the row being dragged. */
  dimmed?: boolean;
}) {
  const t = useStrings();

  // The meta line — desktop row anatomy (entry-list-row.tsx), mobile-voiced:
  // items show their key label + masked hint; groups show member counts or
  // document stats; everyone shows their category when set.
  const meta = useMemo(() => {
    const parts: string[] = [];
    if (row.kind === "group") {
      if (row.isDocument) {
        parts.push(t.strings.doc.stats(row.docChars ?? 0, row.docLines ?? 0));
      } else {
        parts.push(t.library.memberCount(row.memberCount ?? 0));
      }
    } else if (row.key !== "") {
      parts.push(row.key);
    }
    if (row.categoryName !== "") {
      parts.push(row.categoryName);
    }
    return parts.join(" · ");
  }, [row]);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={row.name}
      onPress={onOpen}
      onLongPress={onLongPress}
      className={`min-h-14 flex-row items-center gap-3 rounded-lg border px-3 active:opacity-80 dark:border-line-night dark:bg-surface-night ${
        highlight
          ? "border-brand bg-brandSoft dark:border-brand dark:bg-brandSoft-night"
          : "border-line bg-surface"
      }`}
      /* §120: paddingStart — the row's lead-in indent follows the layout
       * direction (the tree's depth indent, mirrored under RTL). */
      style={padLeft ? { paddingStart: padLeft } : undefined}
    >
      {leading}
      <EntryTile kind={row.kind} isSecret={row.isSecret} isDocument={row.isDocument} icon={row.icon} iconName={row.iconName} />
      <View className="min-w-0 flex-1 gap-1" style={dimmed ? { opacity: 0.6 } : undefined}>
        <View className="flex-row items-center gap-1.5">
          {row.pinned ? (
            <IcStar
              className="h-4 w-4 text-brand dark:text-brandNight"
              accessibilityElementsHidden
            />
          ) : null}
          <Text numberOfLines={1} className="flex-shrink text-base font-medium text-ink dark:text-ink-night">
            {row.name}
          </Text>
          {row.shared ? (
            <View className="rounded-full border border-line px-1.5 py-0.5 dark:border-line-night">
              <Text className="text-xs text-ink-muted dark:text-ink-muted-night">
                {t.strings.shared.tab}
              </Text>
            </View>
          ) : null}
        </View>
        <Text numberOfLines={1} className="text-xs text-ink-muted dark:text-ink-muted-night">
          {meta}
          {/* §59: the row preview honors the per-item visibility level — a
           * full item shows its value (the one envelope exception — state
           * carries it; standing alone when there is no meta line), a
           * partial shows the dots + gated hint even when non-secret,
           * masked keeps today's hint-when-present meta. */}
          {row.kind === "item"
            ? row.visibility === "full"
              ? meta !== ""
                ? ` · ${row.value}`
                : row.value
              : row.valueLast4 !== ""
                ? ` · ••••• ${row.valueLast4}`
                : row.visibility === "partial"
                  ? ` · •••••`
                  : ""
              : ""}
        </Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={copied ? t.strings.copy.label : t.detail.copyAction}
        onPress={onCopy}
        className="min-h-11 min-w-11 items-center justify-center rounded-lg border border-line px-2.5 active:opacity-80 dark:border-line-night"
      >
        {copied ? (
          <IcCheck
            className="h-4 w-4 text-success dark:text-success-night"
            accessibilityElementsHidden
          />
        ) : (
          <CopyGlyph />
        )}
      </Pressable>
    </Pressable>
  );
}
