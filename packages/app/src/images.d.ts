/**
 * CLAVIS — the image-asset module shape (§88's logo import). Metro resolves
 * image imports natively; this pins the TS side (expo-env.d.ts is excluded
 * from the package tsconfig, so the app declares what it itself consumes).
 */
declare module "*.png" {
  import type { ImageSourcePropType } from "react-native";
  const value: ImageSourcePropType;
  export default value;
}
