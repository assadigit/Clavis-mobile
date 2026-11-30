/**
 * Babel config: babel-preset-expo (the Expo toolchain) + NativeWind v4
 * (D61). `jsxImportSource: "nativewind"` makes the JSX transform emit
 * nativewind's `cssInterop`-aware createElement, which is what turns
 * className strings into RN styles.
 */
module.exports = function (api) {
  api.cache(true);
  return {
    presets: [
      ["babel-preset-expo", { jsxImportSource: "nativewind" }],
      "nativewind/babel",
    ],
  };
};
