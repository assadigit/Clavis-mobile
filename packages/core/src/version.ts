/**
 * The mobile app's version, stamped into the vault's `appVersion` (D22/D52).
 *
 * D52 five-place guard (tools/check-version.mjs, ported with the build track):
 * this constant, root package.json `version`, `version` +
 * `android.versionCode`/`ios.buildNumber` in app.config.ts, and the `vX.Y.Z`
 * git tag must all agree on release.
 */
export const APP_VERSION = "0.28.0";
