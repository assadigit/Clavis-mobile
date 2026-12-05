/**
 * The key glyph — the app's visual mark, used on the lock screen and the
 * app-switcher mask (D18: "logo, nothing else"), the Library header's
 * summon (§103.8) and the tab bar's (§99/§112).
 *
 * Lucide's Key now — the official pack's strokes at the SAME 48dp
 * footprint the drawn interim held (the tab bar's scale-75 carrier is
 * untouched), §111.3's brand pair in both themes (the drawn mark was
 * light-brand-only — barely a 2:1 whisper on the dark mask; the pair
 * fixes it). The drawn-Views interim is retired per the owner's verdict
 * ("poorly designed hand-made svg icons"); the generated brand assets
 * (D54, tools/gen-assets from the desktop's build/appicon.svg) still
 * replace this when that track lands. Decorative only: hidden from
 * accessibility (screens label themselves).
 */

import { IcKey } from "./icons";

export function KeyGlyph() {
  return (
    <IcKey
      className="h-12 w-12 text-brand dark:text-brandNight"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    />
  );
}
