/**
 * withAndroidSigning — the §73 release-signing config plugin.
 *
 * Every release ships as a GitHub Release with the APK attached (§73), built
 * LOCALLY (`expo prebuild` + `gradle assembleRelease`). CNG regenerates
 * `android/` on every prebuild (D51), so the release signingConfig cannot
 * live in a committed gradle file — it is injected here, at prebuild time,
 * from the repo-root `keys/keystore.properties`:
 *
 *   storeFile=keys/release.jks      (path RELATIVE TO THE REPO ROOT — the
 *                                    keystore lives outside android/, which
 *                                    is regenerated and never committed)
 *   storePassword=…
 *   keyAlias=…
 *   keyPassword=…
 *
 * The keystore/properties pair is generated once by the operator (§73 — an
 * ephemeral-only keystore would mean a lost signing key ⇒ forced uninstall ⇒
 * VAULT LOSS). §192 (the keystore deferral, the owner's recorded decision at
 * the 2027-01-01 audit): keys/ is NO LONGER a tracked path — the repo is
 * PUBLIC and the tracked pair was anyone's signing key; the release workflow
 * restores the SAME key material from the repo's GitHub Actions secrets
 * (CLAVIS_KEYSTORE_BASE64 + the three password secrets) into repo-root
 * keys/ before the build, so THIS PLUGIN READS THE SAME PATHS AS EVER and
 * the 71c9add3 signer lineage continues (existing installs update
 * normally). A LOCAL build that needs to sign reads the operator's own
 * keys/ the same way. If the properties file is absent this plugin fails
 * LOUDLY with generation instructions: a release build that silently fell
 * back to the debug key would not install over the previous release.
 */

import { type ConfigPlugin, withDangerousMod } from "@expo/config-plugins";
import * as fs from "node:fs";
import * as path from "node:path";

/** The properties file this plugin reads (repo root + keys/keystore.properties). */
const PROPERTIES_PATH = ["keys", "keystore.properties"] as const;

/** Fields the properties file must define (§73). */
const REQUIRED_FIELDS = ["storeFile", "storePassword", "keyAlias", "keyPassword"] as const;

type SigningProperties = Record<(typeof REQUIRED_FIELDS)[number], string>;

/** Minimal Java-properties parse: `key=value`, `#`/`!` comments, blank lines. */
function parseProperties(text: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (line === "" || line.startsWith("#") || line.startsWith("!")) {
      continue;
    }
    const eq = line.indexOf("=");
    if (eq <= 0) {
      continue;
    }
    out[line.slice(0, eq).trim()] = line.slice(eq + 1).trim();
  }
  return out;
}

/** Escapes a value for a Groovy single-quoted string literal. */
function groovyEscape(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
}

/**
 * Reads and validates keys/keystore.properties. A missing file or field is
 * an operator error: this throws with the generation instructions (§73).
 */
function readSigningProperties(repoRoot: string): SigningProperties {
  const propertiesPath = path.join(repoRoot, ...PROPERTIES_PATH);
  if (!fs.existsSync(propertiesPath)) {
    throw new Error(
      `[withAndroidSigning] ${path.relative(process.cwd(), propertiesPath)} not found.\n` +
        `A release build needs the Clavis release keystore (§73). Generate it once at the repo root:\n` +
        `  mkdir -p keys\n` +
        `  keytool -genkeypair -v -storetype PKCS12 -keystore keys/release.jks \\\n` +
        `    -alias clavis -keyalg RSA -keysize 4096 -validity 10000\n` +
        `Then create keys/keystore.properties:\n` +
        `  storeFile=keys/release.jks\n` +
        `  storePassword=<its store password>\n` +
        `  keyAlias=clavis\n` +
        `  keyPassword=<its key password>\n` +
        `(Committed to this private repo: the sandbox is ephemeral and a lost key means vault loss — §73.)`,
    );
  }
  const props = parseProperties(fs.readFileSync(propertiesPath, "utf8"));
  const missing = REQUIRED_FIELDS.filter((field) => !props[field]);
  if (missing.length > 0) {
    throw new Error(
      `[withAndroidSigning] ${path.relative(process.cwd(), propertiesPath)} is missing ` +
        `${missing.join(", ")}. All four fields (storeFile, storePassword, keyAlias, keyPassword) are required.`,
    );
  }
  return props as SigningProperties;
}

/** The surgery: inject signingConfigs.release + point the release buildType at it. */
function injectReleaseSigning(gradlePath: string, props: SigningProperties, repoRoot: string): void {
  let gradle = fs.readFileSync(gradlePath, "utf8");

  if (gradle.includes("signingConfig signingConfigs.release")) {
    // Already injected (prebuild on a dirty tree) — nothing to do.
    return;
  }

  // The keystore path in the properties file is relative to the REPO ROOT
  // (outside android/, which CNG regenerates). Resolve it absolutely here so
  // the generated gradle file never depends on the working directory.
  const storeFile = path.resolve(repoRoot, props.storeFile);
  if (!fs.existsSync(storeFile)) {
    throw new Error(
      `[withAndroidSigning] storeFile "${props.storeFile}" (resolved to ${storeFile}) does not exist. ` +
        `Generate the keystore at the repo root first — see keys/keystore.properties (§73).`,
    );
  }

  const signingConfig =
    `    signingConfigs {\n` +
    `        release {\n` +
    `            storeFile file('${groovyEscape(storeFile)}')\n` +
    `            storePassword '${groovyEscape(props.storePassword)}'\n` +
    `            keyAlias '${groovyEscape(props.keyAlias)}'\n` +
    `            keyPassword '${groovyEscape(props.keyPassword)}'\n` +
    `        }\n` +
    `    }\n\n`;

  const buildTypesAnchor = /^(\s*)buildTypes\s*\{/m;
  const anchorMatch = buildTypesAnchor.exec(gradle);
  if (anchorMatch === null) {
    throw new Error(
      "[withAndroidSigning] could not find the `buildTypes {` block in android/app/build.gradle — " +
        "the Expo template changed; update this plugin.",
    );
  }
  gradle = gradle.replace(buildTypesAnchor, `${signingConfig}${anchorMatch[0]}`);

  // Scope the release-block search to AFTER the `buildTypes {` anchor: the
  // injected signingConfigs block sits above it and also contains a
  // `release {` — an unscoped search would match the injected block first.
  const buildTypesIndex = gradle.indexOf(anchorMatch[0]);
  const head = gradle.slice(0, buildTypesIndex);
  const tail = gradle.slice(buildTypesIndex);
  const releaseBlock = /release\s*\{([\s\S]*?)\n\s*\}/;
  const releaseMatch = releaseBlock.exec(tail);
  if (releaseMatch === null || !/signingConfig\s+signingConfigs\.debug/.test(releaseMatch[1])) {
    throw new Error(
      "[withAndroidSigning] could not find the release buildType's `signingConfig signingConfigs.debug` " +
        "in android/app/build.gradle — the Expo template changed; update this plugin.",
    );
  }
  const patchedTail = tail.replace(
    releaseBlock,
    releaseMatch[0].replace(/signingConfig\s+signingConfigs\.debug/, "signingConfig signingConfigs.release"),
  );
  gradle = head + patchedTail;

  fs.writeFileSync(gradlePath, gradle);
}

/**
 * The plugin: a dangerous mod on android/app/build.gradle. Runs during
 * `expo prebuild -p android` AFTER the template is expanded.
 */
const withAndroidSigning: ConfigPlugin<void> = (config) => {
  return withDangerousMod(config, [
    "android",
    (modConfig) => {
      if (modConfig.modRequest.platform !== "android") {
        return modConfig;
      }
      const projectRoot = modConfig.modRequest.projectRoot; // packages/app
      const repoRoot = path.resolve(projectRoot, "..", "..");
      const props = readSigningProperties(repoRoot);
      const gradlePath = path.join(modConfig.modRequest.platformProjectRoot, "app", "build.gradle");
      injectReleaseSigning(gradlePath, props, repoRoot);
      return modConfig;
    },
  ]);
};

export default withAndroidSigning;
