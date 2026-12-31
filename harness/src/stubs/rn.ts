/**
 * harness/src/stubs/rn.ts — the "react-native" boundary wrapper (dev-only).
 *
 * Re-exports react-native-web with every component WRAPPED so its incoming
 * `className` prop is appended onto the mounted DOM node's class attribute
 * after mount — the app's NativeWind classes then ride the compiled Tailwind
 * stylesheet as plain CSS (dark: variants resolve from the `dark` class the
 * app's own carrier applies; active: variants ride the DOM's :active).
 *
 * Why a wrapper (not a module patch alone): RN-web 0.21 has no className prop
 * support; its prop whitelist (forwardedProps) and its DOM-props builder
 * (createDOMProps) are patchable, but duplicated module instances make that
 * fragile. The ref-based wrapper is instance-proof: whatever module instance a
 * component comes from, the class lands on its DOM node.
 *
 * The paired createDOMProps patch (vite alias) still covers the components
 * that hand className straight to createDOMProps (RN-web's Modal content).
 */
import * as React from "react";
import * as RNW from "react-native-web";

type AnyProps = Record<string, any>;

function classListOf(el: Element): string[] {
  return (el.getAttribute("class") ?? "").split(/\s+/).filter(Boolean);
}

/**
 * wrapClassNames: appends (and prunes) the component's className tokens on
 * its DOM node across renders. The tokens we own are tracked on the node via
 * a dataset key so RN-web's own atomic classes (css-*, r-*) are never touched.
 */
function wrapClassNames<P extends AnyProps>(Component: React.ComponentType<P>, ownKey: string): React.ComponentType<P> {
  const Wrapped = React.forwardRef<unknown, P>(function HarnessClassName(props: P & { className?: unknown }, ref) {
    const localRef = React.useRef<HTMLElement | null>(null);
    const className = typeof (props as AnyProps).className === "string" ? ((props as AnyProps).className as string) : "";

    React.useEffect(() => {
      const node = localRef.current;
      if (node === null || className === "") {
        return;
      }
      const wanted = className.split(/\s+/).filter(Boolean);
      const prevKey = `__harnessOwned${ownKey}`;
      const prev = ((node as unknown as Record<string, unknown>)[prevKey] as string[] | undefined) ?? [];
      const prevSet = new Set(prev);
      const wantedSet = new Set(wanted);
      for (const c of wanted) {
        if (!prevSet.has(c)) {
          node.classList.add(c);
        }
      }
      for (const c of prev) {
        if (!wantedSet.has(c)) {
          node.classList.remove(c);
        }
      }
      (node as unknown as Record<string, unknown>)[prevKey] = wanted;
    });

    const setRef = (r: unknown) => {
      localRef.current = (r as HTMLElement | null) ?? null;
      if (typeof ref === "function") {
        (ref as (v: unknown) => void)(r);
      } else if (ref != null) {
        (ref as { current: unknown }).current = r;
      }
    };

    return React.createElement(Component as React.ComponentType<any>, {
      ...props,
      ref: setRef,
    });
  });
  return Wrapped as unknown as React.ComponentType<P>;
}

/* The components the app renders with className — each wrapped. */
export const View = wrapClassNames(RNW.View, "View");
export const Text = wrapClassNames(RNW.Text, "Text");
export const TextInput = wrapClassNames(RNW.TextInput, "TextInput");
export const Pressable = wrapClassNames(RNW.Pressable, "Pressable");
export const ScrollView = wrapClassNames(RNW.ScrollView, "ScrollView");
export const FlatList = wrapClassNames(RNW.FlatList, "FlatList");
export const Modal = wrapClassNames(RNW.Modal, "Modal");

/* Everything else re-exported verbatim (types, APIs, non-visual pieces). */
export const ActivityIndicator = RNW.ActivityIndicator;
export const Animated = RNW.Animated;
export const Appearance = RNW.Appearance;
export const AppState = RNW.AppState;
export const BackHandler = RNW.BackHandler;
export const Button = RNW.Button;
export const Dimensions = RNW.Dimensions;
export const Easing = RNW.Easing;
/* The ui-scale round's RTL-fidelity upgrade: react-native-web's
 * I18nManager ships NO `isRTL` (only allowRTL/forceRTL/getConstants — its
 * constants say LTR, always), so the app's own direction gates
 * (icons.tsx's withRtlFlip) saw `undefined` and every harness capture
 * rendered the LTR branch — and no fa capture ever mirrored layout. The
 * stub now exposes a LIVE `isRTL` reading the document's direction, which
 * main.tsx sets from the ?locale=fa boot; flex-row/order and the logical
 * inset classes (start-/end-) follow the document dir in the DOM, so the
 * fa captures finally render the phone's RTL posture (the device's own
 * forceRTL seam — approximated here, recorded in the harness README's
 * fidelity notes). */
export const I18nManager = {
  ...RNW.I18nManager,
  get isRTL(): boolean {
    return typeof document !== "undefined" && document.documentElement.dir === "rtl";
  },
};
export const Image = RNW.Image;
export const ImageBackground = RNW.ImageBackground;
export const InteractionManager = RNW.InteractionManager;
export const Keyboard = RNW.Keyboard;
export const KeyboardAvoidingView = RNW.KeyboardAvoidingView;
export const LayoutAnimation = RNW.LayoutAnimation;
export const Linking = RNW.Linking;
export const NativeEventEmitter = RNW.NativeEventEmitter;
export const PanResponder = RNW.PanResponder;
export const PixelRatio = RNW.PixelRatio;
export const Platform = RNW.Platform;
export const Share = RNW.Share;
export const StyleSheet = RNW.StyleSheet;
export const Switch = RNW.Switch;
export const TouchableHighlight = RNW.TouchableHighlight;
export const TouchableOpacity = RNW.TouchableOpacity;
export const TouchableWithoutFeedback = RNW.TouchableWithoutFeedback;
export const UIManager = RNW.UIManager;
export const Vibration = RNW.Vibration;
/* react-native-svg's web build renders through RN-web's createElement. */
export const unstable_createElement = RNW.unstable_createElement;
export const createElement = RNW.createElement;
export const useColorScheme = RNW.useColorScheme;
export const useWindowDimensions = RNW.useWindowDimensions;
export const findNodeHandle = RNW.findNodeHandle;

/* Types the app imports from "react-native". */
export type LayoutChangeEvent = import("react-native-web").LayoutChangeEvent;
export type NativeSyntheticEvent<T> = import("react-native-web").NativeSyntheticEvent<T>;
export type TextInputChangeEventData = Record<string, unknown>;
export type ViewProps = import("react-native-web").ViewProps;
export type TextProps = import("react-native-web").TextProps;
export type TextInputProps = import("react-native-web").TextInputProps;
export type StyleProp<T> = import("react-native-web").StyleProp<T>;
export type ViewStyle = import("react-native-web").ViewStyle;
export type TextStyle = import("react-native-web").TextStyle;
export type FlatListProps<T> = import("react-native-web").FlatListProps<T>;
export type GestureResponderEvent = import("react-native-web").GestureResponderEvent;
export type ColorValue = unknown;
export type AccessibilityRole = string;
export type AccessibilityState = Record<string, unknown> | undefined;
export type FlexStyle = Record<string, unknown>;
