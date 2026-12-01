/**
 * Settings — reached from the Library header. Phase 1 (§80) has NO controls
 * here: the fingerprint lock that shipped in v0.2.0 is removed entirely (the
 * owner's device report — the prompt crashed; security options return in a
 * later phase, designed against a working MVP). What remains is the D52
 * five-place guard's "what am I running" line — the honest version stamp for
 * device reports.
 */

import { Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { APP_VERSION } from "@clavis/core";
import { appName, settingsLock } from "../strings";

export function SettingsScreen({ onClose }: { onClose: () => void }) {
  return (
    <SafeAreaView className="flex-1 bg-canvas dark:bg-canvas-night">
      <View className="flex-1 gap-4 px-4 py-4">
        <View className="flex-row items-center justify-between">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={settingsLock.back}
            onPress={onClose}
            className="min-h-11 items-center justify-center rounded-xl px-3 active:opacity-80"
          >
            <Text className="text-base font-medium text-brand">{settingsLock.back}</Text>
          </Pressable>
          <Text
            accessibilityRole="header"
            className="text-xl font-semibold text-ink dark:text-ink-night"
          >
            {settingsLock.title}
          </Text>
          {/* Balance the Back button so the header title stays centered. */}
          <View className="min-h-11 px-3" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <Text className="text-base font-medium text-transparent">{settingsLock.back}</Text>
          </View>
        </View>

        {/* §80: no controls in Phase 1 — the version stamp is the content. */}
        <View className="flex-1 items-center justify-center gap-1">
          <Text className="text-sm text-ink-muted dark:text-ink-muted-night">
            {appName} {APP_VERSION}
          </Text>
        </View>
      </View>
    </SafeAreaView>
  );
}
