/**
 * The app-switcher mask (D18, SPEC §6.1/§6.4): logo, nothing else. Rendered
 * the moment AppState goes to background; the OS switcher snapshot then
 * shows this instead of vault content. Returning to the foreground lands on
 * the LOCKED screen — no grace period.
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
