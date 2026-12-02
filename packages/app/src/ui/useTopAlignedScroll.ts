/**
 * §89 — the top-alignment hook (the v0.11.0 device report: "Align from the
 * top, not center, show items aligned from top default").
 *
 * The report's geometry, measured off the screenshot: with one row live
 * under the Credentials chip, the row card sat centered in the scroll
 * frame — a ~790px void above it, ~890px below, its center within ~30px
 * of the frame's — although the FlatList already carried §88's
 * flexGrow:1 + justifyContent:"flex-start" contentContainerStyle. The
 * v0.10.0 report ("when items are low numbers in a group like 1 or 2, it
 * shows in the center") was the same behavior on the detail shells.
 *
 * Why §88's fix was not enough: a justify can only order children inside
 * a box that EXISTS. On the New Architecture the scroll content node is
 * laid out by Yoga inside a scroll container (overflow:"scroll") whose
 * main axis offers no definite free space — flexGrow on the content node
 * resolves against indefinite space and cannot be relied on to stretch
 * it — and when the container stays content-sized, the platform is free
 * to position it centered in the taller frame (Android's fillViewport
 * is not part of the Fabric view; no class trick reaches this layer).
 * Which of the two readings applies on a given build does not matter:
 * both leave a short content container floating mid-frame.
 *
 * The fix, measured and structural: measure the scroll FRAME (onLayout
 * on the ScrollView/FlatList itself — VirtualizedList forwards it) and
 * hand the content container minHeight = frame height. A min constraint
 * is a hard Yoga size floor, honored in every container, scroll or not:
 * the content container is never smaller than the frame, a frame-height
 * container has no slack to be centered in, and the rows stack from its
 * top. Long content is unaffected — content taller than the frame
 * ignores the floor and scrolls exactly as before.
 *
 * flexGrow:1 and justifyContent:"flex-start" stay in the returned style:
 * where a platform does honor the grow it is the same guarantee
 * expressed declaratively, and the ListEmptyComponent centering (§88's
 * deliberate mid-screen empty states) keeps its grown box. minHeight is
 * the measured belt-and-suspenders that cannot be optimized away.
 *
 * The §89 rule, enforced by topAlign.test.ts (D36 source scan): every
 * VERTICAL ScrollView/FlatList in the app source wires this hook —
 *
 *   const top = useTopAlignedScroll();
 *   <FlatList
 *     onLayout={top.onLayout}
 *     contentContainerStyle={[{ gap: 8, paddingBottom: 16 }, top.contentContainerStyle]}
 *     …
 *   />
 *
 * The two horizontal chip scrollers (§86's height-bounded pill rows) are
 * exempt: their main axis is horizontal and their cross axis is a set
 * height — centering cannot occur there.
 */

import { useCallback, useMemo, useState } from "react";
import type { LayoutChangeEvent, ViewStyle } from "react-native";

/**
 * The §89 measured top-pin for one scroll container. Call once per
 * scroller (a component with two scrollers calls it twice) and wire both
 * returns into the SAME element — onLayout on the scroller itself (the
 * frame's height is what minHeight needs), the style on its content
 * container.
 */
export function useTopAlignedScroll(): {
  onLayout: (event: LayoutChangeEvent) => void;
  contentContainerStyle: ViewStyle;
} {
  const [frameHeight, setFrameHeight] = useState(0);

  // The frame's height, floored against fractional pixel densities.
  // Same-height events are swallowed (setState's bail-out) so a
  // content-only re-measure cannot loop the frame -> style -> frame.
  const onLayout = useCallback((event: LayoutChangeEvent) => {
    const height = Math.floor(event.nativeEvent.layout.height);
    setFrameHeight((previous) => (previous === height ? previous : height));
  }, []);

  const contentContainerStyle = useMemo<ViewStyle>(
    () => ({ flexGrow: 1, minHeight: frameHeight, justifyContent: "flex-start" }),
    [frameHeight],
  );

  return { onLayout, contentContainerStyle };
}
