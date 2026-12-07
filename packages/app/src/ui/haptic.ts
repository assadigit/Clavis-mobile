/**
 * The success haptic (D11, X-08 — Roadmap Phase 1's wiring; DECISIONS
 * §103.1): react-native's built-in `Vibration`, a ~35 ms tick, fired on
 * copy success only.
 *
 * Why Vibration and not expo-haptics: the VIBRATE permission has stood
 * in the manifest since the first build (the audit's X-08 finding: "no
 * Vibration/Haptics anywhere in packages/"), and RN's own module needs no
 * new dependency (AGENTS: reuse before creating). The core's promise —
 * a haptic acknowledging a successful copy — is the same sensation a
 * selection-tick provides on the POCO's class of hardware; amplitude
 * APIs are not uniformly available on Android and are not needed for a
 * single success note.
 *
 * One-function seam (D36 source-scan test pins the call site): the sheet
 * imports `hapticSuccess` and calls it exactly once, inside the copy
 * success path. A thrown platform error must never break the copy flow
 * (the haptic is decoration, not data) — the wrapper swallows.
 */

import { Vibration } from "react-native";

/** The success tick's duration (ms) — short enough to read as an
 * acknowledgment, long enough to feel on mid-range hardware. */
const SUCCESS_MS = 35;

/** Fire the copy-success haptic. Never throws. */
export function hapticSuccess(): void {
  try {
    Vibration.vibrate(SUCCESS_MS);
  } catch {
    // A missing/dead vibrator service must not surface in the copy flow.
  }
}
