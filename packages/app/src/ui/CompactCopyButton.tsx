/**
 * §137 M3 (asks 13/15 — the desktop's UX Round 4 S4/U46+U48 mirror): the
 * compact copy affordance — the ghost IcCopy until pressed, the IcCheck
 * beat for ~1.4 s (the QuickSheet row's own idiom, QuickSheet.tsx's
 * copied-feedback window). One component, three surfaces: the detail card's
 * per-field rows, the detail's heading, and the editor's field rows.
 *
 * The button carries NO copy logic of its own — the caller owns the verb
 * (runCopy / runCopyText) and the verdict; this is the beat + the a11y
 * label only. An empty payload arrives disabled (the owner's
 * ten-postal-codes story: an unwritten field copies nothing, the label
 * stays honest).
 */

import { useEffect, useRef, useState } from "react";
import { Pressable } from "react-native";
import { IcCheck, IcCopy } from "./icons";
import { useSc } from "../core/uiScale";

/** The ✓ beat's window (QuickSheet's COPIED_FEEDBACK_MS, desktop parity). */
const COPIED_BEAT_MS = 1400;

export function CompactCopyButton({
  ariaLabel,
  copiedAriaLabel,
  onPress,
  disabled = false,
}: {
  /** The resting label (e.g. "Copy City value"). */
  ariaLabel: string;
  /** The beat's label (e.g. "Copied City value"). */
  copiedAriaLabel: string;
  onPress: () => void;
  /** §137: an empty payload copies nothing — disabled, never a phantom. */
  disabled?: boolean;
}) {
  const sc = useSc();
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current !== null) {
        clearTimeout(timer.current);
      }
    };
  }, []);

  const press = () => {
    onPress();
    setCopied(true);
    if (timer.current !== null) {
      clearTimeout(timer.current);
    }
    timer.current = setTimeout(() => setCopied(false), COPIED_BEAT_MS);
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={copied ? copiedAriaLabel : ariaLabel}
      onPress={press}
      disabled={disabled}
      /* UX Round 16 A1 (§171): the phone goes shadow-free — the ghost
       * button speaks the flat bordered language the row copy tiles
       * already speak (border-line, no elevation, no fill), and the
       * action-shadow recipe is retired with its module. */
      className={`min-h-touch min-w-touch items-center justify-center rounded-control border border-line active:opacity-80 dark:border-line-night ${
        disabled ? "opacity-40" : ""
      }`}
    >
      {copied ? (
        <IcCheck className={sc("h-glyph w-glyph text-brand dark:text-brandNight")} accessibilityElementsHidden />
      ) : (
        <IcCopy className={sc("h-glyph w-glyph text-ink-muted dark:text-ink-muted-night")} accessibilityElementsHidden />
      )}
    </Pressable>
  );
}
