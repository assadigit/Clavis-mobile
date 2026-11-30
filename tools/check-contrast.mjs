#!/usr/bin/env node
// check:contrast gate (D26/D42). This is the skeleton-phase stub: the real
// check ports the desktop's frontend/scripts/check-contrast.mjs (WCAG AA,
// the same 15 pairs × 2 themes) against the mobile token set in the same
// phase the tokens land (packages/app scaffold).
//
// Contract: PASS vacuously while token sources are only phase markers; FAIL
// loudly the moment real token sources exist, so the port can never be
// forgotten.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const root = new URL("..", import.meta.url).pathname;
const dir = join(root, "packages", "tokens", "src");
const MARKER = "PHASE NOT REACHED";

const files = [];
try {
  const walk = (directory) => {
    for (const entry of readdirSync(directory)) {
      const path = join(directory, entry);
      if (statSync(path).isDirectory()) walk(path);
      else if (path.endsWith(".ts")) files.push(path);
    }
  };
  walk(dir);
} catch {
  // No tokens package sources at all — phase not reached.
}

if (files.length === 0) {
  console.log("check:contrast: no token sources yet (phase not reached) — PASS (vacuous)");
  process.exit(0);
}

const unmarked = files.filter((file) => !readFileSync(file, "utf8").includes(MARKER));
if (unmarked.length === 0) {
  console.log("check:contrast: token sources are phase markers only — PASS (vacuous)");
  process.exit(0);
}

console.error(
  "check:contrast: real token sources exist — port tools/check-contrast.mjs from " +
    "the desktop (frontend/scripts/check-contrast.mjs) before this gate can pass:",
);
for (const file of unmarked) console.error("  " + file);
process.exit(1);
