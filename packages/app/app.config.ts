/**
 * The Expo config — the CNG source of truth (SPEC §10.2, D51).
 *
 * `android/` and `ios/` are NEVER committed: `expo prebuild` regenerates them
 * from this file + the plugins below. Hand-edits to native projects are
 * forbidden (they are silently regenerated away).
 *
 * Follows SPEC §10.2's config verbatim with the Build-Session-2 amendments:
 * - version `0.2.0` + versionCode/buildNumber `2` (D52 five-place guard:
 *   root package.json, packages/core/src/version.ts APP_VERSION, this file,
 *   the git tag — the guard tools/check-version.mjs lands with the build
 *   track);
 * - expo-build-properties carries the D60 OS floors: Android 13 (API 33,
 *   the owner's POCO M2012K11AG is the floor device) and iOS 17.0
 *   (nominal — no iOS device in the fleet, §63);
 * - the local withAndroidSigning plugin injects the §73 release signing
 *   config from the repo-root `keys/keystore.properties`.
 *
 * `expo-document-picker` from §10.2's plugin list was absent in v0.1.0
 * (import/export was a later slice); §79 pulls the IMPORT half forward for
 * the first-run landing ("Import from Backup") — it re-added here with that
 * phase. SAF on Android: no storage permission is requested, so §10.2's
 * "the only permission is USE_BIOMETRIC" statement still holds (verified
 * against the merged manifest after every release build).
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

/* ── Permissions: the clipboard statement, said plainly (§10.2) ─────────────
 *
 * Writing to the clipboard needs NO permission on either platform. Android:
 * apps write their own pasteboard content freely; READ_CLIPBOARD (reading
 * *others'*) is never requested. iOS: UIPasteboard writes need no
 * entitlement; the iOS 16 paste notification concerns reads. The only
 * permission this app requests is USE_BIOMETRIC (and Face ID via the usage
 * string below). ──────────────────────────────────────────────────────────── */

const config: ExpoConfig = {
  name: "Clavis",
  slug: "clavis-mobile",
  scheme: "clavis", // clavis:// deep link (import flow, §3.2)
  version: "0.2.0", // guarded, §10.5 (D52)
  orientation: "portrait",
  userInterfaceStyle: "automatic", // dark mode follows OS (D27)
  // New Architecture is the only architecture in Expo SDK 58 — D66 holds by
  // default; no explicit flag exists anymore.
  // Placeholder template icons — replaced by the generated set (D54,
  // tools/gen-assets.mjs; §10.4) when the build track lands.
  icon: "./assets/icon.png",
  ios: {
    bundleIdentifier: "app.clavis.mobile",
    buildNumber: "2", // guarded, §10.5 (D52)
    infoPlist: {
      NSFaceIDUsageDescription: "Clavis uses Face ID to unlock your vault.",
    },
  },
  android: {
    package: "app.clavis.mobile",
    versionCode: 2, // guarded, §10.5 (D52)
    permissions: ["android.permission.USE_BIOMETRIC"],
    allowBackup: false, // no adb backup of the sandbox — secrets app rule
    ...(isProductionBuild
      ? {
          blockedPermissions: [
            "android.permission.INTERNET",
            // Library-manifest strays that merge in beyond §10.2's "the only
            // permission is USE_BIOMETRIC" statement — removed for the same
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
    "expo-local-authentication",
    "expo-document-picker", // §79: the landing's "Import from Backup" (SAF — no permission)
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
    "./plugins/withAndroidSigning", // §73: release keystore from repo-root keys/
  ],
};

export default config;
