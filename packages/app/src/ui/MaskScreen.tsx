/**
 * The app-switcher mask (D18, SPEC §6.1/§6.4): logo, nothing else. Rendered
 * the moment AppState goes to background; the OS switcher snapshot then
 * shows this instead of vault content. Returning to the foreground re-runs
 * the boot decision (§79): lock on ⇒ LOCKED, lock off ⇒ the silent reopen
 * (this mask stays up until it finishes), no vault ⇒ the Welcome landing.
 */

import { View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { KeyGlyph } from "./KeyGlyph";

export function MaskScreen() {
  return (
    <SafeAreaView className="flex-1 bg-canvas dark:bg-canvas-night">
      <View className="flex-1 items-center justify-center">
        <KeyGlyph />
      </View>
    </SafeAreaView>
  );
}
