/**
 * The lock screen (SPEC §6.1 as amended by §79, D18) — shown ONLY when the
 * "Lock with fingerprint" setting is on (default off: the app opens
 * straight in, and this screen does not exist in that mode).
 *
 * The gate probe (expo-local-authentication) decides what renders beside
 * the Unlock button:
 * - "ok": hardware present + biometrics enrolled → the Unlock button. The
 *   tap runs the session's open flow: ONE authenticateAsync prompt (with
 *   the device-passcode fallback) — the vault key itself is a plain
 *   secure-store item (§79); the exotic requireAuthentication keystore
 *   path that crashed the owner's POCO in v0.1.0 is gone.
 * - "unavailable": no biometric hardware, or nothing enrolled → the button
 *   stays (the device-passcode fallback may still pass the gate), the §74
 *   honest message renders, AND a "Turn off the lock" escape is offered —
 *   a user whose device lost its biometrics (unenrolled, hardware failure)
 *   must never be locked out of the Settings that could disable the lock:
 *   that would be a reinstall-and-lose-the-vault dead end.
 *
 * A failed/cancelled prompt keeps the app LOCKED (the session returns the
 * "auth" outcome and the button re-enables) — never key loss, never the
 * corruption banner.
 *
 * Busy lives in App: MIUI-class fingerprint overlays can background the app
 * mid-prompt (mask → unmount), which would drop screen-local state.
 */

import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as LocalAuthentication from "expo-local-authentication";
import { lockNoBiometrics, settingsLock, strings } from "../strings";
import { KeyGlyph } from "./KeyGlyph";

type Gate = "checking" | "ok" | "unavailable";

export function LockScreen({
  busy,
  onUnlock,
  onDisableLock,
}: {
  busy: boolean;
  onUnlock: () => void;
  onDisableLock: () => void;
}) {
  const [gate, setGate] = useState<Gate>("checking");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const enrolled = hasHardware && (await LocalAuthentication.isEnrolledAsync());
      if (!cancelled) {
        setGate(enrolled ? "ok" : "unavailable");
      }
    })().catch(() => {
      // A failed probe is the unavailable case, not a crash loop.
      if (!cancelled) {
        setGate("unavailable");
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <SafeAreaView className="flex-1 bg-canvas dark:bg-canvas-night">
      <View className="flex-1 items-center justify-center gap-6 px-6">
        <KeyGlyph />
        <Text
          accessibilityRole="header"
          className="text-2xl font-semibold text-ink dark:text-ink-night"
        >
          {strings.lock.title}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={strings.lock.unlock}
          accessibilityState={{ disabled: busy }}
          disabled={busy}
          onPress={onUnlock}
          className="min-h-12 min-w-11 items-center justify-center rounded-xl bg-brand px-8 active:opacity-80"
        >
          <Text className="text-base font-medium text-on-brand">{strings.lock.unlock}</Text>
        </Pressable>
        {gate === "unavailable" ? (
          <View className="max-w-sm gap-3">
            <View className="gap-1">
              <Text className="text-center text-base font-medium text-ink dark:text-ink-night">
                {lockNoBiometrics.title}
              </Text>
              <Text className="text-center text-sm text-ink-muted dark:text-ink-muted-night">
                {lockNoBiometrics.body}
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={settingsLock.turnOffLock}
              onPress={onDisableLock}
              className="min-h-11 items-center justify-center rounded-xl border border-line bg-surface px-6 active:opacity-80 dark:border-line-night dark:bg-surface-night"
            >
              <Text className="text-sm font-medium text-ink dark:text-ink-night">
                {settingsLock.turnOffLock}
              </Text>
            </Pressable>
          </View>
        ) : null}
      </View>
    </SafeAreaView>
  );
}
