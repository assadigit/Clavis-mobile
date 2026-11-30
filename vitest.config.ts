import { defineConfig } from "vitest/config";

// Core parity suite (SPEC §9.3/§9.4): all tests live beside their sources in
// packages/core/src/** and run in plain Node — packages/core is pure TypeScript
// with zero React Native imports (D36).
export default defineConfig({
  test: {
    environment: "node",
    include: ["packages/core/src/**/*.test.ts"],
    passWithNoTests: true,
  },
});
