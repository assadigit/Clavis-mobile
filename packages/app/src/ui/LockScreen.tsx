/**
 * The lock screen (SPEC §6.1, D17/D18/D20) — every cold start opens here.
 *
 * The gate probe (expo-local-authentication) decides what renders:
 * - "ok": hardware present + biometrics enrolled → the Unlock button. The
 *   tap runs the session's unlock flow (authenticateAsync with the
 *   device-passcode fallback, then the requireAuthentication key read — the
 *   D20 gate is the read itself).
 * - "unavailable": no biometric hardware, or nothing enrolled. The app is
 *   honest about it (D17/D20: without the gate the vault cannot be opened —
 *   or even created, since the first-run key wrap is gated too). Rendered
 *   with the §74-candidate strings from src/strings.ts.
 *
 * A failed/cancelled prompt keeps the app LOCKED (the session returns the
 * "auth" outcome and the button re-enables) — never key loss, never the
 * corruption banner.
 */

import { useCallback, useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as LocalAuthentication from "expo-local-authentication";
import { lockNoBiometrics, strings } from "../strings";
import { KeyGlyph } from "./KeyGlyph";

type Gate = "checking" | "ok" | "unavailable";

export function LockScreen({ onUnlock }: { onUnlock: () => Promise<void> }) {
  const [gate, setGate] = useState<Gate>("checking");
  const [busy, setBusy] = useState(false);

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

  const handleUnlock = useCallback(async () => {
    setBusy(true);
    try {
      await onUnlock();
    } finally {
      setBusy(false);
    }
  }, [onUnlock]);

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
        {gate === "ok" ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={strings.lock.unlock}
            accessibilityState={{ disabled: busy }}
            disabled={busy}
            onPress={handleUnlock}
            className="min-h-12 min-w-11 items-center justify-center rounded-xl bg-brand px-8 active:opacity-80"
          >
            <Text className="text-base font-medium text-on-brand">
              {strings.lock.unlock}
            </Text>
          </Pressable>
        ) : gate === "unavailable" ? (
          <View className="max-w-sm gap-1">
            <Text className="text-center text-base font-medium text-ink dark:text-ink-night">
              {lockNoBiometrics.title}
            </Text>
            <Text className="text-center text-sm text-ink-muted dark:text-ink-muted-night">
              {lockNoBiometrics.body}
            </Text>
          </View>
        ) : null}
      </View>
    </SafeAreaView>
  );
}
