/**
 * harness/vite.config.mjs — the capture vehicle's bundler (dev-only).
 *
 * Renders the REAL packages/app components in a browser:
 *  - `react-native` → `react-native-web` (absolute — the only feasible vehicle
 *    in a sandbox with no KVM/no Android SDK; the same vehicle captures the
 *    BEFORE and the AFTER, so comparisons ride its own baseline, never the
 *    desktop concept board);
 *  - `react-native-svg` resolves through `.web.js` first (the package's own
 *    web build) so the Lucide strokes render;
 *  - `nativewind` stubs to an identity cssInterop (the browser applies
 *    className through the DOM directly — the Tailwind stylesheet rides the
 *    same class vocabulary);
 *  - the workspace packages resolve to their SOURCES (the real core, the real
 *    strings, the real tokens);
 *  - the expo seams the components transitively touch are stubbed — the
 *    harness never touches a real vault or a real secret.
 */
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [react()],
  resolve: {
    extensions: [
      ".web.tsx",
      ".web.ts",
      ".web.jsx",
      ".web.js",
      ".mjs",
      ".tsx",
      ".ts",
      ".jsx",
      ".js",
      ".css",
      ".json",
    ],
    alias: [
      { find: "react-native-safe-area-context", replacement: path.resolve(here, "src/stubs/safe-area.tsx") },
      // The svg web build's asset lookup rides a stub (no native registry).
      { find: "@react-native/assets-registry/registry", replacement: path.resolve(here, "src/stubs/assets-registry.ts") },
      // react-native-svg's WEB entry explicitly (dep pre-bundling resolves
      // through the package's main field otherwise, which pulls native
      // codegen) — the deep Lucide imports all route through the package
      // name, so one alias carries them.
      { find: /^react-native-svg$/, replacement: path.resolve(here, "node_modules/react-native-svg/lib/commonjs/ReactNativeSVG.web.js") },
      // `react-native` routes through the harness's own boundary wrapper
      // (className → DOM classes via refs; see src/stubs/rn.ts).
      { find: /^react-native$/, replacement: path.resolve(here, "src/stubs/rn.ts") },
      // RN-web's createDOMProps, patched to also pass the incoming className
      // prop onto the DOM (the app's NativeWind classes become real Tailwind
      // classes on the DOM nodes). The regex matches RN-web's internal
      // relative specifiers (./ or ../../) only.
      { find: /^(?:\.{1,2}\/)+modules\/createDOMProps$/, replacement: path.resolve(here, "src/stubs/rnw-createDOMProps.ts") },
      // ...and the forwardedProps whitelist gains className (paired with the
      // createDOMProps patch above).
      { find: /^(?:\.{1,2}\/)+modules\/forwardedProps$/, replacement: path.resolve(here, "src/stubs/rnw-forwardedProps.ts") },
      // The app's TSX compiles through jsxImportSource "nativewind" (its
      // tsconfig) — on the web the plain React JSX runtime is the faithful
      // equivalent (className rides the DOM; the Tailwind stylesheet styles
      // it), so the two nativewind jsx entry points redirect to React's.
      { find: /^nativewind\/jsx-dev-runtime$/, replacement: "react/jsx-dev-runtime" },
      { find: /^nativewind\/jsx-runtime$/, replacement: "react/jsx-runtime" },
      { find: /^nativewind$/, replacement: path.resolve(here, "src/stubs/nativewind.ts") },
      { find: "expo-secure-store", replacement: path.resolve(here, "src/stubs/expo-secure-store.ts") },
      { find: "expo-status-bar", replacement: path.resolve(here, "src/stubs/expo-status-bar.tsx") },
      { find: "expo-crypto", replacement: path.resolve(here, "src/stubs/expo-crypto.ts") },
      { find: /^expo$/, replacement: path.resolve(here, "src/stubs/expo.ts") },
      // M2: the doc-editor's graph deep-imports the sanitizer module
      // directly — the SPECIFIC alias must precede the bare package one
      // (vite matches string aliases in order, and the bare @clavis/core
      // alias would otherwise prefix-map the deep path onto index.ts).
      { find: "@clavis/core/src/store/richtext-sanitize", replacement: path.resolve(here, "../packages/core/src/store/richtext-sanitize.ts") },
      { find: "@clavis/core", replacement: path.resolve(here, "../packages/core/src/index.ts") },
      { find: "@clavis/strings", replacement: path.resolve(here, "../packages/strings/src/index.ts") },
      { find: "@clavis/tokens", replacement: path.resolve(here, "../packages/tokens/src/index.ts") },
      { find: "@clavis/clipboard-html", replacement: path.resolve(here, "src/stubs/clipboard-html.ts") },
      { find: /^expo-file-system$/, replacement: path.resolve(here, "src/stubs/expo-file-system.ts") },
      // FilesImportSheet imports the LEGACY specifier (the settings stage's
      // graph reaches it) — the same stub answers (readAsStringAsync +
      // EncodingType; the harness never opens the picker flow itself).
      { find: /^expo-file-system\/legacy$/, replacement: path.resolve(here, "src/stubs/expo-file-system.ts") },
      { find: /^expo-document-picker$/, replacement: path.resolve(here, "src/stubs/expo-document-picker.ts") },
      { find: /^expo-sharing$/, replacement: path.resolve(here, "src/stubs/expo-sharing.ts") },
      // UX Round 6 (the capture-vehicle repair): the app files live OUTSIDE
      // this root (../packages/app), so node_modules resolution walks the
      // IMPORTER's chain — packages/app's own — where lucide-react-native,
      // @noble/* and unicode-emoji-json are NOT installed. A bare-name
      // alias can't carry a subpath; the capture-group regex maps the whole
      // deep-import family into the harness's own node_modules (the deps
      // the harness package.json now lists).
      { find: /^lucide-react-native\/dist\/esm\/icons\/(.*)$/, replacement: path.resolve(here, "node_modules/lucide-react-native/dist/esm/icons/$1") },
      { find: /^lucide-react-native$/, replacement: path.resolve(here, "node_modules/lucide-react-native/dist/esm/lucide-react-native.js") },
      { find: /^@noble\/ciphers\/(.*)$/, replacement: path.resolve(here, "node_modules/@noble/ciphers/$1") },
      { find: /^@noble\/hashes\/(.*)$/, replacement: path.resolve(here, "node_modules/@noble/hashes/$1") },
      { find: /^unicode-emoji-json\/(.*)$/, replacement: path.resolve(here, "node_modules/unicode-emoji-json/$1") },
    ],
  },
  build: { target: "es2022" },
  // RN-web is excluded from dep pre-bundling so its internal import of
  // createDOMProps goes through the dev resolver, where the patch alias
  // above applies (regex aliases do not apply inside esbuild's optimizer).
  // RN-web's dist is ESM, so serving it as source is safe; its own CJS
  // dependencies are force-included so they get proper interop.
  optimizeDeps: {
    exclude: ["react-native-web"],
    // The dep optimizer (esbuild) must ALSO prefer the .web.js variants inside
    // react-native-svg (its extensionless internal imports), or the native
    // fabric/codegen files load and crash in the browser.
    esbuildOptions: {
      resolveExtensions: [
        ".web.mjs",
        ".web.js",
        ".web.jsx",
        ".mjs",
        ".js",
        ".jsx",
        ".ts",
        ".tsx",
        ".json",
      ],
    },
    include: [
      "@react-native/normalize-colors",
      "inline-style-prefixer/lib/createPrefixer",
      "inline-style-prefixer/lib/plugins/crossFade",
      "inline-style-prefixer/lib/plugins/imageSet",
      "inline-style-prefixer/lib/plugins/logical",
      "inline-style-prefixer/lib/plugins/position",
      "inline-style-prefixer/lib/plugins/sizing",
      "inline-style-prefixer/lib/plugins/transition",
      "fbjs/lib/invariant",
      "fbjs/lib/warning",
      "memoize-one",
      "postcss-value-parser",
      "nullthrows",
      "styleq",
      "styleq/transform-localize-style",
      "@babel/runtime/helpers/createForOfIteratorHelperLoose",
      "@babel/runtime/helpers/extends",
      "@babel/runtime/helpers/objectSpread2",
      "@babel/runtime/helpers/objectWithoutPropertiesLoose",
      "@babel/runtime/helpers/interopRequireDefault",
      "@babel/runtime/helpers/interopRequireWildcard",
    ],
  },
  server: { fs: { allow: [here, path.resolve(here, "..")] } },
});
