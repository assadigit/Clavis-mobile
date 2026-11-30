/**
 * The strings seam (SPEC §8.1/§8.2, D47): every user-facing string comes from
 * `@clavis/strings` — components import from here, never from literals.
 *
 * §74 CANDIDATE — `lock.noBiometrics.*`: SPEC §8.2's table has no key for the
 * "no biometrics enrolled" state, but the lock screen must handle it honestly
 * (D17/D20: the gate is mandatory; without enrolled biometrics the
 * secure-store key read cannot be authorized on either platform, so the app
 * cannot unlock and cannot even bootstrap). packages/strings is owned by a
 * parallel task and §8.2 is closed for this slice, so the two sentences live
 * HERE, visibly, with the exact key names they should carry upstream — move
 * them into packages/strings verbatim when that package is next touched.
 * They are the only strings in this app outside @clavis/strings.
 */

import { strings } from "@clavis/strings";

export { strings };

/**
 * The no-biometrics-enrolled lock state (§74 candidate — see module header).
 * Proposed §8.2 keys: `lock.noBiometrics.title` / `lock.noBiometrics.body`.
 */
export const lockNoBiometrics = {
  title: "Unlock needs your fingerprint or face",
  body:
    "Clavis can only open your vault with a biometric check. Add a fingerprint or face in this device’s security settings, then come back and unlock.",
} as const;
