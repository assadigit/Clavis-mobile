/**
 * harness stub: nativewind (dev-only).
 *
 * The app's icons wrap lucide-react-native through NativeWind's cssInterop,
 * mapping className → size/color props on native. In the browser, className
 * rides the DOM directly (react-native-web + react-native-svg's web build
 * both accept className) and the Tailwind stylesheet carries the same class
 * vocabulary — the identity keeps the component graph intact while the CSS
 * does the styling the stylesheet already knows.
 */
export function cssInterop<P extends object>(component: React.ComponentType<P>): React.ComponentType<P> {
  return component;
}
export default { cssInterop };
