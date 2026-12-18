/**
 * harness patch: react-native-web's forwardedProps (dev-only).
 *
 * RN-web whitelists the props it forwards to the DOM; `className` is not on
 * the list (styleProps carries only `style`). The app's styling rides
 * NativeWind className on every component, so the harness adds className to
 * the forwarded set — paired with the createDOMProps patch that writes it
 * onto the DOM element's class attribute (the Tailwind stylesheet then
 * styles the real classes).
 */
import * as real from "react-native-web/dist/modules/forwardedProps/index.js";

export const defaultProps = real.defaultProps;
export const accessibilityProps = real.accessibilityProps;
export const clickProps = real.clickProps;
export const focusProps = real.focusProps;
export const keyboardProps = real.keyboardProps;
export const mouseProps = real.mouseProps;
export const touchProps = real.touchProps;
export const styleProps = { ...real.styleProps, className: true };
(globalThis as Record<string, unknown>).__clavisHarnessFwdPatched = true;