/**
 * UX Round 6 — phone BEFORE/AFTER capture driver (Clavis-mobile harness).
 * Usage: node scripts/r6-phone-capture.mjs <suffix>   (suffix = "before"|"after")
 * Stages: detail, editor, editor-fa, library, settings — both themes.
 */
import { execFileSync } from "node:child_process";

const SUFFIX = process.argv[2] ?? "before";
const OUT = `/home/z/my-project/Clavis-mobile/docs/assets`;
const BASE = "http://127.0.0.1:5183";

function ab(...args) {
  return execFileSync("agent-browser", [...args], { encoding: "utf8", timeout: 60000 });
}
function shot(name) {
  execFileSync("agent-browser", ["screenshot", `${OUT}/${name}`], { timeout: 60000 });
}

const stages = [
  ["detail", "detail", ""],
  ["editor", "editor", ""],
  ["editor-fa", "editor", "&locale=fa"],
  ["library", "library", ""],
  ["settings", "settings", ""],
];

const results = [];
for (const theme of ["light", "dark"]) {
  for (const [name, stage, extra] of stages) {
    ab("open", `${BASE}/?stage=${stage}${extra}${theme === "dark" ? (extra ? "&" : "") + "theme=dark" : ""}`);
    ab("wait", "700");
    shot(`2026-12-22-r6-${SUFFIX}-phone-${name}-${theme}.png`);
    results.push(`${name}-${theme}`);
  }
}
console.log(results.join("\n"));
