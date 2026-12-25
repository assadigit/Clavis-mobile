/**
 * The app-switcher mask (D18, SPEC §6.1/§6.4): logo, nothing else. Rendered
 * the moment AppState goes to background; the OS switcher snapshot then
 * shows this instead of vault content.
 *
 * §137 M2 (the keep-my-edit round) splits the render into two shapes:
 * - MaskScreen — the standalone root (boot; a masked phase with NO live
 *   session — the grace drop's deliberate re-lock): the pre-§137 swap
 *   behavior, exactly.
 * - MaskOverlay — the same screen painted OVER the still-mounted tree
 *   (a masked phase with a LIVE session): the quick switch keeps the
 *   editor target, the draft, the open sheet and the tab alive UNDER the
 *   mask; on the return within grace it simply lifts (no re-boot). The
 *   overlay's opaque canvas background also carries the touch-blocking
 *   surface and the OS-snapshot privacy story (the mask paints in the
 *   same JS turn as the background event, ahead of the switcher snapshot
 *   in the common case).
 */

import { StyleSheet, View } from "react-native";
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

/** §137 M2: the mask as an overlay — absolute, full-bleed, opaque. */
export function MaskOverlay() {
  return (
    <View style={styles.overlay} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <MaskScreen />
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 },
});

