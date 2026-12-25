#!/usr/bin/env node
// check:version — the D52 five-place version guard (tools/check-version.mjs).
// Mirrors the desktop's release ritual: refuses to build on any mismatch.
//
//   1. root package.json            "version"
//   2. packages/core/src/version.ts APP_VERSION (stamped into the vault)
//   3. packages/app/app.config.ts   "version"
//   4. packages/app/app.config.ts   android.versionCode == ios.buildNumber
//   5. the vX.Y.Z git tag at HEAD   (checked when present; --require-tag
//      makes a missing tag a failure — the release ritual runs with it)
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const root = join(fileURLToPath(new URL("..", import.meta.url)), "");
const requireTag = process.argv.includes("--require-tag");
const problems = [];

const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const version = pkg.version;

const versionTs = readFileSync(join(root, "packages/core/src/version.ts"), "utf8");
const appVersion = /APP_VERSION\s*=\s*"([^"]+)"/.exec(versionTs)?.[1];

const appConfig = readFileSync(join(root, "packages/app/app.config.ts"), "utf8");
const configVersion = /version:\s*"([^"]+)"/.exec(appConfig)?.[1];
const versionCode = /versionCode:\s*(\d+)/.exec(appConfig)?.[1];
const buildNumber = /buildNumber:\s*"(\d+)"/.exec(appConfig)?.[1];

if (!version) problems.push("root package.json has no version");
if (!appVersion) problems.push("packages/core/src/version.ts has no APP_VERSION");
if (!configVersion) problems.push("app.config.ts has no version");
if (!versionCode) problems.push("app.config.ts has no android.versionCode");
if (!buildNumber) problems.push("app.config.ts has no ios.buildNumber");

if (version && appVersion && version !== appVersion) {
  problems.push(`package.json (${version}) != APP_VERSION (${appVersion})`);
}
if (version && configVersion && version !== configVersion) {
  problems.push(`package.json (${version}) != app.config.ts version (${configVersion})`);
}
if (versionCode && buildNumber && versionCode !== buildNumber) {
  problems.push(`android.versionCode (${versionCode}) != ios.buildNumber (${buildNumber})`);
}

let tag = null;
try {
  tag = execFileSync("git", ["describe", "--exact-match", "--tags", "HEAD"], {
    cwd: root,
    encoding: "utf8",
  }).trim();
} catch {
  // No tag at HEAD — fine unless --require-tag.
}
if (tag !== null && !/^v\d+\.\d+\.\d+$/.test(tag)) tag = null;
if (requireTag && tag === null) {
  problems.push(`no vX.Y.Z tag at HEAD (expected v${version})`);
}
if (tag !== null && tag !== `v${version}`) {
  problems.push(`git tag (${tag}) != version (${version})`);
}

if (problems.length > 0) {
  console.error("check:version FAILED (D52 five-place guard):");
  for (const problem of problems) console.error("  - " + problem);
  process.exit(1);
}
console.log(`check:version OK — v${version}, versionCode ${versionCode}${tag ? `, tag ${tag}` : ""}`);
