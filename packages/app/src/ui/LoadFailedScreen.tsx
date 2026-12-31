/**
 * The load-failure retry panel (§5.11) — shown when the envelope file is not
 * a well-formed clavis-mobile-envelope (EnvelopeFormatError: corruption or
 * a foreign file — distinct from key loss, D21) or when the store's load
 * path fails outright (unreadable data; the store's internal recovery —
 * backups, migration, read-only — has already been exhausted by then).
 *
 * "Try again" returns to the lock screen and re-runs the full unlock flow
 * with a fresh auth event (D20): the retry is honest about needing the gate
 * again rather than silently reusing a key.
 */

import { View } from "react-native";
import { AppText as Text } from "./AppText";
import { SafeAreaView } from "react-native-safe-area-context";
import { useStrings } from "../strings";
import { RetryButton } from "./RetryButton";
import { useSc } from "../core/uiScale";

export function LoadFailedScreen({ onRetry }: { onRetry: () => void }) {
  const sc = useSc();
  const t = useStrings();

  return (
    <SafeAreaView className="flex-1 bg-canvas dark:bg-canvas-night">
      <View className="flex-1 items-center justify-center gap-6 px-6">
        <View className="max-w-md gap-2">
          <Text
            accessibilityRole="header"
            className={sc("text-title text-center text-ink dark:text-ink-night")}
          >
            {t.strings.load.failed}
          </Text>
          <Text className={sc("text-body text-center text-ink-muted dark:text-ink-muted-night")}>
            {t.strings.load.failedShort}
          </Text>
        </View>
        <RetryButton label={t.strings.load.retry} onRetry={onRetry} />
      </View>
    </SafeAreaView>
  );
}
