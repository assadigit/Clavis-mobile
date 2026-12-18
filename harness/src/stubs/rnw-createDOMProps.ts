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
 */
import createDOMProps from "react-native-web/dist/modules/createDOMProps/index.js";

export default function createDOMPropsWithClassName(elementType: unknown, props: Record<string, unknown> | null | undefined): Record<string, unknown> {
  const domProps = createDOMProps(elementType as never, props as never) as Record<string, unknown>;
  const cn = (props as Record<string, unknown> | null)?.className;
  if (typeof cn === "string" && cn !== "") {
    const existing = typeof domProps.className === "string" ? domProps.className : "";
    domProps.className = existing !== "" ? `${existing} ${cn}` : cn;
  }
  return domProps;
}
