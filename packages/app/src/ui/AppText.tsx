/**
 * The app's Text/TextInput wrappers (§88, Build Session 12 — the owner's
 * Farsi ask: "it must also support farsi writing, use and download vazir
 * font for farsi typing. (english numerals, but farsi font)").
 *
 * Vazirmatn (SIL OFL 1.1, assets/fonts + OFL.txt) is the default family
 * for EVERY string the app renders and every field it accepts — Farsi
 * text (names, notes, documents, tags) draws in the Vazir face, and
 * Vazirmatn keeps typed digits exactly as typed (the owner's "english
 * numerals": Latin 0-9 stay Latin 0-9 — the font styles them, it never
 * substitutes).
 *
 * Mechanism: RN has no inheritable default font, and Text.defaultProps is
 * gone in RN 0.88 — so the default rides a wrapper. The wrappers merge
 * {fontFamily: "Vazirmatn"} FIRST and the caller's style after: explicit
 * styles still win (the editor's MONO_STYLE for secrets and keys keeps
 * monospace), and NativeWind's className keeps working unchanged — the
 * className the wrapper passes through resolves inside the inner
 * react-native component, whose interop collects the incoming style prop
 * as inline rules (react-native-css-interop config.js: target "style"
 * ⇔ inlineProp "style"), so class and inline declarations merge, not
 * override.
 *
 * The native weight mapping (font-medium 500 / font-semibold 600 → the
 * Vazirmatn-Medium/SemiBold faces) is declared in app.config.ts's
 * expo-font plugin (an Android font-family XML resource — RN resolves
 * fontFamily + fontWeight against it).
 *
 * §81 discipline: these are pass-through wrappers — no accessibilityRole,
 * no behavior, no layout of their own.
 */

import { Text, TextInput, type TextProps, type TextInputProps } from "react-native";

/** The one family the app registers (app.config.ts expo-font plugin). */
export const APP_FONT_FAMILY = "Vazirmatn";

export function AppText({ style, ...rest }: TextProps) {
  return <Text {...rest} style={[{ fontFamily: APP_FONT_FAMILY }, style]} />;
}

export function AppTextInput({ style, ...rest }: TextInputProps) {
  return <TextInput {...rest} style={[{ fontFamily: APP_FONT_FAMILY }, style]} />;
}
