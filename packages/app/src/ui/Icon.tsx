/**
 * The Lucide seam — the official icon pack both ends of Clavis share
 * (the desktop's lucide-react ^0.525, this app's lucide-react-native
 * ^0.525: one 24×24 stroke family, one mark language, drawn identically
 * on every device).
 *
 * The set this replaces was hand-drawn — Views stacked into a "key" or a
 * "folder", and text glyphs (✓ › ‹ × ≡) standing in for icons. The pack
 * keeps the language the drawn set established (the same marks, the same
 * brand pair — #175DDC on light, #65ABFF on dark, §111.3's slots) and
 * upgrades the drawing to the professional set.
 *
 * Colors come from @clavis/tokens (D26's one legal path — never a
 * literal), resolved through NativeWind's useColorScheme — the same
 * observable the `dark:` variants resolve against, so an icon and its
 * text neighbor can never disagree, and no `dark` prop has to travel.
 * Sizes are dp (RN's unit), matching the drawn set's boxes (16 dp line
 * glyphs, the pin's 14, the key mark's 48).
 *
 * Decorative only, the drawn set's rule: every mark is hidden from
 * accessibility — the row, button, or neighbor text carries the label.
 */

import type { ComponentType } from "react";
import { View } from "react-native";
import { useColorScheme } from "nativewind";
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  GripVertical,
  Plus,
  X,
} from "lucide-react-native";
import { tokens } from "@clavis/tokens";

/** What a Lucide icon component accepts (the props this seam passes). */
type LucideComponent = ComponentType<{
  size?: number;
  color?: string;
}>;

/** The tones an icon can take (token-named, never a literal). */
export type IconTone = "brand" | "onBrand" | "muted" | "success";

/** The tone → token color pair, resolved against the live scheme. */
export function useIconColors(): Record<IconTone, string> {
  const { colorScheme } = useColorScheme();
  const theme = colorScheme === "dark" ? tokens.dark : tokens.light;
  return {
    brand: theme.colorPrimary,
    onBrand: theme.textOnPrimary,
    muted: theme.textMuted,
    success: theme.colorSuccessText,
  };
}

/** One Lucide mark, hidden from accessibility (the label lives beside). */
export function LucideMark({
  icon: Icon,
  size,
  color,
}: {
  icon: LucideComponent;
  size: number;
  color: string;
}) {
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Icon size={size} color={color} />
    </View>
  );
}

interface MarkProps {
  size?: number;
  tone?: IconTone;
}

/** The copied-state check (the ✓ the rows and the sheet swapped in). */
export function CheckIcon({ size = 16, tone = "success" }: MarkProps) {
  const colors = useIconColors();
  return <LucideMark icon={Check} size={size} color={colors[tone]} />;
}

/** The drill / row-trailing chevron (the old "›"). */
export function ChevronRightIcon({ size = 18, tone = "muted" }: MarkProps) {
  const colors = useIconColors();
  return <LucideMark icon={ChevronRight} size={size} color={colors[tone]} />;
}

/** The back chevron (the old "‹" — brand on the detail headers). */
export function ChevronLeftIcon({ size = 20, tone = "brand" }: MarkProps) {
  const colors = useIconColors();
  return <LucideMark icon={ChevronLeft} size={size} color={colors[tone]} />;
}

/** The tree's expanded disclosure chevron (the old "▾"). */
export function ChevronDownIcon({ size = 18, tone = "muted" }: MarkProps) {
  const colors = useIconColors();
  return <LucideMark icon={ChevronDown} size={size} color={colors[tone]} />;
}

/** The close / dismiss mark (the old "×"). */
export function CloseIcon({ size = 18, tone = "muted" }: MarkProps) {
  const colors = useIconColors();
  return <LucideMark icon={X} size={size} color={colors[tone]} />;
}

/** The drag grip (the old "≡" — the desktop's GripVertical). */
export function GripIcon({ size = 20, tone = "muted" }: MarkProps) {
  const colors = useIconColors();
  return <LucideMark icon={GripVertical} size={size} color={colors[tone]} />;
}

/** The create mark (the old "+" buttons and "+ Add field"). */
export function PlusIcon({ size = 16, tone = "brand" }: MarkProps) {
  const colors = useIconColors();
  return <LucideMark icon={Plus} size={size} color={colors[tone]} />;
}
