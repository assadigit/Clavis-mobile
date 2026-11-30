/**
 * The key-loss screen (D21, SPEC §6.2/§5.11) — reached when the wrapped key
 * cannot be retrieved (keystore/keychain invalidated, biometric
 * re-enrollment, vault restored to a new device) or when the key does not
 * open the envelope. NEVER the corruption banner.
 *
 * The encrypted vault stays on disk: the screen says so, and nothing is
 * wiped until the user explicitly acts. This slice wires "Start a new
 * vault" (re-key + starter vault + wipe of the old-key artifacts); "Import
 * a backup" is the second exit and arrives with the import-UI phase — the
 * `keyloss.import` string exists in the table for it, and the button is
 * deliberately NOT rendered dead.
 */

import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { strings } from "../strings";

export function KeyLossScreen({ onStartFresh }: { onStartFresh: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);

  const handleStartFresh = async () => {
    setBusy(true);
    try {
      await onStartFresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-canvas dark:bg-canvas-night">
      <View className="flex-1 items-center justify-center gap-6 px-6">
        <View className="max-w-md gap-2">
          <Text
            accessibilityRole="header"
            className="text-xl font-semibold text-center text-ink dark:text-ink-night"
          >
            {strings.keyloss.title}
          </Text>
          <Text className="text-base text-center text-ink-muted dark:text-ink-muted-night">
            {strings.keyloss.body}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={strings.keyloss.newVault}
          accessibilityState={{ disabled: busy }}
          disabled={busy}
          onPress={handleStartFresh}
          className="min-h-12 min-w-11 items-center justify-center rounded-xl bg-brand px-8 active:opacity-80"
        >
          <Text className="text-base font-medium text-on-brand">
            {strings.keyloss.newVault}
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
