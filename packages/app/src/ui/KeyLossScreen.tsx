/**
 * The key-loss screen (D21, SPEC §6.2/§5.11, §79) — reached when the wrapped
 * key cannot be retrieved (keystore/keychain invalidated, vault restored to
 * a new device, or a dead v0.1.0 auth-bound artifact) or when the key does
 * not open the envelope. NEVER the corruption banner.
 *
 * The encrypted vault stays on disk: the screen says so, and nothing is
 * wiped until the user explicitly acts. Both exits are wired (§79): "Import
 * a backup" (pick a desktop clavis-backup .json — validated before anything
 * on disk changes; an invalid pick leaves this screen, and the old vault,
 * exactly as they were) and "Start a new vault" (re-key + starter vault +
 * wipe of the old-key artifacts).
 *
 * Busy and error live in App (the file picker backgrounds the app and
 * unmounts this screen — local state would drop the in-flight result).
 */

import { Pressable, View } from "react-native";
import { AppText as Text } from "./AppText";
import { SafeAreaView } from "react-native-safe-area-context";
import { useStrings } from "../strings";
import { useSc } from "../core/uiScale";

export function KeyLossScreen({
  busy,
  error,
  onStartFresh,
  onImportBackup,
}: {
  busy: boolean;
  error: string | null;
  onStartFresh: () => void;
  onImportBackup: () => void;
}) {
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
            {t.strings.keyloss.title}
          </Text>
          <Text className={sc("text-body text-center text-ink-muted dark:text-ink-muted-night")}>
            {t.strings.keyloss.body}
          </Text>
        </View>
        <View className="w-full max-w-sm gap-3">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.strings.keyloss.import}
            accessibilityState={{ disabled: busy }}
            disabled={busy}
            onPress={onImportBackup}
            className={sc("min-h-cta items-center justify-center rounded-control bg-brand px-8 active:opacity-80")}
          >
            <Text className={sc("text-body font-medium text-onBrand")}>{t.strings.keyloss.import}</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.strings.keyloss.newVault}
            accessibilityState={{ disabled: busy }}
            disabled={busy}
            onPress={onStartFresh}
            className={sc("min-h-toolbar items-center justify-center rounded-control border border-line bg-surface px-8 active:opacity-80 dark:border-line-night dark:bg-surface-night")}
          >
            <Text className={sc("text-body font-medium text-ink dark:text-ink-night")}>
              {t.strings.keyloss.newVault}
            </Text>
          </Pressable>
        </View>
        {error !== null ? (
          <View
            accessibilityRole="alert"
            className={sc("w-full max-w-sm rounded-card border border-line bg-surface p-screen dark:border-line-night dark:bg-surface-night")}
          >
            <Text className={sc("text-detail text-center text-ink dark:text-ink-night")}>{error}</Text>
          </View>
        ) : null}
      </View>
    </SafeAreaView>
  );
}
