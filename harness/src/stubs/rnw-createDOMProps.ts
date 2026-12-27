/**
 * harness patch: react-native-web's createDOMProps (dev-only).
 *
 * RN-web (0.21) computes its own atomic CSS classes from `style` props but
 * drops an incoming `className` prop — the app's whole styling rides
 * NativeWind classes (className on every component), and on the web the
 * compiled Tailwind stylesheet + the DOM class attribute are the faithful
 * equivalent (dark: variants resolve from the `dark` class the app's own
 * carrier already applies; active: variants ride the DOM's :active).
 *
 * This wrapper adds the incoming className back onto the DOM element's
 * class attribute — one seam, every RN-web component.
 *
 * M3.1 (the a11y census seam): RN-web 0.21 maps `accessibilityHidden` (a
 * prop the app never uses) but NOT the RN props the app's decorative
 * contract rides — `accessibilityElementsHidden` and
 * `importantForAccessibility="no"|"no-hide-descendants"` (both hide the
 * element + descendants from the accessibility tree on the device, which
 * is exactly what aria-hidden="true" does on the web). Without this patch
 * the 83+ decorative seats (icon glyphs, empty-state art, the mask
 * overlay, the tofu probe) reach the harness DOM UN-hidden and the
 * decorative census has nothing to walk. The mapping is semantically
 * faithful, harness-only, never shipped.
 */
import createDOMProps from "react-native-web/dist/modules/createDOMProps/index.js";

export default function createDOMPropsWithClassName(elementType: unknown, props: Record<string, unknown> | null | undefined): Record<string, unknown> {
  const domProps = createDOMProps(elementType as never, props as never) as Record<string, unknown>;
  const cn = (props as Record<string, unknown> | null)?.className;
  if (typeof cn === "string" && cn !== "") {
    const existing = typeof domProps.className === "string" ? domProps.className : "";
    domProps.className = existing !== "" ? `${existing} ${cn}` : cn;
  }
  /* M3.1: the RN decorative props → aria-hidden (see the block comment). */
  const p = props as Record<string, unknown> | null;
  const hidden =
    p?.accessibilityElementsHidden === true ||
    p?.importantForAccessibility === "no" ||
    p?.importantForAccessibility === "no-hide-descendants";
  if (hidden === true && domProps["aria-hidden"] !== true) {
    domProps["aria-hidden"] = true;
  }
  return domProps;
}
