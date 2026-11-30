// ESLint gate (SPEC §9.3, D42). The custom `clavis/no-literal-strings` rule
// (D47) polices app code only (packages/app/src) — it lands with the tools/
// port; until then the recommended TS rules apply everywhere. Core code
// carries parity-pinned constants by design (D38), so only the recommended
// rules apply there.
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["**/node_modules/**", "**/dist/**", "**/coverage/**"] },
  ...tseslint.configs.recommended.map((config) => ({
    ...config,
    files: ["packages/*/src/**/*.ts", "packages/*/src/**/*.tsx"],
  })),
);
