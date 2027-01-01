/**
 * The long-press action card (§103.5's Quick-sheet pattern, extracted for
 * §111.5 — long-press row actions in the Library reuse the sheet's exact
 * card): a scrim + a bottom-anchored card with a header (the entry's tile
 * + name) and a stack of full-width actions, the destructive one in the
 * danger voice.
 *
 * The overlay is an absolute View inside its parent — the sheet mounts it
 * inside its panel, the Library inside its tab root. Whoever mounts it
 * owns closing it (the scrim tap, an action's press, or system back —
 * each caller wires its own back channel).
 *
 * §81 discipline: button roles only. Tokens only.
 */

import { Pressable, View } from "react-native";
import { AppText as Text } from "./AppText";
import { EntryTile } from "./TypeGlyph";
import { useSc } from "../core/uiScale";

/** The card's header row: the entry's tile (kind/secret/document/icon) and
 *  its name — what the actions below act on. */
export function ActionCardHeader({
  kind,
  isSecret,
  isDocument,
  icon,
  iconName,
  name,
}: {
  kind: "item" | "group" | "category";
  isSecret: boolean;
  /** §111.3: a document group shows the document glyph. */
  isDocument?: boolean;
  icon: string;
  /** §135: the desktop-picked lucide name ("" = none). */
  iconName?: string;
  name: string;
}) {
  const sc = useSc();
  return (
    <View className={sc("flex-row items-center gap-3 border-b border-divider px-screen py-3 dark:border-divider-night")}>
      <EntryTile kind={kind} isSecret={isSecret} isDocument={isDocument} icon={icon} iconName={iconName} />
      <Text numberOfLines={1} className={sc("flex-1 text-section text-ink dark:text-ink-night")}>
        {name}
      </Text>
    </View>
  );
}

/** One action of the long-press card (delete is destructive-styled).
 *  UX Round 17 (§194 ask 4): the optional `leading` slot — a 24dp glyph
 *  column before the label. The slot renders whenever the prop is PRESENT
 *  (an empty node reserves it), so the rows of one card keep their labels
 *  on one axis whether or not each carries a glyph. */
export function ActionRow({
  label,
  leading,
  destructive = false,
  onPress,
}: {
  label: string;
  /** The leading glyph (the folder card's Edit row carries the pencil);
   *  undefined = the label-only row every card used before. */
  leading?: React.ReactNode;
  destructive?: boolean;
  onPress: () => void;
}) {
  const sc = useSc();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      className={sc("min-h-menu flex-row items-center px-screen active:opacity-80")}
    >
      {leading !== undefined ? (
        <View className="w-6 shrink-0 items-center">{leading}</View>
      ) : null}
      {leading !== undefined ? <View className="w-3" /> : null}
      <Text
        className={sc(destructive
            ? "text-button text-dangerText dark:text-dangerText-night"
            : "text-button text-ink dark:text-ink-night")}
      >
        {label}
      </Text>
    </Pressable>
  );
}

/** The overlay itself: the scrim (tap = close) + the bottom card. */
export function ActionCard({
  closeLabel,
  onClose,
  children,
}: {
  /** The scrim's a11y label (the shared close word). */
  closeLabel: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <View className="absolute inset-0">
      <Pressable
        accessibilityLabel={closeLabel}
        className="absolute inset-0 bg-scrim dark:bg-scrim-night"
        onPress={onClose}
      />
      <View className="absolute bottom-0 left-0 right-0 rounded-t-sheet border border-line bg-surface dark:border-line-night dark:bg-surface-night">
        {children}
      </View>
    </View>
  );
}
