/**
 * The per-field SHARE seat (the owner's 2027-01-02 ask: "a share button
 * right next to it" — beside each custom field's copy button on the item
 * page). The compact copy button's twin in shape — the same 48dp ghost
 * square the row copy speaks (UX Round 16 A1: flat, bordered, no shadow) —
 * with the share glyph and NO ✓ beat: the sheet's own appearance is the
 * feedback, and a dismissed sheet is a silent success (ShareRow's rule).
 *
 * The button carries NO share logic of its own — the caller owns the body
 * and the OS handoff; this is the seat and the a11y label only.
 */

import { Pressable } from "react-native";
import { IcShare2 } from "./icons";
import { useSc } from "../core/uiScale";

export function CompactShareButton({
  ariaLabel,
  onPress,
  disabled = false,
}: {
  /** The label (e.g. "Share City value"). */
  ariaLabel: string;
  onPress: () => void;
  /** An unwritten field shares nothing — disabled, never a phantom. */
  disabled?: boolean;
}) {
  const sc = useSc();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={ariaLabel}
      onPress={onPress}
      disabled={disabled}
      className={`min-h-touch min-w-touch items-center justify-center rounded-control border border-line active:opacity-80 dark:border-line-night ${
        disabled ? "opacity-40" : ""
      }`}
    >
      <IcShare2 className={sc("h-glyph w-glyph text-ink-muted dark:text-ink-muted-night")} accessibilityElementsHidden />
    </Pressable>
  );
}
