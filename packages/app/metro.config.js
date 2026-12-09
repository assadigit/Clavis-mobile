/**
 * Metro config: the Expo default + NativeWind's CSS pipeline (D61).
 * `withNativeWind` wires global.css into the Metro graph so tailwind
 * utilities compile to RN style objects at build time.
 */
const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");

const config = getDefaultConfig(__dirname);

module.exports = withNativeWind(config, { input: "./global.css" });
