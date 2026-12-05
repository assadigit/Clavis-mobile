/**
 * The key glyph — the app's visual mark, used on the lock screen and the
 * app-switcher mask (D18: "logo, nothing else"), the header summon, and
 * the tab bar's Quick-sheet affordance.
 *
 * Lucide's Key — the same mark the desktop uses for the app's secret
 * items — at the drawn set's 48 dp box, in the brand pair. D54's generated
 * brand assets remain the eventual replacement track; until then this is
 * the professional mark, not a hand-drawn bow-and-shaft.
 *
 * Decorative only: hidden from accessibility (screens label themselves).
 */

import { Key } from "lucide-react-native";
import { LucideMark, useIconColors } from "./Icon";

export function KeyGlyph() {
  const { brand } = useIconColors();
  return <LucideMark icon={Key} size={48} color={brand} />;
}
