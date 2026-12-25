import { defineConfig } from "vitest/config";

// Core parity suite (SPEC §9.3/§9.4): all tests live beside their sources and
// run in plain Node. packages/core is pure TypeScript with zero React Native
// imports (D36). The app-side suite (§84) runs under the same rule: only
// node-pure modules (persistPort, memPort — no react-native imports) with
// faithful mocks of the native seams (expo-file-system/next's uri-mutating
// moveSync included — the hazard the §84 regression suite pins).
export default defineConfig({
  test: {
    environment: "node",
    include: [
      "packages/core/src/**/*.test.ts",
      "packages/strings/src/**/*.test.ts",
      "packages/app/src/core/*.test.ts",
    ],
    passWithNoTests: true,
  },
});
