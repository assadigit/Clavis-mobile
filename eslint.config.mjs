// ESLint gate (SPEC §9.3, D42). The custom `clavis/no-literal-strings` rule (D47)
// is added when packages/app exists — it polices app code only. Core code carries
// parity-pinned constants by design (D38), so only the recommended TS rules apply here.
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["**/node_modules/**", "**/dist/**", "**/coverage/**"] },
  ...tseslint.configs.recommended.map((config) => ({
    ...config,
    files: ["packages/*/src/**/*.ts"],
  })),
);
