/**
 * The RN Switch with the design system's colors (§86) — the native control
 * takes hex colors by prop (not by className), so the values come from
 * @clavis/tokens directly (D26's other legal path: the token object, never a
 * literal). Track off = the control-track token, track on = the brand; the
 * thumb stays the platform white.
 */

import { Switch } from "react-native";
import { tokens } from "@clavis/tokens";

export function TokenSwitch({
  value,
  onValueChange,
  dark,
  label,
}: {
  value: boolean;
  onValueChange: (next: boolean) => void;
  dark: boolean;
  label: string;
}) {
  const theme = dark ? tokens.dark : tokens.light;
  return (
    <Switch
      accessibilityLabel={label}
      value={value}
      onValueChange={onValueChange}
      trackColor={{ false: theme.controlTrack, true: theme.colorPrimary }}
      /* The thumb stays the light theme's on-primary white in both themes
       * (the BW toggle's white knob) — the dark theme's on-primary is a
       * dark text color, wrong for a knob. */
      thumbColor={tokens.light.textOnPrimary}
      ios_backgroundColor={theme.controlTrack}
    />
  );
}
