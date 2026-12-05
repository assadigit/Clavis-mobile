/**
 * Type shims for the Lucide deep imports (ui/icons.tsx). The package ships
 * its declarations only at the ROOT barrel (dist/lucide-react-native.d.ts,
 * all 1,600+ icons inline) while ui/icons.tsx imports the fifteen per-icon
 * modules directly (dist/esm/icons/<name>.js) — Metro does not tree-shake a
 * re-export barrel, and the §3.5 cold-start budget refuses all 1,600. Each
 * per-icon module's default export is createLucideIcon's component — a
 * LucideIcon, declared here once, wildcard-shaped: the emoji-data.d.ts
 * precedent (a package whose types sit somewhere other than its runtime
 * entry gets its shape declared at the app's edge, once).
 */
declare module "lucide-react-native/dist/esm/icons/*" {
  import type { LucideIcon } from "lucide-react-native";
  const icon: LucideIcon;
  export default icon;
}
