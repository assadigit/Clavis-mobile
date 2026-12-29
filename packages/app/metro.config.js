/**
 * Metro config: the Expo default + NativeWind's CSS pipeline (D61).
 * `withNativeWind` wires global.css into the Metro graph so tailwind
 * utilities compile to RN style objects at build time.
 *
 * Redesign §2 (docs/redesign/SPEC.md, 2026-12-29): `inlineRem: 16`.
 * NativeWind 4.2.7 defaults inlineRem to 14, which made every rem class
 * 12.5% smaller on the phone than intended (text-base 14 not 16, min-h-11
 * 38.5 not 44). The compiled sheet's rem field also sets the runtime rem
 * (react-native-css-interop styles.js), so one value fixes both.
 */
const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");

const config = getDefaultConfig(__dirname);

module.exports = withNativeWind(config, { input: "./global.css", inlineRem: 16 });
