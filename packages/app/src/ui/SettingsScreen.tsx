/**
 * Settings (§79) — the opt-in surfaces, reached from the Library header.
 * This slice's one control: "Lock with fingerprint" (default OFF — §79's
 * whole point). Enabling requires enrolled biometrics (the toggle's label
 * is honest: no fingerprint, no toggle); the device-passcode fallback stays
 * available at unlock time. Disabling is always allowed, never prompts.
 *
 * The version footer stamps APP_VERSION (the D52 five-place guard's core
 * copy) — the honest "what am I running" line for device reports.
 */

import { useState } from "react";
import { Pressable, ScrollView, Switch, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as LocalAuthentication from "expo-local-authentication";
import { APP_VERSION } from "@clavis/core";
import { appName, lockNoBiometrics, settingsLock } from "../strings";

export function SettingsScreen({
  biometricLock,
  onToggleBiometricLock,
  onClose,
}: {
  biometricLock: boolean;
  onToggleBiometricLock: (on: boolean) => void;
  onClose: () => void;
}) {
  const [unavailable, setUnavailable] = useState(false);

  const handleValueChange = async (value: boolean) => {
    if (!value) {
      setUnavailable(false);
      onToggleBiometricLock(false);
      return;
    }
    // Enabling: the toggle says fingerprint — require enrolled biometrics,
    // or keep it off and say why (the §74 no-biometrics copy).
    let enrolled = false;
    try {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      enrolled = hasHardware && (await LocalAuthentication.isEnrolledAsync());
    } catch {
      enrolled = false; // a failed probe is the unavailable case
    }
    if (!enrolled) {
      setUnavailable(true);
      return;
    }
    setUnavailable(false);
    onToggleBiometricLock(true);
  };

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

        <ScrollView contentContainerStyle={{ gap: 12 }} className="flex-1">
          <View
            accessibilityRole="group"
            className="rounded-xl border border-line bg-surface p-4 dark:border-line-night dark:bg-surface-night"
          >
            <View className="flex-row items-center justify-between gap-4">
              <Text className="flex-1 text-base font-medium text-ink dark:text-ink-night">
                {settingsLock.lockTitle}
              </Text>
              <Switch
                accessibilityLabel={settingsLock.lockTitle}
                value={biometricLock}
                onValueChange={handleValueChange}
              />
            </View>
            <Text className="mt-2 text-sm text-ink-muted dark:text-ink-muted-night">
              {settingsLock.lockBody}
            </Text>
            {unavailable ? (
              <View accessibilityRole="alert" className="mt-3 gap-1">
                <Text className="text-sm font-medium text-ink dark:text-ink-night">
                  {lockNoBiometrics.title}
                </Text>
                <Text className="text-sm text-ink-muted dark:text-ink-muted-night">
                  {lockNoBiometrics.body}
                </Text>
              </View>
            ) : null}
          </View>
        </ScrollView>

        <Text className="text-center text-xs text-ink-muted dark:text-ink-muted-night">
          {appName} {APP_VERSION}
        </Text>
      </View>
    </SafeAreaView>
  );
}
