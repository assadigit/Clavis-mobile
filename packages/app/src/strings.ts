/**
 * The strings seam (SPEC §8.1/§8.2, D47): every user-facing string comes from
 * `@clavis/strings` — components import from here, never from literals.
 *
 * §74 CANDIDATE — `lock.noBiometrics.*`: SPEC §8.2's table has no key for the
 * "no biometrics enrolled" state, but the lock surfaces must handle it
 * honestly. packages/strings is owned by a parallel task and §8.2 is closed
 * for this slice, so the sentences live HERE, visibly, with the exact key
 * names they should carry upstream — move them into packages/strings
 * verbatim when that package is next touched.
 *
 * §79 CANDIDATES — the owner's v0.1.0 device report redefined the first-run
 * and lock UX (landing: "Import from Backup" / "Create new Clavis"; lock
 * opt-in; settings surfaces). §8.2 predates all of it, so the new copy lives
 * here under the same rule, with the upstream keys named for the move:
 * `landing.*`, `settings.lockTitle/lockBody`, `settings.title`,
 * `importFlow.*`. The two landing button labels are the owner's exact words
 * and must never be reworded. These, plus the §74 block, are the only
 * strings in this app outside @clavis/strings.
 */

import { strings } from "@clavis/strings";

export { strings };

/** The app's display name (§8.2 has no key — a proper noun, but kept here
 *  so screens stay literal-free). */
export const appName = "Clavis";

/**
 * The no-biometrics-enrolled lock state (§74 candidate — see module header).
 * Proposed §8.2 keys: `lock.noBiometrics.title` / `lock.noBiometrics.body`.
 */
export const lockNoBiometrics = {
  title: "Unlock needs your fingerprint or face",
  body:
    "Clavis can only open your vault with a biometric check. Add a fingerprint or face in this device’s security settings, then come back and unlock.",
} as const;

/**
 * The first-run landing (§79 candidate). Proposed §8.2 keys:
 * `landing.createNew` / `landing.importBackup` / `landing.importHint`.
 * The two button labels are the owner's exact instruction words.
 */
export const landing = {
  createNew: "Create new Clavis",
  importBackup: "Import from Backup",
  importHint: "From a backup file exported from Clavis on your computer.",
} as const;

/**
 * The settings surfaces (§79 candidate). Proposed §8.2 keys:
 * `settings.title` / `settings.lockTitle` / `settings.lockBody`.
 */
export const settingsLock = {
  title: "Settings",
  back: "Back",
  lockTitle: "Lock with fingerprint",
  lockBody:
    "Ask for your fingerprint (or device passcode) when opening Clavis and when returning to it.",
  turnOffLock: "Turn off the lock",
} as const;

/**
 * The import flow's own failures (§79 candidate) — picking/reading problems.
 * Backup CONTENT errors are NOT here: those are the core's parity constants
 * (§8.1, D38) and surface verbatim from ImportBackupPreview.
 * Proposed §8.2 keys: `importFlow.pickerFailed` / `importFlow.readFailed`.
 */
export const importFlow = {
  pickerFailed: "Could not open the file picker. Try again.",
  readFailed: "Could not read that file. Try again.",
} as const;
