/**
 * The shared retry button (§5.11's "Try again") — a ≥44 dp target that jumps
 * back to the lock screen (the retry re-runs the full unlock flow).
 */

import { Pressable } from "react-native";
import { AppText as Text } from "./AppText";

export function RetryButton({ label, onRetry }: { label: string; onRetry: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onRetry}
      className="min-h-12 min-w-touch items-center justify-center rounded-xl border border-line bg-brand px-8 active:opacity-80 dark:border-line-night"
    >
      <Text className="text-base font-medium text-onBrand">{label}</Text>
    </Pressable>
  );
}
