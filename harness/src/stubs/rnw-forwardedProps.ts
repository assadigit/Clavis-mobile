/**
 * harness patch: react-native-web's forwardedProps (dev-only).
 *
 * RN-web whitelists the props it forwards to the DOM; `className` is not on
 * the list (styleProps carries only `style`). The app's styling rides
 * NativeWind className on every component, so the harness adds className to
 * the forwarded set — paired with the createDOMProps patch that writes it
 * onto the DOM element's class attribute (the Tailwind stylesheet then
 * styles the real classes).
 *
 * M3.1 (the a11y census seam): the RN decorative props
 * `accessibilityElementsHidden` + `importantForAccessibility` are also not
 * on RN-web's whitelist (RN-web 0.21 maps only `accessibilityHidden`,
 * which the app never uses) — View PICKS the whitelisted props only, so
 * they never reach createDOMProps and the app's decorative contract (the
 * icon glyphs, the empty-state art, the mask overlay) lands UN-hidden on
 * the DOM. Adding them here lets them through; the paired createDOMProps
 * patch maps them onto aria-hidden="true" (the web's exact equivalent —
 * hidden from the accessibility tree, self + descendants).
 */
import * as real from "react-native-web/dist/modules/forwardedProps/index.js";

export const defaultProps = real.defaultProps;
export const accessibilityProps = {
  ...real.accessibilityProps,
  accessibilityElementsHidden: true,
  importantForAccessibility: true,
};
export const clickProps = real.clickProps;
export const focusProps = real.focusProps;
export const keyboardProps = real.keyboardProps;
export const mouseProps = real.mouseProps;
export const touchProps = real.touchProps;
export const styleProps = { ...real.styleProps, className: true };
(globalThis as Record<string, unknown>).__clavisHarnessFwdPatched = true;