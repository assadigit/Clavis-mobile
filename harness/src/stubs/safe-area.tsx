import { View } from "react-native-web";

/** harness stub: react-native-safe-area-context (dev-only) — the browser has no
 *  notch; SafeAreaProvider/SafeAreaView render as plain views. */
export function SafeAreaProvider({ children }: { children: React.ReactNode }) {
  return <View>{children}</View>;
}

export function SafeAreaView(props: Record<string, unknown>) {
  const { children, ...rest } = props as { children?: React.ReactNode } & Record<string, unknown>;
  return <View {...(rest as object)}>{children as React.ReactNode}</View>;
}

export function useSafeAreaInsets() {
  return { top: 0, bottom: 0, left: 0, right: 0 };
}

export const initialWindowMetrics = null;
export default { SafeAreaProvider, SafeAreaView, useSafeAreaInsets };
