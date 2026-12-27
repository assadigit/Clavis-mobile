/**
 * The RN Switch with the design system's colors (§86) — the native control
 * takes hex colors by prop (not by className), so the values come from
 * @clavis/tokens directly (D26's other legal path: the token object, never a
 * literal).
 *
 * §137 M3 (ask 12 — the desktop's UX Round 4 U45 mirror): the ON track is
 * the switch family's OWN color, not the brand blue — the conventional
 * green everywhere, and a LIGHT red for the SECRET variant (the editor's
 * secret row; the desktop's one language across both clients, the values
 * copied verbatim). M4 (the parity matrix's headline alignment, DECISIONS
 * §168): the desktop RETIRED the secret light-red at its UX Round 5 U50
 * (the owner's explicit ask — "every ON toggle is green", the desktop's
 * §158/§159; its §159 record prescribes the phone's mirror: the GREEN-only
 * family). The phone's one secret seat stops passing the variant — the
 * LEVER stays (the prop, the switchSecret token, the knob-vs-secret pairs,
 * the pins: a one-word revert if the owner ever wants the red back — the
 * phone keeps the machinery where the desktop died its token). The
 * off-track stays the neutral controlTrack (bounded by the switch's
 * border, never a gated pair). The knob follows the theme (white in
 * light, the dark ink in dark — the desktop's knob pair).
 */

import { Switch } from "react-native";
import { tokens } from "@clavis/tokens";

export function TokenSwitch({
  value,
  onValueChange,
  dark,
  label,
  variant = "default",
}: {
  value: boolean;
  onValueChange: (next: boolean) => void;
  dark: boolean;
  label: string;
  /** "secret" turns the checked track the light red; the default (and
   *  every Settings switch) speaks the conventional green. */
  variant?: "default" | "secret";
}) {
  const theme = dark ? tokens.dark : tokens.light;
  return (
    <Switch
      accessibilityLabel={label}
      value={value}
      onValueChange={onValueChange}
      /* M3 (D28): the native switch's own box (the RNW approximation
       * renders 40×20) never reaches the 44×44 floor — hitSlop guarantees
       * the touch area around whatever the native control measures
       * (belt-and-suspenders on Android, where the Material switch has
       * its own touch handling; the M3 source pin owns the guarantee —
       * RNW cannot render hitSlop, the census boundary records it). */
      hitSlop={{ top: 12, bottom: 12, left: 2, right: 2 }}
      trackColor={{
        false: theme.controlTrack,
        true: variant === "secret" ? theme.switchSecret : theme.switchOn,
      }}
      /* §137 M3: the knob rides the theme's own value (white / the dark
       * ink) — the desktop's --color-switch-knob pair, verbatim. */
      thumbColor={theme.switchKnob}
      ios_backgroundColor={theme.controlTrack}
    />
  );
}
