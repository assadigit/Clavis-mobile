/**
 * The shared retry button (§5.11's "Try again") — a ≥44 dp target that jumps
 * back to the lock screen (the retry re-runs the full unlock flow).
 */

import { Pressable } from "react-native";
import { AppText as Text } from "./AppText";
import { useSc } from "../core/uiScale";

export function RetryButton({ label, onRetry }: { label: string; onRetry: () => void }) {
  const sc = useSc();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onRetry}
      className={sc("min-h-cta min-w-touch items-center justify-center rounded-control bg-brand px-8 active:opacity-80")}
    >
      <Text className={sc("text-button text-onBrand")}>{label}</Text>
    </Pressable>
  );
}
