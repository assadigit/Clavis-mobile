/**
 * The key glyph — the app's visual mark, used on the lock screen and the
 * app-switcher mask (D18: "logo, nothing else").
 *
 * Built from plain Views: the generated brand assets (D54, tools/gen-assets
 * from the desktop's build/appicon.svg) land with the build track and will
 * replace this — no image assets exist yet. Decorative only: hidden from
 * accessibility (screens label themselves).
 */

import { View } from "react-native";

export function KeyGlyph() {
  return (
    <View
      className="relative h-12 w-12"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {/* The bow (head) of the key. */}
      <View className="absolute left-0 top-2 h-7 w-7 rounded-full border-4 border-brand" />
      {/* The shaft. */}
      <View className="absolute left-6 top-5 h-1 w-6 rounded-full bg-brand" />
      {/* The two teeth. */}
      <View className="absolute left-8 top-5 h-3 w-1 bg-brand" />
      <View className="absolute left-10 top-5 h-2 w-1 bg-brand" />
    </View>
  );
}
