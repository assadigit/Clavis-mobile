/**
 * The Expo config — the CNG source of truth (SPEC §10.2, D51).
 *
 * `android/` and `ios/` are NEVER committed: `expo prebuild` regenerates them
 * from this file + the plugins below. Hand-edits to native projects are
 * forbidden (they are silently regenerated away).
 *
 * Follows SPEC §10.2's config with the Build-Session-2/4/5 amendments:
 * - version `0.7.0` + versionCode/buildNumber `7` (D52 five-place guard:
 *   root package.json, packages/core/src/version.ts APP_VERSION, this file,
 *   the git tag — the guard is tools/check-version.mjs);
 * - expo-build-properties carries the D60 OS floors: Android 13 (API 33,
 *   the owner's POCO M2012K11AG is the floor device) and iOS 17.0
 *   (nominal — no iOS device in the fleet, §63);
 * - the local withAndroidSigning plugin injects the §73 release signing
 *   config from the repo-root `keys/keystore.properties` (§192: restored from the repo's GitHub Actions secrets by the release workflow — keys/ is untracked).
 *
 * §80 (owner instruction on the v0.2.0 device report): Phase 1 has NO
 * biometric surface — expo-local-authentication is UNINSTALLED, the
 * USE_BIOMETRIC permission is not requested (and is hard-blocked in the
 * production manifest alongside the strays, so no library manifest can
 * merge it back), and the Face ID usage string is gone. The app requests
 * NO permission of its own in Phase 1; the security options return in a
 * later phase, designed against a working MVP.
 *
 * `expo-document-picker` (§79's landing "Import from Backup") stays: SAF on
 * Android needs no storage permission.
 *
 * §88 (the Farsi ask): expo-font embeds Vazirmatn natively (an Android
 * font-family XML resource mapping the app's three weights — 400/500/600 —
 * onto the Regular/Medium/SemiBold faces), so the family is available from
 * process start with no async load and no flash. assets/fonts/OFL.txt is
 * the license.
 */

import type { ExpoConfig } from "expo/config";

/**
 * D9's strongest form (§10.2): production Android builds ship WITHOUT the
 * INTERNET permission. `android.permissions` only ever ADDS entries (Expo's
 * manifest merge), and react-native's own manifest merges INTERNET in for
 * every app — so the exclusion mechanism is `android.blockedPermissions`
 * (`<uses-permission tools:node="remove">`), applied ONLY when the build is
 * a production build. The development/preview profiles keep INTERNET for the
 * dev-client tooling (§10.2). `CLAVIS_ENV` is the switch — the only
 * environment variable, set by the eas.json profiles (§10.1) and by the
 * local release pipeline (`CLAVIS_ENV=production expo prebuild`, §73).
 */
const isProductionBuild = process.env.CLAVIS_ENV === "production";

/* ── Permissions (§80: Phase 1 requests NOTHING of its own) ──────────────
 *
 * Writing to the clipboard needs NO permission on either platform. Android:
 * apps write their own pasteboard content freely; READ_CLIPBOARD (reading
 * *others'*) is never requested. iOS: UIPasteboard writes need no
 * entitlement; the iOS 16 paste notification concerns reads. §80: Phase 1
 * requests NO permission of its own — the biometric family is blocked in
 * production so no library manifest can merge it back in.
 * ──────────────────────────────────────────────────────────────────────── */

const config: ExpoConfig = {
  name: "Clavis",
  slug: "clavis-mobile",
  scheme: "clavis", // clavis:// deep link (import flow, §3.2)
  version: "0.51.1", // guarded, §10.5 (D52)
  orientation: "portrait",
  userInterfaceStyle: "automatic", // dark mode follows OS (D27) + §88's manual override
  // New Architecture is the only architecture in Expo SDK 58 — D66 holds by
  // default; no explicit flag exists anymore.
  // Placeholder template icons — replaced by the generated set (D54,
  // tools/gen-assets.mjs; §10.4) when the build track lands.
  icon: "./assets/icon.png",
  ios: {
    bundleIdentifier: "app.clavis.mobile",
    buildNumber: "65", // guarded, §10.5 (D52)
    // §80: NSFaceIDUsageDescription removed — no biometric surface in Phase 1.
  },
  android: {
    package: "app.clavis.mobile",
    versionCode: 65, // guarded, §10.5 (D52)
    // §80: no `permissions` — Phase 1 requests nothing of its own.
    allowBackup: false, // no adb backup of the sandbox — secrets app rule
    ...(isProductionBuild
      ? {
          blockedPermissions: [
            "android.permission.INTERNET",
            // §80: the biometric family is gone in Phase 1 — block it so no
            // library manifest can merge it back in.
            "android.permission.USE_BIOMETRIC",
            "android.permission.USE_FINGERPRINT",
            // Library-manifest strays that merge in — removed for the same
            // reason: nothing in the app exercises them.
            "android.permission.SYSTEM_ALERT_WINDOW",
            "android.permission.READ_EXTERNAL_STORAGE",
            "android.permission.WRITE_EXTERNAL_STORAGE",
          ],
        }
      : {}),
    adaptiveIcon: {
      foregroundImage: "./assets/android-icon-foreground.png",
      backgroundImage: "./assets/android-icon-background.png",
      monochromeImage: "./assets/android-icon-monochrome.png",
    },
  },
  plugins: [
    "expo-secure-store",
    "expo-document-picker", // §79: the landing's "Import from Backup" (SAF — no permission)
    // §88: Vazirmatn, embedded natively — one family, three weights, so
    // font-medium/font-semibold resolve to the true faces (an Android XML
    // font-family resource; RN matches fontFamily + fontWeight against it).
    [
      "expo-font",
      {
        android: {
          fonts: [
            {
              fontFamily: "Vazirmatn",
              fontDefinitions: [
                { path: "./assets/fonts/Vazirmatn-Regular.ttf", weight: 400 },
                { path: "./assets/fonts/Vazirmatn-Medium.ttf", weight: 500 },
                { path: "./assets/fonts/Vazirmatn-SemiBold.ttf", weight: 600 },
              ],
            },
          ],
        },
        ios: {
          fonts: [
            "./assets/fonts/Vazirmatn-Regular.ttf",
            "./assets/fonts/Vazirmatn-Medium.ttf",
            "./assets/fonts/Vazirmatn-SemiBold.ttf",
          ],
        },
      },
    ],
    [
      "expo-build-properties",
      {
        android: {
          minSdkVersion: 33, // D60: Android 13 floor
          usesCleartextTraffic: false, // §10.2
        },
        ios: {
          deploymentTarget: "17.0", // D60: iOS 17 floor (nominal, §63)
        },
      },
    ],
    "./plugins/withAndroidSigning", // §73/§192: release keystore at repo-root keys/ (workflow-restored from secrets — untracked)
  ],
};

export default config;
